import { once } from 'node:events'
import { createServer, IncomingMessage } from 'node:http'
import { Socket } from 'node:net'
import type { AddressInfo } from 'node:net'
import { Duplex } from 'node:stream'
import { setImmediate } from 'node:timers/promises'

import { describe, expect, it, vi } from 'vitest'

import { acceptWebSocket } from './websocket.ts'
import type { WebSocketPeer } from './websocket.ts'

function open(head: Buffer = Buffer.alloc(0), headers: Record<string, string | undefined> = {}) {
  const req = new IncomingMessage(new Socket())
  req.method = 'GET'
  req.httpVersion = '1.1'
  req.headers = {
    host: 'localhost',
    connection: 'keep-alive, Upgrade',
    upgrade: 'websocket',
    'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==',
    'sec-websocket-version': '13',
    ...headers,
  }
  const writes: Buffer[] = []
  const socket = new Duplex({
    read() {},
    write(chunk: Buffer, _encoding, done) {
      writes.push(chunk)
      done()
    },
  })
  const handlers = { onText: vi.fn(), onClose: vi.fn() }
  const peer = acceptWebSocket(req, socket, head, handlers)
  return { socket, peer, writes, ...handlers }
}

// Client frames up to 125 bytes with a fixed test mask.
function masked(op: number, data: number[]): Buffer {
  const key = [3, 5, 7, 1]
  return Buffer.from([op, 128 | data.length, ...key, ...data.map((byte, i) => byte ^ key[i & 3])])
}

describe('WebSocket transport', () => {
  it('exchanges all three frame sizes with a native WebSocket client', async () => {
    const server = createServer()
    const peers = new Set<WebSocketPeer>()
    server.on('upgrade', (req, socket, head) => {
      const peer = acceptWebSocket(req, socket, head, {
        onText: (text) => peer?.send(text),
        onClose: () => peer && peers.delete(peer),
      })
      if (peer) {
        peers.add(peer)
        peer.setMaxPayload(128 * 1024 * 1024)
      }
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const port = (server.address() as AddressInfo).port
    const client = new WebSocket('ws://127.0.0.1:' + port)
    try {
      const expected = ['', '字幕🎬', 'x'.repeat(126), 'y'.repeat(65535), '文'.repeat(400000)]
      const received: string[] = []
      client.onopen = () => {
        for (const value of expected) client.send(value)
      }
      client.onmessage = (event) => {
        received.push(event.data)
        if (received.length === expected.length) client.close(1000)
      }
      const [closed] = await once(client, 'close')
      expect(closed.code).toBe(1000)
      expect(received).toEqual(expected)
      expect(peers.size).toBe(0)
    } finally {
      for (const peer of peers) peer.destroy()
      server.close()
    }
  })

  it.each([
    { 'sec-websocket-key': 'bad' },
    { 'sec-websocket-version': '12' },
    { connection: 'close' },
  ])('rejects malformed handshakes %j', (headers) => {
    const { peer, writes, onClose } = open(undefined, headers)
    expect(peer).toBeNull()
    expect(writes[0].toString()).toContain('400 Bad Request')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('defers head, joins split UTF-8 across a ping, and reads coalesced messages', async () => {
    const { socket, peer, writes, onText, onClose } = open(masked(0x81, [65]))
    expect(writes[0].toString()).toContain('Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=')
    expect(onText).not.toHaveBeenCalled()
    await setImmediate()
    expect(onText).toHaveBeenCalledWith('A')
    const first = masked(1, [0xe5, 0xad])
    socket.push(first.subarray(0, 1))
    await setImmediate()
    socket.push(first.subarray(1, 5))
    await setImmediate()
    socket.push(
      Buffer.concat([
        first.subarray(5),
        masked(0x89, [42]),
        masked(0x80, [0x97]),
        masked(0x81, [66]),
      ]),
    )
    await setImmediate()
    expect(onText.mock.calls).toEqual([['A'], ['字'], ['B']])
    expect(writes[1]).toEqual(Buffer.from([0x8a, 1, 42]))
    peer!.close()
    peer!.destroy()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(() => peer!.send('after close')).toThrow('closed')
  })

  it.each([
    [Buffer.from([0x81, 0]), 1002], // Unmasked
    [Buffer.from([0x81, 254, 0, 1]), 1002], // Non-minimal length
    [Buffer.from([0x81, 255, 0, 0, 0, 0, 0, 16, 0, 1]), 1009], // Before authentication
    [masked(0xc1, []), 1002], // Reserved bit
    [masked(0x80, []), 1002], // Unexpected continuation
    [masked(9, []), 1002], // Fragmented control frame
    [masked(0x82, []), 1003], // Binary
    [masked(0x81, [0xff]), 1007], // Invalid UTF-8
    [masked(0x88, [3, 237]), 1002], // Reserved close code 1005
  ] as const)('rejects invalid frames %#', async (input, code) => {
    const { onClose, onText, writes } = open(input)
    await setImmediate()
    expect(writes[1].readUInt16BE(2)).toBe(code)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onText).not.toHaveBeenCalled()
  })

  it('limits the total size across continuation frames', async () => {
    const { peer, writes } = open(Buffer.concat([masked(1, [65, 66]), masked(0x80, [67])]))
    peer!.setMaxPayload(2)
    expect(() => peer!.send('abc')).toThrow('too large')
    await setImmediate()
    expect(writes[1].readUInt16BE(2)).toBe(1009)
  })

  it('keeps a responsive peer and drops it after an unanswered ping', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    try {
      const { socket, writes, onClose } = open()
      vi.advanceTimersByTime(30_000)
      expect(writes[1]).toEqual(Buffer.from([0x89, 0]))
      socket.push(masked(0x8a, []))
      await setImmediate()
      vi.advanceTimersByTime(30_000)
      expect(onClose).not.toHaveBeenCalled()
      vi.advanceTimersByTime(30_000)
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(socket.destroyed).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
})
