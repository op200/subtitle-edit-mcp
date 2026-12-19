import type { Locale } from '../i18n/locales.ts'
import type { MessageKey } from '../i18n/messages.ts'
import { t } from '../i18n/messages.ts'
import type { JsonValue } from './json.ts'

export const ERROR_CODES = [
  'INVALID_ARGUMENT',
  'INVALID_DOCUMENT',
  'TOPIC_NOT_FOUND',
  'QUERY_TOO_COMPLEX',
  'PATH_INVALID',
  'PATH_OUTSIDE_ROOT',
  'NOT_FOUND',
  'NOT_A_DIRECTORY',
  'ALREADY_EXISTS',
  'UNSUPPORTED_FORMAT',
  'UNSUPPORTED_ENCODING',
  'UNSUPPORTED_EVENT_FORMAT',
  'TOO_MANY_EVENTS',
  'FILE_TOO_LARGE',
  'PARSE_ERROR',
  'READ_FAILED',
  'REVISION_CONFLICT',
  'STYLE_IN_USE',
  'READ_ONLY',
  'SCRIPT_DISABLED',
  'SCRIPT_ERROR',
  'SCRIPT_TIMEOUT',
  'SCRIPT_LIMIT_EXCEEDED',
  'RENDER_DISABLED',
  'RENDERER_UNAVAILABLE',
  'UNSUPPORTED_BACKGROUND_FORMAT',
  'BACKGROUND_DECODE_FAILED',
  'TIMESTAMP_OUT_OF_RANGE',
  'RENDER_FAILED',
  'RENDER_TIMEOUT',
  'WRITE_FAILED',
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]

export const WARNING_CODES = [
  'ENCODING_NO_BOM',
  'SKIPPED_STYLE_LINE',
  'SKIPPED_EVENT_LINE',
  'SKIPPED_SRT_BLOCK',
  'LEGACY_FORMAT_ALIAS',
  'DUPLICATE_STYLE',
  'UNKNOWN_STYLE',
  'TIME_PRECISION_TRUNCATED',
  'NO_ACTIVE_EVENTS',
  'INLINE_DOWNSCALED',
  'FONT_FALLBACK',
] as const

export type WarningCode = (typeof WARNING_CODES)[number]

export interface HelpReference {
  tool: 'help'
  arguments: {
    topic: string
    lang?: string
  }
}

export interface RawWarning {
  code: WarningCode
  line?: number
  eventId?: string
  path?: string
  params?: Record<string, string | number>
}

export interface Warning {
  code: WarningCode
  message: string
  line?: number
  eventId?: string
  path?: string
}

export interface SerializedAppError {
  code: ErrorCode
  message: string
  details: Record<string, unknown>
}

export class AppError extends Error {
  readonly code: ErrorCode
  readonly details: Record<string, unknown>
  helpTopic?: string
  messageKey?: MessageKey

  constructor(code: ErrorCode, details: Record<string, unknown> = {}, message?: string) {
    super(message ?? code)
    this.name = 'AppError'
    this.code = code
    this.details = details
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError
}

export function helpRef(topic: string, lang?: string): HelpReference {
  const args: HelpReference['arguments'] = { topic }
  if (lang) args.lang = lang
  return { tool: 'help', arguments: args }
}

function isRawWarningLike(value: unknown): value is RawWarning {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    typeof (value as { code?: unknown }).code === 'string' &&
    WARNING_CODES.includes((value as { code: WarningCode }).code)
  )
}

export function localizeWarning(warning: RawWarning, locale: Locale): Warning {
  const message = t(locale, `warn.${warning.code}` as never, warning.params)
  const result: Warning = { code: warning.code, message }
  if (warning.line !== undefined) result.line = warning.line
  if (warning.eventId !== undefined) result.eventId = warning.eventId
  if (warning.path !== undefined) result.path = warning.path
  return result
}

export function localizeWarnings(warnings: RawWarning[], locale: Locale): Warning[] {
  return warnings.map((item) => localizeWarning(item, locale))
}

function localizeDetailValue(value: unknown, locale: Locale): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (isRawWarningLike(item)) return localizeWarning(item, locale)
      return localizeDetailValue(item, locale)
    })
  }
  if (isRawWarningLike(value)) return localizeWarning(value, locale)
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {}
    for (const [key, inner] of Object.entries(value)) out[key] = localizeDetailValue(inner, locale)
    return out
  }
  return value
}

export function serializeError(error: AppError, locale: Locale, lang?: string): SerializedAppError {
  const details = localizeDetailValue(error.details, locale) as Record<string, unknown>
  if (details.help === undefined) {
    const topic = error.helpTopic ?? defaultHelpTopic(error.code)
    details.help = helpRef(topic, lang)
  }
  return {
    code: error.code,
    message: t(locale, error.messageKey ?? (`error.${error.code}` as MessageKey)),
    details,
  }
}

export function defaultHelpTopic(code: ErrorCode): string {
  switch (code) {
    case 'TOPIC_NOT_FOUND':
      return 'overview'
    case 'QUERY_TOO_COMPLEX':
      return 'query'
    case 'INVALID_ARGUMENT':
      return 'query'
    case 'UNSUPPORTED_ENCODING':
      return 'encoding'
    case 'STYLE_IN_USE':
    case 'INVALID_DOCUMENT':
    case 'REVISION_CONFLICT':
    case 'WRITE_FAILED':
    case 'ALREADY_EXISTS':
      return 'tool:write_subtitle'
    case 'READ_ONLY':
      return 'concepts'
    case 'SCRIPT_DISABLED':
    case 'SCRIPT_ERROR':
    case 'SCRIPT_TIMEOUT':
    case 'SCRIPT_LIMIT_EXCEEDED':
      return 'script'
    case 'RENDER_DISABLED':
    case 'RENDERER_UNAVAILABLE':
    case 'UNSUPPORTED_BACKGROUND_FORMAT':
    case 'BACKGROUND_DECODE_FAILED':
    case 'TIMESTAMP_OUT_OF_RANGE':
    case 'RENDER_FAILED':
    case 'RENDER_TIMEOUT':
      return 'render'
    case 'UNSUPPORTED_EVENT_FORMAT':
    case 'UNSUPPORTED_FORMAT':
    case 'PARSE_ERROR':
      return 'concepts'
    case 'PATH_INVALID':
    case 'PATH_OUTSIDE_ROOT':
    case 'NOT_FOUND':
    case 'NOT_A_DIRECTORY':
    case 'TOO_MANY_EVENTS':
    case 'FILE_TOO_LARGE':
    case 'READ_FAILED':
      return 'tool:read_subtitle'
    default:
      return 'overview'
  }
}

export function errorToJsonValue(error: AppError, locale: Locale, lang?: string): JsonValue {
  return serializeError(error, locale, lang) as unknown as JsonValue
}
