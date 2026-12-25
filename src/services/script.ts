import { spawn } from 'node:child_process'

import type { ServerConfig } from '../config.ts'
import { AppError, ERROR_CODES } from '../core/errors.ts'
import type { ErrorCode } from '../core/errors.ts'
import { isInteger, isJsonValue, isPlainObject } from '../core/json.ts'
import type { JsonValue } from '../core/json.ts'
import type { Locale } from '../i18n/locales.ts'
import { negotiateLocale } from '../i18n/locales.ts'
import type { MessageKey } from '../i18n/messages.ts'
import type { HelpService } from './help.ts'
import type { RenderService } from './render.ts'
import type { SubtitleService } from './subtitles.ts'

const MAX_CODE_BYTES = 64 * 1024
const MAX_ARGS_BYTES = 1024 * 1024
const MAX_OUTPUT_BYTES_DEFAULT = 1024 * 1024
const DEFAULT_MAX_HOST_CALLS = 100
const HARD_MAX_HOST_CALLS = 500

const CHILD_RUNNER = `
const rawProcess = process
const mod = rawProcess.getBuiltinModule('node:module')
try {
  mod.registerHooks({
    resolve(specifier) {
      throw new Error('module access is disabled')
    },
    load() {
      throw new Error('module access is disabled')
    },
  })
} catch (error) {}
const send = rawProcess.send.bind(rawProcess)
const pending = new Map()
let nextCallId = 1
let hostCalls = 0
let maxHostCalls = 100

function hostCall(method, input) {
  return new Promise(function (resolve, reject) {
    if (hostCalls >= maxHostCalls) {
      const error = new Error('host call limit exceeded')
      error.__limit = true
      sendDone({ ok: false, limit: true })
      reject(error)
      return
    }
    hostCalls += 1
    const id = nextCallId++
    let inputJson
    try {
      const value = input === undefined ? null : input
      inputJson = JSON.stringify(value)
    } catch (error) {
      reject(new Error('input is not JSON serializable'))
      return
    }
    if (typeof inputJson !== 'string') {
      reject(new Error('input is not JSON serializable'))
      return
    }
    pending.set(id, { resolve: resolve, reject: reject })
    send({ type: 'host-call', id: id, method: method, inputJson: inputJson })
  })
}

const ctx = {
  help: function (input = {}) { return hostCall('help', input) },
  listSubtitles: function (input) { return hostCall('listSubtitles', input) },
  readSubtitle: function (input) { return hostCall('readSubtitle', input) },
  queryEvents: function (input) { return hostCall('queryEvents', input) },
  renderPreview: function (input) { return hostCall('renderPreview', input) },
  writeSubtitle: function (input) { return hostCall('writeSubtitle', input) },
}

function removeGlobals() {
  const keys = [
    'process', 'require', 'module', 'exports', '__dirname', '__filename', 'global',
    'fetch', 'WebSocket', 'EventSource', 'XMLHttpRequest', 'Buffer', 'console',
    'setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate',
    'queueMicrotask', 'WebAssembly', 'eval', 'Function', 'crypto', 'navigator', 'performance',
  ]
  for (const key of keys) {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(globalThis, key)
      if (!descriptor) continue
      if (descriptor.configurable) delete globalThis[key]
      else if (descriptor.writable) globalThis[key] = undefined
    } catch (error) {}
  }
}

function lockFunctionConstructors() {
  const prototypes = [
    Object.getPrototypeOf(function () {}),
    Object.getPrototypeOf(function* () {}),
    Object.getPrototypeOf(async function () {}),
    Object.getPrototypeOf(async function* () {}),
  ]
  for (const proto of prototypes) {
    if (!proto) continue
    try {
      Object.defineProperty(proto, 'constructor', {
        value: undefined,
        writable: false,
        configurable: false,
      })
    } catch (error) {}
  }
}

function sendDone(payload) {
  try {
    send(Object.assign({ type: 'done' }, payload))
  } catch (error) {}
}

function startRun(msg) {
  maxHostCalls = msg.maxHostCalls
  let args
  try {
    args = JSON.parse(msg.argsJson)
  } catch (error) {
    sendDone({ ok: false, code: 'args' })
    return
  }
  let wrapper
  try {
    wrapper = new Function(
      '__ctx', '__args', 'Function', 'WebAssembly',
      '"use strict"; var __user = (' + msg.code + '); if (typeof __user !== "function") { var __err = new TypeError("not a function expression"); __err.__reason = "not_function"; throw __err; } return __user(__ctx, __args);'
    )
  } catch (error) {
    sendDone({ ok: false, code: 'syntax' })
    return
  }
  removeGlobals()
  lockFunctionConstructors()
  Promise.resolve().then(function () {
    return wrapper(ctx, args, undefined, undefined)
  }).then(function (value) {
    const normalized = value === undefined ? null : value
    let json
    try {
      json = JSON.stringify(normalized)
    } catch (error) {
      json = undefined
    }
    if (typeof json !== 'string') {
      sendDone({ ok: false, code: 'serialize' })
      return
    }
    sendDone({ ok: true, resultJson: json })
  }, function (error) {
    if (error && error.__limit) {
      sendDone({ ok: false, limit: true })
      return
    }
    if (error && error.__business && typeof error.code === 'string') {
      let detailsJson = '{}'
      try {
        detailsJson = JSON.stringify(error.details === undefined ? {} : error.details)
      } catch (parseError) {
        detailsJson = '{}'
      }
      sendDone({ ok: false, appErrorCode: error.code, appErrorDetailsJson: detailsJson })
      return
    }
    if (error && error.__reason === 'not_function') {
      sendDone({ ok: false, code: 'not_function' })
      return
    }
    sendDone({ ok: false, code: 'runtime' })
  })
}

rawProcess.on('message', function (msg) {
  if (!msg || typeof msg !== 'object') return
  if (msg.type === 'start') {
    startRun(msg)
    return
  }
  if (msg.type === 'host-result') {
    const request = pending.get(msg.id)
    if (!request) return
    pending.delete(msg.id)
    if (msg.ok) {
      try {
        request.resolve(JSON.parse(msg.resultJson))
      } catch (error) {
        request.reject(new Error('invalid host result'))
      }
    } else {
      let details = {}
      try {
        details = msg.detailsJson ? JSON.parse(msg.detailsJson) : {}
      } catch (error) {
        details = {}
      }
      const hostError = new Error(msg.code || 'HOST_ERROR')
      hostError.code = msg.code || 'HOST_ERROR'
      hostError.details = details
      hostError.__business = true
      request.reject(hostError)
    }
  }
})

rawProcess.on('disconnect', function () {
  rawProcess.exit(0)
})

send({ type: 'boot' })
`

export interface ScriptLimitsInput {
  timeoutMs?: number
  memoryMb?: number
  maxHostCalls?: number
  maxOutputBytes?: number
}

export interface RunScriptResult {
  result: JsonValue
  hostCalls: number
  elapsedMs: number
}

interface EffectiveLimits {
  timeoutMs: number
  memoryMb: number
  maxHostCalls: number
  maxOutputBytes: number
}

function invalid(field: string, reason: string): AppError {
  return new AppError('INVALID_ARGUMENT', { field, reason })
}

const SCRIPT_ERROR_KEYS: Record<string, MessageKey> = {
  syntax: 'error.SCRIPT_ERROR.syntax',
  runtime: 'error.SCRIPT_ERROR.runtime',
  not_function: 'error.SCRIPT_ERROR.not_function',
  serialize: 'error.SCRIPT_ERROR.serialize',
}

function scriptFailure(code: string | undefined): AppError {
  const error = new AppError('SCRIPT_ERROR', {})
  const messageKey = code === undefined ? undefined : SCRIPT_ERROR_KEYS[code]
  if (messageKey) error.messageKey = messageKey
  return error
}

function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (ERROR_CODES as readonly string[]).includes(value)
}

function validateKeys(input: Record<string, unknown>, allowed: string[]): void {
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) throw invalid(key, 'unknown property')
  }
}

function parseLimits(input: unknown, config: ServerConfig): EffectiveLimits {
  const limits: ScriptLimitsInput = {}
  if (input !== undefined) {
    if (!isPlainObject(input)) throw invalid('limits', 'must be an object')
    validateKeys(input, ['timeoutMs', 'memoryMb', 'maxHostCalls', 'maxOutputBytes'])
    for (const [key, value] of Object.entries(input)) {
      if (!isInteger(value) || value < 1) {
        throw invalid(`limits.${key}`, 'must be a positive integer')
      }
      ;(limits as Record<string, number>)[key] = value
    }
  }
  const timeoutMs = Math.min(limits.timeoutMs ?? config.scriptTimeoutMs, config.scriptTimeoutMs)
  const memoryMb = Math.min(limits.memoryMb ?? config.scriptMemoryMb, config.scriptMemoryMb)
  const maxHostCalls = Math.min(limits.maxHostCalls ?? DEFAULT_MAX_HOST_CALLS, HARD_MAX_HOST_CALLS)
  const maxOutputBytes = Math.min(
    limits.maxOutputBytes ?? MAX_OUTPUT_BYTES_DEFAULT,
    MAX_OUTPUT_BYTES_DEFAULT,
  )
  return { timeoutMs, memoryMb, maxHostCalls, maxOutputBytes }
}

export class ScriptService {
  private readonly config: ServerConfig
  private readonly subtitles: SubtitleService
  private readonly render: RenderService
  private readonly help: HelpService

  constructor(
    config: ServerConfig,
    subtitles: SubtitleService,
    render: RenderService,
    help: HelpService,
  ) {
    this.config = config
    this.subtitles = subtitles
    this.render = render
    this.help = help
  }

  async runScript(input: unknown, locale: Locale): Promise<RunScriptResult> {
    if (!isPlainObject(input)) throw invalid('input', 'must be an object')
    validateKeys(input, ['code', 'args', 'limits', 'lang'])
    if (!this.config.scriptEnabled) {
      throw new AppError('SCRIPT_DISABLED', {})
    }
    if (typeof input.code !== 'string' || input.code.trim().length === 0) {
      throw invalid('code', 'must be a non-empty function expression string')
    }
    if (Buffer.byteLength(input.code, 'utf8') > MAX_CODE_BYTES) {
      throw new AppError('SCRIPT_LIMIT_EXCEEDED', { limit: 'codeBytes', maxBytes: MAX_CODE_BYTES })
    }
    const args = input.args === undefined ? null : input.args
    if (!isJsonValue(args)) {
      throw invalid('args', 'must be JSON serializable')
    }
    let argsJson: string
    try {
      argsJson = JSON.stringify(args)
    } catch {
      throw invalid('args', 'must be JSON serializable')
    }
    if (Buffer.byteLength(argsJson, 'utf8') > MAX_ARGS_BYTES) {
      throw new AppError('SCRIPT_LIMIT_EXCEEDED', { limit: 'argsBytes', maxBytes: MAX_ARGS_BYTES })
    }
    const limits = parseLimits(input.limits, this.config)
    return this.execute(input.code, argsJson, limits, locale)
  }

  private execute(
    code: string,
    argsJson: string,
    limits: EffectiveLimits,
    locale: Locale,
  ): Promise<RunScriptResult> {
    return new Promise<RunScriptResult>((resolve, reject) => {
      const startedAt = Date.now()
      let hostCalls = 0
      let settled = false
      let stderrSample = ''
      const child = spawn(
        process.execPath,
        [
          '--permission',
          `--max-old-space-size=${limits.memoryMb}`,
          '--no-warnings',
          '-e',
          CHILD_RUNNER,
        ],
        {
          stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
          env: {},
          windowsHide: true,
        },
      )

      const cleanup = (): void => {
        clearTimeout(timer)
        child.removeAllListeners()
        if (child.exitCode === null && !child.killed) {
          try {
            child.kill()
          } catch {
            // ignore
          }
        }
      }
      const finishResolve = (value: RunScriptResult): void => {
        if (settled) return
        settled = true
        cleanup()
        resolve(value)
      }
      const finishReject = (error: AppError): void => {
        if (settled) return
        settled = true
        cleanup()
        reject(error)
      }

      const timer = setTimeout(() => {
        finishReject(new AppError('SCRIPT_TIMEOUT', { timeoutMs: limits.timeoutMs }))
      }, limits.timeoutMs)

      child.stderr?.on('data', (chunk: Buffer) => {
        if (stderrSample.length < 65536) {
          stderrSample = (stderrSample + chunk.toString('utf8')).slice(0, 65536)
        }
      })

      child.on('message', (message: unknown) => {
        if (settled) return
        if (!message || typeof message !== 'object') return
        const msg = message as Record<string, unknown>
        const type = msg.type
        if (type === 'boot') {
          try {
            child.send({
              type: 'start',
              code,
              argsJson,
              maxHostCalls: limits.maxHostCalls,
            })
          } catch {
            finishReject(new AppError('SCRIPT_ERROR', {}))
          }
          return
        }
        if (type === 'host-call') {
          const id = msg.id
          const method = msg.method
          const inputJson = msg.inputJson
          if (typeof id !== 'number' || typeof method !== 'string' || typeof inputJson !== 'string')
            return
          hostCalls += 1
          if (hostCalls > limits.maxHostCalls) {
            finishReject(
              new AppError('SCRIPT_LIMIT_EXCEEDED', {
                limit: 'maxHostCalls',
                max: limits.maxHostCalls,
              }),
            )
            return
          }
          void this.dispatchHostCall(method, inputJson, locale).then(
            (resultJson) => {
              if (settled) return
              try {
                child.send({ type: 'host-result', id, ok: true, resultJson })
              } catch {
                // child gone
              }
            },
            (error: unknown) => {
              if (settled) return
              if (error instanceof AppError) {
                let detailsJson = '{}'
                try {
                  detailsJson = JSON.stringify(error.details)
                } catch {
                  detailsJson = '{}'
                }
                try {
                  child.send({ type: 'host-result', id, ok: false, code: error.code, detailsJson })
                } catch {
                  // child gone
                }
              } else {
                try {
                  child.send({
                    type: 'host-result',
                    id,
                    ok: false,
                    code: 'SCRIPT_ERROR',
                    detailsJson: '{}',
                  })
                } catch {
                  // child gone
                }
              }
            },
          )
          return
        }
        if (type === 'done') {
          if (msg.ok === true) {
            const resultJson = msg.resultJson
            if (typeof resultJson !== 'string') {
              finishReject(new AppError('SCRIPT_ERROR', {}))
              return
            }
            if (Buffer.byteLength(resultJson, 'utf8') > limits.maxOutputBytes) {
              finishReject(
                new AppError('SCRIPT_LIMIT_EXCEEDED', {
                  limit: 'maxOutputBytes',
                  maxBytes: limits.maxOutputBytes,
                }),
              )
              return
            }
            let parsed: unknown
            try {
              parsed = JSON.parse(resultJson)
            } catch {
              finishReject(new AppError('SCRIPT_ERROR', {}))
              return
            }
            finishResolve({
              result: parsed as JsonValue,
              hostCalls,
              elapsedMs: Date.now() - startedAt,
            })
            return
          }
          if (msg.limit === true) {
            finishReject(
              new AppError('SCRIPT_LIMIT_EXCEEDED', {
                limit: 'maxHostCalls',
                max: limits.maxHostCalls,
              }),
            )
            return
          }
          const appErrorCode = msg.appErrorCode
          if (isErrorCode(appErrorCode)) {
            let details: Record<string, unknown> = {}
            if (typeof msg.appErrorDetailsJson === 'string') {
              try {
                const parsedDetails = JSON.parse(msg.appErrorDetailsJson)
                if (isPlainObject(parsedDetails)) details = parsedDetails
              } catch {
                details = {}
              }
            }
            finishReject(new AppError(appErrorCode, details))
            return
          }
          finishReject(scriptFailure(typeof msg.code === 'string' ? msg.code : undefined))
          return
        }
      })

      child.on('error', () => {
        finishReject(new AppError('SCRIPT_ERROR', {}))
      })
      child.on('close', () => {
        if (settled) return
        if (/heap out of memory|Allocation failed|JavaScript heap/i.test(stderrSample)) {
          finishReject(
            new AppError('SCRIPT_LIMIT_EXCEEDED', { limit: 'memoryMb', max: limits.memoryMb }),
          )
          return
        }
        finishReject(new AppError('SCRIPT_ERROR', {}))
      })
    })
  }

  private async dispatchHostCall(
    method: string,
    inputJson: string,
    locale: Locale,
  ): Promise<string> {
    let input: unknown
    try {
      input = JSON.parse(inputJson)
    } catch {
      throw new AppError('INVALID_ARGUMENT', { field: 'input', reason: 'must be valid JSON' })
    }
    const withLocale = (value: unknown): unknown => {
      if (isPlainObject(value)) return { ...value, lang: locale }
      return value
    }
    switch (method) {
      case 'help': {
        const lang = isPlainObject(input) && typeof input.lang === 'string' ? input.lang : undefined
        return JSON.stringify(
          this.help.getToolHelp(input, negotiateLocale(lang, undefined, locale)),
        )
      }
      case 'listSubtitles': {
        const result = await this.subtitles.listSubtitles(withLocale(input))
        return JSON.stringify(result)
      }
      case 'readSubtitle': {
        const result = await this.subtitles.readSubtitle(withLocale(input), locale)
        return JSON.stringify(result)
      }
      case 'queryEvents': {
        const result = await this.subtitles.queryEvents(withLocale(input), locale)
        return JSON.stringify(result)
      }
      case 'renderPreview': {
        const modified = isPlainObject(input) ? { ...input, delivery: 'file', lang: locale } : input
        const output = await this.render.renderPreview(modified, locale, {})
        return JSON.stringify(output.result)
      }
      case 'writeSubtitle': {
        const result = await this.subtitles.writeSubtitle(withLocale(input), locale)
        return JSON.stringify(result)
      }
      default:
        throw new AppError('INVALID_ARGUMENT', { field: 'method', reason: 'unknown host method' })
    }
  }
}
