import type { RelayConfig, ServerConfig } from '../config.ts'
import { CONFIG_LIMITS, DEFAULT_CONFIG, isLoopbackHost, SERVER_VERSION } from '../config.ts'
import type { Locale } from '../i18n/locales.ts'
import { DEFAULT_LOCALE, normalizeLocale } from '../i18n/locales.ts'
import type { MessageKey } from '../i18n/messages.ts'

export type CliCommand =
  | { kind: 'serve'; config: ServerConfig }
  | { kind: 'relay'; config: RelayConfig }
  | { kind: 'help'; topic?: string; lang: Locale; format: 'text' | 'json' }
  | { kind: 'version' }

export class CliError extends Error {
  readonly key: MessageKey
  readonly params?: Record<string, string | number>
  readonly locale: Locale

  constructor(
    key: MessageKey,
    params: Record<string, string | number> | undefined,
    locale: Locale,
  ) {
    super(key)
    this.name = 'CliError'
    this.key = key
    this.params = params
    this.locale = locale
  }
}

const RELAY_OPTIONS = new Set(['--host', '--port', '--token', '--lang'])
const VALUE_OPTIONS = new Set([
  ...RELAY_OPTIONS,
  '--root',
  '--max-events',
  '--max-file-size',
  '--script-timeout-ms',
  '--script-memory-mb',
  '--render-max-width',
  '--render-max-height',
  '--render-inline-max-bytes',
  '--render-artifact-ttl-minutes',
  '--render-timeout-ms',
  '--format',
])

const BOOL_OPTIONS = new Set(['--read-only', '--backup', '--no-script', '--no-render'])
const HELP_OPTIONS = new Set(['--lang', '--format'])

function parseIntegerOption(
  name: string,
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
  locale: Locale,
): number {
  if (raw === undefined) return fallback
  if (!/^[0-9]+$/.test(raw)) {
    throw new CliError('cli.invalidOption', { option: name }, locale)
  }
  const value = Number(raw)
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new CliError('cli.invalidOption', { option: name }, locale)
  }
  return value
}

function stringOption(
  name: string,
  raw: string | boolean | undefined,
  fallback: string,
  locale: Locale,
): string {
  if (raw === undefined) return fallback
  if (typeof raw !== 'string' || raw.length === 0) {
    throw new CliError('cli.invalidOption', { option: name }, locale)
  }
  return raw
}

function detectLocaleHint(argv: string[]): Locale {
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]!
    if (token === '--lang' && argv[i + 1] !== undefined) {
      return normalizeLocale(argv[i + 1]) ?? 'en'
    }
    if (token.startsWith('--lang=')) {
      return normalizeLocale(token.slice('--lang='.length)) ?? 'en'
    }
  }
  return 'en'
}

function parseListenerOptions(options: Map<string, string | boolean>, lang: Locale): RelayConfig {
  const host = stringOption('--host', options.get('--host'), DEFAULT_CONFIG.host, lang)
  const port = parseIntegerOption(
    '--port',
    options.get('--port') as string | undefined,
    DEFAULT_CONFIG.port,
    1,
    65535,
    lang,
  )
  const token = options.get('--token')
  if (token !== undefined && (typeof token !== 'string' || token.length === 0)) {
    throw new CliError('cli.invalidOption', { option: '--token' }, lang)
  }
  if (!isLoopbackHost(host) && !token) {
    throw new CliError('cli.nonLoopbackRequiresToken', undefined, lang)
  }
  return { host, port, ...(token !== undefined ? { token } : {}), lang }
}

export function parseCliArgs(argv: string[]): CliCommand {
  const options = new Map<string, string | boolean>()
  const positionals: string[] = []
  let helpFlag = false
  let versionFlag = false
  let index = 0
  const errorLocale: Locale = detectLocaleHint(argv)

  while (index < argv.length) {
    const token = argv[index]!
    if (token === '--') {
      for (const rest of argv.slice(index + 1)) positionals.push(rest)
      break
    }
    if (token === '--help' || token === '-h') {
      helpFlag = true
      index += 1
      continue
    }
    if (token === '--version') {
      versionFlag = true
      index += 1
      continue
    }
    if (token.startsWith('--')) {
      const eqIndex = token.indexOf('=')
      const name = eqIndex >= 0 ? token.slice(0, eqIndex) : token
      const inlineValue = eqIndex >= 0 ? token.slice(eqIndex + 1) : undefined
      if (BOOL_OPTIONS.has(name)) {
        if (inlineValue !== undefined) {
          throw new CliError('cli.invalidOption', { option: name }, errorLocale)
        }
        options.set(name, true)
        index += 1
        continue
      }
      if (!VALUE_OPTIONS.has(name)) {
        throw new CliError('cli.unknownOption', { option: name }, errorLocale)
      }
      let value: string
      if (inlineValue !== undefined) {
        value = inlineValue
        index += 1
      } else {
        const next = argv[index + 1]
        if (next === undefined || next.startsWith('--')) {
          throw new CliError('cli.invalidOption', { option: name }, errorLocale)
        }
        value = next
        index += 2
      }
      options.set(name, value)
      continue
    }
    if (token.startsWith('-')) {
      throw new CliError('cli.unknownOption', { option: token }, errorLocale)
    }
    positionals.push(token)
    index += 1
  }

  const rawLang = options.get('--lang')
  let lang: Locale = DEFAULT_LOCALE
  if (typeof rawLang === 'string') {
    const normalized = normalizeLocale(rawLang)
    if (!normalized) {
      throw new CliError('cli.invalidOption', { option: '--lang' }, 'en')
    }
    lang = normalized
  }
  const locale: Locale = lang

  if (versionFlag) {
    return { kind: 'version' }
  }

  if (helpFlag) {
    const formatRaw = options.get('--format')
    let format: 'text' | 'json' = 'text'
    if (formatRaw !== undefined) {
      if (formatRaw !== 'text' && formatRaw !== 'json') {
        throw new CliError('cli.invalidOption', { option: '--format' }, locale)
      }
      format = formatRaw
    }
    return { kind: 'help', lang, format }
  }

  const command = positionals[0]
  if (command === 'help') {
    if (positionals.length > 2) {
      throw new CliError('cli.unexpectedArgument', { argument: positionals[2]! }, locale)
    }
    for (const key of options.keys()) {
      if (!HELP_OPTIONS.has(key)) {
        throw new CliError('cli.unknownOption', { option: key }, locale)
      }
    }
    const formatRaw =
      typeof options.get('--format') === 'string' ? (options.get('--format') as string) : undefined
    let format: 'text' | 'json' = 'text'
    if (formatRaw !== undefined) {
      if (formatRaw !== 'text' && formatRaw !== 'json') {
        throw new CliError('cli.invalidOption', { option: '--format' }, locale)
      }
      format = formatRaw
    }
    const topic = positionals[1]
    return topic === undefined
      ? { kind: 'help', lang, format }
      : { kind: 'help', topic, lang, format }
  }

  if (command === 'relay') {
    if (positionals.length > 1) {
      throw new CliError('cli.unexpectedArgument', { argument: positionals[1]! }, locale)
    }
    for (const key of options.keys()) {
      if (!RELAY_OPTIONS.has(key)) throw new CliError('cli.unknownOption', { option: key }, locale)
    }
    const config = parseListenerOptions(options, lang)
    if (config.token !== undefined && config.token.trim() !== config.token) {
      throw new CliError('cli.invalidOption', { option: '--token' }, locale)
    }
    return { kind: 'relay', config }
  }

  if (positionals.length === 0 || command === 'serve') {
    if (command === 'serve' && positionals.length > 1) {
      throw new CliError('cli.unexpectedArgument', { argument: positionals[1]! }, locale)
    }
    if (options.has('--format')) {
      throw new CliError('cli.unknownOption', { option: '--format' }, locale)
    }
    const rootRaw = options.get('--root')
    if (rootRaw === undefined) {
      throw new CliError('cli.missingRoot', undefined, locale)
    }
    if (typeof rootRaw !== 'string' || rootRaw.length === 0) {
      throw new CliError('cli.invalidOption', { option: '--root' }, locale)
    }
    const listener = parseListenerOptions(options, lang)
    const maxEvents = parseIntegerOption(
      '--max-events',
      options.get('--max-events') as string | undefined,
      DEFAULT_CONFIG.maxEvents,
      1,
      CONFIG_LIMITS.maxEventsMax,
      locale,
    )
    const maxFileSize = parseIntegerOption(
      '--max-file-size',
      options.get('--max-file-size') as string | undefined,
      DEFAULT_CONFIG.maxFileSize,
      1,
      CONFIG_LIMITS.maxFileSizeMax,
      locale,
    )
    const scriptTimeoutMs = parseIntegerOption(
      '--script-timeout-ms',
      options.get('--script-timeout-ms') as string | undefined,
      DEFAULT_CONFIG.scriptTimeoutMs,
      1,
      CONFIG_LIMITS.scriptTimeoutMsMax,
      locale,
    )
    const scriptMemoryMb = parseIntegerOption(
      '--script-memory-mb',
      options.get('--script-memory-mb') as string | undefined,
      DEFAULT_CONFIG.scriptMemoryMb,
      1,
      CONFIG_LIMITS.scriptMemoryMbMax,
      locale,
    )
    const renderMaxWidth = parseIntegerOption(
      '--render-max-width',
      options.get('--render-max-width') as string | undefined,
      DEFAULT_CONFIG.renderMaxWidth,
      64,
      CONFIG_LIMITS.renderMaxWidthMax,
      locale,
    )
    const renderMaxHeight = parseIntegerOption(
      '--render-max-height',
      options.get('--render-max-height') as string | undefined,
      DEFAULT_CONFIG.renderMaxHeight,
      64,
      CONFIG_LIMITS.renderMaxHeightMax,
      locale,
    )
    const renderInlineMaxBytes = parseIntegerOption(
      '--render-inline-max-bytes',
      options.get('--render-inline-max-bytes') as string | undefined,
      DEFAULT_CONFIG.renderInlineMaxBytes,
      1,
      Number.MAX_SAFE_INTEGER,
      locale,
    )
    const renderArtifactTtlMinutes = parseIntegerOption(
      '--render-artifact-ttl-minutes',
      options.get('--render-artifact-ttl-minutes') as string | undefined,
      DEFAULT_CONFIG.renderArtifactTtlMinutes,
      1,
      CONFIG_LIMITS.renderArtifactTtlMinutesMax,
      locale,
    )
    const renderTimeoutMs = parseIntegerOption(
      '--render-timeout-ms',
      options.get('--render-timeout-ms') as string | undefined,
      DEFAULT_CONFIG.renderTimeoutMs,
      1,
      CONFIG_LIMITS.renderTimeoutMsMax,
      locale,
    )
    const config: ServerConfig = {
      root: rootRaw,
      ...listener,
      readOnly: options.get('--read-only') === true,
      backup: options.get('--backup') === true,
      maxEvents,
      maxFileSize,
      scriptEnabled: options.get('--no-script') !== true,
      scriptTimeoutMs,
      scriptMemoryMb,
      renderEnabled: options.get('--no-render') !== true,
      renderMaxWidth,
      renderMaxHeight,
      renderInlineMaxBytes,
      renderArtifactTtlMinutes,
      renderTimeoutMs,
    }
    return { kind: 'serve', config }
  }

  throw new CliError('cli.unknownCommand', { command: command ?? '' }, locale)
}

export function versionLine(): string {
  return SERVER_VERSION
}
