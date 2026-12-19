import { describe, expect, it } from 'vitest'

import { DEFAULT_CONFIG } from '../config.ts'
import { AppError } from '../core/errors.ts'
import { LOCALES } from '../i18n/locales.ts'
import { CLI_OPTIONS, STATIC_TOPICS } from '../tools/metadata.ts'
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
    expect(tools.topics?.length).toBe(topicIds.length)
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
    const full = service.getHelp({ topic: 'tool:query_events' }, 'en')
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
