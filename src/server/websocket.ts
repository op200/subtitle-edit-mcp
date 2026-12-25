import { isUtf8 } from 'node:buffer'
import { createHash } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'

const MAX_PAYLOAD = 128 * 1024 * 1024
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

export interface WebSocketPeer {
  send(text: string): void
  close(code?: number): void
  destroy(): void
  setMaxPayload(bytes: number): void
}

function frame(opcode: number, data: Buffer | string): Buffer {
  const size = Buffer.byteLength(data)
  const offset = size < 126 ? 2 : size <= 65535 ? 4 : 10
  const result = Buffer.allocUnsafe(offset + size)
  result[0] = 0x80 | opcode
  result[1] = offset === 2 ? size : offset === 4 ? 126 : 127
  if (offset === 4) result.writeUInt16BE(size, 2)
  if (offset === 10) result.writeBigUInt64BE(BigInt(size), 2)
  if (typeof data === 'string') result.write(data, offset)
  else data.copy(result, offset)
  return result
}

function validCode(code: number): boolean {
  return (
    (code >= 1000 && code <= 1014 && ![1004, 1005, 1006].includes(code)) ||
    (code >= 3000 && code <= 4999)
  )
}

/** A text-only RFC 6455 connection. The relay handles routing and editor authentication. */
export function acceptWebSocket(
  req: IncomingMessage,
  socket: Duplex,
  head: Buffer,
  handlers: { onText: (text: string) => void; onClose: () => void },
): WebSocketPeer | null {
  const key = req.headers['sec-websocket-key']
  const connection = req.headers.connection?.toLowerCase().split(',')
  if (
    req.method !== 'GET' ||
    req.httpVersion !== '1.1' ||
    !req.headers.host ||
    req.headers.upgrade?.toLowerCase() !== 'websocket' ||
    !connection?.some((part) => part.trim() === 'upgrade') ||
    req.headers['sec-websocket-version'] !== '13' ||
    !key ||
    !/^[A-Za-z0-9+/]{21}[AQgw]==$/.test(key)
  ) {
    socket.once('error', () => socket.destroy())
    socket.end(
      'HTTP/1.1 400 Bad Request\r\nConnection: close\r\nSec-WebSocket-Version: 13\r\nContent-Length: 0\r\n\r\n',
      () => socket.destroy(),
    )
    return null
  }

  let limit = 1024 * 1024
  let closed = false
  let awaitingPong = false
  const heartbeat = setInterval(() => {
    if (awaitingPong) return destroy()
    awaitingPong = true
    socket.write(frame(9, ''))
  }, 30_000).unref()

  function finish(payload?: Buffer): void {
    if (closed) return
    closed = true
    clearInterval(heartbeat)
    socket.off('readable', pump)
    if (payload && !socket.destroyed) {
      const timeout = setTimeout(() => socket.destroy(), 2000).unref()
      socket.once('close', () => clearTimeout(timeout))
      socket.end(frame(8, payload), () => socket.destroy())
    }
    handlers.onClose()
  }

  function destroy(): void {
    socket.destroy()
    finish()
  }

  function close(code = 1000): void {
    const payload = Buffer.alloc(2)
    payload.writeUInt16BE(validCode(code) ? code : 1002)
    finish(payload)
  }

  // Yield the exact number of bytes needed. The socket buffers incomplete reads, including
  // split headers, without repeatedly copying an entire large message on each TCP chunk.
  function* receive(): Generator<number, void, Buffer> {
    const fragments: Buffer[] = []
    let size = 0
    while (!closed) {
      const header = yield 2
      const fin = (header[0] & 0x80) !== 0
      const opcode = header[0] & 0x0f
      const control = opcode >= 8
      let length = header[1] & 0x7f
      if (header[0] & 0x70 || !(header[1] & 0x80)) return close(1002)
      if (![0, 1, 2, 8, 9, 10].includes(opcode)) return close(1002)
      if (control && (!fin || length > 125)) return close(1002)
      const continuing = fragments.length > 0
      if (!control && (opcode === 0) !== continuing) return close(1002)
      if (opcode === 2) return close(1003)
      if (length === 126) {
        length = (yield 2).readUInt16BE()
        if (length < 126) return close(1002)
      } else if (length === 127) {
        const wide = (yield 8).readBigInt64BE()
        if (wide < 65536n) return close(1002)
        if (wide > BigInt(limit)) return close(1009)
        length = Number(wide)
      }
      // Also bound the number of fragments, including empty continuation frames.
      if (!control && (size + length > limit || fragments.length >= 65536)) return close(1009)
      const packet = yield 4 + length
      const data = packet.subarray(4)
      for (let i = 0; i < length; i++) data[i] ^= packet[i & 3]

      if (opcode === 8) {
        if (length === 1 || (length >= 2 && !validCode(data.readUInt16BE()))) return close(1002)
        if (!isUtf8(data.subarray(2))) return close(1007)
        return finish(data)
      }
      if (opcode === 9) {
        if (socket.writableLength > limit) return destroy()
        socket.write(frame(10, data))
      } else if (opcode === 10) {
        awaitingPong = false
      } else {
        fragments.push(data)
        size += length
        if (!fin) continue
        const message = fragments.length === 1 ? data : Buffer.concat(fragments, size)
        fragments.length = 0
        size = 0
        if (!isUtf8(message)) return close(1007)
        handlers.onText(message.toString('utf8'))
      }
    }
  }

  const reader = receive()
  let next = reader.next()
  function pump(): void {
    try {
      while (!closed && !next.done) {
        const chunk: Buffer | null = socket.read(next.value)
        if (!chunk || chunk.length !== next.value) return
        next = reader.next(chunk)
      }
    } catch {
      close(1011)
    }
  }

  socket.once('error', destroy)
  socket.once('end', destroy)
  socket.once('close', () => finish())
  const accept = createHash('sha1')
    .update(key + GUID)
    .digest('base64')
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
  )
  queueMicrotask(() => {
    if (closed) return
    if (head.length) socket.unshift(head)
    socket.on('readable', pump)
    pump()
  })

  return {
    send(text) {
      if (closed || !socket.writable) throw new Error('WebSocket closed')
      if (Buffer.byteLength(text) > limit || socket.writableLength > limit) {
        throw new Error('WebSocket payload too large')
      }
      socket.write(frame(1, text))
    },
    close,
    destroy,
    setMaxPayload(bytes) {
      if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > MAX_PAYLOAD) {
        throw new RangeError('Invalid WebSocket payload limit')
      }
      limit = bytes
    },
  }
}
