import fs from 'node:fs/promises'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { DEFAULT_CONFIG, MCP_PROTOCOL_VERSION, SERVER_NAME, SERVER_VERSION } from '../config.ts'
import type { ServerConfig } from '../config.ts'
import type { AppServices } from './app.ts'
import { closeAppServices, createAppServices } from './app.ts'
import { createHttpServer } from './http.ts'

const PROTOCOL = MCP_PROTOCOL_VERSION
const TOKEN = 'test-token'
const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf])

const STYLE_FORMAT =
  'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding'
const EVENT_FORMAT =
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
const STYLE_LINE =
  'Style: Default,Liberation Sans,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2,0,2,20,20,20,1'

function sampleAss(title: string, events: string[]): string {
  return [
    '[Script Info]',
    `Title: ${title}`,
    'ScriptType: v4.00+',
    '',
    '[V4+ Styles]',
    STYLE_FORMAT,
    STYLE_LINE,
    '',
    '[Events]',
    EVENT_FORMAT,
    ...events,
  ].join('\n')
}

const SAMPLE_ASS = sampleAss('Main Sample', [
  'Dialogue: 0,0:00:00.00,0:00:02.00,Default,Alice,0,0,0,,Hello {\\b1}World{\\b0}',
  'Comment: 0,0:00:03.00,0:00:04.00,Default,Bob,0,0,0,,A comment',
])
const NESTED_ASS = sampleAss('Nested', [
  'Dialogue: 0,0:00:00.00,0:00:01.00,Default,Carol,0,0,0,,Nested hello',
])
const SAMPLE_SRT = [
  '1',
  '00:00:00,000 --> 00:00:02,000',
  'Hello <i>SRT</i>',
  '',
  '2',
  '00:00:03,000 --> 00:00:04,000',
  'Second cue',
].join('\n')

interface TestServer {
  services: AppServices
  server: Server
  baseUrl: string
}

async function startServer(
  root: string,
  overrides: Partial<ServerConfig> = {},
): Promise<TestServer> {
  const config: ServerConfig = { ...DEFAULT_CONFIG, root, token: TOKEN, ...overrides }
  const services = await createAppServices(config)
  const server = createHttpServer(services)
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve())
  })
  const address = server.address() as AddressInfo
  return { services, server, baseUrl: `http://127.0.0.1:${address.port}` }
}

async function stopServer(instance: TestServer): Promise<void> {
  instance.server.closeAllConnections()
  await new Promise<void>((resolve) => instance.server.close(() => resolve()))
  await closeAppServices(instance.services)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

interface HttpResult {
  status: number
  headers: Headers
  text: string
  json: Record<string, unknown> | null
}

async function httpRequest(
  baseUrl: string,
  pathName: string,
  init: RequestInit = {},
): Promise<HttpResult> {
  const response = await fetch(`${baseUrl}${pathName}`, init)
  const text = await response.text()
  let json: Record<string, unknown> | null = null
  if (text.length > 0) {
    try {
      const parsed: unknown = JSON.parse(text)
      if (isRecord(parsed)) json = parsed
    } catch {
      json = null
    }
  }
  return { status: response.status, headers: response.headers, text, json }
}

function getJson(result: HttpResult): Record<string, unknown> {
  if (!result.json)
    throw new Error(`expected JSON body, got status ${result.status}: ${result.text}`)
  return result.json
}

function getRpcResult(result: HttpResult): Record<string, unknown> {
  const json = getJson(result)
  const value = json.result
  if (!isRecord(value)) throw new Error(`expected result object: ${result.text}`)
  return value
}

interface RpcErrorShape {
  code: number
  message: string
  data?: Record<string, unknown>
}

function getRpcError(result: HttpResult): RpcErrorShape {
  const json = getJson(result)
  const value = json.error
  if (!isRecord(value) || typeof value.code !== 'number' || typeof value.message !== 'string') {
    throw new Error(`expected error object: ${result.text}`)
  }
  return {
    code: value.code,
    message: value.message,
    data: isRecord(value.data) ? value.data : undefined,
  }
}

function toolStructured<T = Record<string, unknown>>(result: Record<string, unknown>): T {
  return result.structuredContent as T
}

interface ToolErrorPayload {
  code: string
  message: string
  details: Record<string, unknown>
}

function parseToolError(result: Record<string, unknown>): ToolErrorPayload {
  const content = result.content
  if (!Array.isArray(content) || content.length !== 1)
    throw new Error('expected a single content block')
  const block: unknown = content[0]
  if (!isRecord(block) || block.type !== 'text' || typeof block.text !== 'string') {
    throw new Error('expected a text content block')
  }
  const parsed: unknown = JSON.parse(block.text)
  if (!isRecord(parsed) || typeof parsed.code !== 'string' || typeof parsed.message !== 'string') {
    throw new Error('malformed tool error payload')
  }
  if (!isRecord(parsed.details)) throw new Error('malformed tool error details')
  return { code: parsed.code, message: parsed.message, details: parsed.details }
}

function expectServerInfo(result: Record<string, unknown>): void {
  const meta = result._meta
  expect(isRecord(meta)).toBe(true)
  if (isRecord(meta)) {
    expect(meta['io.modelcontextprotocol/serverInfo']).toEqual({
      name: SERVER_NAME,
      version: SERVER_VERSION,
    })
  }
}

function defaultEnvelope(): Record<string, unknown> {
  return {
    'io.modelcontextprotocol/protocolVersion': PROTOCOL,
    'io.modelcontextprotocol/clientCapabilities': {},
  }
}

interface RequestOptions {
  id?: string | number | null
  omitId?: boolean
  meta?: Record<string, unknown> | null
  headers?: Record<string, string | undefined>
  auth?: boolean
}

async function rpcRequest(
  instance: TestServer,
  method: string,
  params?: Record<string, unknown>,
  options: RequestOptions = {},
): Promise<HttpResult> {
  const body: Record<string, unknown> = { jsonrpc: '2.0', method }
  if (params !== undefined) {
    const finalParams: Record<string, unknown> = { ...params }
    if (options.meta === undefined) finalParams._meta = defaultEnvelope()
    else if (options.meta !== null) finalParams._meta = options.meta
    else delete finalParams._meta
    body.params = finalParams
  }
  if (!options.omitId) body.id = options.id === undefined ? 1 : options.id

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    'MCP-Protocol-Version': PROTOCOL,
    'Mcp-Method': method,
  }
  if (method === 'tools/call' && isRecord(params) && typeof params.name === 'string') {
    headers['Mcp-Name'] = params.name
  }
  if (options.auth !== false) headers.Authorization = `Bearer ${TOKEN}`
  for (const [key, value] of Object.entries(options.headers ?? {})) {
    if (value === undefined) delete headers[key]
    else headers[key] = value
  }
  return httpRequest(instance.baseUrl, '/mcp', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

async function callTool(
  instance: TestServer,
  name: string,
  args: Record<string, unknown> = {},
  options: RequestOptions = {},
): Promise<HttpResult> {
  return rpcRequest(instance, 'tools/call', { name, arguments: args }, options)
}

async function postRaw(
  instance: TestServer,
  raw: string,
  headers: Record<string, string> = {},
): Promise<HttpResult> {
  return httpRequest(instance.baseUrl, '/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: `Bearer ${TOKEN}`,
      ...headers,
    },
    body: raw,
  })
}

let root = ''
let main: TestServer
let noRender: TestServer
let noScript: TestServer
let readOnly: TestServer

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'subedit-mcp-test-'))
  await fs.writeFile(
    path.join(root, 'sample.ass'),
    Buffer.concat([UTF8_BOM, Buffer.from(SAMPLE_ASS, 'utf8')]),
  )
  await fs.writeFile(
    path.join(root, 'sample.srt'),
    Buffer.concat([UTF8_BOM, Buffer.from(SAMPLE_SRT, 'utf8')]),
  )
  await fs.mkdir(path.join(root, 'sub'), { recursive: true })
  await fs.writeFile(
    path.join(root, 'sub', 'nested.ass'),
    Buffer.concat([UTF8_BOM, Buffer.from(NESTED_ASS, 'utf8')]),
  )
  await fs.mkdir(path.join(root, 'broken'), { recursive: true })
  await fs.writeFile(path.join(root, 'broken', 'broken.ass'), Buffer.from([0x80, 0x81]))
  main = await startServer(root)
  noRender = await startServer(root, { renderEnabled: false })
  noScript = await startServer(root, { scriptEnabled: false })
  readOnly = await startServer(root, { readOnly: true })
})

afterAll(async () => {
  await Promise.all([
    stopServer(main),
    stopServer(noRender),
    stopServer(noScript),
    stopServer(readOnly),
  ])
  await fs.rm(root, { recursive: true, force: true })
})

describe('HTTP endpoints', () => {
  it('serves healthz without auth and rejects unknown routes and methods', async () => {
    const health = await httpRequest(main.baseUrl, '/healthz')
    expect(health.status).toBe(200)
    expect(health.json).toEqual({ status: 'ok', name: SERVER_NAME, version: SERVER_VERSION })

    const missing = await httpRequest(main.baseUrl, '/does-not-exist')
    expect(missing.status).toBe(404)

    const getMcp = await httpRequest(main.baseUrl, '/mcp', {
      headers: { Authorization: `Bearer ${TOKEN}` },
    })
    expect(getMcp.status).toBe(405)
    expect(getMcp.headers.get('allow')).toBe('POST')

    const postHelp = await httpRequest(main.baseUrl, '/help', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
    })
    expect(postHelp.status).toBe(405)
    expect(postHelp.headers.get('allow')).toBe('GET')
  })

  it('requires bearer auth for /mcp and /help', async () => {
    const body = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'server/discover',
      params: { _meta: defaultEnvelope() },
    })
    const baseHeaders = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'MCP-Protocol-Version': PROTOCOL,
      'Mcp-Method': 'server/discover',
    }
    const unauth = await httpRequest(main.baseUrl, '/mcp', {
      method: 'POST',
      headers: baseHeaders,
      body,
    })
    expect(unauth.status).toBe(401)
    expect(unauth.headers.get('www-authenticate')).toBe('Bearer')
    expect(getJson(unauth).code).toBe('UNAUTHORIZED')

    const wrongToken = await httpRequest(main.baseUrl, '/mcp', {
      method: 'POST',
      headers: { ...baseHeaders, Authorization: 'Bearer wrong-token' },
      body,
    })
    expect(wrongToken.status).toBe(401)

    const helpUnauth = await httpRequest(main.baseUrl, '/help')
    expect(helpUnauth.status).toBe(401)
    expect(helpUnauth.headers.get('www-authenticate')).toBe('Bearer')
  })

  it('serves /help as JSON or Markdown with locale negotiation', async () => {
    const auth = { Authorization: `Bearer ${TOKEN}` }
    const overview = await httpRequest(main.baseUrl, '/help', { headers: auth })
    expect(overview.status).toBe(200)
    expect(overview.headers.get('content-type')).toContain('application/json')
    expect(overview.headers.get('content-language')).toBe('en')
    const payload = getJson(overview)
    expect(payload.topic).toBe('overview')
    expect(payload.lang).toBe('en')
    expect(typeof payload.content).toBe('string')
    expect((payload.content as string).length).toBeGreaterThan(50)

    const zh = await httpRequest(main.baseUrl, '/help?topic=tool%3Aquery_events&lang=zh-Hans-CN', {
      headers: auth,
    })
    expect(zh.status).toBe(200)
    expect(zh.headers.get('content-language')).toBe('zh-Hans-CN')
    expect(getJson(zh).topic).toBe('tool:query_events')
    expect(getJson(zh).lang).toBe('zh-Hans-CN')

    const markdown = await httpRequest(main.baseUrl, '/help?topic=query', {
      headers: { ...auth, Accept: 'text/markdown' },
    })
    expect(markdown.status).toBe(200)
    expect(markdown.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
    expect(markdown.headers.get('content-language')).toBe('en')
    expect(markdown.text.startsWith('# ')).toBe(true)

    const tools = await httpRequest(main.baseUrl, '/help?topic=tools', {
      headers: { ...auth, Accept: 'text/markdown' },
    })
    expect(tools.text).toMatch(/tool:query_events — .+/)

    const acceptLang = await httpRequest(main.baseUrl, '/help?topic=query', {
      headers: { ...auth, 'Accept-Language': 'ja' },
    })
    expect(acceptLang.headers.get('content-language')).toBe('ja')
    expect(getJson(acceptLang).lang).toBe('ja')

    const fallback = await httpRequest(main.baseUrl, '/help?topic=query&lang=xx-YY', {
      headers: { ...auth, 'Accept-Language': 'ja' },
    })
    expect(fallback.headers.get('content-language')).toBe('en')
    expect(getJson(fallback).lang).toBe('en')

    const unknownTopic = await httpRequest(
      main.baseUrl,
      '/help?topic=missing-topic&lang=zh-Hans-CN',
      {
        headers: auth,
      },
    )
    expect(unknownTopic.status).toBe(404)
    expect(unknownTopic.headers.get('content-language')).toBe('zh-Hans-CN')
    const unknownPayload = getJson(unknownTopic)
    expect(unknownPayload.code).toBe('TOPIC_NOT_FOUND')
    expect(isRecord(unknownPayload.details)).toBe(true)
    if (isRecord(unknownPayload.details)) {
      expect(isRecord(unknownPayload.details.help)).toBe(true)
    }

    const badSection = await httpRequest(main.baseUrl, '/help?topic=query&section=bogus', {
      headers: auth,
    })
    expect(badSection.status).toBe(400)
    expect(getJson(badSection)).toMatchObject({
      code: 'INVALID_ARGUMENT',
      details: { help: { tool: 'help', arguments: { topic: 'tool:help' } } },
    })
  })

  it('serves signed render artifacts without auth and rejects invalid signatures', async () => {
    const ticket = await main.services.artifacts.store(
      Buffer.from([1, 2, 3, 4]),
      'image/png',
      2,
      2,
      15,
    )
    const ok = await fetch(`${main.baseUrl}${ticket.urlPath}`)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('content-type')).toBe('image/png')
    expect(ok.headers.get('content-length')).toBe('4')
    expect(ok.headers.get('content-disposition')).toBe('inline')
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(Buffer.from(await ok.arrayBuffer())).toEqual(Buffer.from([1, 2, 3, 4]))

    const badSig = await fetch(
      `${main.baseUrl}/renders/${ticket.id}?expires=${ticket.expires}&sig=deadbeef`,
    )
    expect(badSig.status).toBe(404)
    expect(badSig.headers.get('content-type')).toBe('text/plain; charset=utf-8')

    const missingParams = await fetch(`${main.baseUrl}/renders/${ticket.id}`)
    expect(missingParams.status).toBe(404)

    const traversal = await fetch(`${main.baseUrl}/renders/..%2Fsecret`)
    expect(traversal.status).toBe(404)

    const post = await fetch(`${main.baseUrl}/renders/${ticket.id}`, { method: 'POST' })
    expect(post.status).toBe(405)
  })
})

describe('MCP protocol', () => {
  it('responds to server/discover with capabilities, instructions and localization', async () => {
    const en = await rpcRequest(main, 'server/discover', {}, { id: 'discover-1' })
    expect(en.status).toBe(200)
    expect(en.headers.get('content-type')).toContain('application/json')
    expect(en.headers.get('content-language')).toBe('en')
    const json = getJson(en)
    expect(json.jsonrpc).toBe('2.0')
    expect(json.id).toBe('discover-1')
    const result = getRpcResult(en)
    expect(result.resultType).toBe('complete')
    expect(result.supportedVersions).toEqual([PROTOCOL])
    expect(result.capabilities).toEqual({ tools: {} })
    expect(typeof result.instructions).toBe('string')
    expect((result.instructions as string).toLowerCase()).toContain('help')
    expect(result.ttlMs).toBe(3600000)
    expect(result.cacheScope).toBe('private')
    expectServerInfo(result)

    const zh = await rpcRequest(
      main,
      'server/discover',
      {},
      {
        headers: { 'Accept-Language': 'zh-CN,en;q=0.5' },
      },
    )
    expect(zh.status).toBe(200)
    expect(zh.headers.get('content-language')).toBe('zh-Hans-CN')
    const zhResult = getRpcResult(zh)
    expect(zhResult.instructions).not.toBe(result.instructions)
  })

  it('lists tools in fixed order with annotations, schemas and descriptions', async () => {
    const response = await rpcRequest(main, 'tools/list', {})
    expect(response.status).toBe(200)
    const result = getRpcResult(response)
    expect(result.resultType).toBe('complete')
    expect(result.ttlMs).toBe(3600000)
    expect(result.cacheScope).toBe('private')
    expectServerInfo(result)
    const tools = result.tools as Array<Record<string, unknown>>
    expect(tools.map((tool) => tool.name)).toEqual([
      'help',
      'list_subtitles',
      'read_subtitle',
      'query_events',
      'render_preview',
      'write_subtitle',
      'run_script',
    ])
    for (const tool of tools) {
      expect(typeof tool.title).toBe('string')
      expect(typeof tool.description).toBe('string')
      expect((tool.description as string).trim()).not.toBe('')
      const inputSchema = tool.inputSchema as Record<string, unknown>
      expect(inputSchema.type).toBe('object')
      const properties = inputSchema.properties
      expect(isRecord(properties)).toBe(true)
      if (isRecord(properties)) {
        expect(isRecord(properties.lang)).toBe(true)
      }
      expect((tool.outputSchema as Record<string, unknown>).type).toBe('object')
      expect(Array.isArray(tool.annotations)).toBe(false)
    }
    const byName = new Map(tools.map((tool) => [tool.name as string, tool]))
    expect(byName.get('help')?.description).toContain('tool:')
    const queryTool = byName.get('query_events')
    const readTool = byName.get('read_subtitle')
    if (!queryTool || !readTool) throw new Error('missing expected tools')
    const queryProperties = (queryTool.inputSchema as Record<string, unknown>).properties as Record<
      string,
      Record<string, unknown>
    >
    expect(queryProperties.select?.minItems).toBe(1)
    const readOutputProperties = (readTool.outputSchema as Record<string, unknown>)
      .properties as Record<string, Record<string, unknown>>
    const documentProperties = (readOutputProperties.document?.properties ?? {}) as Record<
      string,
      Record<string, unknown>
    >
    const eventItems = documentProperties.events?.items as Record<string, unknown>
    expect(eventItems.required).toEqual(expect.arrayContaining(['id', 'sourceLine', 'text']))
    const styleItems = documentProperties.styles?.items as Record<string, unknown>
    expect(styleItems.required).toEqual(
      expect.arrayContaining(['name', 'fontName', 'alignment', 'encoding']),
    )
    expect(byName.get('help')?.annotations).toEqual({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    })
    expect(byName.get('query_events')?.annotations).toEqual({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    })
    expect(byName.get('write_subtitle')?.annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    })
    expect(byName.get('run_script')?.annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false,
    })
  })

  it('handles notifications, unknown methods and malformed requests', async () => {
    const notification = await rpcRequest(
      main,
      'notifications/progress',
      { progressToken: 'p' },
      { omitId: true },
    )
    expect(notification.status).toBe(202)
    expect(notification.text).toBe('')
    expect(notification.headers.get('content-type')).toBeNull()

    const unknown = await rpcRequest(main, 'tools/unknown', {})
    expect(unknown.status).toBe(404)
    const unknownError = getRpcError(unknown)
    expect(unknownError.code).toBe(-32601)
    expect(unknownError.data).toEqual({ method: 'tools/unknown' })

    const parseError = await postRaw(main, '{not json')
    expect(parseError.status).toBe(400)
    expect(getRpcError(parseError).code).toBe(-32700)

    const nonObject = await postRaw(main, JSON.stringify([1, 2]))
    expect(nonObject.status).toBe(400)
    expect(getRpcError(nonObject).code).toBe(-32600)

    const noContentType = await httpRequest(main.baseUrl, '/mcp', {
      method: 'POST',
      headers: {
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${TOKEN}`,
      },
      body: '{}',
    })
    expect(noContentType.status).toBe(400)
    expect(getRpcError(noContentType).code).toBe(-32600)

    const noAccept = await httpRequest(main.baseUrl, '/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${TOKEN}`,
      },
      body: '{}',
    })
    expect(noAccept.status).toBe(400)
    expect(getRpcError(noAccept).code).toBe(-32600)
  })

  it('enforces header and envelope consistency', async () => {
    const versionMissing = await rpcRequest(
      main,
      'tools/list',
      {},
      {
        headers: { 'MCP-Protocol-Version': undefined },
      },
    )
    expect(versionMissing.status).toBe(400)
    const versionMissingError = getRpcError(versionMissing)
    expect(versionMissingError.code).toBe(-32020)
    expect(versionMissingError.data?.reason).toBe('version-header-missing')

    const badVersion = await rpcRequest(
      main,
      'tools/list',
      {},
      {
        headers: { 'MCP-Protocol-Version': '2020-01-01' },
      },
    )
    expect(badVersion.status).toBe(400)
    const badVersionError = getRpcError(badVersion)
    expect(badVersionError.code).toBe(-32022)
    expect(badVersionError.data?.supportedVersions).toEqual([PROTOCOL])

    const methodMissing = await rpcRequest(
      main,
      'tools/list',
      {},
      {
        headers: { 'Mcp-Method': undefined },
      },
    )
    expect(methodMissing.status).toBe(400)
    expect(getRpcError(methodMissing).code).toBe(-32020)

    const methodMismatch = await rpcRequest(
      main,
      'tools/list',
      {},
      {
        headers: { 'Mcp-Method': 'server/discover' },
      },
    )
    expect(methodMismatch.status).toBe(400)
    const methodMismatchError = getRpcError(methodMismatch)
    expect(methodMismatchError.code).toBe(-32020)
    expect(isRecord(methodMismatchError.data?.mismatch)).toBe(true)
    expect(methodMismatchError.data?.reason).toBe('method-header-mismatch')

    const noMeta = await rpcRequest(main, 'tools/list', {}, { meta: null })
    expect(noMeta.status).toBe(400)
    const noMetaError = getRpcError(noMeta)
    expect(noMetaError.code).toBe(-32602)
    const noMetaEnvelope = noMetaError.data?.envelope
    expect(isRecord(noMetaEnvelope)).toBe(true)
    if (isRecord(noMetaEnvelope)) {
      expect(noMetaEnvelope.missing).toEqual(['_meta'])
    }

    const partialMeta = await rpcRequest(
      main,
      'tools/list',
      {},
      {
        meta: { 'io.modelcontextprotocol/protocolVersion': PROTOCOL },
      },
    )
    expect(partialMeta.status).toBe(400)
    expect(getRpcError(partialMeta).code).toBe(-32602)

    const badMetaType = await rpcRequest(
      main,
      'tools/list',
      {},
      {
        meta: {
          'io.modelcontextprotocol/protocolVersion': 20260728,
          'io.modelcontextprotocol/clientCapabilities': {},
        },
      },
    )
    expect(badMetaType.status).toBe(400)
    expect(getRpcError(badMetaType).code).toBe(-32602)

    const badCapabilities = await rpcRequest(
      main,
      'tools/list',
      {},
      {
        meta: {
          'io.modelcontextprotocol/protocolVersion': PROTOCOL,
          'io.modelcontextprotocol/clientCapabilities': 'none',
        },
      },
    )
    expect(badCapabilities.status).toBe(400)
    expect(getRpcError(badCapabilities).code).toBe(-32602)

    const versionMismatch = await rpcRequest(
      main,
      'tools/list',
      {},
      {
        meta: {
          'io.modelcontextprotocol/protocolVersion': '2099-01-01',
          'io.modelcontextprotocol/clientCapabilities': {},
        },
      },
    )
    expect(versionMismatch.status).toBe(400)
    const versionMismatchError = getRpcError(versionMismatch)
    expect(versionMismatchError.code).toBe(-32020)
    expect(versionMismatchError.data?.reason).toBe('header-body-version-mismatch')
  })

  it('validates Mcp-Name including the base64 sentinel encoding', async () => {
    const missingName = await rpcRequest(
      main,
      'tools/call',
      { name: 'help', arguments: {} },
      {
        headers: { 'Mcp-Name': undefined },
      },
    )
    expect(missingName.status).toBe(400)
    expect(getRpcError(missingName).code).toBe(-32020)

    const wrongName = await rpcRequest(
      main,
      'tools/call',
      { name: 'help', arguments: {} },
      {
        headers: { 'Mcp-Name': 'list_subtitles' },
      },
    )
    expect(wrongName.status).toBe(400)
    const wrongError = getRpcError(wrongName)
    expect(wrongError.code).toBe(-32020)
    expect(wrongError.data?.reason).toBe('name-header-mismatch')

    const encoded = `=?base64?${Buffer.from('help', 'utf8').toString('base64')}?=`
    const sentinel = await rpcRequest(
      main,
      'tools/call',
      { name: 'help', arguments: { topic: 'overview' } },
      {
        headers: { 'Mcp-Name': encoded },
      },
    )
    expect(sentinel.status).toBe(200)
    expect(getRpcResult(sentinel).isError).toBeUndefined()

    const badSentinel = await rpcRequest(
      main,
      'tools/call',
      { name: 'help', arguments: {} },
      {
        headers: { 'Mcp-Name': '=?base64?***?=' },
      },
    )
    expect(badSentinel.status).toBe(400)
    expect(getRpcError(badSentinel).code).toBe(-32020)

    const unknownTool = await rpcRequest(main, 'tools/call', { name: 'nope', arguments: {} })
    expect(unknownTool.status).toBe(200)
    expect(getRpcError(unknownTool).code).toBe(-32602)

    const missingNameParam = await rpcRequest(main, 'tools/call', { arguments: {} })
    expect(missingNameParam.status).toBe(200)
    expect(getRpcError(missingNameParam).code).toBe(-32602)
  })
})

describe('MCP tools/call', () => {
  it('returns short navigation by default and a full index on explicit request', async () => {
    const result = getRpcResult(await rpcRequest(main, 'tools/call', { name: 'help' }))
    const guide = toolStructured(result)
    expect(guide.topic).toBe('overview')
    expect(guide.topics).toBeUndefined()
    expect(guide.content).toContain('tool:')
    expect(JSON.stringify(guide).length).toBeLessThan(1500)
    expect(result.content).toEqual([{ type: 'text', text: JSON.stringify(guide) }])
    const index = getRpcResult(await callTool(main, 'help', { topic: 'overview' }))
    expect(toolStructured(index).topics).toContainEqual(
      expect.objectContaining({ id: 'tool:help' }),
    )
  })

  it.each([null, [], 0, 'wrong'])(
    'rejects malformed tools/call arguments %j before execution',
    async (args) => {
      const badArgs = await rpcRequest(main, 'tools/call', { name: 'help', arguments: args })
      expect(getRpcError(badArgs).code).toBe(-32602)
      expect(getJson(badArgs)).not.toHaveProperty('result')
    },
  )

  it('returns tool errors for invalid help parameters inside valid requests', async () => {
    for (const args of [{ section: 'bogus' }, { topic: 42 }]) {
      const result = getRpcResult(await callTool(main, 'help', args))
      expect(result.isError).toBe(true)
      expect(parseToolError(result)).toMatchObject({
        code: 'INVALID_ARGUMENT',
        details: { help: { tool: 'help', arguments: { topic: 'tool:help' } } },
      })
    }
  })

  it('returns localized help content with topic and section', async () => {
    const response = await callTool(main, 'help', {
      topic: 'tool:query_events',
      section: 'input',
      lang: 'zh-Hans-CN',
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-language')).toBe('zh-Hans-CN')
    const result = getRpcResult(response)
    expect(result.resultType).toBe('complete')
    expectServerInfo(result)
    const structured = toolStructured<Record<string, unknown>>(result)
    expect(structured.topic).toBe('tool:query_events')
    expect(structured.lang).toBe('zh-Hans-CN')
    expect(typeof structured.content).toBe('string')
    expect((structured.content as string).length).toBeGreaterThan(20)
    expect(result.content).toEqual([{ type: 'text', text: JSON.stringify(structured) }])
  })

  it('lists, reads and queries subtitle files with structured results', async () => {
    const listed = toolStructured<{ files: Array<Record<string, unknown>>; truncated: boolean }>(
      getRpcResult(await callTool(main, 'list_subtitles', {})),
    )
    expect(listed.truncated).toBe(false)
    expect(listed.files.map((file) => file.path)).toEqual([
      'broken/broken.ass',
      'sample.ass',
      'sample.srt',
      'sub/nested.ass',
    ])
    for (const file of listed.files) {
      const filePath = file.path as string
      expect(file.format).toBe(filePath.endsWith('.srt') ? 'srt' : 'ass')
      expect(typeof file.sizeBytes).toBe('number')
      expect(typeof file.modifiedAt).toBe('string')
    }

    const read = toolStructured<{ document: Record<string, unknown> }>(
      getRpcResult(await callTool(main, 'read_subtitle', { path: 'sample.ass' })),
    )
    const source = read.document.source as Record<string, unknown>
    expect(source.path).toBe('sample.ass')
    expect(source.encoding).toBe('utf-8')
    expect(source.hasBom).toBe(true)
    expect(source.revision).toMatch(/^sha256:[0-9a-f]{64}$/)
    expect(read.document.warnings).toEqual([])
    expect((read.document.events as unknown[]).length).toBe(2)

    const query = toolStructured<{
      rows: Array<Record<string, unknown>>
      returned: number
      total?: number
      filesScanned: number
      truncated: boolean
    }>(
      getRpcResult(
        await callTool(main, 'query_events', {
          path: 'sample.ass',
          select: ['id', 'startMs', 'plainText'],
          where: { field: 'plainText', op: 'contains', value: 'hello', caseSensitive: false },
          includeTotal: true,
        }),
      ),
    )
    expect(query.returned).toBe(1)
    expect(query.total).toBe(1)
    expect(query.filesScanned).toBe(1)
    expect(query.truncated).toBe(false)
    expect(query.rows).toEqual([
      { path: 'sample.ass', id: 'ev:0', startMs: 0, plainText: 'Hello World' },
    ])

    const directoryQuery = toolStructured<{
      rows: Array<Record<string, unknown>>
      filesScanned: number
    }>(
      getRpcResult(
        await callTool(main, 'query_events', {
          directory: '.',
          recursive: false,
          select: ['id'],
        }),
      ),
    )
    expect(directoryQuery.filesScanned).toBe(2)
    expect(directoryQuery.rows.map((row) => row.path)).toEqual([
      'sample.ass',
      'sample.ass',
      'sample.srt',
      'sample.srt',
    ])
  })

  it('supports SRT documents over MCP with continuous renumbering', async () => {
    const read = toolStructured<{ document: Record<string, unknown> }>(
      getRpcResult(await callTool(main, 'read_subtitle', { path: 'sample.srt' })),
    )
    const doc = read.document
    const source = doc.source as Record<string, unknown>
    expect(source.path).toBe('sample.srt')
    expect(source.format).toBe('srt')
    expect(source.revision).toMatch(/^sha256:[0-9a-f]{64}$/)
    expect(doc.formats).toBeNull()
    expect(doc.scriptInfo).toEqual([])
    expect(doc.styles).toEqual([])
    expect(doc.attachments).toEqual([])
    expect(doc.unknownSections).toEqual([])
    expect(doc.warnings).toEqual([])
    const events = doc.events as Array<Record<string, unknown>>
    expect(events).toHaveLength(2)
    expect(events[0]).toMatchObject({
      id: 'ev:0',
      type: 'dialogue',
      layer: 0,
      startMs: 0,
      endMs: 2000,
      style: '',
      name: '',
      marginL: 0,
      marginR: 0,
      marginV: 0,
      effect: '',
      text: 'Hello <i>SRT</i>',
      sourceLine: 1,
    })
    expect(events[1]).toMatchObject({
      id: 'ev:1',
      startMs: 3000,
      endMs: 4000,
      text: 'Second cue',
      sourceLine: 5,
    })

    const queried = toolStructured<{ rows: Array<Record<string, unknown>> }>(
      getRpcResult(
        await callTool(main, 'query_events', {
          path: 'sample.srt',
          select: ['id', 'plainText', 'style', 'layer'],
          where: { field: 'plainText', op: 'contains', value: 'SRT' },
        }),
      ),
    )
    expect(queried.rows).toEqual([
      { path: 'sample.srt', id: 'ev:0', plainText: 'Hello SRT', style: '', layer: 0 },
    ])

    const write = toolStructured<{
      path: string
      revision: string
      created: boolean
      noop: boolean
      diff: Record<string, number>
      warnings: unknown[]
    }>(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'sample.srt',
          expectedRevision: source.revision,
          document: {
            schemaVersion: 1,
            scriptInfo: doc.scriptInfo,
            styles: doc.styles,
            events: [
              events[0],
              {
                type: 'dialogue',
                layer: 0,
                startMs: 2000,
                endMs: 2500,
                style: '',
                name: '',
                marginL: 0,
                marginR: 0,
                marginV: 0,
                effect: '',
                text: 'Inserted\nLine',
              },
              events[1],
            ],
          },
        }),
      ),
    )
    expect(write).toMatchObject({ path: 'sample.srt', created: false, noop: false, warnings: [] })
    expect(write.diff).toMatchObject({
      eventsAdded: 1,
      eventsModified: 0,
      eventsRemoved: 0,
      linesAdded: 5,
      linesRemoved: 1,
    })
    const bytes = await fs.readFile(path.join(root, 'sample.srt'))
    expect(bytes.subarray(0, 3)).toEqual(UTF8_BOM)
    expect(bytes.subarray(3).toString('utf8')).toBe(
      [
        '1',
        '00:00:00,000 --> 00:00:02,000',
        'Hello <i>SRT</i>',
        '',
        '2',
        '00:00:02,000 --> 00:00:02,500',
        'Inserted',
        'Line',
        '',
        '3',
        '00:00:03,000 --> 00:00:04,000',
        'Second cue',
      ].join('\n'),
    )

    const created = toolStructured<{
      created: boolean
      revision: string
      diff: Record<string, number>
      warnings: unknown[]
    }>(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'created.srt',
          create: true,
          document: {
            schemaVersion: 1,
            scriptInfo: [],
            styles: [],
            events: [
              {
                type: 'dialogue',
                layer: 0,
                startMs: 0,
                endMs: 1000,
                style: '',
                name: '',
                marginL: 0,
                marginR: 0,
                marginV: 0,
                effect: '',
                text: 'One\nTwo',
              },
            ],
          },
        }),
      ),
    )
    expect(created.created).toBe(true)
    expect(created.warnings).toEqual([])
    expect(created.diff).toMatchObject({ eventsAdded: 1, linesAdded: 4 })
    const createdBytes = await fs.readFile(path.join(root, 'created.srt'))
    expect(createdBytes.subarray(0, 3)).toEqual(UTF8_BOM)
    expect(createdBytes.subarray(3).toString('utf8')).toBe(
      ['1', '00:00:00,000 --> 00:00:01,000', 'One', 'Two'].join('\n'),
    )

    const invalid = parseToolError(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'invalid.srt',
          create: true,
          document: {
            schemaVersion: 1,
            scriptInfo: [],
            styles: [],
            events: [{ type: 'comment', startMs: 0, endMs: 1, text: 'x' }],
          },
        }),
      ),
    )
    expect(invalid.code).toBe('INVALID_DOCUMENT')
    expect(invalid.details.field).toBe('events[0].type')
    expect(invalid.details.help).toEqual({
      tool: 'help',
      arguments: { topic: 'tool:write_subtitle' },
    })
  })

  it('localizes encoding errors and keeps raw warnings in details', async () => {
    const enResponse = await callTool(main, 'read_subtitle', { path: 'broken/broken.ass' })
    expect(enResponse.status).toBe(200)
    const enError = parseToolError(getRpcResult(enResponse))
    expect(enError.code).toBe('UNSUPPORTED_ENCODING')

    const response = await callTool(main, 'read_subtitle', {
      path: 'broken/broken.ass',
      lang: 'zh-Hans-CN',
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-language')).toBe('zh-Hans-CN')
    const result = getRpcResult(response)
    expect(result.isError).toBe(true)
    expect(result.structuredContent).toBeUndefined()
    expectServerInfo(result)
    const error = parseToolError(result)
    expect(error.code).toBe('UNSUPPORTED_ENCODING')
    expect(error.message).not.toBe(enError.message)
    const warnings = error.details.warnings
    expect(Array.isArray(warnings)).toBe(true)
    if (Array.isArray(warnings)) {
      const first = warnings[0] as Record<string, unknown>
      expect(first.code).toBe('ENCODING_NO_BOM')
      expect(typeof first.message).toBe('string')
    }
    expect(error.details.help).toEqual({
      tool: 'help',
      arguments: { topic: 'encoding', lang: 'zh-Hans-CN' },
    })
  })

  it('runs sandboxed scripts through the run_script tool', async () => {
    const response = await callTool(main, 'run_script', {
      code: `async (ctx, args) => {
        const read = await ctx.readSubtitle({ path: args.path })
        return { events: read.document.events.length, title: read.document.scriptInfo[0] }
      }`,
      args: { path: 'sub/nested.ass' },
    })
    expect(response.status).toBe(200)
    const result = getRpcResult(response)
    expect(result.resultType).toBe('complete')
    expect(result.isError).toBeUndefined()
    const structured = toolStructured<{
      result: Record<string, unknown>
      hostCalls: number
      elapsedMs: number
    }>(result)
    expect(structured.result).toEqual({ events: 1, title: 'Title: Nested' })
    expect(structured.hostCalls).toBe(1)
    expect(typeof structured.elapsedMs).toBe('number')
  })

  it('returns render validation errors in the documented error shape', async () => {
    const response = await callTool(main, 'render_preview', {
      path: 'sample.ass',
      timestampMs: -5,
      viewport: { width: 320, height: 180 },
    })
    const result = getRpcResult(response)
    expect(result.isError).toBe(true)
    expect(result.structuredContent).toBeUndefined()
    const error = parseToolError(result)
    expect(error.code).toBe('TIMESTAMP_OUT_OF_RANGE')
    expect(error.details.timestampMs).toBe(-5)
    expect(error.details.help).toEqual({ tool: 'help', arguments: { topic: 'render' } })

    const smallViewport = parseToolError(
      getRpcResult(
        await callTool(main, 'render_preview', {
          path: 'sample.ass',
          timestampMs: 0,
          viewport: { width: 32, height: 32 },
        }),
      ),
    )
    expect(smallViewport.code).toBe('INVALID_ARGUMENT')
    expect(smallViewport.details.field).toBe('viewport')
  })

  it('returns structured tool errors with help references and localized messages', async () => {
    const en = getRpcResult(await callTool(main, 'read_subtitle', { path: 'missing.ass' }))
    expect(en.resultType).toBe('complete')
    expect(en.isError).toBe(true)
    expect(en.structuredContent).toBeUndefined()
    expectServerInfo(en)
    const content = en.content as Array<Record<string, unknown>>
    expect(content).toHaveLength(1)
    expect(content[0]?.type).toBe('text')
    const enError = parseToolError(en)
    expect(enError.code).toBe('NOT_FOUND')
    expect(enError.message.length).toBeGreaterThan(0)
    expect(enError.details.path).toBe('missing.ass')
    expect(enError.details.help).toEqual({
      tool: 'help',
      arguments: { topic: 'tool:read_subtitle' },
    })

    const zh = getRpcResult(
      await callTool(main, 'read_subtitle', { path: 'missing.ass', lang: 'zh-Hans-CN' }),
    )
    const zhError = parseToolError(zh)
    expect(zhError.message).not.toBe(enError.message)
    expect(zhError.details.path).toBe('missing.ass')
    expect(zhError.details.help).toEqual({
      tool: 'help',
      arguments: { topic: 'tool:read_subtitle', lang: 'zh-Hans-CN' },
    })
  })

  it('maps validation and query errors to documented help topics', async () => {
    const unknownArg = parseToolError(
      getRpcResult(await callTool(main, 'list_subtitles', { bogus: true })),
    )
    expect(unknownArg.code).toBe('INVALID_ARGUMENT')
    expect(unknownArg.details.field).toBe('bogus')
    expect(unknownArg.details.help).toEqual({
      tool: 'help',
      arguments: { topic: 'tool:list_subtitles' },
    })

    const tooComplex = parseToolError(
      getRpcResult(
        await callTool(main, 'query_events', {
          where: { field: 'plainText', op: 'matches', pattern: 'a'.repeat(201) },
        }),
      ),
    )
    expect(tooComplex.code).toBe('QUERY_TOO_COMPLEX')
    expect(tooComplex.details.help).toEqual({ tool: 'help', arguments: { topic: 'query' } })

    const sql = parseToolError(
      getRpcResult(await callTool(main, 'query_events', { where: 'SELECT * FROM events' })),
    )
    expect(sql.code).toBe('INVALID_ARGUMENT')
    expect(sql.details.help).toEqual({ tool: 'help', arguments: { topic: 'query' } })

    const scriptBad = parseToolError(getRpcResult(await callTool(main, 'run_script', { code: '' })))
    expect(scriptBad.code).toBe('INVALID_ARGUMENT')
    expect(scriptBad.details.help).toEqual({ tool: 'help', arguments: { topic: 'script' } })

    const badArgs = await rpcRequest(main, 'tools/call', {
      name: 'read_subtitle',
      arguments: [1, 2],
    })
    expect(badArgs.status).toBe(200)
    expect(getRpcError(badArgs).code).toBe(-32602)
  })

  it('negotiates response locale from tool lang, Accept-Language and --lang', async () => {
    const viaHeader = await callTool(
      main,
      'list_subtitles',
      { directory: 'sub' },
      {
        headers: { 'Accept-Language': 'zh-TW' },
      },
    )
    expect(viaHeader.headers.get('content-language')).toBe('zh-Hant-TW')

    const explicit = await callTool(
      main,
      'list_subtitles',
      { directory: 'sub', lang: 'ja' },
      {
        headers: { 'Accept-Language': 'zh-TW' },
      },
    )
    expect(explicit.headers.get('content-language')).toBe('ja')

    const fallback = await callTool(
      main,
      'list_subtitles',
      { directory: 'sub', lang: 'xx-YY' },
      {
        headers: { 'Accept-Language': 'ja' },
      },
    )
    expect(fallback.headers.get('content-language')).toBe('en')

    const badHeader = await callTool(
      main,
      'list_subtitles',
      { directory: 'sub' },
      {
        headers: { 'Accept-Language': 'xx-YY' },
      },
    )
    expect(badHeader.headers.get('content-language')).toBe('en')

    const badLang = await callTool(
      main,
      'read_subtitle',
      { path: 'sample.ass', lang: 7 },
      {
        headers: { 'Accept-Language': 'ja' },
      },
    )
    expect(badLang.headers.get('content-language')).toBe('ja')
    const badLangError = parseToolError(getRpcResult(badLang))
    expect(badLangError.code).toBe('INVALID_ARGUMENT')
    expect(badLangError.details.field).toBe('lang')
  })

  it('writes documents with revision checks, minimal diffs and create semantics', async () => {
    const read = toolStructured<{ document: Record<string, unknown> }>(
      getRpcResult(await callTool(main, 'read_subtitle', { path: 'sample.ass' })),
    )
    const doc = read.document
    const source = doc.source as { revision: string }
    const events = doc.events as Array<Record<string, unknown>>
    const documentArg = {
      schemaVersion: 1,
      scriptInfo: doc.scriptInfo,
      styles: doc.styles,
      events: [{ ...events[0], text: 'Updated {\\b1}line{\\b0}' }, { ...events[1] }],
    }
    const write = toolStructured<{
      path: string
      revision: string
      created: boolean
      noop: boolean
      diff: Record<string, number>
      warnings: unknown[]
    }>(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'sample.ass',
          expectedRevision: source.revision,
          document: documentArg,
        }),
      ),
    )
    expect(write.path).toBe('sample.ass')
    expect(write.created).toBe(false)
    expect(write.noop).toBe(false)
    expect(write.revision).not.toBe(source.revision)
    expect(write.diff.eventsModified).toBe(1)
    expect(write.diff.eventsAdded).toBe(0)
    expect(write.diff.eventsRemoved).toBe(0)
    expect(write.warnings).toEqual([])

    const bytes = await fs.readFile(path.join(root, 'sample.ass'))
    expect(bytes.subarray(0, 3)).toEqual(UTF8_BOM)
    const text = bytes.toString('utf8')
    expect(text).toContain(
      'Dialogue: 0,00:00:00.00,00:00:02.00,Default,Alice,0,0,0,,Updated {\\b1}line{\\b0}',
    )
    expect(text).toContain('Comment: 0,0:00:03.00,0:00:04.00,Default,Bob,0,0,0,,A comment')
    expect(text.includes('\r\n')).toBe(false)

    const read2 = toolStructured<{ document: Record<string, unknown> }>(
      getRpcResult(await callTool(main, 'read_subtitle', { path: 'sample.ass' })),
    ).document
    const source2 = read2.source as { revision: string }
    const doc2 = {
      schemaVersion: 1,
      scriptInfo: read2.scriptInfo,
      styles: read2.styles,
      events: read2.events,
    }

    const noop = toolStructured<{ noop: boolean; revision: string; diff: Record<string, number> }>(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'sample.ass',
          expectedRevision: source2.revision,
          document: doc2,
        }),
      ),
    )
    expect(noop.noop).toBe(true)
    expect(noop.revision).toBe(source2.revision)
    expect(noop.diff).toEqual({
      eventsAdded: 0,
      eventsModified: 0,
      eventsRemoved: 0,
      stylesAdded: 0,
      stylesModified: 0,
      stylesRemoved: 0,
      scriptInfoChanged: 0,
      linesAdded: 0,
      linesRemoved: 0,
    })

    const conflict = parseToolError(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'sample.ass',
          expectedRevision: `sha256:${'0'.repeat(64)}`,
          document: doc2,
        }),
      ),
    )
    expect(conflict.code).toBe('REVISION_CONFLICT')
    expect(conflict.details.expectedRevision).toBe(`sha256:${'0'.repeat(64)}`)
    expect(conflict.details.help).toEqual({
      tool: 'help',
      arguments: { topic: 'tool:write_subtitle' },
    })

    const styleRemoval = parseToolError(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'sample.ass',
          expectedRevision: source2.revision,
          document: {
            schemaVersion: 1,
            scriptInfo: read2.scriptInfo,
            styles: [],
            events: read2.events,
          },
        }),
      ),
    )
    expect(styleRemoval.code).toBe('STYLE_IN_USE')
    expect(styleRemoval.details.help).toEqual({
      tool: 'help',
      arguments: { topic: 'tool:write_subtitle' },
    })

    const newDoc = {
      schemaVersion: 1,
      scriptInfo: ['Title: Created', 'ScriptType: v4.00+'],
      styles: read2.styles,
      events: [
        {
          type: 'dialogue',
          layer: 0,
          startMs: 1000,
          endMs: 2500,
          style: 'Default',
          name: 'New',
          marginL: 0,
          marginR: 0,
          marginV: 0,
          effect: '',
          text: 'Created line',
        },
      ],
    }
    const created = toolStructured<{
      created: boolean
      noop: boolean
      revision: string
      diff: Record<string, number>
      warnings: unknown[]
    }>(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'created.ass',
          create: true,
          document: newDoc,
        }),
      ),
    )
    expect(created.created).toBe(true)
    expect(created.noop).toBe(false)
    expect(created.diff.eventsAdded).toBe(1)
    expect(created.revision).toMatch(/^sha256:[0-9a-f]{64}$/)
    const createdBytes = await fs.readFile(path.join(root, 'created.ass'))
    expect(createdBytes.subarray(0, 3)).toEqual(UTF8_BOM)
    const createdText = createdBytes.toString('utf8')
    expect(createdText.includes('\r\n')).toBe(false)
    expect(createdText).toContain('[Script Info]\nTitle: Created\nScriptType: v4.00+\n')
    expect(createdText).toContain(
      'Dialogue: 0,00:00:01.00,00:00:02.50,Default,New,0,0,0,,Created line',
    )

    const duplicate = parseToolError(
      getRpcResult(
        await callTool(main, 'write_subtitle', {
          path: 'created.ass',
          create: true,
          document: newDoc,
        }),
      ),
    )
    expect(duplicate.code).toBe('ALREADY_EXISTS')
  })
})

describe('feature flags and read-only mode', () => {
  it('omits disabled tools from tools/list and rejects direct calls', async () => {
    expect(
      getRpcResult(await rpcRequest(noRender, 'server/discover', {})).instructions,
    ).not.toContain('render_preview')
    expect(
      getRpcResult(await rpcRequest(noScript, 'server/discover', {})).instructions,
    ).not.toContain('run_script')
    const noRenderTools = (
      getRpcResult(await rpcRequest(noRender, 'tools/list', {})).tools as Array<{ name: string }>
    ).map((tool) => tool.name)
    expect(noRenderTools).toEqual([
      'help',
      'list_subtitles',
      'read_subtitle',
      'query_events',
      'write_subtitle',
      'run_script',
    ])

    const noScriptTools = (
      getRpcResult(await rpcRequest(noScript, 'tools/list', {})).tools as Array<{ name: string }>
    ).map((tool) => tool.name)
    expect(noScriptTools).toEqual([
      'help',
      'list_subtitles',
      'read_subtitle',
      'query_events',
      'render_preview',
      'write_subtitle',
    ])

    const renderError = parseToolError(
      getRpcResult(
        await callTool(noRender, 'render_preview', {
          path: 'sample.ass',
          timestampMs: 0,
          viewport: { width: 320, height: 180 },
        }),
      ),
    )
    expect(renderError.code).toBe('RENDER_DISABLED')
    expect(renderError.details.help).toEqual({ tool: 'help', arguments: { topic: 'render' } })

    const scriptError = parseToolError(
      getRpcResult(await callTool(noScript, 'run_script', { code: '() => 1' })),
    )
    expect(scriptError.code).toBe('SCRIPT_DISABLED')
    expect(scriptError.details.help).toEqual({ tool: 'help', arguments: { topic: 'script' } })

    const helpStructured = toolStructured<{ topics: Array<{ id: string }>; related: string[] }>(
      getRpcResult(await callTool(noRender, 'help', { topic: 'overview' })),
    )
    const topicIds = helpStructured.topics.map((topic) => topic.id)
    expect(topicIds).not.toContain('tool:render_preview')
    expect(topicIds).toContain('tool:run_script')

    const missingTopic = parseToolError(
      getRpcResult(await callTool(noRender, 'help', { topic: 'tool:render_preview' })),
    )
    expect(missingTopic.code).toBe('TOPIC_NOT_FOUND')
    expect(missingTopic.details.help).toEqual({ tool: 'help', arguments: { topic: 'overview' } })
  })

  it('blocks writes in read-only mode with READ_ONLY', async () => {
    const response = await callTool(readOnly, 'write_subtitle', {
      path: 'readonly.ass',
      create: true,
      document: { schemaVersion: 1, scriptInfo: ['ScriptType: v4.00+'], styles: [], events: [] },
    })
    const error = parseToolError(getRpcResult(response))
    expect(error.code).toBe('READ_ONLY')
    expect(error.details.help).toEqual({
      tool: 'help',
      arguments: { topic: 'tool:write_subtitle' },
    })
    await expect(fs.stat(path.join(root, 'readonly.ass'))).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
