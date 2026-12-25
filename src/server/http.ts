import { timingSafeEqual } from 'node:crypto'
import http from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'

import { SERVER_NAME, SERVER_VERSION } from '../config.ts'
import { AppError, serializeError } from '../core/errors.ts'
import { negotiateLocale } from '../i18n/locales.ts'
import { helpMarkdown } from '../services/help.ts'
import type { AppServices } from './app.ts'
import { assignErrorHelpTopic } from './dispatch.ts'
import { handleMcpPost, type ProtocolResponse } from './mcp.ts'

const MAX_BODY_BYTES = 128 * 1024 * 1024

export function writeJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  headers: Record<string, string> = {},
): void {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body).toString(),
    ...headers,
  })
  res.end(body)
}

function writeText(
  res: ServerResponse,
  status: number,
  contentType: string,
  body: string,
  headers: Record<string, string> = {},
): void {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(body).toString(),
    ...headers,
  })
  res.end(body)
}

function readBody(
  req: IncomingMessage,
): Promise<{ ok: true; text: string } | { ok: false; tooLarge: boolean }> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    let finished = false
    req.on('data', (chunk: Buffer) => {
      if (finished) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        finished = true
        resolve({ ok: false, tooLarge: true })
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (finished) return
      finished = true
      resolve({ ok: true, text: Buffer.concat(chunks).toString('utf8') })
    })
    req.on('error', (error) => {
      if (finished) return
      finished = true
      reject(error)
    })
  })
}

export function matchesToken(token: string | undefined, value: unknown): boolean {
  if (!token) return true
  if (typeof value !== 'string') return false
  const provided = Buffer.from(value)
  const expected = Buffer.from(token)
  return provided.length === expected.length && timingSafeEqual(provided, expected)
}

function checkAuth(req: IncomingMessage, token: string | undefined, res: ServerResponse): boolean {
  if (!token) return true
  const header = req.headers.authorization
  const value = Array.isArray(header) ? header[0] : header
  let ok = false
  if (value && /^Bearer\s+/i.test(value)) {
    const provided = value.replace(/^Bearer\s+/i, '').trim()
    ok = matchesToken(token, provided)
  }
  if (ok) return true
  writeJson(
    res,
    401,
    { code: 'UNAUTHORIZED', message: 'Unauthorized', details: {} },
    { 'WWW-Authenticate': 'Bearer' },
  )
  return false
}

function methodNotAllowed(res: ServerResponse, allow: string): void {
  writeJson(res, 405, { error: { code: -32600, message: 'Method Not Allowed' } }, { Allow: allow })
}

async function handleHelp(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  services: AppServices,
): Promise<void> {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET')
    return
  }
  if (!checkAuth(req, services.config.token, res)) return
  const langQuery = url.searchParams.get('lang')
  const acceptLanguage = req.headers['accept-language']
  const acceptLanguageValue = Array.isArray(acceptLanguage) ? acceptLanguage[0] : acceptLanguage
  const locale = negotiateLocale(langQuery, acceptLanguageValue, services.config.lang)
  const topicParam = url.searchParams.get('topic')
  const sectionParam = url.searchParams.get('section')
  const input: Record<string, unknown> = {}
  if (topicParam !== null) input.topic = topicParam
  if (sectionParam !== null) input.section = sectionParam
  try {
    const result = services.help.getHelp(input, locale)
    const accept = req.headers.accept
    const acceptValue = Array.isArray(accept) ? accept.join(',') : (accept ?? '')
    if (acceptValue.toLowerCase().includes('text/markdown')) {
      writeText(res, 200, 'text/markdown; charset=utf-8', helpMarkdown(result), {
        'Content-Language': locale,
      })
    } else {
      writeJson(res, 200, result, { 'Content-Language': locale })
    }
  } catch (error) {
    if (error instanceof AppError) {
      assignErrorHelpTopic('help', error)
      const serialized = serializeError(error, locale, langQuery ?? undefined)
      const status = error.code === 'TOPIC_NOT_FOUND' ? 404 : 400
      writeJson(res, status, serialized, { 'Content-Language': locale })
      return
    }
    throw error
  }
}

async function handleRenderArtifact(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  services: AppServices,
): Promise<void> {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET')
    return
  }
  const rest = url.pathname.slice('/renders/'.length)
  let id: string
  try {
    id = decodeURIComponent(rest)
  } catch {
    writeText(res, 404, 'text/plain; charset=utf-8', 'Not Found')
    return
  }
  if (!id || id.includes('/')) {
    writeText(res, 404, 'text/plain; charset=utf-8', 'Not Found')
    return
  }
  const artifact = await services.artifacts.get(
    id,
    url.searchParams.get('expires'),
    url.searchParams.get('sig'),
  )
  if (!artifact) {
    writeText(res, 404, 'text/plain; charset=utf-8', 'Not Found')
    return
  }
  res.writeHead(200, {
    'Content-Type': artifact.mimeType,
    'Content-Length': artifact.bytes.length.toString(),
    'Content-Disposition': 'inline',
    'Cache-Control': 'private, no-store',
  })
  res.end(artifact.bytes)
}

export async function handleMcp(
  req: IncomingMessage,
  res: ServerResponse,
  token: string | undefined,
  dispatch: (body: string) => Promise<ProtocolResponse>,
): Promise<void> {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }
  if (!checkAuth(req, token, res)) return
  try {
    const body = await readBody(req)
    if (!body.ok) {
      writeJson(res, 413, { error: { code: -32600, message: 'Payload Too Large' } })
      return
    }
    if (res.destroyed) return
    const response = await dispatch(body.text)
    if (res.destroyed) return
    res.writeHead(response.status, {
      ...(response.body !== null ? { 'Content-Type': 'application/json; charset=utf-8' } : {}),
      ...(response.body !== null
        ? { 'Content-Length': Buffer.byteLength(response.body).toString() }
        : {}),
      ...response.headers,
    })
    if (response.body !== null) res.end(response.body)
    else res.end()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    process.stderr.write(`[subtitle-edit-mcp] internal error: ${message}\n`)
    if (!res.headersSent) {
      writeJson(res, 500, {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32603, message: 'Internal error' },
      })
    } else {
      res.end()
    }
  }
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  services: AppServices,
): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost')
  if (url.pathname === '/mcp') {
    await handleMcp(req, res, services.config.token, (body) =>
      handleMcpPost(req.headers, body, services),
    )
    return
  }
  if (url.pathname === '/help') {
    await handleHelp(req, res, url, services)
    return
  }
  if (url.pathname.startsWith('/renders/')) {
    await handleRenderArtifact(req, res, url, services)
    return
  }
  if (url.pathname === '/healthz') {
    if (req.method !== 'GET') {
      methodNotAllowed(res, 'GET')
      return
    }
    writeJson(res, 200, { status: 'ok', name: SERVER_NAME, version: SERVER_VERSION })
    return
  }
  writeJson(res, 404, { error: { code: 'NOT_FOUND', message: 'Not Found' } })
}

export function createHttpServer(services: AppServices): http.Server {
  return http.createServer((req, res) => {
    void handleRequest(req, res, services).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error)
      process.stderr.write(`[subtitle-edit-mcp] request error: ${message}\n`)
      if (!res.headersSent) {
        writeJson(res, 500, { error: { code: 'INTERNAL_ERROR', message: 'Internal Server Error' } })
      } else {
        res.end()
      }
    })
  })
}
