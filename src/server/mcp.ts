import { MCP_PROTOCOL_VERSION, SERVER_NAME, SERVER_VERSION } from '../config.ts'
import { AppError, serializeError } from '../core/errors.ts'
import type { SerializedAppError } from '../core/errors.ts'
import { hasOwn, isPlainObject } from '../core/json.ts'
import type { Locale } from '../i18n/locales.ts'
import { negotiateLocale } from '../i18n/locales.ts'
import type { ToolName } from '../tools/metadata.ts'
import {
  buildInputSchema,
  buildOutputSchema,
  enabledTools,
  serverInstructions,
  TOOL_ANNOTATIONS,
  TOOL_ORDER,
  toolDescription,
  toolTitle,
} from '../tools/metadata.ts'
import type { AppServices } from './app.ts'
import { assignErrorHelpTopic, dispatchTool, type ToolSuccessPayload } from './dispatch.ts'

export const PROTOCOL_VERSION_META_KEY = 'io.modelcontextprotocol/protocolVersion'
export const CLIENT_CAPABILITIES_META_KEY = 'io.modelcontextprotocol/clientCapabilities'
export const SERVER_INFO_META_KEY = 'io.modelcontextprotocol/serverInfo'

const SERVER_INFO = { name: SERVER_NAME, version: SERVER_VERSION }
const CACHE_TTL_MS = 3_600_000
const HEADER_MISMATCH_CODE = -32020
const UNSUPPORTED_VERSION_CODE = -32022

type HeaderMap = Record<string, string | string[] | undefined>

export interface ProtocolResponse {
  status: number
  headers: Record<string, string>
  body: string | null
}

type JsonRpcId = string | number | null

interface JsonRpcErrorBody {
  code: number
  message: string
  data?: unknown
}

function getHeader(headers: HeaderMap, name: string): string | undefined {
  const raw = headers[name.toLowerCase()]
  if (Array.isArray(raw)) return raw[0]
  return raw
}

function stripOws(value: string): string {
  return value.replace(/^[ \t]+|[ \t]+$/g, '')
}

function jsonResponse(
  status: number,
  payload: unknown,
  options: { locale?: string; extraHeaders?: Record<string, string> } = {},
): ProtocolResponse {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    ...options.extraHeaders,
  }
  if (options.locale) headers['Content-Language'] = options.locale
  if (payload === null) return { status, headers, body: null }
  return { status, headers, body: JSON.stringify(payload) }
}

export function rpcSuccess(
  id: JsonRpcId,
  result: unknown,
  options: { locale?: string } = {},
): ProtocolResponse {
  return jsonResponse(200, { jsonrpc: '2.0', id, result }, options)
}

export function rpcError(
  status: number,
  id: JsonRpcId,
  error: JsonRpcErrorBody,
  options: { locale?: string } = {},
): ProtocolResponse {
  const payload: { jsonrpc: '2.0'; id: JsonRpcId; error: JsonRpcErrorBody } = {
    jsonrpc: '2.0',
    id,
    error,
  }
  return jsonResponse(status, payload, options)
}

function headerMismatch(
  id: JsonRpcId,
  cell: string,
  header: string,
  body: string,
  detail: string,
): ProtocolResponse {
  return rpcError(400, id, {
    code: HEADER_MISMATCH_CODE,
    message: `Bad Request: the request headers and body disagree: ${detail}`,
    data: { mismatch: { header, body }, reason: cell },
  })
}

function envelopeInvalid(
  id: JsonRpcId,
  message: string,
  envelope: Record<string, unknown>,
): ProtocolResponse {
  return rpcError(400, id, {
    code: -32602,
    message,
    data: { envelope },
  })
}

function decodeNameHeader(headerValue: string): string | undefined {
  const trimmed = stripOws(headerValue)
  if (!trimmed.startsWith('=?base64?') || !trimmed.endsWith('?=')) return trimmed
  const encoded = trimmed.slice('=?base64?'.length, -2)
  try {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8')
    if (
      Buffer.from(decoded, 'utf8').toString('base64').replace(/=+$/, '') !==
      encoded.replace(/=+$/, '')
    ) {
      return undefined
    }
    return decoded
  } catch {
    return undefined
  }
}

function requestOrigin(headers: HeaderMap, services: AppServices): string {
  const hostHeader = getHeader(headers, 'host')
  const forwardedProto = getHeader(headers, 'x-forwarded-proto')
  const proto =
    forwardedProto && /^(https?)$/i.test(forwardedProto.trim())
      ? forwardedProto.trim().toLowerCase()
      : 'http'
  const host =
    hostHeader && hostHeader.trim() ? hostHeader.trim() : `127.0.0.1:${services.config.port}`
  return `${proto}://${host}`
}

function serverInfoMeta(): Record<string, unknown> {
  return { [SERVER_INFO_META_KEY]: SERVER_INFO }
}

function buildToolsList(services: AppServices, locale: Locale): unknown[] {
  const config = services.config
  return enabledTools(config).map((tool) => ({
    name: tool,
    title: toolTitle(tool, locale),
    description: toolDescription(tool, locale, config),
    inputSchema: buildInputSchema(tool, locale, config),
    outputSchema: buildOutputSchema(tool),
    annotations: { ...TOOL_ANNOTATIONS[tool] },
  }))
}

function toolErrorResult(serialized: SerializedAppError): Record<string, unknown> {
  return {
    resultType: 'complete',
    isError: true,
    content: [{ type: 'text', text: JSON.stringify(serialized) }],
    _meta: serverInfoMeta(),
  }
}

function toolSuccessResult(payload: ToolSuccessPayload): Record<string, unknown> {
  const text = payload.summary ?? JSON.stringify(payload.structuredContent)
  const content: Array<Record<string, unknown>> = [{ type: 'text', text }]
  if (payload.extraContent) content.push(...payload.extraContent)
  return {
    resultType: 'complete',
    content,
    structuredContent: payload.structuredContent,
    _meta: serverInfoMeta(),
  }
}

function handleDiscover(services: AppServices, id: JsonRpcId, locale: Locale): ProtocolResponse {
  const result = {
    resultType: 'complete',
    supportedVersions: [MCP_PROTOCOL_VERSION],
    capabilities: { tools: {} },
    instructions: serverInstructions(locale, services.config),
    ttlMs: CACHE_TTL_MS,
    cacheScope: 'private',
    _meta: serverInfoMeta(),
  }
  return rpcSuccess(id, result, { locale })
}

function handleToolsList(services: AppServices, id: JsonRpcId, locale: Locale): ProtocolResponse {
  const result = {
    resultType: 'complete',
    tools: buildToolsList(services, locale),
    ttlMs: CACHE_TTL_MS,
    cacheScope: 'private',
    _meta: serverInfoMeta(),
  }
  return rpcSuccess(id, result, { locale })
}

async function handleToolCall(
  services: AppServices,
  id: JsonRpcId,
  tool: ToolName,
  args: Record<string, unknown>,
  headers: HeaderMap,
  locale: Locale,
  rawLang: string | undefined,
): Promise<ProtocolResponse> {
  const config = services.config
  if (tool === 'render_preview' && !config.renderEnabled) {
    const error = new AppError('RENDER_DISABLED', {})
    assignErrorHelpTopic(tool, error)
    return rpcSuccess(id, toolErrorResult(serializeError(error, locale, rawLang)), { locale })
  }
  if (tool === 'run_script' && !config.scriptEnabled) {
    const error = new AppError('SCRIPT_DISABLED', {})
    assignErrorHelpTopic(tool, error)
    return rpcSuccess(id, toolErrorResult(serializeError(error, locale, rawLang)), { locale })
  }

  try {
    const payload = await dispatchTool(
      tool,
      args,
      services,
      locale,
      requestOrigin(headers, services),
    )
    return rpcSuccess(id, toolSuccessResult(payload), { locale })
  } catch (error) {
    if (error instanceof AppError) {
      assignErrorHelpTopic(tool, error)
      const serialized = serializeError(error, locale, rawLang)
      return rpcSuccess(id, toolErrorResult(serialized), { locale })
    }
    throw error
  }
}

export const SESSION_PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26']

interface McpRequest {
  id: JsonRpcId
  method: string
  params: Record<string, unknown>
  legacy: boolean
}

/** Shared HTTP envelope checks. Only the standalone relay also accepts initialize-based clients. */
export function parseMcpPost(
  headers: HeaderMap,
  rawBody: string,
  allowLegacy = false,
): ProtocolResponse | McpRequest {
  const contentType = getHeader(headers, 'content-type')
  if (!contentType || !/^application\/json\b/i.test(contentType.trim())) {
    return rpcError(400, null, {
      code: -32600,
      message: 'Bad Request: Content-Type must be application/json',
    })
  }
  const accept = getHeader(headers, 'accept')
  const acceptLower = (accept ?? '').toLowerCase()
  if (!acceptLower.includes('application/json') || !acceptLower.includes('text/event-stream')) {
    return rpcError(400, null, {
      code: -32600,
      message: 'Bad Request: Accept must include application/json and text/event-stream',
    })
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawBody)
  } catch {
    return rpcError(400, null, { code: -32700, message: 'Parse error' })
  }
  if (!isPlainObject(parsed)) {
    return rpcError(400, null, {
      code: -32600,
      message: 'Invalid Request: body must be a JSON object',
    })
  }
  const body = parsed
  const idPresent = hasOwn(body, 'id')
  const rawId = body.id
  const id: JsonRpcId =
    typeof rawId === 'string' || typeof rawId === 'number' ? rawId : rawId === null ? null : null
  const validId =
    !idPresent || typeof rawId === 'string' || typeof rawId === 'number' || rawId === null
  if (body.jsonrpc !== '2.0' || typeof body.method !== 'string' || !validId) {
    return rpcError(400, id, { code: -32600, message: 'Invalid Request' })
  }
  const method = body.method
  const paramsRaw = body.params
  const params = isPlainObject(paramsRaw) ? paramsRaw : undefined

  const headerVersionRaw = getHeader(headers, 'mcp-protocol-version')
  const headerVersion = headerVersionRaw === undefined ? undefined : stripOws(headerVersionRaw)

  if (
    allowLegacy &&
    (!headerVersion || SESSION_PROTOCOLS.includes(headerVersion)) &&
    !getHeader(headers, 'mcp-method') &&
    !getHeader(headers, 'mcp-name') &&
    !(isPlainObject(params?._meta) && hasOwn(params._meta, PROTOCOL_VERSION_META_KEY))
  ) {
    if (!idPresent) return { status: 202, headers: {}, body: null }
    if (paramsRaw !== undefined && !params)
      return rpcError(200, id, { code: -32602, message: 'Invalid params' })
    return { id, method, params: params ?? {}, legacy: true }
  }

  // Headers must be self-consistent; parse-time checks happen before method routing.
  if (headerVersion === undefined) {
    return rpcError(400, id, {
      code: HEADER_MISMATCH_CODE,
      message: `Bad Request: the request headers and body disagree: the required MCP-Protocol-Version header is absent`,
      data: { mismatch: { header: '(missing)', body: null }, reason: 'version-header-missing' },
    })
  }
  if (headerVersion !== MCP_PROTOCOL_VERSION) {
    return rpcError(400, id, {
      code: UNSUPPORTED_VERSION_CODE,
      message: `Unsupported protocol version: ${headerVersion}`,
      data: { supportedVersions: [MCP_PROTOCOL_VERSION], requested: headerVersion },
    })
  }
  const mcpMethodRaw = getHeader(headers, 'mcp-method')
  if (mcpMethodRaw === undefined) {
    return rpcError(400, id, {
      code: HEADER_MISMATCH_CODE,
      message:
        'Bad Request: the request headers and body disagree: the required Mcp-Method header is absent',
      data: { mismatch: { header: '(missing)', body: method }, reason: 'method-header-missing' },
    })
  }
  const mcpMethod = stripOws(mcpMethodRaw)
  if (mcpMethod !== method) {
    return headerMismatch(
      id,
      'method-header-mismatch',
      mcpMethod,
      `the body names method ${method} but the Mcp-Method header names ${mcpMethod}`,
      `the body names method ${method} but the Mcp-Method header names ${mcpMethod}`,
    )
  }

  if (!idPresent) {
    return { status: 202, headers: {}, body: null }
  }

  const meta = params && isPlainObject(params._meta) ? params._meta : undefined
  const claimPresent = meta !== undefined && hasOwn(meta, PROTOCOL_VERSION_META_KEY)
  if (!claimPresent) {
    const missing: string[] = []
    if (!meta) missing.push('_meta')
    else {
      if (!hasOwn(meta, PROTOCOL_VERSION_META_KEY)) missing.push(PROTOCOL_VERSION_META_KEY)
      if (!hasOwn(meta, CLIENT_CAPABILITIES_META_KEY)) missing.push(CLIENT_CAPABILITIES_META_KEY)
      if (missing.length === 0) missing.push(PROTOCOL_VERSION_META_KEY)
    }
    return envelopeInvalid(
      id,
      `Invalid params: the MCP-Protocol-Version header names protocol revision ${headerVersion}, but the request is missing the required per-request envelope key(s): ${missing.join(', ')}`,
      { missing },
    )
  }
  if (meta) {
    for (const key of [PROTOCOL_VERSION_META_KEY, CLIENT_CAPABILITIES_META_KEY]) {
      if (!hasOwn(meta, key)) {
        return envelopeInvalid(
          id,
          `Invalid _meta envelope for protocol revision ${MCP_PROTOCOL_VERSION}: ${key}: missing`,
          { key, problem: 'missing' },
        )
      }
    }
    if (typeof meta[PROTOCOL_VERSION_META_KEY] !== 'string') {
      return envelopeInvalid(
        id,
        `Invalid _meta envelope for protocol revision ${MCP_PROTOCOL_VERSION}: ${PROTOCOL_VERSION_META_KEY}: expected a protocol version string`,
        { key: PROTOCOL_VERSION_META_KEY, problem: 'expected a protocol version string' },
      )
    }
    if (!isPlainObject(meta[CLIENT_CAPABILITIES_META_KEY])) {
      return envelopeInvalid(
        id,
        `Invalid _meta envelope for protocol revision ${MCP_PROTOCOL_VERSION}: ${CLIENT_CAPABILITIES_META_KEY}: expected an object`,
        { key: CLIENT_CAPABILITIES_META_KEY, problem: 'expected an object' },
      )
    }
    const bodyVersion = meta[PROTOCOL_VERSION_META_KEY] as string
    if (bodyVersion !== headerVersion) {
      return headerMismatch(
        id,
        'header-body-version-mismatch',
        headerVersion,
        `the body envelope names protocol version ${bodyVersion} but the MCP-Protocol-Version header names ${headerVersion}`,
        `the body envelope names protocol version ${bodyVersion} but the MCP-Protocol-Version header names ${headerVersion}`,
      )
    }
  }

  if (method === 'tools/call') {
    if (!params) {
      return rpcError(200, id, {
        code: -32602,
        message: 'Invalid params: params must be an object',
      })
    }
    const nameValue = params.name
    if (typeof nameValue !== 'string') {
      return rpcError(200, id, {
        code: -32602,
        message: 'Invalid params: params.name must be a string',
      })
    }
    const toolName = nameValue
    const mcpNameHeader = getHeader(headers, 'mcp-name')
    if (mcpNameHeader === undefined) {
      return rpcError(400, id, {
        code: HEADER_MISMATCH_CODE,
        message: `Bad Request: the request headers and body disagree: the body carries params.name="${toolName}" but the required Mcp-Name header is absent`,
        data: { mismatch: { header: '(missing)', body: toolName }, reason: 'name-header-missing' },
      })
    }
    const decoded = decodeNameHeader(mcpNameHeader)
    if (decoded === undefined) {
      return headerMismatch(
        id,
        'name-header-invalid-encoding',
        mcpNameHeader,
        'the Mcp-Name header carries an invalid Base64 sentinel value',
        'the Mcp-Name header carries an invalid Base64 sentinel value',
      )
    }
    if (decoded !== toolName) {
      return headerMismatch(
        id,
        'name-header-mismatch',
        decoded,
        `the body carries params.name="${toolName}" but the Mcp-Name header names "${decoded}"`,
        `the body carries params.name="${toolName}" but the Mcp-Name header names "${decoded}"`,
      )
    }
  }
  return { id, method, params: params ?? {}, legacy: false }
}

export async function handleMcpPost(
  headers: HeaderMap,
  rawBody: string,
  services: AppServices,
): Promise<ProtocolResponse> {
  const request = parseMcpPost(headers, rawBody)
  if ('status' in request) return request
  const { id, method, params } = request
  if (method === 'tools/call') {
    const toolName = params.name as string
    const acceptLanguage = getHeader(headers, 'accept-language')
    const rawArgs = params.arguments === undefined ? {} : params.arguments
    if (!isPlainObject(rawArgs)) {
      return rpcError(200, id, {
        code: -32602,
        message: 'Invalid params: params.arguments must be an object',
      })
    }
    let langError: AppError | null = null
    let explicitLang: string | undefined
    if (hasOwn(rawArgs, 'lang')) {
      if (typeof rawArgs.lang !== 'string') {
        langError = new AppError('INVALID_ARGUMENT', { field: 'lang', reason: 'must be a string' })
      } else {
        explicitLang = rawArgs.lang
      }
    }
    const locale = negotiateLocale(
      langError ? undefined : explicitLang,
      acceptLanguage,
      services.config.lang,
    )

    if (!(TOOL_ORDER as string[]).includes(toolName)) {
      return rpcError(
        200,
        id,
        { code: -32602, message: `Invalid params: unknown tool "${toolName}"` },
        { locale },
      )
    }
    const tool = toolName as ToolName
    if (langError) {
      assignErrorHelpTopic(tool, langError)
      const serialized = serializeError(langError, locale, explicitLang)
      return rpcSuccess(id, toolErrorResult(serialized), { locale })
    }
    return handleToolCall(services, id, tool, rawArgs, headers, locale, explicitLang)
  }

  if (method === 'server/discover') {
    const acceptLanguage = getHeader(headers, 'accept-language')
    const locale = negotiateLocale(undefined, acceptLanguage, services.config.lang)
    return handleDiscover(services, id, locale)
  }
  if (method === 'tools/list') {
    const acceptLanguage = getHeader(headers, 'accept-language')
    const locale = negotiateLocale(undefined, acceptLanguage, services.config.lang)
    return handleToolsList(services, id, locale)
  }

  return rpcError(404, id, {
    code: -32601,
    message: `Method not found: ${method}`,
    data: { method },
  })
}

export type { Locale }
