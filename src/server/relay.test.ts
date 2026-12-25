import { once } from 'node:events'
import type { AddressInfo } from 'node:net'

import { afterEach, expect, it } from 'vitest'

import { MCP_PROTOCOL_VERSION } from '../config.ts'
import { createRelayServer } from './relay.ts'

const TOKEN = 'relay-test'
const LEGACY_VERSION = '2025-11-25'
const tool = {
  name: 'read_selection',
  description: '读取选中的字幕行',
  inputSchema: { type: 'object', properties: { limit: { type: 'integer' } } },
  annotations: { readOnlyHint: true },
}
const hello = { type: 'hello', version: 1, tools: [tool] }

let relay: ReturnType<typeof createRelayServer>
let base: string
let auth: Record<string, string>

async function startRelay(token?: string) {
  auth = token ? { Authorization: 'Bearer ' + token } : {}
  relay = createRelayServer({ host: '127.0.0.1', port: 0, token, lang: 'en' })
  relay.server.listen(0, '127.0.0.1')
  await once(relay.server, 'listening')
  base = 'http://127.0.0.1:' + (relay.server.address() as AddressInfo).port
}

afterEach(async () => {
  relay.close()
  await new Promise<void>((resolve) => {
    relay.server.close(() => resolve())
    relay.server.closeAllConnections()
  })
})

async function rpc(
  method: string,
  params: Record<string, unknown> = {},
  options: { legacy?: boolean; signal?: AbortSignal } = {},
): Promise<unknown> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    ...auth,
  }
  if (options.legacy) {
    if (method !== 'initialize') headers['MCP-Protocol-Version'] = LEGACY_VERSION
  } else {
    headers['MCP-Protocol-Version'] = MCP_PROTOCOL_VERSION
    headers['Mcp-Method'] = method
    if (typeof params.name === 'string') headers['Mcp-Name'] = params.name
    params = {
      ...params,
      _meta: {
        'io.modelcontextprotocol/protocolVersion': MCP_PROTOCOL_VERSION,
        'io.modelcontextprotocol/clientCapabilities': {},
      },
    }
  }
  const response = await fetch(base + '/mcp', {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: options.signal,
  })
  expect(response.status).toBe(200)
  return response.json()
}

function connect(message: unknown): WebSocket {
  const socket = new WebSocket(base.replace('http:', 'ws:') + '/ws')
  socket.onopen = () => socket.send(JSON.stringify(message))
  return socket
}

async function receive(socket: WebSocket) {
  const [message] = (await once(socket, 'message')) as [MessageEvent<string>]
  return JSON.parse(message.data) as { type: string; id?: string }
}

async function register(tools = hello.tools): Promise<WebSocket> {
  const socket = connect({ ...hello, token: relay.pairingCode, tools })
  expect(await receive(socket)).toMatchObject({ type: 'ready' })
  return socket
}

async function closeCode(message: unknown) {
  const [event] = (await once(connect(message), 'close')) as [CloseEvent]
  return event.code
}

it('accepts local clients without a token and rejects unrelated web origins', async () => {
  await startRelay()
  expect(await closeCode({ ...hello, token: 'bad' })).toBe(4401)
  expect(await closeCode({ ...hello, token: '' })).toBe(4401)
  expect(await closeCode({ ...hello, token: null })).toBe(4401)
  relay.server.prependOnceListener('upgrade', (req) => {
    req.headers.origin = 'https://op200.github.io'
  })
  const socket = connect(hello)
  expect(await receive(socket)).toMatchObject({ type: 'ready' })
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [tool] } })
  const denied = await fetch(base + '/mcp', {
    method: 'POST',
    headers: { Origin: 'https://unrelated.example' },
  })
  expect(denied.status).toBe(403)
})

it('allows pairing from another editor origin while keeping the loopback Host check', async () => {
  await startRelay()
  relay.server.prependOnceListener('upgrade', (req) => {
    req.headers.host = 'unrelated.example'
  })
  expect(await closeCode({ ...hello, token: relay.pairingCode })).toBe(4403)
  relay.server.prependListener('upgrade', (req) => {
    req.headers.origin = 'https://editor.example'
  })
  expect(await closeCode(hello)).toBe(4403)
  await register()
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [tool] } })
})

it('requires the current pairing code and keeps it separate from HTTP authorization', async () => {
  await startRelay(TOKEN)
  const previous = createRelayServer({ host: '127.0.0.1', port: 7801, token: TOKEN, lang: 'en' })
  expect(relay.pairingCode).toMatch(/^[A-Za-z0-9_-]{22}$/)
  expect(relay.pairingCode).not.toBe(previous.pairingCode)
  expect(await closeCode({ ...hello, token: previous.pairingCode })).toBe(4401)
  expect(await closeCode({ ...hello, token: TOKEN })).toBe(4401)
  expect(await closeCode(hello)).toBe(4401)
  const response = await fetch(base + '/mcp', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + relay.pairingCode },
  })
  expect(response.status).toBe(401)
  await register()
  const health = await (await fetch(base + '/healthz')).text()
  expect(health).not.toContain(relay.pairingCode)
  expect(health).not.toContain(TOKEN)
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [tool] } })
})

it('publishes only the current editor tools and fails pending calls on disconnect', async () => {
  await startRelay(TOKEN)
  const health = async () => (await fetch(base + '/healthz')).json()
  expect(await health()).toMatchObject({ status: 'ok', connected: false, toolCount: 0 })
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [], ttlMs: 0 } })
  expect(await rpc('tools/call', { name: tool.name })).toMatchObject({ result: { isError: true } })

  const socket = await register()
  expect(await health()).toMatchObject({ connected: true, toolCount: 1 })
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [tool], ttlMs: 0 } })
  expect(await rpc('tools/call', { name: 'write_subtitle' })).toMatchObject({
    error: { code: -32602 },
  })

  const pending = rpc('tools/call', { name: tool.name })
  expect(await receive(socket)).toMatchObject({ type: 'call', name: tool.name, arguments: {} })
  socket.close()
  expect(await pending).toMatchObject({ result: { isError: true } })
  expect(await health()).toMatchObject({ connected: false, toolCount: 0 })
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [] } })

  const replacement = { ...tool, name: 'read_subtitles' }
  await register([replacement])
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [replacement] } })
})

it('correlates out-of-order results across MCP versions even with identical JSON-RPC IDs', async () => {
  await startRelay(TOKEN)
  const socket = await register()
  const init = {
    protocolVersion: LEGACY_VERSION,
    capabilities: {},
    clientInfo: { name: 'test', version: '1' },
  }
  expect(await rpc('initialize', init, { legacy: true })).toMatchObject({
    result: { protocolVersion: LEGACY_VERSION, capabilities: { tools: {} } },
  })
  expect(await rpc('tools/list', {}, { legacy: true })).toMatchObject({ result: { tools: [tool] } })

  const first = rpc('tools/call', { name: tool.name, arguments: { limit: 1 } })
  const a = await receive(socket)
  expect(a).toMatchObject({
    type: 'call',
    id: expect.any(String),
    name: tool.name,
    arguments: { limit: 1 },
  })
  const second = rpc('tools/call', { name: tool.name, arguments: { limit: 2 } }, { legacy: true })
  const b = await receive(socket)
  expect(b).toMatchObject({
    type: 'call',
    id: expect.any(String),
    name: tool.name,
    arguments: { limit: 2 },
  })
  expect(b.id).not.toBe(a.id)

  const failure = { content: [{ type: 'text', text: '选区无效' }], isError: true }
  const content = [
    { type: 'text', text: '字幕' },
    { type: 'image', mimeType: 'image/png', data: 'YWJj' },
    { type: 'audio', mimeType: 'audio/wav', data: 'YWJj' },
    {
      type: 'resource',
      resource: { uri: 'aegisub://video/1', mimeType: 'video/mp4', blob: 'YWJj' },
    },
  ]
  socket.send(JSON.stringify({ type: 'result', id: b.id, ...failure }))
  socket.send(JSON.stringify({ type: 'result', id: a.id, content }))
  expect(await first).toMatchObject({ id: 1, result: { resultType: 'complete', content } })
  expect(await second).toMatchObject({ id: 1, result: failure })
})

it('cancels a browser call when its HTTP client aborts', async () => {
  await startRelay(TOKEN)
  const socket = await register()
  const controller = new AbortController()
  const pending = rpc('tools/call', { name: tool.name }, { signal: controller.signal })
  const call = await receive(socket)
  const cancellation = receive(socket)
  controller.abort()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  expect(await cancellation).toMatchObject({ type: 'cancel', id: call.id })
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [tool] } })
})

it('authenticates both transports and prevents a second editor replacing the active one', async () => {
  await startRelay(TOKEN)
  const response = await fetch(base + '/mcp', {
    method: 'POST',
    headers: { Authorization: 'Bearer wrong' },
  })
  expect(response.status).toBe(401)
  const paired = { ...hello, token: relay.pairingCode }
  expect(await closeCode({ ...hello, token: 'wrong' })).toBe(4401)
  expect(await closeCode({ ...paired, tools: 'bad' })).toBe(4400)
  await register()
  expect(await closeCode({ ...paired, tools: [{ ...tool, name: 'replacement' }] })).toBe(4409)
  expect(await rpc('tools/list')).toMatchObject({ result: { tools: [tool] } })
})
