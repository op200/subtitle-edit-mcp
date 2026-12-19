import type { ServerConfig } from '../config.ts'
import { EVENT_FORMAT_FIELDS, STYLE_FORMAT_FIELDS } from '../core/ass/types.ts'
import type { ErrorCode } from '../core/errors.ts'
import {
  MAX_IN_VALUES,
  MAX_LOGICAL_ITEMS,
  MAX_STRING_VALUE,
  MAX_WHERE_DEPTH,
  MAX_WHERE_NODES,
  QUERY_FIELDS,
  QUERY_LIMIT_MAX,
} from '../core/query/ast.ts'
import type { Locale } from '../i18n/locales.ts'
import type { MessageKey } from '../i18n/messages.ts'
import { t } from '../i18n/messages.ts'

export type ToolName =
  | 'help'
  | 'list_subtitles'
  | 'read_subtitle'
  | 'query_events'
  | 'render_preview'
  | 'write_subtitle'
  | 'run_script'

export const TOOL_ORDER: ToolName[] = [
  'help',
  'list_subtitles',
  'read_subtitle',
  'query_events',
  'render_preview',
  'write_subtitle',
  'run_script',
]

export interface ToolAnnotations {
  readOnlyHint: boolean
  destructiveHint: boolean
  idempotentHint: boolean
  openWorldHint: boolean
}

export const TOOL_ANNOTATIONS: Record<ToolName, ToolAnnotations> = {
  help: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  list_subtitles: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  read_subtitle: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  query_events: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  render_preview: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  write_subtitle: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false,
  },
  run_script: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: false,
  },
}

export interface ParamMeta {
  name: string
  type: string
  required: boolean
  descriptionKey: MessageKey
}

const LANG_PARAM: ParamMeta = {
  name: 'lang',
  type: 'string',
  required: false,
  descriptionKey: 'param.lang',
}

export const TOOL_PARAMS: Record<ToolName, ParamMeta[]> = {
  help: [
    { name: 'topic', type: 'string', required: false, descriptionKey: 'param.topic' },
    { name: 'section', type: 'string', required: false, descriptionKey: 'param.section' },
    LANG_PARAM,
  ],
  list_subtitles: [
    { name: 'directory', type: 'string', required: false, descriptionKey: 'param.directory' },
    { name: 'recursive', type: 'boolean', required: false, descriptionKey: 'param.recursive' },
    { name: 'limit', type: 'integer', required: false, descriptionKey: 'param.limit' },
    LANG_PARAM,
  ],
  read_subtitle: [
    { name: 'path', type: 'string', required: true, descriptionKey: 'param.path' },
    LANG_PARAM,
  ],
  query_events: [
    { name: 'path', type: 'string', required: false, descriptionKey: 'param.pathQuery' },
    { name: 'directory', type: 'string', required: false, descriptionKey: 'param.directoryQuery' },
    { name: 'recursive', type: 'boolean', required: false, descriptionKey: 'param.recursive' },
    { name: 'select', type: 'array<string>', required: false, descriptionKey: 'param.select' },
    { name: 'where', type: 'object', required: false, descriptionKey: 'param.where' },
    { name: 'orderBy', type: 'array<object>', required: false, descriptionKey: 'param.orderBy' },
    { name: 'limit', type: 'integer', required: false, descriptionKey: 'param.limit' },
    { name: 'offset', type: 'integer', required: false, descriptionKey: 'param.offset' },
    {
      name: 'includeTotal',
      type: 'boolean',
      required: false,
      descriptionKey: 'param.includeTotal',
    },
    LANG_PARAM,
  ],
  render_preview: [
    { name: 'path', type: 'string', required: true, descriptionKey: 'param.path' },
    { name: 'timestampMs', type: 'integer', required: true, descriptionKey: 'param.timestampMs' },
    { name: 'viewport', type: 'object', required: true, descriptionKey: 'param.viewport' },
    { name: 'mode', type: 'string', required: false, descriptionKey: 'param.mode' },
    { name: 'background', type: 'object', required: false, descriptionKey: 'param.background' },
    { name: 'browserPath', type: 'string', required: false, descriptionKey: 'param.browserPath' },
    { name: 'format', type: 'string', required: false, descriptionKey: 'param.format' },
    { name: 'quality', type: 'number', required: false, descriptionKey: 'param.quality' },
    { name: 'delivery', type: 'string', required: false, descriptionKey: 'param.delivery' },
    LANG_PARAM,
  ],
  write_subtitle: [
    { name: 'path', type: 'string', required: true, descriptionKey: 'param.path' },
    { name: 'document', type: 'object', required: true, descriptionKey: 'param.document' },
    {
      name: 'expectedRevision',
      type: 'string',
      required: false,
      descriptionKey: 'param.expectedRevision',
    },
    { name: 'create', type: 'boolean', required: false, descriptionKey: 'param.create' },
    LANG_PARAM,
  ],
  run_script: [
    { name: 'code', type: 'string', required: true, descriptionKey: 'param.code' },
    { name: 'args', type: 'any', required: false, descriptionKey: 'param.args' },
    { name: 'limits', type: 'object', required: false, descriptionKey: 'param.limits' },
    LANG_PARAM,
  ],
}

export const TOOL_ERRORS: Record<ToolName, ErrorCode[]> = {
  help: ['INVALID_ARGUMENT', 'TOPIC_NOT_FOUND'],
  list_subtitles: [
    'INVALID_ARGUMENT',
    'PATH_INVALID',
    'PATH_OUTSIDE_ROOT',
    'NOT_FOUND',
    'NOT_A_DIRECTORY',
  ],
  read_subtitle: [
    'INVALID_ARGUMENT',
    'NOT_FOUND',
    'UNSUPPORTED_FORMAT',
    'UNSUPPORTED_ENCODING',
    'UNSUPPORTED_EVENT_FORMAT',
    'TOO_MANY_EVENTS',
    'FILE_TOO_LARGE',
    'PARSE_ERROR',
    'READ_FAILED',
    'PATH_INVALID',
    'PATH_OUTSIDE_ROOT',
  ],
  query_events: [
    'INVALID_ARGUMENT',
    'QUERY_TOO_COMPLEX',
    'NOT_FOUND',
    'UNSUPPORTED_ENCODING',
    'PARSE_ERROR',
    'FILE_TOO_LARGE',
    'TOO_MANY_EVENTS',
    'PATH_INVALID',
    'PATH_OUTSIDE_ROOT',
  ],
  render_preview: [
    'INVALID_ARGUMENT',
    'NOT_FOUND',
    'PATH_INVALID',
    'PATH_OUTSIDE_ROOT',
    'UNSUPPORTED_FORMAT',
    'UNSUPPORTED_ENCODING',
    'UNSUPPORTED_BACKGROUND_FORMAT',
    'BACKGROUND_DECODE_FAILED',
    'TIMESTAMP_OUT_OF_RANGE',
    'RENDER_DISABLED',
    'RENDERER_UNAVAILABLE',
    'RENDER_FAILED',
    'RENDER_TIMEOUT',
    'READ_FAILED',
    'FILE_TOO_LARGE',
    'TOO_MANY_EVENTS',
  ],
  write_subtitle: [
    'INVALID_ARGUMENT',
    'INVALID_DOCUMENT',
    'NOT_FOUND',
    'ALREADY_EXISTS',
    'REVISION_CONFLICT',
    'STYLE_IN_USE',
    'READ_ONLY',
    'TOO_MANY_EVENTS',
    'WRITE_FAILED',
    'PATH_INVALID',
    'PATH_OUTSIDE_ROOT',
  ],
  run_script: [
    'INVALID_ARGUMENT',
    'SCRIPT_DISABLED',
    'SCRIPT_ERROR',
    'SCRIPT_TIMEOUT',
    'SCRIPT_LIMIT_EXCEEDED',
  ],
}

export const TOOL_RELATED: Record<ToolName, string[]> = {
  help: ['overview', 'i18n', 'errors'],
  list_subtitles: ['tool:read_subtitle', 'workflow'],
  read_subtitle: ['tool:write_subtitle', 'tool:query_events', 'concepts', 'encoding'],
  query_events: ['query', 'tool:run_script', 'concepts'],
  render_preview: ['render', 'tool:write_subtitle', 'workflow'],
  write_subtitle: ['concepts', 'encoding', 'tool:read_subtitle'],
  run_script: ['script', 'tool:query_events', 'tool:write_subtitle'],
}

export const TOOL_EXAMPLES: Record<ToolName, string> = {
  help: JSON.stringify({ topic: 'query', section: 'all', lang: 'zh-Hans-CN' }, null, 2),
  list_subtitles: JSON.stringify({ directory: '.', recursive: true, limit: 200 }, null, 2),
  read_subtitle: JSON.stringify({ path: 'ep01.ass', lang: 'zh-Hans-CN' }, null, 2),
  query_events: JSON.stringify(
    {
      path: 'ep01.ass',
      select: ['id', 'startMs', 'endMs', 'style', 'plainText'],
      where: {
        op: 'and',
        items: [
          { field: 'plainText', op: 'contains', value: 'hello', caseSensitive: false },
          { field: 'startMs', op: 'lt', value: 120000 },
          { field: 'endMs', op: 'gt', value: 60000 },
        ],
      },
      orderBy: [{ field: 'startMs', direction: 'asc' }],
      limit: 100,
    },
    null,
    2,
  ),
  render_preview: JSON.stringify(
    {
      path: 'ep01.ass',
      timestampMs: 120000,
      viewport: { width: 1280, height: 720 },
      mode: 'full',
      background: { type: 'video', path: 'ep01.mp4', fit: 'contain' },
      format: 'png',
      delivery: 'auto',
    },
    null,
    2,
  ),
  write_subtitle: JSON.stringify(
    {
      path: 'ep01.ass',
      expectedRevision: 'sha256:...',
      document: { schemaVersion: 1, scriptInfo: ['ScriptType: v4.00+'], styles: [], events: [] },
    },
    null,
    2,
  ),
  run_script: JSON.stringify(
    {
      code: 'async (ctx, args) => (await ctx.queryEvents(args)).rows.length',
      args: { path: 'ep01.ass', limit: 10 },
    },
    null,
    2,
  ),
}

export interface CliOptionMeta {
  name: string
  value: string
  defaultValue?: string
  descriptionKey: MessageKey
}

export const CLI_OPTIONS: CliOptionMeta[] = [
  { name: '--root', value: '<dir>', descriptionKey: 'option.--root.desc' },
  {
    name: '--host',
    value: '<host>',
    defaultValue: '127.0.0.1',
    descriptionKey: 'option.--host.desc',
  },
  { name: '--port', value: '<port>', defaultValue: '7801', descriptionKey: 'option.--port.desc' },
  {
    name: '--read-only',
    value: '',
    defaultValue: 'off',
    descriptionKey: 'option.--read-only.desc',
  },
  { name: '--token', value: '<token>', descriptionKey: 'option.--token.desc' },
  { name: '--backup', value: '', defaultValue: 'off', descriptionKey: 'option.--backup.desc' },
  { name: '--lang', value: '<locale>', defaultValue: 'en', descriptionKey: 'option.--lang.desc' },
  {
    name: '--max-events',
    value: '<n>',
    defaultValue: '20000',
    descriptionKey: 'option.--max-events.desc',
  },
  {
    name: '--max-file-size',
    value: '<bytes>',
    defaultValue: '67108864',
    descriptionKey: 'option.--max-file-size.desc',
  },
  {
    name: '--no-script',
    value: '',
    defaultValue: 'off',
    descriptionKey: 'option.--no-script.desc',
  },
  {
    name: '--script-timeout-ms',
    value: '<ms>',
    defaultValue: '2000',
    descriptionKey: 'option.--script-timeout-ms.desc',
  },
  {
    name: '--script-memory-mb',
    value: '<mb>',
    defaultValue: '32',
    descriptionKey: 'option.--script-memory-mb.desc',
  },
  {
    name: '--no-render',
    value: '',
    defaultValue: 'off',
    descriptionKey: 'option.--no-render.desc',
  },
  {
    name: '--render-max-width',
    value: '<px>',
    defaultValue: '1920',
    descriptionKey: 'option.--render-max-width.desc',
  },
  {
    name: '--render-max-height',
    value: '<px>',
    defaultValue: '1080',
    descriptionKey: 'option.--render-max-height.desc',
  },
  {
    name: '--render-inline-max-bytes',
    value: '<bytes>',
    defaultValue: '2000000',
    descriptionKey: 'option.--render-inline-max-bytes.desc',
  },
  {
    name: '--render-artifact-ttl-minutes',
    value: '<minutes>',
    defaultValue: '15',
    descriptionKey: 'option.--render-artifact-ttl-minutes.desc',
  },
  {
    name: '--render-timeout-ms',
    value: '<ms>',
    defaultValue: '10000',
    descriptionKey: 'option.--render-timeout-ms.desc',
  },
  {
    name: '--format',
    value: '<text|json>',
    defaultValue: 'text',
    descriptionKey: 'option.--format.desc',
  },
  { name: '--help', value: '', descriptionKey: 'option.--help.desc' },
  { name: '--version', value: '', descriptionKey: 'option.--version.desc' },
]

export const STATIC_TOPICS = [
  'overview',
  'workflow',
  'tools',
  'options',
  'query',
  'render',
  'script',
  'encoding',
  'errors',
  'i18n',
  'concepts',
] as const

export type StaticTopic = (typeof STATIC_TOPICS)[number]

export function enabledTools(
  config: Pick<ServerConfig, 'renderEnabled' | 'scriptEnabled'>,
): ToolName[] {
  return TOOL_ORDER.filter((name) => {
    if (name === 'render_preview' && !config.renderEnabled) return false
    if (name === 'run_script' && !config.scriptEnabled) return false
    return true
  })
}

function langSchema(locale: Locale): Record<string, unknown> {
  return { type: 'string', description: t(locale, 'param.lang') }
}

function queryExprSchema(): Record<string, unknown> {
  const predicateProps = {
    field: { type: 'string', enum: [...QUERY_FIELDS] },
    op: {
      type: 'string',
      enum: [
        'eq',
        'neq',
        'gt',
        'gte',
        'lt',
        'lte',
        'between',
        'in',
        'notIn',
        'contains',
        'notContains',
        'startsWith',
        'endsWith',
        'matches',
      ],
    },
    value: {
      anyOf: [
        { type: 'string', maxLength: MAX_STRING_VALUE },
        { type: 'number' },
        {
          type: 'array',
          maxItems: MAX_IN_VALUES,
          items: { anyOf: [{ type: 'string' }, { type: 'number' }] },
        },
        {
          type: 'array',
          prefixItems: [{ type: 'number' }, { type: 'number' }],
          minItems: 2,
          maxItems: 2,
        },
      ],
    },
    pattern: { type: 'string', maxLength: 200 },
    flags: { type: 'string', pattern: '^[ims]*$' },
    caseSensitive: { type: 'boolean' },
  }
  const predicateRequired = ['field', 'op'] as const
  return {
    oneOf: [
      {
        type: 'object',
        required: ['op', 'items'],
        additionalProperties: false,
        properties: {
          op: { const: 'and' },
          items: {
            type: 'array',
            minItems: 1,
            maxItems: MAX_LOGICAL_ITEMS,
            items: { $ref: '#/$defs/expr' },
          },
        },
      },
      {
        type: 'object',
        required: ['op', 'items'],
        additionalProperties: false,
        properties: {
          op: { const: 'or' },
          items: {
            type: 'array',
            minItems: 1,
            maxItems: MAX_LOGICAL_ITEMS,
            items: { $ref: '#/$defs/expr' },
          },
        },
      },
      {
        type: 'object',
        required: ['op', 'item'],
        additionalProperties: false,
        properties: { op: { const: 'not' }, item: { $ref: '#/$defs/expr' } },
      },
      {
        type: 'object',
        required: [...predicateRequired],
        additionalProperties: false,
        properties: predicateProps,
      },
    ],
    'x-maxDepth': MAX_WHERE_DEPTH,
    'x-maxNodes': MAX_WHERE_NODES,
  }
}

export function buildInputSchema(
  tool: ToolName,
  locale: Locale,
  config: ServerConfig,
): Record<string, unknown> {
  const descriptions = new Map<MessageKey, string>()
  const desc = (key: MessageKey): string => {
    let value = descriptions.get(key)
    if (!value) {
      value = t(locale, key)
      descriptions.set(key, value)
    }
    return value
  }
  const base: Record<string, unknown> = {
    type: 'object',
    additionalProperties: false,
    properties: {},
    required: [],
  }
  const properties = base.properties as Record<string, unknown>
  const required = base.required as string[]
  const addLang = (): void => {
    properties.lang = langSchema(locale)
  }
  const requirePath = (): void => {
    properties.path = { type: 'string', description: desc('param.path') }
    required.push('path')
  }

  switch (tool) {
    case 'help': {
      properties.topic = { type: 'string', description: desc('param.topic') }
      properties.section = {
        type: 'string',
        enum: ['summary', 'input', 'output', 'errors', 'examples', 'all'],
        description: desc('param.section'),
      }
      addLang()
      return base
    }
    case 'list_subtitles': {
      properties.directory = { type: 'string', description: desc('param.directory'), default: '.' }
      properties.recursive = {
        type: 'boolean',
        description: desc('param.recursive'),
        default: true,
      }
      properties.limit = {
        type: 'integer',
        minimum: 1,
        maximum: 1000,
        default: 200,
        description: desc('param.limit'),
      }
      addLang()
      return base
    }
    case 'read_subtitle': {
      requirePath()
      addLang()
      return base
    }
    case 'query_events': {
      properties.path = { type: 'string', description: desc('param.pathQuery') }
      properties.directory = {
        type: 'string',
        description: desc('param.directoryQuery'),
        default: '.',
      }
      properties.recursive = {
        type: 'boolean',
        description: desc('param.recursive'),
        default: true,
      }
      properties.select = {
        type: 'array',
        minItems: 1,
        items: { type: 'string', enum: [...QUERY_FIELDS] },
        description: desc('param.select'),
      }
      properties.where = {
        type: 'object',
        description: desc('param.where'),
        $ref: '#/$defs/expr',
      }
      properties.orderBy = {
        type: 'array',
        maxItems: 3,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['field', 'direction'],
          properties: {
            field: { type: 'string', enum: [...QUERY_FIELDS] },
            direction: { type: 'string', enum: ['asc', 'desc'] },
          },
        },
        description: desc('param.orderBy'),
      }
      properties.limit = {
        type: 'integer',
        minimum: 1,
        maximum: QUERY_LIMIT_MAX,
        default: 50,
        description: desc('param.limit'),
      }
      properties.offset = {
        type: 'integer',
        minimum: 0,
        default: 0,
        description: desc('param.offset'),
      }
      properties.includeTotal = {
        type: 'boolean',
        default: false,
        description: desc('param.includeTotal'),
      }
      addLang()
      base.$defs = { expr: queryExprSchema() }
      return base
    }
    case 'render_preview': {
      requirePath()
      properties.timestampMs = {
        type: 'integer',
        description: desc('param.timestampMs'),
      }
      required.push('timestampMs')
      properties.viewport = {
        type: 'object',
        additionalProperties: false,
        required: ['width', 'height'],
        properties: {
          width: { type: 'integer', minimum: 64, maximum: config.renderMaxWidth },
          height: { type: 'integer', minimum: 64, maximum: config.renderMaxHeight },
        },
        description: desc('param.viewport'),
      }
      required.push('viewport')
      properties.mode = {
        type: 'string',
        enum: ['full', 'background', 'subtitles'],
        default: 'full',
        description: desc('param.mode'),
      }
      properties.background = {
        description: desc('param.background'),
        default: { type: 'none' },
        oneOf: [
          {
            type: 'object',
            additionalProperties: false,
            required: ['type'],
            properties: { type: { const: 'none' } },
          },
          {
            type: 'object',
            additionalProperties: false,
            required: ['type', 'color'],
            properties: {
              type: { const: 'color' },
              color: { type: 'string', pattern: '^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$' },
            },
          },
          {
            type: 'object',
            additionalProperties: false,
            required: ['type', 'path'],
            properties: {
              type: { const: 'image' },
              path: { type: 'string' },
              fit: { type: 'string', enum: ['contain', 'cover', 'stretch'], default: 'contain' },
            },
          },
          {
            type: 'object',
            additionalProperties: false,
            required: ['type', 'path'],
            properties: {
              type: { const: 'video' },
              path: { type: 'string' },
              fit: { type: 'string', enum: ['contain', 'cover', 'stretch'], default: 'contain' },
            },
          },
        ],
      }
      properties.browserPath = { type: 'string', description: desc('param.browserPath') }
      properties.format = {
        type: 'string',
        enum: ['png', 'jpeg', 'webp'],
        default: 'png',
        description: desc('param.format'),
      }
      properties.quality = {
        type: 'number',
        minimum: 1,
        maximum: 100,
        default: 90,
        description: desc('param.quality'),
      }
      properties.delivery = {
        type: 'string',
        enum: ['auto', 'inline', 'file'],
        default: 'auto',
        description: desc('param.delivery'),
      }
      addLang()
      return base
    }
    case 'write_subtitle': {
      requirePath()
      properties.document = {
        type: 'object',
        description: desc('param.document'),
        required: ['schemaVersion', 'scriptInfo', 'styles', 'events'],
        additionalProperties: true,
        properties: {
          schemaVersion: { const: 1 },
          scriptInfo: { type: 'array', items: { type: 'string' } },
          styles: {
            type: 'array',
            items: {
              type: 'object',
              required: [
                'name',
                'fontName',
                'fontSize',
                'primaryColour',
                'secondaryColour',
                'outlineColour',
                'backColour',
                'bold',
                'italic',
                'underline',
                'strikeOut',
                'scaleX',
                'scaleY',
                'spacing',
                'angle',
                'borderStyle',
                'outline',
                'shadow',
                'alignment',
                'marginL',
                'marginR',
                'marginV',
                'encoding',
              ],
              additionalProperties: true,
              properties: {
                name: { type: 'string' },
                fontName: { type: 'string' },
                fontSize: { type: 'number' },
                primaryColour: { type: 'string' },
                secondaryColour: { type: 'string' },
                outlineColour: { type: 'string' },
                backColour: { type: 'string' },
                bold: { type: 'integer' },
                italic: { type: 'integer' },
                underline: { type: 'integer' },
                strikeOut: { type: 'integer' },
                scaleX: { type: 'number' },
                scaleY: { type: 'number' },
                spacing: { type: 'number' },
                angle: { type: 'number' },
                borderStyle: { type: 'integer' },
                outline: { type: 'number' },
                shadow: { type: 'number' },
                alignment: { type: 'integer' },
                marginL: { type: 'integer' },
                marginR: { type: 'integer' },
                marginV: { type: 'integer' },
                encoding: { type: 'integer' },
              },
            },
          },
          events: {
            type: 'array',
            items: {
              type: 'object',
              required: [
                'type',
                'layer',
                'startMs',
                'endMs',
                'style',
                'name',
                'marginL',
                'marginR',
                'marginV',
                'effect',
                'text',
              ],
              additionalProperties: true,
              properties: {
                type: { type: 'string', enum: ['dialogue', 'comment'] },
                layer: { type: 'integer' },
                startMs: { type: 'integer', minimum: 0 },
                endMs: { type: 'integer', minimum: 0 },
                style: { type: 'string' },
                name: { type: 'string' },
                marginL: { type: 'integer' },
                marginR: { type: 'integer' },
                marginV: { type: 'integer' },
                effect: { type: 'string' },
                text: { type: 'string' },
              },
            },
          },
        },
      }
      required.push('document')
      properties.expectedRevision = { type: 'string', description: desc('param.expectedRevision') }
      properties.create = { type: 'boolean', default: false, description: desc('param.create') }
      addLang()
      return base
    }
    case 'run_script': {
      properties.code = { type: 'string', description: desc('param.code') }
      required.push('code')
      properties.args = { description: desc('param.args') }
      properties.limits = {
        type: 'object',
        additionalProperties: false,
        properties: {
          timeoutMs: { type: 'integer', minimum: 1 },
          memoryMb: { type: 'integer', minimum: 1 },
          maxHostCalls: { type: 'integer', minimum: 1 },
          maxOutputBytes: { type: 'integer', minimum: 1 },
        },
        description: desc('param.limits'),
      }
      addLang()
      return base
    }
  }
}

function warningSchema(): Record<string, unknown> {
  return {
    type: 'object',
    required: ['code', 'message'],
    properties: {
      code: { type: 'string' },
      message: { type: 'string' },
      line: { type: 'integer' },
      eventId: { type: 'string' },
      path: { type: 'string' },
    },
  }
}

export function buildOutputSchema(tool: ToolName): Record<string, unknown> {
  const objectSchema = (
    properties: Record<string, unknown>,
    required: string[],
  ): Record<string, unknown> => ({
    type: 'object',
    required,
    additionalProperties: false,
    properties,
  })
  switch (tool) {
    case 'help':
      return objectSchema(
        {
          topic: { type: 'string' },
          lang: { type: 'string' },
          availableLocales: { type: 'array', items: { type: 'string' } },
          title: { type: 'string' },
          summary: { type: 'string' },
          content: { type: 'string' },
          topics: {
            type: 'array',
            items: objectSchema(
              { id: { type: 'string' }, title: { type: 'string' }, summary: { type: 'string' } },
              ['id', 'title', 'summary'],
            ),
          },
          related: { type: 'array', items: { type: 'string' } },
        },
        ['topic', 'lang', 'availableLocales', 'title', 'summary', 'content', 'related'],
      )
    case 'list_subtitles':
      return objectSchema(
        {
          files: {
            type: 'array',
            items: objectSchema(
              {
                path: { type: 'string' },
                format: { type: 'string', enum: ['ass', 'srt'] },
                sizeBytes: { type: 'integer' },
                modifiedAt: { type: 'string' },
              },
              ['path', 'format', 'sizeBytes', 'modifiedAt'],
            ),
          },
          truncated: { type: 'boolean' },
        },
        ['files', 'truncated'],
      )
    case 'read_subtitle': {
      const styleProperties = {
        name: { type: 'string' },
        fontName: { type: 'string' },
        fontSize: { type: 'number' },
        primaryColour: { type: 'string' },
        secondaryColour: { type: 'string' },
        outlineColour: { type: 'string' },
        backColour: { type: 'string' },
        bold: { type: 'integer' },
        italic: { type: 'integer' },
        underline: { type: 'integer' },
        strikeOut: { type: 'integer' },
        scaleX: { type: 'number' },
        scaleY: { type: 'number' },
        spacing: { type: 'number' },
        angle: { type: 'number' },
        borderStyle: { type: 'integer' },
        outline: { type: 'number' },
        shadow: { type: 'number' },
        alignment: { type: 'integer' },
        marginL: { type: 'integer' },
        marginR: { type: 'integer' },
        marginV: { type: 'integer' },
        encoding: { type: 'integer' },
      }
      const eventProperties = {
        id: { type: 'string' },
        type: { type: 'string', enum: ['dialogue', 'comment'] },
        layer: { type: 'integer' },
        startMs: { type: 'integer', minimum: 0 },
        endMs: { type: 'integer', minimum: 0 },
        style: { type: 'string' },
        name: { type: 'string' },
        marginL: { type: 'integer' },
        marginR: { type: 'integer' },
        marginV: { type: 'integer' },
        effect: { type: 'string' },
        text: { type: 'string' },
        sourceLine: { type: 'integer' },
      }
      return objectSchema(
        {
          document: objectSchema(
            {
              schemaVersion: { const: 1 },
              source: objectSchema(
                {
                  path: { type: 'string' },
                  format: { type: 'string', enum: ['ass', 'srt'] },
                  encoding: { type: 'string', enum: ['utf-8', 'utf-16le', 'utf-16be'] },
                  hasBom: { type: 'boolean' },
                  lineEnding: { type: 'string', enum: ['lf', 'crlf', 'cr'] },
                  revision: { type: 'string' },
                  sizeBytes: { type: 'integer' },
                  modifiedAt: { type: 'string' },
                },
                [
                  'path',
                  'format',
                  'encoding',
                  'hasBom',
                  'lineEnding',
                  'revision',
                  'sizeBytes',
                  'modifiedAt',
                ],
              ),
              formats: {
                anyOf: [
                  objectSchema(
                    {
                      styles: {
                        type: 'array',
                        items: { type: 'string', enum: [...STYLE_FORMAT_FIELDS] },
                      },
                      events: {
                        type: 'array',
                        items: { type: 'string', enum: [...EVENT_FORMAT_FIELDS] },
                      },
                    },
                    ['styles', 'events'],
                  ),
                  { type: 'null' },
                ],
              },
              scriptInfo: { type: 'array', items: { type: 'string' } },
              styles: {
                type: 'array',
                items: objectSchema(styleProperties, Object.keys(styleProperties)),
              },
              events: {
                type: 'array',
                items: objectSchema(eventProperties, Object.keys(eventProperties)),
              },
              attachments: {
                type: 'array',
                items: objectSchema(
                  {
                    type: { type: 'string', enum: ['fonts', 'graphics'] },
                    name: { type: 'string' },
                    data: { type: 'string' },
                  },
                  ['type', 'name', 'data'],
                ),
              },
              unknownSections: {
                type: 'array',
                items: objectSchema(
                  {
                    head: { type: 'string' },
                    lines: { type: 'array', items: { type: 'string' } },
                  },
                  ['head', 'lines'],
                ),
              },
              warnings: { type: 'array', items: warningSchema() },
            },
            [
              'schemaVersion',
              'source',
              'formats',
              'scriptInfo',
              'styles',
              'events',
              'attachments',
              'unknownSections',
              'warnings',
            ],
          ),
        },
        ['document'],
      )
    }
    case 'query_events':
      return objectSchema(
        {
          rows: { type: 'array', items: { type: 'object' } },
          returned: { type: 'integer' },
          total: { type: 'integer' },
          filesScanned: { type: 'integer' },
          truncated: { type: 'boolean' },
          nextOffset: { type: 'integer' },
        },
        ['rows', 'returned', 'filesScanned', 'truncated'],
      )
    case 'render_preview':
      return {
        type: 'object',
        additionalProperties: false,
        required: [
          'path',
          'sourceRevision',
          'timestampMs',
          'mode',
          'width',
          'height',
          'format',
          'mimeType',
          'sizeBytes',
          'activeEventIds',
          'background',
          'image',
          'warnings',
        ],
        properties: {
          path: { type: 'string' },
          sourceRevision: { type: 'string' },
          timestampMs: { type: 'integer' },
          mode: { type: 'string', enum: ['full', 'background', 'subtitles'] },
          width: { type: 'integer' },
          height: { type: 'integer' },
          format: { type: 'string', enum: ['png', 'jpeg', 'webp'] },
          mimeType: { type: 'string' },
          sizeBytes: { type: 'integer' },
          activeEventIds: { type: 'array', items: { type: 'string' } },
          background: {
            type: 'object',
            required: ['type'],
            properties: {
              type: { type: 'string', enum: ['none', 'color', 'image', 'video'] },
              path: { type: 'string' },
              revision: { type: 'string' },
              seekMs: { type: 'integer' },
              fit: { type: 'string', enum: ['contain', 'cover', 'stretch'] },
            },
          },
          image: {
            type: 'object',
            required: ['mode'],
            properties: {
              mode: { type: 'string', enum: ['inline', 'inline+artifact', 'artifact'] },
              inlineWidth: { type: 'integer' },
              inlineHeight: { type: 'integer' },
              downscaled: { type: 'boolean' },
              artifact: {
                type: 'object',
                required: ['id', 'url', 'expiresAt', 'sizeBytes', 'width', 'height'],
                properties: {
                  id: { type: 'string' },
                  url: { type: 'string' },
                  expiresAt: { type: 'string' },
                  sizeBytes: { type: 'integer' },
                  width: { type: 'integer' },
                  height: { type: 'integer' },
                },
              },
            },
          },
          warnings: { type: 'array', items: warningSchema() },
        },
      }
    case 'write_subtitle':
      return objectSchema(
        {
          path: { type: 'string' },
          revision: { type: 'string' },
          created: { type: 'boolean' },
          noop: { type: 'boolean' },
          diff: {
            type: 'object',
            required: [
              'eventsAdded',
              'eventsModified',
              'eventsRemoved',
              'stylesAdded',
              'stylesModified',
              'stylesRemoved',
              'scriptInfoChanged',
              'linesAdded',
              'linesRemoved',
            ],
            properties: {
              eventsAdded: { type: 'integer' },
              eventsModified: { type: 'integer' },
              eventsRemoved: { type: 'integer' },
              stylesAdded: { type: 'integer' },
              stylesModified: { type: 'integer' },
              stylesRemoved: { type: 'integer' },
              scriptInfoChanged: { type: 'integer' },
              linesAdded: { type: 'integer' },
              linesRemoved: { type: 'integer' },
            },
          },
          warnings: { type: 'array', items: warningSchema() },
        },
        ['path', 'revision', 'created', 'noop', 'diff', 'warnings'],
      )
    case 'run_script':
      return objectSchema(
        {
          result: {},
          hostCalls: { type: 'integer' },
          elapsedMs: { type: 'integer' },
        },
        ['result', 'hostCalls', 'elapsedMs'],
      )
  }
}

export function toolTitle(tool: ToolName, locale: Locale): string {
  return t(locale, `tool.${tool}.title` as MessageKey)
}

export function toolDescription(tool: ToolName, locale: Locale): string {
  return t(locale, `tool.${tool}.desc` as MessageKey)
}
