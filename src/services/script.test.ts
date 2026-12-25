import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { DEFAULT_CONFIG } from '../config.ts'
import type { ServerConfig } from '../config.ts'
import { serializeError } from '../core/errors.ts'
import type { AppError } from '../core/errors.ts'
import type { AppServices } from '../server/app.ts'
import { closeAppServices, createAppServices } from '../server/app.ts'
import { ScriptService } from './script.ts'

const STYLE_FORMAT =
  'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding'
const EVENT_FORMAT =
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
const STYLE_LINE =
  'Style: Default,Liberation Sans,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2,0,2,20,20,20,1'

const SAMPLE_ASS = [
  '[Script Info]',
  'Title: Script Sample',
  'ScriptType: v4.00+',
  '',
  '[V4+ Styles]',
  STYLE_FORMAT,
  STYLE_LINE,
  '',
  '[Events]',
  EVENT_FORMAT,
  'Dialogue: 0,0:00:00.00,0:00:02.00,Default,Alice,0,0,0,,Hello',
  'Dialogue: 0,0:00:03.00,0:00:04.00,Default,Bob,0,0,0,,World',
].join('\n')

let dir = ''
let services: AppServices

beforeAll(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'subedit-script-'))
  await fs.writeFile(path.join(dir, 'sample.ass'), SAMPLE_ASS, 'utf8')
  const config: ServerConfig = { ...DEFAULT_CONFIG, root: dir }
  services = await createAppServices(config)
})

afterAll(async () => {
  await closeAppServices(services)
  await fs.rm(dir, { recursive: true, force: true })
})

describe('run_script', () => {
  it('evaluates a function expression with args and normalizes undefined to null', async () => {
    const result = await services.script.runScript(
      {
        code: '(ctx, args) => ({ sum: args.a + args.b, label: args.label, ctxType: typeof ctx.readSubtitle })',
        args: { a: 2, b: 3, label: 'x' },
      },
      'en',
    )
    expect(result.result).toEqual({ sum: 5, label: 'x', ctxType: 'function' })
    expect(result.hostCalls).toBe(0)
    expect(typeof result.elapsedMs).toBe('number')

    const nothing = await services.script.runScript({ code: 'async () => {}' }, 'en')
    expect(nothing.result).toBeNull()
  })

  it('exposes constrained ctx host calls inheriting the request locale', async () => {
    const result = await services.script.runScript(
      {
        code: `async (ctx) => {
          const listed = await ctx.listSubtitles({})
          const read = await ctx.readSubtitle({ path: 'sample.ass' })
          const query = await ctx.queryEvents({ path: 'sample.ass', select: ['id'] })
          const help = await ctx.help({ topic: 'overview' })
          return {
            files: listed.files.length,
            events: read.document.events.length,
            rows: query.returned,
            helpLang: help.lang,
            hasRunScript: typeof ctx.runScript,
          }
        }`,
      },
      'zh-Hans-CN',
    )
    expect(result.result).toEqual({
      files: 1,
      events: 2,
      rows: 2,
      helpLang: 'zh-Hans-CN',
      hasRunScript: 'undefined',
    })
    expect(result.hostCalls).toBe(4)
  })

  it('uses the same short navigation in ctx.help as in the MCP tool', async () => {
    const { result } = await services.script.runScript(
      {
        code: "async ctx => [await ctx.help(), await ctx.help({}), await ctx.help({lang:'zh-CN'})]",
      },
      'en',
    )
    const brief = services.help.getToolHelp({}, 'en')
    expect(brief).not.toHaveProperty('topics')
    expect(result).toEqual([brief, brief, services.help.getToolHelp({}, 'zh-Hans-CN')])
  })

  it.each(['null', '{lang:2}'])('rejects invalid ctx.help(%s) arguments', async (input) => {
    await expect(
      services.script.runScript({ code: `async ctx => ctx.help(${input})` }, 'en'),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' })
  })

  it('removes host globals and blocks module loading', async () => {
    const result = await services.script.runScript(
      {
        code: `async () => {
          let dynamicImport = 'loaded'
          try {
            await import('node:fs')
          } catch (error) {
            dynamicImport = 'blocked'
          }
          let evalResult = 'evaluated'
          try {
            evalResult = String(eval('1 + 1'))
          } catch (error) {
            evalResult = 'blocked'
          }
          let functionResult = 'created'
          try {
            functionResult = typeof (new Function('return 1'))()
          } catch (error) {
            functionResult = 'blocked'
          }
          let constructorCall = 'executed'
          try {
            const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
            await AsyncFunction('return 1')()
          } catch (error) {
            constructorCall = 'blocked'
          }
          const constructorsBlocked = [
            (() => {}).constructor,
            [].filter.constructor,
            Object.getPrototypeOf(async function () {}).constructor,
            Object.getPrototypeOf(function* () {}).constructor,
            Object.getPrototypeOf(async function* () {}).constructor,
          ].every((value) => value === undefined)
          return {
            process: typeof process,
            require: typeof require,
            module: typeof module,
            exports: typeof exports,
            fetch: typeof fetch,
            Buffer: typeof Buffer,
            setTimeout: typeof setTimeout,
            Function: typeof Function,
            WebAssembly: typeof WebAssembly,
            evalResult,
            functionResult,
            dynamicImport,
            constructorCall,
            constructorsBlocked,
          }
        }`,
      },
      'en',
    )
    expect(result.result).toEqual({
      process: 'undefined',
      require: 'undefined',
      module: 'undefined',
      exports: 'undefined',
      fetch: 'undefined',
      Buffer: 'undefined',
      setTimeout: 'undefined',
      Function: 'undefined',
      WebAssembly: 'undefined',
      evalResult: 'blocked',
      functionResult: 'blocked',
      dynamicImport: 'blocked',
      constructorCall: 'blocked',
      constructorsBlocked: true,
    })
  })

  it('preserves application error codes for handled and unhandled host errors', async () => {
    const caught = await services.script.runScript(
      {
        code: `async (ctx) => {
          try {
            await ctx.readSubtitle({ path: 'missing.ass' })
          } catch (error) {
            return { code: error.code, hasDetails: typeof error.details === 'object' }
          }
        }`,
      },
      'en',
    )
    expect(caught.result).toEqual({ code: 'NOT_FOUND', hasDetails: true })

    await expect(
      services.script.runScript(
        {
          code: `async (ctx) => ctx.renderPreview({ path: 'missing.ass', timestampMs: 0, viewport: { width: 320, height: 180 } })`,
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('reports syntax, non-function, runtime and serialization failures as SCRIPT_ERROR', async () => {
    const capture = (promise: Promise<unknown>): Promise<AppError> =>
      promise.then(
        () => {
          throw new Error('expected rejection')
        },
        (error: unknown) => error as AppError,
      )

    const syntax = await capture(services.script.runScript({ code: '(ctx) => {' }, 'en'))
    expect(syntax).toMatchObject({ code: 'SCRIPT_ERROR' })
    expect(serializeError(syntax, 'en').message).toBe('Script has a syntax error')

    const notFunction = await capture(services.script.runScript({ code: '42' }, 'en'))
    expect(notFunction).toMatchObject({ code: 'SCRIPT_ERROR' })
    expect(serializeError(notFunction, 'en').message).toBe(
      'Script must evaluate to a function expression',
    )

    const runtime = await capture(
      services.script.runScript({ code: `() => { throw new Error('boom') }` }, 'en'),
    )
    expect(runtime).toMatchObject({ code: 'SCRIPT_ERROR' })
    expect(serializeError(runtime, 'en').message).toBe('Script threw an uncaught error')
    expect(serializeError(runtime, 'zh-Hans-CN').message).toBe('脚本抛出未捕获的错误')

    const unserializable = await capture(
      services.script.runScript(
        { code: '() => { const value = {}; value.self = value; return value }' },
        'en',
      ),
    )
    expect(unserializable).toMatchObject({ code: 'SCRIPT_ERROR' })
    expect(serializeError(unserializable, 'en').message).toBe(
      'Script result is not JSON serializable',
    )
  })

  it('aborts runaway scripts with SCRIPT_TIMEOUT', async () => {
    await expect(
      services.script.runScript(
        { code: '() => { while (true) {} }', limits: { timeoutMs: 300 } },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'SCRIPT_TIMEOUT', details: { timeoutMs: 300 } })
  })

  it('enforces the host call limit even when the script catches the error', async () => {
    await expect(
      services.script.runScript(
        {
          code: `async (ctx) => { for (let i = 0; i < 5; i++) { try { await ctx.listSubtitles({}) } catch (error) {} } return 'done' }`,
          limits: { maxHostCalls: 2 },
        },
        'en',
      ),
    ).rejects.toMatchObject({
      code: 'SCRIPT_LIMIT_EXCEEDED',
      details: { limit: 'maxHostCalls', max: 2 },
    })
  })

  it('enforces code, args and output size limits', async () => {
    await expect(
      services.script.runScript(
        { code: `() => 'x'.repeat(1000)`, limits: { maxOutputBytes: 100 } },
        'en',
      ),
    ).rejects.toMatchObject({
      code: 'SCRIPT_LIMIT_EXCEEDED',
      details: { limit: 'maxOutputBytes', maxBytes: 100 },
    })

    await expect(
      services.script.runScript(
        { code: '() => 1', args: { big: 'x'.repeat(1024 * 1024 + 10) } },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'SCRIPT_LIMIT_EXCEEDED', details: { limit: 'argsBytes' } })

    await expect(
      services.script.runScript({ code: 'a'.repeat(64 * 1024 + 1) }, 'en'),
    ).rejects.toMatchObject({
      code: 'SCRIPT_LIMIT_EXCEEDED',
      details: { limit: 'codeBytes', maxBytes: 65536 },
    })
  })

  it('enforces the memory limit', async () => {
    await expect(
      services.script.runScript(
        {
          code: '() => { const items = []; for (;;) { items.push(new Array(1024 * 1024).fill(0)) } }',
          limits: { memoryMb: 8 },
        },
        'en',
      ),
    ).rejects.toMatchObject({
      code: 'SCRIPT_LIMIT_EXCEEDED',
      details: { limit: 'memoryMb', max: 8 },
    })
  }, 15000)

  it('validates input and honors the disabled flag', async () => {
    await expect(services.script.runScript({ code: '' }, 'en')).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    })
    await expect(
      services.script.runScript({ code: '() => 1', extra: true }, 'en'),
    ).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    })
    await expect(
      services.script.runScript({ code: '() => 1', limits: { timeoutMs: 0 } }, 'en'),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' })
    await expect(
      services.script.runScript({ code: '() => 1', limits: { maxCalls: 1 } }, 'en'),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' })
    await expect(
      services.script.runScript({ code: '() => 1', limits: { timeoutMs: 999999 } }, 'en'),
    ).resolves.toMatchObject({ result: 1 })

    const disabled = new ScriptService(
      { ...services.config, scriptEnabled: false },
      services.subtitles,
      services.render,
      services.help,
    )
    await expect(disabled.runScript({ code: '() => 1' }, 'en')).rejects.toMatchObject({
      code: 'SCRIPT_DISABLED',
    })
  })
})
