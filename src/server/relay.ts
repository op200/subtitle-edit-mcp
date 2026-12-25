import { randomBytes, randomUUID } from 'node:crypto'
import http from 'node:http'

import {
  isLoopbackHost,
  MCP_PROTOCOL_VERSION,
  type RelayConfig,
  SERVER_NAME,
  SERVER_VERSION,
} from '../config.ts'
import { isPlainObject } from '../core/json.ts'
import { handleMcp, matchesToken, writeJson } from './http.ts'
import {
  parseMcpPost,
  type ProtocolResponse,
  rpcError,
  rpcSuccess,
  SERVER_INFO_META_KEY,
  SESSION_PROTOCOLS,
} from './mcp.ts'
import { acceptWebSocket, type WebSocketPeer } from './websocket.ts'

const SERVER_INFO = { name: SERVER_NAME, version: SERVER_VERSION }
const INSTRUCTIONS =
  'Aegisub Web. Refresh tools after pairing. Start with read_selection or read_app_state. Docs: help({topic:"tool:<name>"}).'
const CALL_TIMEOUT = 300_000

interface RelayTool {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  annotations: { readOnlyHint: boolean }
}

interface ToolResult {
  content: unknown[]
  isError?: boolean
}

function parseTools(value: unknown): RelayTool[] | null {
  if (!Array.isArray(value) || !value.length || value.length > 256) return null
  const names = new Set<string>()
  const tools: RelayTool[] = []
  for (const item of value) {
    if (
      !isPlainObject(item) ||
      typeof item.name !== 'string' ||
      !/^[a-zA-Z0-9_.-]{1,128}$/.test(item.name) ||
      names.has(item.name) ||
      typeof item.description !== 'string' ||
      !isPlainObject(item.inputSchema) ||
      item.inputSchema.type !== 'object'
    )
      return null
    names.add(item.name)
    tools.push({
      name: item.name,
      description: item.description,
      inputSchema: item.inputSchema,
      annotations: {
        readOnlyHint: isPlainObject(item.annotations) && item.annotations.readOnlyHint === true,
      },
    })
  }
  return tools
}

function validContent(block: unknown): boolean {
  if (!isPlainObject(block)) return false
  if (block.type === 'text') return typeof block.text === 'string'
  if (block.type === 'image' || block.type === 'audio')
    return typeof block.data === 'string' && typeof block.mimeType === 'string'
  const resource = block.resource
  return (
    block.type === 'resource' &&
    isPlainObject(resource) &&
    typeof resource.uri === 'string' &&
    typeof resource.mimeType === 'string' &&
    typeof resource.blob === 'string'
  )
}

function failure(text: string): ToolResult {
  return { isError: true, content: [{ type: 'text', text }] }
}

function localHost(req: http.IncomingMessage): boolean {
  try {
    const host = req.headers.host
    if (!host || /[\s/@?#\\]/.test(host)) return false
    return isLoopbackHost(new URL('http://' + host).hostname)
  } catch {
    return false
  }
}

function trustedOrigin(req: http.IncomingMessage, editor: boolean): boolean {
  try {
    const origin = req.headers.origin
    if (origin === undefined) return true
    if (editor && origin === 'https://op200.github.io') return true
    const url = new URL(origin)
    return (url.protocol === 'http:' || url.protocol === 'https:') && isLoopbackHost(url.hostname)
  } catch {
    return false
  }
}

/** No sandbox, file tools, model client or renderer is created in relay mode. */
export function createRelayServer(config: RelayConfig) {
  if (!config.token && !isLoopbackHost(config.host))
    throw new Error('Non-loopback relay requires --token')
  const pairingCode = randomBytes(16).toString('base64url')
  const peers = new Set<WebSocketPeer>()
  let editor: WebSocketPeer | null = null
  let tools: RelayTool[] = []
  const pending = new Map<string, (result: ToolResult) => void>()

  function call(
    peer: WebSocketPeer,
    name: string,
    args: Record<string, unknown>,
    res: http.ServerResponse,
  ): Promise<ToolResult> {
    if (pending.size >= 64) return Promise.resolve(failure('Too many pending calls'))
    // Different HTTP clients may reuse the same JSON-RPC ID.
    const id = randomUUID()
    return new Promise((resolve) => {
      const cancel = () => {
        finish(failure('Call cancelled or timed out. Check the editor before retrying.'))
        try {
          peer.send(JSON.stringify({ type: 'cancel', id }))
        } catch {
          peer.destroy()
        }
      }
      const timer = setTimeout(cancel, CALL_TIMEOUT).unref()
      function finish(result: ToolResult) {
        clearTimeout(timer)
        res.off('close', cancel)
        pending.delete(id)
        resolve(result)
      }
      pending.set(id, finish)
      res.once('close', cancel)
      try {
        peer.send(JSON.stringify({ type: 'call', id, name, arguments: args }))
      } catch {
        finish(
          failure('Cannot send request to Aegisub Web. Check the connection and request size.'),
        )
      }
    })
  }

  async function dispatch(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    body: string,
  ): Promise<ProtocolResponse> {
    const request = parseMcpPost(req.headers, body, true)
    if ('status' in request) return request
    const { id, method, params, legacy } = request
    const meta = legacy
      ? {}
      : { resultType: 'complete', _meta: { [SERVER_INFO_META_KEY]: SERVER_INFO } }
    const discovery = { capabilities: { tools: {} }, instructions: INSTRUCTIONS }
    if (method === 'initialize' && legacy) {
      const version = params.protocolVersion
      return rpcSuccess(id, {
        protocolVersion:
          typeof version === 'string' && SESSION_PROTOCOLS.includes(version)
            ? version
            : SESSION_PROTOCOLS[0],
        serverInfo: SERVER_INFO,
        ...discovery,
      })
    }
    if (method === 'ping') return rpcSuccess(id, {})
    if (method === 'server/discover')
      return rpcSuccess(id, {
        ...meta,
        ...discovery,
        supportedVersions: [MCP_PROTOCOL_VERSION],
        ttlMs: 0,
        cacheScope: 'private',
      })
    if (method === 'tools/list')
      return rpcSuccess(id, { ...meta, tools, ...(!legacy && { ttlMs: 0, cacheScope: 'private' }) })
    if (method !== 'tools/call')
      return rpcError(legacy ? 200 : 404, id, {
        code: -32601,
        message: 'Method not found: ' + method,
      })
    const { name } = params
    const args = params.arguments === undefined ? {} : params.arguments
    if (typeof name !== 'string' || !isPlainObject(args))
      return rpcError(200, id, {
        code: -32602,
        message: 'Expected a tool name and an arguments object',
      })
    if (!editor)
      return rpcSuccess(id, {
        ...meta,
        ...failure('No editor connected. Connect Aegisub Web and refresh the tool list.'),
      })
    if (!tools.some((tool) => tool.name === name))
      return rpcError(200, id, { code: -32602, message: 'Unknown editor tool: ' + name })
    return rpcSuccess(id, { ...meta, ...(await call(editor, name, args, res)) })
  }

  const server = http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (!config.token && (!localHost(req) || !trustedOrigin(req, false)))
      return writeJson(res, 403, { error: 'Forbidden origin or host' })
    if (req.url === '/mcp') {
      void handleMcp(req, res, config.token, (body) => dispatch(req, res, body))
      return
    }
    if (req.url === '/healthz') {
      if (req.method !== 'GET')
        return writeJson(res, 405, { error: 'Method Not Allowed' }, { Allow: 'GET' })
      return writeJson(res, 200, {
        ...SERVER_INFO,
        status: 'ok',
        connected: editor !== null,
        toolCount: tools.length,
      })
    }
    writeJson(res, 404, { error: 'Not Found' })
  })

  server.on('upgrade', (req, socket, head) => {
    if (req.url !== '/ws' || peers.size >= 16) {
      socket.destroy()
      return
    }
    const peer = acceptWebSocket(req, socket, head, {
      onText(text) {
        if (!peer) return
        let msg: unknown
        try {
          msg = JSON.parse(text)
        } catch {
          return peer.close(4400)
        }
        if (!isPlainObject(msg)) return peer.close(4400)
        if (editor !== peer) {
          if (msg.type !== 'hello' || msg.version !== 1) return peer.close(4400)
          // Bare addresses are a local convenience. Never retry an invalid code as a bare address.
          if (msg.token !== undefined || config.token) {
            if (!matchesToken(pairingCode, msg.token)) return peer.close(4401)
          } else if (!trustedOrigin(req, true)) return peer.close(4403)
          if (editor) return peer.close(4409)
          const registered = parseTools(msg.tools)
          if (!registered) return peer.close(4400)
          clearTimeout(timeout)
          peer.setMaxPayload(128 * 1024 * 1024)
          editor = peer
          tools = registered
          peer.send(JSON.stringify({ type: 'ready' }))
          return
        }
        if (msg.type !== 'result' || typeof msg.id !== 'string') return peer.close(4400)
        const finish = pending.get(msg.id)
        if (!finish) return // Late reply after HTTP cancellation or timeout.
        if (
          !Array.isArray(msg.content) ||
          !msg.content.every(validContent) ||
          (msg.isError !== undefined && typeof msg.isError !== 'boolean')
        )
          return peer.close(4400)
        finish({ content: msg.content, ...(msg.isError && { isError: true }) })
      },
      onClose() {
        if (!peer) return
        clearTimeout(timeout)
        peers.delete(peer)
        if (editor !== peer) return
        editor = null
        tools = []
        for (const finish of pending.values())
          finish(failure('Editor disconnected. Check the editor before retrying.'))
      },
    })
    if (!peer) return
    peers.add(peer)
    const timeout = setTimeout(() => peer.close(4400), 10_000).unref()
    if (!config.token && !localHost(req)) peer.close(4403)
  })
  return {
    server,
    pairingCode,
    close() {
      for (const peer of peers) peer.destroy()
    },
  }
}
