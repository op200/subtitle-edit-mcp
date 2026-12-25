import { describe, expect, it } from 'vitest'

import { DEFAULT_CONFIG } from '../config.ts'
import { AppError } from '../core/errors.ts'
import { LOCALES } from '../i18n/locales.ts'
import { t } from '../i18n/messages.ts'
import {
  buildInputSchema,
  buildOutputSchema,
  CLI_OPTIONS,
  serverInstructions,
  STATIC_TOPICS,
  TOOL_ORDER,
  toolDescription,
} from '../tools/metadata.ts'
import { HelpService } from './help.ts'

const service = new HelpService(DEFAULT_CONFIG)
const ALL_TOOLS = [
  'help',
  'list_subtitles',
  'read_subtitle',
  'query_events',
  'render_preview',
  'write_subtitle',
  'run_script',
]

function expectAppError(fn: () => unknown, code: string): AppError {
  try {
    fn()
  } catch (error) {
    expect(error).toBeInstanceOf(AppError)
    const appError = error as AppError
    expect(appError.code).toBe(code)
    return appError
  }
  throw new Error('expected AppError')
}

describe('HelpService', () => {
  it.each(LOCALES)('keeps discovery, navigation and tool reference concise in %s', (lang) => {
    const brief = service.getToolHelp({ lang }, lang)
    expect(brief.topics).toBeUndefined()
    for (const id of ['tools', 'tool:<name>', 'options', 'overview', 'examples']) {
      expect(brief.content).toContain(id)
    }
    expect(JSON.stringify(brief).length).toBeLessThan(800)
    expect(serverInstructions(lang, DEFAULT_CONFIG).length).toBeLessThan(450)
    for (const name of TOOL_ORDER) {
      expect(toolDescription(name, lang).length).toBeLessThan(130)
      const reference = service.getHelp({ topic: 'tool:' + name }, lang)
      expect(reference.content.length).toBeLessThan(1100)
      expect(reference.content).toContain('section="input"')
      expect(reference.content).toContain('"output"')
      expect(reference.content).toContain('lang?')
      expect(reference.content).not.toContain('additionalProperties')
    }
  })

  it('uses the registered JSON schemas for explicit input, output and all sections', () => {
    const config = { ...DEFAULT_CONFIG, renderMaxWidth: 321, renderMaxHeight: 234 }
    const constrained = new HelpService(config)
    for (const tool of TOOL_ORDER) {
      const topic = 'tool:' + tool
      const schemas = {
        input: buildInputSchema(tool, 'zh-Hans-CN', config),
        output: buildOutputSchema(tool),
      }
      const full = constrained.getHelp({ topic, section: 'all' }, 'zh-Hans-CN')
      for (const [section, schema] of Object.entries(schemas)) {
        const part = constrained.getHelp({ topic, section }, 'zh-Hans-CN')
        expect(part.content).toContain(JSON.stringify(schema))
        expect(full.content).toContain(JSON.stringify(schema))
        expect(part.content).not.toContain('| --- |')
      }
    }
  })

  it('keeps both rendering examples within the configured viewport limits', () => {
    const constrained = new HelpService({
      ...DEFAULT_CONFIG,
      renderMaxWidth: 64,
      renderMaxHeight: 127,
    })
    for (const topic of ['render', 'tool:render_preview']) {
      const help = constrained.getHelp({ topic, section: 'examples' }, 'en')
      const example = JSON.parse(help.content.split('\n').at(-2)!) as Record<string, unknown>
      expect(example.viewport).toEqual({ width: 64, height: 127 })
    }
  })

  it.each(LOCALES)('only recommends available operations in %s', (lang) => {
    const config = { ...DEFAULT_CONFIG, renderEnabled: false, scriptEnabled: false, readOnly: true }
    const restricted = new HelpService(config)
    const workflow = restricted.getHelp({ topic: 'workflow' }, lang)
    for (const text of [serverInstructions(lang, config), JSON.stringify(workflow)]) {
      expect(text).toContain(t(lang, 'error.READ_ONLY'))
      expect(text).not.toMatch(/render_preview|run_script|write_subtitle/)
    }
    const index = restricted.getHelp({ topic: 'overview' }, lang)
    expect(JSON.stringify(index)).not.toMatch(/render_preview|run_script/)
    const tools = restricted.getHelp({ topic: 'tools' }, lang)
    expect(tools.topics?.map(({ id }) => id)).toEqual(tools.related)
    expect(JSON.stringify(tools)).not.toMatch(/render_preview|run_script/)
    for (const topic of ['script', 'render']) {
      const info = restricted.getHelp({ topic }, lang)
      expect(info.summary).toBe(
        t(lang, topic === 'script' ? 'error.SCRIPT_DISABLED' : 'error.RENDER_DISABLED'),
      )
      expect(info.content).not.toContain('```json')
    }
    const scriptConfig = {
      ...config,
      scriptEnabled: true,
      scriptTimeoutMs: 1234,
      scriptMemoryMb: 25,
    }
    const scriptHelp = new HelpService(scriptConfig).getHelp({ topic: 'script' }, lang)
    expect(scriptHelp.content).not.toMatch(/renderPreview|writeSubtitle/)
    expect(scriptHelp.content).toContain('queryEvents')
    expect(scriptHelp.content).toContain('1234')
    expect(scriptHelp.content).toContain('25')
    expect(serverInstructions(lang, scriptConfig)).toContain('run_script')
    expect(serverInstructions(lang, { ...config, renderEnabled: true })).toContain('render_preview')
  })

  it('serves every static topic with title, summary and content', () => {
    for (const topic of STATIC_TOPICS) {
      const result = service.getHelp({ topic }, 'en')
      expect(result.topic).toBe(topic)
      expect(result.lang).toBe('en')
      expect(result.availableLocales).toEqual([...LOCALES])
      expect(result.title.length).toBeGreaterThan(0)
      expect(result.summary.length).toBeGreaterThan(0)
      expect(result.content.startsWith(`# ${result.title}`)).toBe(true)
      expect(result.content.length).toBeGreaterThan(20)
    }
    const overview = service.getHelp({ topic: 'overview' }, 'en')
    const topicIds = overview.topics?.map((entry) => entry.id) ?? []
    expect(topicIds).toEqual([
      ...STATIC_TOPICS,
      ...ALL_TOOLS.map((tool) => `tool:${tool}`),
      ...CLI_OPTIONS.map((option) => `option:${option.name}`),
    ])
    expect(overview.related.length).toBeGreaterThan(0)
    const tools = service.getHelp({ topic: 'tools' }, 'en')
    expect(tools.topics).toEqual(overview.topics?.filter(({ id }) => id.startsWith('tool:')))
    expect(service.getHelp({ topic: 'tools', section: 'summary' }, 'en').topics).toBeUndefined()
    expect(tools.related).toEqual(ALL_TOOLS.map((tool) => `tool:${tool}`))
    // overview includes command usage with literal CLI syntax
    expect(overview.content).toContain('subtitle-edit-mcp')
  })

  it('documents every enabled tool and CLI option topic', () => {
    for (const tool of ALL_TOOLS) {
      const result = service.getHelp({ topic: `tool:${tool}` }, 'en')
      expect(result.topic).toBe(`tool:${tool}`)
      expect(result.related).not.toContain(`tool:${tool}`)
      const headings = result.content.match(/^## /gm) ?? []
      expect(headings.length).toBeGreaterThanOrEqual(4)
      expect(result.content).toContain('```')
    }
    const options = service.getHelp({ topic: 'options' }, 'en')
    for (const option of CLI_OPTIONS) {
      expect(options.content).toContain(option.name)
      const result = service.getHelp({ topic: `option:${option.name}` }, 'en')
      expect(result.topic).toBe(`option:${option.name}`)
      expect(result.title).toBe(option.name)
      expect(result.summary.length).toBeGreaterThan(0)
      expect(result.content).toContain(option.name)
      expect(result.related).toEqual(['options', 'overview'])
    }
  })

  it('filters sections and localizes content', () => {
    const full = service.getHelp({ topic: 'tool:query_events', section: 'all' }, 'en')
    const inputOnly = service.getHelp({ topic: 'tool:query_events', section: 'input' }, 'en')
    expect((full.content.match(/^## /gm) ?? []).length).toBe(5)
    expect((inputOnly.content.match(/^## /gm) ?? []).length).toBe(1)
    expect(inputOnly.content.length).toBeLessThan(full.content.length)
    const examplesOnly = service.getHelp({ topic: 'query', section: 'examples' }, 'en')
    expect((examplesOnly.content.match(/^## /gm) ?? []).length).toBe(1)
    const summaryOnly = service.getHelp({ topic: 'concepts', section: 'summary' }, 'en')
    expect((summaryOnly.content.match(/^## /gm) ?? []).length).toBe(1)
    expect(summaryOnly.content).toContain('## Summary')
    const toolSummary = service.getHelp({ topic: 'tool:query_events', section: 'summary' }, 'en')
    expect((toolSummary.content.match(/^## /gm) ?? []).length).toBe(1)
    expect(toolSummary.content.length).toBeLessThan(full.content.length)

    const zh = service.getHelp({ topic: 'query', lang: 'zh-Hans-CN' }, 'zh-Hans-CN')
    const en = service.getHelp({ topic: 'query' }, 'en')
    expect(zh.lang).toBe('zh-Hans-CN')
    expect(zh.title).not.toBe(en.title)
    expect(zh.summary).not.toBe(en.summary)
    expect(zh.content).not.toBe(en.content)

    const errors = service.getHelp({ topic: 'errors' }, 'en')
    expect(errors.content).toContain('UNSUPPORTED_ENCODING')
    expect(errors.content).toContain('ENCODING_NO_BOM')
  })

  it('hides disabled tools from topics, related lists and tool topics', () => {
    const restricted = new HelpService({
      ...DEFAULT_CONFIG,
      renderEnabled: false,
      scriptEnabled: false,
    })
    const overview = restricted.getHelp({ topic: 'overview' }, 'en')
    const topicIds = overview.topics?.map((entry) => entry.id) ?? []
    expect(topicIds).not.toContain('tool:render_preview')
    expect(topicIds).not.toContain('tool:run_script')
    expect(topicIds).toContain('tool:query_events')

    const workflow = restricted.getHelp({ topic: 'workflow' }, 'en')
    expect(workflow.related).not.toContain('tool:render_preview')
    expect(workflow.related).not.toContain('tool:run_script')
    expect(workflow.related).toContain('tool:write_subtitle')
    const enabledWorkflow = service.getHelp({ topic: 'workflow' }, 'en')
    expect(enabledWorkflow.related).toContain('tool:render_preview')
    expect(enabledWorkflow.related).toContain('tool:run_script')

    const error = expectAppError(
      () => restricted.getHelp({ topic: 'tool:render_preview' }, 'en'),
      'TOPIC_NOT_FOUND',
    )
    expect(error.details.topic).toBe('tool:render_preview')
    const available = error.details.availableTopics
    expect(Array.isArray(available)).toBe(true)
    if (Array.isArray(available)) {
      expect(available).not.toContain('tool:render_preview')
      expect(available).toContain('option:--root')
    }
  })

  it('validates input and reports unknown topics with available topics', () => {
    expect(
      expectAppError(() => service.getHelp(null, 'en'), 'INVALID_ARGUMENT').details.field,
    ).toBe('input')
    expect(
      expectAppError(() => service.getHelp({ topic: 5 }, 'en'), 'INVALID_ARGUMENT').details.field,
    ).toBe('topic')
    expect(
      expectAppError(
        () => service.getHelp({ topic: 'query', section: 'bogus' }, 'en'),
        'INVALID_ARGUMENT',
      ).details.field,
    ).toBe('section')
    expect(
      expectAppError(
        () => service.getHelp({ topic: 'query', extra: true }, 'en'),
        'INVALID_ARGUMENT',
      ).details.field,
    ).toBe('extra')

    const unknown = expectAppError(
      () => service.getHelp({ topic: 'does-not-exist' }, 'en'),
      'TOPIC_NOT_FOUND',
    )
    expect(unknown.details.topic).toBe('does-not-exist')
    const available = unknown.details.availableTopics
    expect(Array.isArray(available)).toBe(true)
    if (Array.isArray(available)) {
      expect(available).toContain('overview')
      expect(available).toContain('tool:help')
      expect(available).toContain('option:--port')
    }
  })
})
