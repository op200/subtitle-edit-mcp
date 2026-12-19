import type { ServerConfig } from '../config.ts'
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
  TOOL_EXAMPLES,
  TOOL_PARAMS,
  TOOL_RELATED,
  toolDescription,
  toolTitle,
} from '../tools/metadata.ts'

export const HELP_SECTIONS = ['summary', 'input', 'output', 'errors', 'examples', 'all'] as const
export type HelpSection = (typeof HELP_SECTIONS)[number]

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

function typeLabel(schema: unknown): string {
  if (!isPlainObject(schema)) return 'any'
  if (
    typeof schema.const === 'string' ||
    typeof schema.const === 'number' ||
    typeof schema.const === 'boolean'
  ) {
    return JSON.stringify(schema.const)
  }
  if (Array.isArray(schema.enum)) return schema.enum.map((value) => String(value)).join(' | ')
  if (typeof schema.type === 'string') {
    if (schema.type === 'array') {
      const item = isPlainObject(schema.items) ? typeLabel(schema.items) : 'any'
      return `array<${item}>`
    }
    return schema.type
  }
  if (Array.isArray(schema.anyOf)) return schema.anyOf.map(typeLabel).join(' | ')
  if (Array.isArray(schema.oneOf)) return 'object'
  if (schema.$ref) return 'object'
  return 'any'
}

function outputFieldsSection(tool: ToolName, locale: Locale): string {
  const schema = buildOutputSchema(tool)
  const properties = isPlainObject(schema.properties) ? schema.properties : {}
  const required = new Set(Array.isArray(schema.required) ? (schema.required as string[]) : [])
  const rows = Object.entries(properties).map(([name, property]) => [
    name,
    typeLabel(property),
    t(locale, required.has(name) ? 'help.value.yes' : 'help.value.no'),
  ])
  const header = table(
    [
      t(locale, 'help.table.parameter'),
      t(locale, 'help.table.type'),
      t(locale, 'help.table.required'),
    ],
    rows,
  )
  return `${header}\n\n${codeBlock(JSON.stringify(schema, null, 2), 'json')}`
}

function inputSection(tool: ToolName, locale: Locale, config: ServerConfig): string {
  const rows = TOOL_PARAMS[tool].map((param) => [
    param.name,
    param.type,
    t(locale, param.required ? 'help.value.yes' : 'help.value.no'),
    t(locale, param.descriptionKey),
  ])
  const paramTable = table(
    [
      t(locale, 'help.table.parameter'),
      t(locale, 'help.table.type'),
      t(locale, 'help.table.required'),
      t(locale, 'help.table.description'),
    ],
    rows,
  )
  const invocation = t(locale, 'help.tool.invocation', { name: tool })
  const schemaBlock = codeBlock(
    JSON.stringify(buildInputSchema(tool, locale, config), null, 2),
    'json',
  )
  return `${invocation}\n\n${paramTable}\n\n${schemaBlock}`
}

function errorListSection(codes: ErrorCode[], locale: Locale): string {
  const rows = codes.map((code) => [code, t(locale, `error.${code}` as MessageKey)])
  return table([t(locale, 'help.table.code'), t(locale, 'help.table.meaning')], rows)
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

function topicList(locale: Locale, config: ServerConfig): HelpTopicInfo[] {
  const items: HelpTopicInfo[] = []
  for (const id of STATIC_TOPICS) {
    items.push({
      id,
      title: t(locale, `help.topic.${id}.title` as MessageKey),
      summary: t(locale, `help.topic.${id}.summary` as MessageKey),
    })
  }
  for (const tool of enabledTools(config)) {
    items.push({
      id: `tool:${tool}`,
      title: toolTitle(tool, locale),
      summary: toolDescription(tool, locale),
    })
  }
  for (const option of CLI_OPTIONS) {
    items.push({
      id: `option:${option.name}`,
      title: option.name,
      summary: t(locale, option.descriptionKey),
    })
  }
  return items
}

function availableTopicIds(config: ServerConfig): string[] {
  const ids: string[] = [...STATIC_TOPICS]
  for (const tool of enabledTools(config)) ids.push(`tool:${tool}`)
  for (const option of CLI_OPTIONS) ids.push(`option:${option.name}`)
  return ids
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

function filterEnabledRelated(topics: string[], config: ServerConfig): string[] {
  const tools = new Set(enabledTools(config))
  return topics.filter((topic) => {
    if (!topic.startsWith('tool:')) return true
    return tools.has(topic.slice('tool:'.length) as ToolName)
  })
}

function staticRelated(topic: string, config: ServerConfig): string[] {
  switch (topic) {
    case 'overview':
      return ['workflow', 'tools', 'options', 'i18n']
    case 'workflow':
      return [
        'tool:list_subtitles',
        'tool:read_subtitle',
        'tool:write_subtitle',
        'tool:render_preview',
        'tool:run_script',
      ]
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

function buildStaticSections(topic: string, locale: Locale, config: ServerConfig): TopicSections {
  const summary = t(locale, `help.topic.${topic}.summary` as MessageKey)
  switch (topic) {
    case 'overview': {
      const tools = enabledTools(config)
        .map(
          (tool) => `- **${tool}** (${toolTitle(tool, locale)}): ${toolDescription(tool, locale)}`,
        )
        .join('\n')
      const options = optionTableSection(locale)
      const topics = topicList(locale, config)
        .filter((item) => STATIC_TOPICS.includes(item.id as never))
        .map((item) => `- **${item.id}**: ${item.summary}`)
        .join('\n')
      const content = [
        t(locale, 'help.overview.intro'),
        '',
        t(locale, 'help.hint'),
        '',
        `### ${t(locale, 'help.overview.commandsHeading')}`,
        t(locale, 'help.options.intro'),
        '',
        `### ${t(locale, 'help.overview.toolsHeading')}`,
        tools,
        '',
        `### ${t(locale, 'help.overview.optionsHeading')}`,
        options,
        '',
        `### ${t(locale, 'help.overview.topicsHeading')}`,
        topics,
        '',
        `### ${t(locale, 'help.overview.endpointHeading')}`,
        '`POST /mcp` (MCP), `GET /help` (JSON; send `Accept: text/markdown` for Markdown), `GET /renders/{id}?expires=&sig=`, `GET /healthz`',
      ].join('\n')
      return { summary: content }
    }
    case 'workflow': {
      return { summary: t(locale, 'help.workflow.steps') }
    }
    case 'tools': {
      const items = enabledTools(config)
        .map(
          (tool) =>
            `- **${tool}** (${toolTitle(tool, locale)}): ${toolDescription(tool, locale)} — help topic: \`tool:${tool}\``,
        )
        .join('\n')
      return { summary: `${t(locale, 'help.tools.intro')}\n\n${items}` }
    }
    case 'options': {
      return { summary: t(locale, 'help.options.intro'), input: optionTableSection(locale) }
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
        examples: codeBlock(TOOL_EXAMPLES.query_events, 'json'),
      }
    }
    case 'render': {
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
        examples: codeBlock(TOOL_EXAMPLES.render_preview, 'json'),
      }
    }
    case 'script': {
      const content = [
        t(locale, 'help.script.intro'),
        '',
        `### ${t(locale, 'help.script.ctxHeading')}`,
        t(locale, 'help.script.ctx'),
        '',
        `### ${t(locale, 'help.script.limitsHeading')}`,
        t(locale, 'help.script.limits'),
      ].join('\n')
      const example = [
        t(locale, 'help.script.exampleHeading'),
        codeBlock(
          `async (ctx, args) => {\n  const { rows } = await ctx.queryEvents({\n    path: args.path,\n    select: ["id", "startMs", "endMs", "plainText"],\n    where: { field: "plainText", op: "contains", value: args.keyword, caseSensitive: false },\n  });\n  return rows.filter((row) => row.endMs - row.startMs > 2000);\n}`,
          'js',
        ),
        '',
        codeBlock(TOOL_EXAMPLES.run_script, 'json'),
      ].join('\n')
      return {
        summary: content,
        errors: errorListSection(TOOL_ERRORS.run_script, locale),
        examples: example,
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

function buildToolSections(tool: ToolName, locale: Locale, config: ServerConfig): TopicSections {
  return {
    summary: toolDescription(tool, locale),
    input: inputSection(tool, locale, config),
    output: outputFieldsSection(tool, locale),
    errors: errorListSection(TOOL_ERRORS[tool], locale),
    examples: codeBlock(TOOL_EXAMPLES[tool], 'json'),
  }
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
  private readonly config: Pick<
    ServerConfig,
    'renderEnabled' | 'scriptEnabled' | 'renderMaxWidth' | 'renderMaxHeight'
  >

  constructor(
    config: Pick<
      ServerConfig,
      'renderEnabled' | 'scriptEnabled' | 'renderMaxWidth' | 'renderMaxHeight'
    >,
  ) {
    this.config = config
  }

  private fullConfig(): ServerConfig {
    return {
      root: '',
      host: '127.0.0.1',
      port: 7801,
      readOnly: false,
      backup: false,
      lang: 'en',
      maxEvents: 20000,
      maxFileSize: 67108864,
      scriptEnabled: this.config.scriptEnabled,
      scriptTimeoutMs: 2000,
      scriptMemoryMb: 32,
      renderEnabled: this.config.renderEnabled,
      renderMaxWidth: this.config.renderMaxWidth,
      renderMaxHeight: this.config.renderMaxHeight,
      renderInlineMaxBytes: 2000000,
      renderArtifactTtlMinutes: 15,
      renderTimeoutMs: 10000,
    }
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
    const config = this.fullConfig()
    const available = availableTopicIds(config)
    const availableTopics = available

    let canonicalTopic = topicInput
    let title: string
    let summary: string
    let sections: TopicSections
    let related: string[]

    if ((STATIC_TOPICS as readonly string[]).includes(topicInput)) {
      title = t(locale, `help.topic.${topicInput}.title` as MessageKey)
      summary = t(locale, `help.topic.${topicInput}.summary` as MessageKey)
      sections = buildStaticSections(topicInput, locale, config)
      related = filterEnabledRelated(staticRelated(topicInput, config), config)
    } else if (topicInput.startsWith('tool:')) {
      const name = topicInput.slice('tool:'.length)
      const tools = enabledTools(config)
      if (!(tools as string[]).includes(name)) {
        throw new AppError('TOPIC_NOT_FOUND', { topic: topicInput, availableTopics })
      }
      const tool = name as ToolName
      canonicalTopic = `tool:${tool}`
      title = toolTitle(tool, locale)
      summary = toolDescription(tool, locale)
      sections = buildToolSections(tool, locale, config)
      related = filterEnabledRelated(TOOL_RELATED[tool], config)
    } else if (topicInput.startsWith('option:')) {
      const resolved = resolveOptionTopic(topicInput)
      if (!resolved) {
        throw new AppError('TOPIC_NOT_FOUND', { topic: topicInput, availableTopics })
      }
      canonicalTopic = resolved.canonical
      title = resolved.option.name
      summary = t(locale, resolved.option.descriptionKey)
      sections = { summary }
      related = ['options', 'overview']
    } else {
      throw new AppError('TOPIC_NOT_FOUND', { topic: topicInput, availableTopics })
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
    if (canonicalTopic === 'overview' || canonicalTopic === 'tools') {
      result.topics = topicList(locale, config)
    }
    return result
  }
}

export type { WarningCode }
