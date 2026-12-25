import { DEFAULT_CONFIG, MCP_PROTOCOL_VERSION, type ServerConfig } from '../config.ts'
import { AppError, ERROR_CODES, WARNING_CODES } from '../core/errors.ts'
import type { ErrorCode, WarningCode } from '../core/errors.ts'
import { isPlainObject } from '../core/json.ts'
import type { QueryField } from '../core/query/ast.ts'
import { NUMERIC_QUERY_FIELDS, QUERY_FIELDS } from '../core/query/ast.ts'
import type { Locale } from '../i18n/locales.ts'
import { LOCALES } from '../i18n/locales.ts'
import type { MessageKey } from '../i18n/messages.ts'
import { t } from '../i18n/messages.ts'
import type { ToolName } from '../tools/metadata.ts'
import {
  buildInputSchema,
  buildOutputSchema,
  CLI_OPTIONS,
  enabledTools,
  STATIC_TOPICS,
  TOOL_ERRORS,
  TOOL_RELATED,
  toolDescription,
  toolExample,
  toolTitle,
  workflowSteps,
} from '../tools/metadata.ts'

export const HELP_SECTIONS = ['summary', 'input', 'output', 'errors', 'examples', 'all'] as const
export type HelpSection = (typeof HELP_SECTIONS)[number]

type HelpConfig = Pick<
  ServerConfig,
  | 'renderEnabled'
  | 'scriptEnabled'
  | 'renderMaxWidth'
  | 'renderMaxHeight'
  | 'readOnly'
  | 'scriptTimeoutMs'
  | 'scriptMemoryMb'
>

export interface HelpInput {
  topic?: string
  section?: HelpSection
  lang?: string
}

export interface HelpTopicInfo {
  id: string
  title: string
  summary: string
}

export interface HelpResult {
  topic: string
  lang: string
  availableLocales: string[]
  title: string
  summary: string
  content: string
  topics?: HelpTopicInfo[]
  related: string[]
}

/** Plain-text consumers don't see the structured list of tool descriptions. */
export function helpMarkdown(result: HelpResult): string {
  if (result.topic !== 'tools' || !result.topics) return result.content
  const list = result.topics.map(({ id, summary }) => `- ${id} — ${summary}`)
  return ['# ' + result.title, '', ...list].join('\n')
}

interface TopicSections {
  summary: string
  input?: string
  output?: string
  errors?: string
  examples?: string
}

function invalid(field: string, reason: string): AppError {
  return new AppError('INVALID_ARGUMENT', { field, reason })
}

function heading(locale: Locale, key: MessageKey): string {
  return `## ${t(locale, key)}`
}

function codeBlock(content: string, language = ''): string {
  return `\`\`\`${language}\n${content}\n\`\`\``
}

function escapeCell(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\n', ' ')
}

function table(headers: string[], rows: string[][]): string {
  const lines = [
    `| ${headers.map(escapeCell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
  ]
  for (const row of rows) lines.push(`| ${row.map(escapeCell).join(' | ')} |`)
  return lines.join('\n')
}

function schemaSection(schema: Record<string, unknown>, compact: boolean): string {
  if (!compact) return codeBlock(JSON.stringify(schema), 'json')
  const properties = isPlainObject(schema.properties) ? schema.properties : {}
  const required = new Set(Array.isArray(schema.required) ? schema.required : [])
  return Object.keys(properties)
    .map((field) => (required.has(field) ? field : field + '?'))
    .join(', ')
}

function errorListSection(codes: ErrorCode[], locale: Locale): string {
  const rows = codes.map((code) => [code, t(locale, `error.${code}` as MessageKey)])
  return table([t(locale, 'help.table.code'), t(locale, 'help.table.meaning')], rows)
}

function commandUsage(locale: Locale): string {
  return [
    t(locale, 'help.options.intro'),
    '',
    'Aegisub Web (WebSocket `/ws`, MCP `/mcp`)',
    codeBlock(
      'subtitle-edit-mcp relay [--host <host>] [--port <port>] [--token <token>] [--lang <locale>]',
    ),
    t(locale, 'cli.relayPairing'),
    codeBlock('aegisub-mcp ws://127.0.0.1:7801/ws <code>'),
  ].join('\n')
}

function optionTableSection(locale: Locale): string {
  const rows = CLI_OPTIONS.map((option) => [
    option.value ? `${option.name} ${option.value}` : option.name,
    option.defaultValue ?? '',
    t(locale, option.descriptionKey),
  ])
  return table(
    [
      t(locale, 'help.table.option'),
      t(locale, 'help.table.default'),
      t(locale, 'help.table.description'),
    ],
    rows,
  )
}

function queryFieldsTable(locale: Locale): string {
  const rows = QUERY_FIELDS.map((field) => {
    const description = t(locale, `help.field.${field}` as MessageKey)
    let type: string
    if (field === 'type') type = t(locale, 'help.field.typeValues')
    else if (
      field === 'id' ||
      field === 'path' ||
      field === 'style' ||
      field === 'name' ||
      field === 'effect'
    ) {
      type = t(locale, 'help.field.string')
    } else if (field === 'text' || field === 'plainText') type = t(locale, 'help.field.string')
    else if (NUMERIC_QUERY_FIELDS.has(field as QueryField)) type = t(locale, 'help.field.int')
    else type = t(locale, 'help.field.string')
    return [field, type, description]
  })
  return table(
    [
      t(locale, 'help.table.field'),
      t(locale, 'help.table.type'),
      t(locale, 'help.table.description'),
    ],
    rows,
  )
}

function topicSummary(id: string, locale: Locale, config: HelpConfig): string {
  if (id === 'render' && !config.renderEnabled) return t(locale, 'error.RENDER_DISABLED')
  if (id === 'script' && !config.scriptEnabled) return t(locale, 'error.SCRIPT_DISABLED')
  return t(locale, `help.topic.${id}.summary` as MessageKey)
}

function toolTopics(locale: Locale, config: HelpConfig): HelpTopicInfo[] {
  return enabledTools(config).map((tool) => ({
    id: 'tool:' + tool,
    title: toolTitle(tool, locale),
    summary: toolDescription(tool, locale, config),
  }))
}

function topicList(locale: Locale, config: HelpConfig): HelpTopicInfo[] {
  const items: HelpTopicInfo[] = []
  for (const id of STATIC_TOPICS) {
    items.push({
      id,
      title: t(locale, `help.topic.${id}.title` as MessageKey),
      summary: topicSummary(id, locale, config),
    })
  }
  items.push(...toolTopics(locale, config))
  for (const option of CLI_OPTIONS) {
    items.push({
      id: `option:${option.name}`,
      title: option.name,
      summary: t(locale, option.descriptionKey),
    })
  }
  return items
}

function unknownTopic(topic: string, config: HelpConfig): AppError {
  const ids: string[] = [...STATIC_TOPICS]
  for (const tool of enabledTools(config)) ids.push(`tool:${tool}`)
  for (const option of CLI_OPTIONS) ids.push(`option:${option.name}`)
  return new AppError('TOPIC_NOT_FOUND', { topic, availableTopics: ids })
}

function resolveOptionTopic(
  topic: string,
): { option: (typeof CLI_OPTIONS)[number]; canonical: string } | undefined {
  let name = topic.slice('option:'.length)
  if (!name.startsWith('--')) name = `--${name}`
  const option = CLI_OPTIONS.find((item) => item.name === name)
  if (!option) return undefined
  return { option, canonical: `option:${option.name}` }
}

function filterEnabledRelated(topics: string[], config: HelpConfig): string[] {
  const tools = new Set(enabledTools(config))
  return topics.filter((topic) => {
    if (!topic.startsWith('tool:')) return true
    return tools.has(topic.slice('tool:'.length) as ToolName)
  })
}

function staticRelated(topic: string, config: HelpConfig): string[] {
  switch (topic) {
    case 'overview':
      return ['workflow', 'tools', 'options', 'i18n']
    case 'workflow':
      return enabledTools(config)
        .filter((tool) => tool !== 'help' && (tool !== 'write_subtitle' || !config.readOnly))
        .map((tool) => 'tool:' + tool)
    case 'tools':
      return enabledTools(config).map((tool) => `tool:${tool}`)
    case 'options':
      return ['overview', 'i18n']
    case 'query':
      return ['tool:query_events', 'tool:run_script', 'concepts']
    case 'render':
      return ['tool:render_preview', 'tool:write_subtitle', 'workflow']
    case 'script':
      return ['tool:run_script', 'tool:query_events', 'tool:write_subtitle']
    case 'encoding':
      return ['concepts', 'tool:read_subtitle', 'tool:write_subtitle']
    case 'errors':
      return ['tool:help', 'i18n', 'overview']
    case 'i18n':
      return ['tool:help', 'overview']
    case 'concepts':
      return ['encoding', 'tool:read_subtitle', 'tool:write_subtitle']
    default:
      return []
  }
}

function buildStaticSections(
  topic: string,
  locale: Locale,
  config: HelpConfig,
  section: HelpSection,
): TopicSections {
  const summary = topicSummary(topic, locale, config)
  switch (topic) {
    case 'overview': {
      const guide = t(locale, 'help.hint')
      if (section === 'summary') return { summary: guide }
      const content = [
        t(locale, 'help.overview.intro', { version: MCP_PROTOCOL_VERSION }),
        guide,
        '',
        `### ${t(locale, 'help.overview.commandsHeading')}`,
        commandUsage(locale),
        '',
        `### ${t(locale, 'help.overview.toolsHeading')}`,
        enabledTools(config).join(', '),
        '',
        `### ${t(locale, 'help.overview.topicsHeading')}`,
        STATIC_TOPICS.join(', '),
        '',
        `### ${t(locale, 'help.overview.endpointHeading')}`,
        '`POST /mcp` · `GET /help?topic=tools` (JSON, Markdown `Accept: text/markdown`) · `GET /healthz`',
      ]
      if (config.renderEnabled) content.push('`GET /renders/{id}?expires=&sig=`')
      return { summary: content.join('\n') }
    }
    case 'workflow': {
      return { summary: workflowSteps(locale, config) }
    }
    case 'tools': {
      return {
        summary: [t(locale, 'help.tools.intro'), enabledTools(config).join(', ')].join('\n'),
      }
    }
    case 'options': {
      return { summary: commandUsage(locale), input: optionTableSection(locale) }
    }
    case 'query': {
      const content = [
        t(locale, 'help.query.intro'),
        '',
        `### ${t(locale, 'help.query.fieldsHeading')}`,
        queryFieldsTable(locale),
        '',
        `### ${t(locale, 'help.query.operatorsHeading')}`,
        t(locale, 'help.query.operators'),
        '',
        `### ${t(locale, 'help.query.limitsHeading')}`,
        t(locale, 'help.query.limits'),
        '',
        t(locale, 'help.query.exampleNote'),
      ].join('\n')
      return {
        summary: content,
        errors: errorListSection(['QUERY_TOO_COMPLEX', 'INVALID_ARGUMENT'], locale),
        examples: codeBlock(toolExample('query_events', config), 'json'),
      }
    }
    case 'render': {
      if (!config.renderEnabled) return { summary }
      const content = [
        `### ${t(locale, 'help.render.modesHeading')}`,
        t(locale, 'help.render.modes'),
        '',
        `### ${t(locale, 'help.render.backgroundHeading')}`,
        t(locale, 'help.render.background'),
        '',
        `### ${t(locale, 'help.render.browserHeading')}`,
        t(locale, 'help.render.browser'),
        '',
        `### ${t(locale, 'help.render.deliveryHeading')}`,
        t(locale, 'help.render.delivery'),
      ].join('\n')
      return {
        summary: content,
        errors: errorListSection(TOOL_ERRORS.render_preview, locale),
        examples: codeBlock(toolExample('render_preview', config), 'json'),
      }
    }
    case 'script': {
      if (!config.scriptEnabled) return { summary }
      const methods = ['help', 'listSubtitles', 'readSubtitle', 'queryEvents']
      if (config.renderEnabled) methods.push('renderPreview (delivery=file)')
      if (!config.readOnly) methods.push('writeSubtitle')
      const content = [
        t(locale, 'help.script.intro'),
        '',
        `### ${t(locale, 'help.script.ctxHeading')}`,
        t(locale, 'help.script.ctx', { methods: methods.join(', ') }),
        '',
        `### ${t(locale, 'help.script.limitsHeading')}`,
        t(locale, 'help.script.limits', {
          timeoutMs: config.scriptTimeoutMs,
          memoryMb: config.scriptMemoryMb,
        }),
      ].join('\n')
      return {
        summary: content,
        errors: errorListSection(TOOL_ERRORS.run_script, locale),
        examples: codeBlock(toolExample('run_script', config), 'json'),
      }
    }
    case 'encoding': {
      return {
        summary: t(locale, 'help.encoding.body'),
        errors: errorListSection(['UNSUPPORTED_ENCODING'], locale),
      }
    }
    case 'errors': {
      const errorRows = ERROR_CODES.map((code) => [code, t(locale, `error.${code}` as MessageKey)])
      const warningRows = WARNING_CODES.map((code) => [
        code,
        t(locale, `warn.${code}` as MessageKey),
      ])
      const errors = [
        `### ${t(locale, 'help.errors.codesHeading')}`,
        table([t(locale, 'help.table.code'), t(locale, 'help.table.meaning')], errorRows),
        '',
        `### ${t(locale, 'help.errors.warningsHeading')}`,
        table([t(locale, 'help.table.code'), t(locale, 'help.table.meaning')], warningRows),
      ].join('\n')
      return { summary: t(locale, 'help.errors.intro'), errors }
    }
    case 'i18n': {
      const content = [
        t(locale, 'help.i18n.intro'),
        '',
        t(locale, 'help.i18n.advice'),
        '',
        `### ${t(locale, 'help.i18n.priorityHeading')}`,
        t(locale, 'help.i18n.priority'),
        '',
        `### ${t(locale, 'help.i18n.matchingHeading')}`,
        t(locale, 'help.i18n.matching'),
        '',
        `### ${t(locale, 'help.i18n.scopeHeading')}`,
        t(locale, 'help.i18n.scope'),
      ].join('\n')
      return { summary: content }
    }
    case 'concepts': {
      return { summary: t(locale, 'help.concepts.body') }
    }
    default:
      return { summary }
  }
}

function buildToolSections(
  tool: ToolName,
  locale: Locale,
  config: HelpConfig,
  compact: boolean,
): TopicSections {
  const description = toolDescription(tool, locale, config)
  const noWrite = config.readOnly && tool === 'write_subtitle'
  const summary = [description]
  if (compact) summary.push(t(locale, 'help.tool.schema'))
  const result: TopicSections = {
    summary: summary.join('\n'),
    input: schemaSection(buildInputSchema(tool, locale, config), compact),
    output: schemaSection(buildOutputSchema(tool), compact),
    errors: compact ? TOOL_ERRORS[tool].join(', ') : errorListSection(TOOL_ERRORS[tool], locale),
  }
  if (!noWrite) result.examples = codeBlock(toolExample(tool, config), 'json')
  return result
}

function assembleContent(
  locale: Locale,
  title: string,
  sections: TopicSections,
  requested: HelpSection,
): string {
  const order: Array<{ key: Exclude<HelpSection, 'all'>; headingKey: MessageKey }> = [
    { key: 'summary', headingKey: 'help.heading.summary' },
    { key: 'input', headingKey: 'help.heading.input' },
    { key: 'output', headingKey: 'help.heading.output' },
    { key: 'errors', headingKey: 'help.heading.errors' },
    { key: 'examples', headingKey: 'help.heading.examples' },
  ]
  const keys = requested === 'all' ? order.map((item) => item.key) : [requested]
  const parts: string[] = [`# ${title}`]
  let added = 0
  for (const key of keys) {
    const body = sections[key]
    if (!body) continue
    const meta = order.find((item) => item.key === key)!
    parts.push('', heading(locale, meta.headingKey), '', body)
    added += 1
  }
  if (added === 0) parts.push('', t(locale, 'help.value.none'))
  return parts.join('\n')
}

export class HelpService {
  private readonly config: HelpConfig

  constructor(config: Partial<HelpConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  /** MCP and ctx.help use short navigation. CLI and GET /help keep the full overview. */
  getToolHelp(input: unknown, locale: Locale): HelpResult {
    if (isPlainObject(input) && input.topic === undefined && input.section === undefined) {
      return this.getHelp({ ...input, section: 'summary' }, locale)
    }
    return this.getHelp(input, locale)
  }

  getHelp(input: unknown, locale: Locale): HelpResult {
    if (!isPlainObject(input)) throw invalid('input', 'must be an object')
    for (const key of Object.keys(input)) {
      if (!['topic', 'section', 'lang'].includes(key)) throw invalid(key, 'unknown property')
    }
    if (input.topic !== undefined && typeof input.topic !== 'string')
      throw invalid('topic', 'must be a string')
    if (input.section !== undefined && typeof input.section !== 'string')
      throw invalid('section', 'must be a string')
    if (input.lang !== undefined && typeof input.lang !== 'string')
      throw invalid('lang', 'must be a string')
    const sectionInput = (input.section as string | undefined) ?? 'all'
    if (!(HELP_SECTIONS as readonly string[]).includes(sectionInput)) {
      throw invalid('section', 'must be summary, input, output, errors, examples, or all')
    }
    const section = sectionInput as HelpSection
    const topicInput = (input.topic as string | undefined) ?? 'overview'
    const config = this.config

    let canonicalTopic = topicInput
    let title: string
    let summary: string
    let sections: TopicSections
    let related: string[]

    if ((STATIC_TOPICS as readonly string[]).includes(topicInput)) {
      title = t(locale, `help.topic.${topicInput}.title` as MessageKey)
      summary = topicSummary(topicInput, locale, config)
      sections = buildStaticSections(topicInput, locale, config, section)
      related = filterEnabledRelated(staticRelated(topicInput, config), config)
    } else if (topicInput.startsWith('tool:')) {
      const name = topicInput.slice('tool:'.length)
      const tools = enabledTools(config)
      if (!(tools as string[]).includes(name)) throw unknownTopic(topicInput, config)
      const tool = name as ToolName
      canonicalTopic = `tool:${tool}`
      title = toolTitle(tool, locale)
      summary = toolDescription(tool, locale, config)
      sections = buildToolSections(tool, locale, config, input.section === undefined)
      related = filterEnabledRelated(TOOL_RELATED[tool], config)
    } else if (topicInput.startsWith('option:')) {
      const resolved = resolveOptionTopic(topicInput)
      if (!resolved) throw unknownTopic(topicInput, config)
      canonicalTopic = resolved.canonical
      title = resolved.option.name
      summary = t(locale, resolved.option.descriptionKey)
      sections = { summary }
      related = ['options', 'overview']
    } else {
      throw unknownTopic(topicInput, config)
    }

    const content = assembleContent(locale, title, sections, section)
    const result: HelpResult = {
      topic: canonicalTopic,
      lang: locale,
      availableLocales: [...LOCALES],
      title,
      summary,
      content,
      related,
    }
    if (section === 'all') {
      if (canonicalTopic === 'overview') result.topics = topicList(locale, config)
      if (canonicalTopic === 'tools') result.topics = toolTopics(locale, config)
    }
    return result
  }
}

export type { WarningCode }
