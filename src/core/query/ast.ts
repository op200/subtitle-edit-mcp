import { AppError } from '../errors.ts'
import { isPlainObject } from '../json.ts'
import type { LinearRegex } from './regex.ts'
import { compileLinearRegex, MAX_PATTERN_LENGTH } from './regex.ts'

export const QUERY_FIELDS = [
  'path',
  'id',
  'type',
  'layer',
  'startMs',
  'endMs',
  'durationMs',
  'style',
  'name',
  'marginL',
  'marginR',
  'marginV',
  'effect',
  'text',
  'plainText',
  'sourceLine',
] as const

export type QueryField = (typeof QUERY_FIELDS)[number]

export const NUMERIC_QUERY_FIELDS = new Set<QueryField>([
  'layer',
  'startMs',
  'endMs',
  'durationMs',
  'marginL',
  'marginR',
  'marginV',
  'sourceLine',
])

export const STRING_QUERY_FIELDS = new Set<QueryField>([
  'path',
  'id',
  'type',
  'style',
  'name',
  'effect',
  'text',
  'plainText',
])

export const DEFAULT_SELECT: QueryField[] = [
  'path',
  'id',
  'type',
  'startMs',
  'endMs',
  'style',
  'name',
  'text',
]

export const MAX_WHERE_DEPTH = 8
export const MAX_WHERE_NODES = 64
export const MAX_LOGICAL_ITEMS = 32
export const MAX_IN_VALUES = 100
export const MAX_STRING_VALUE = 512
export const MAX_ORDER_BY = 3
export const QUERY_LIMIT_DEFAULT = 50
export const QUERY_LIMIT_MAX = 500
export const MAX_SCAN_FILES = 1000
export const MAX_SCAN_EVENTS = 20000

export type NumericField =
  | 'layer'
  | 'startMs'
  | 'endMs'
  | 'durationMs'
  | 'marginL'
  | 'marginR'
  | 'marginV'
  | 'sourceLine'
export type StringField =
  | 'path'
  | 'id'
  | 'type'
  | 'style'
  | 'name'
  | 'effect'
  | 'text'
  | 'plainText'

export type WhereNode =
  | { kind: 'and' | 'or'; items: WhereNode[] }
  | { kind: 'not'; item: WhereNode }
  | {
      kind: 'numericCompare'
      field: NumericField
      op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'
      value: number
    }
  | { kind: 'between'; field: NumericField; value: [number, number] }
  | { kind: 'numericIn'; field: NumericField; values: number[]; negated: boolean }
  | {
      kind: 'stringCompare'
      field: StringField
      op: 'eq' | 'neq'
      value: string
      caseSensitive: boolean
    }
  | {
      kind: 'stringSearch'
      field: StringField
      op: 'contains' | 'notContains' | 'startsWith' | 'endsWith'
      value: string
      caseSensitive: boolean
    }
  | {
      kind: 'stringIn'
      field: StringField
      values: string[]
      negated: boolean
      caseSensitive: boolean
    }
  | { kind: 'matches'; field: StringField; pattern: string; flags: string; regex: LinearRegex }

export interface OrderEntry {
  field: QueryField
  direction: 'asc' | 'desc'
}

export interface ValidatedQuery {
  path?: string
  directory?: string
  recursive: boolean
  select: QueryField[]
  where?: WhereNode
  orderBy: OrderEntry[]
  limit: number
  offset: number
  includeTotal: boolean
}

function invalid(field: string, reason: string): AppError {
  return new AppError('INVALID_ARGUMENT', { field, reason })
}

function tooComplex(reason: string, extra: Record<string, unknown> = {}): AppError {
  return new AppError('QUERY_TOO_COMPLEX', { reason, ...extra })
}

function isQueryField(value: unknown): value is QueryField {
  return typeof value === 'string' && (QUERY_FIELDS as readonly string[]).includes(value)
}

function assertAllowedKeys(obj: Record<string, unknown>, allowed: string[], where: string): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw invalid(`${where}.${key}`, 'unknown property')
    }
  }
}

function checkStringValue(value: unknown, where: string): string {
  if (typeof value !== 'string') throw invalid(where, 'must be a string')
  if (value.length > MAX_STRING_VALUE) {
    throw tooComplex('string value is too long', { field: where, limit: MAX_STRING_VALUE })
  }
  return value
}

function checkNumberValue(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw invalid(where, 'must be a number')
  return value
}

function checkCaseSensitive(value: unknown, where: string): boolean {
  if (value === undefined) return true
  if (typeof value !== 'boolean') throw invalid(where, 'must be a boolean')
  return value
}

interface ParseContext {
  nodes: number
}

function parseWhereNode(input: unknown, depth: number, ctx: ParseContext): WhereNode {
  if (depth > MAX_WHERE_DEPTH)
    throw tooComplex('query depth exceeds limit', { limit: MAX_WHERE_DEPTH })
  ctx.nodes += 1
  if (ctx.nodes > MAX_WHERE_NODES)
    throw tooComplex('query node count exceeds limit', { limit: MAX_WHERE_NODES })
  if (!isPlainObject(input)) throw invalid('where', 'must be a JSON AST object')
  const op = input.op
  if (op === 'and' || op === 'or') {
    assertAllowedKeys(input, ['op', 'items'], 'where')
    if (!Array.isArray(input.items)) throw invalid('where.items', 'must be an array')
    if (input.items.length === 0) throw invalid('where.items', 'must not be empty')
    if (input.items.length > MAX_LOGICAL_ITEMS) {
      throw tooComplex('logical operator has too many items', { limit: MAX_LOGICAL_ITEMS })
    }
    return {
      kind: op,
      items: input.items.map((item) => parseWhereNode(item, depth + 1, ctx)),
    }
  }
  if (op === 'not') {
    assertAllowedKeys(input, ['op', 'item'], 'where')
    if (input.item === undefined) throw invalid('where.item', 'is required')
    return { kind: 'not', item: parseWhereNode(input.item, depth + 1, ctx) }
  }
  if (typeof op !== 'string') throw invalid('where.op', 'is required')
  const field = input.field
  if (!isQueryField(field)) throw invalid('where.field', 'unknown query field')
  const isNumeric = NUMERIC_QUERY_FIELDS.has(field)

  if (op === 'matches') {
    if (isNumeric)
      throw invalid('where.op', `operator matches does not apply to numeric field ${field}`)
    assertAllowedKeys(input, ['field', 'op', 'pattern', 'flags'], 'where')
    if (typeof input.pattern !== 'string') throw invalid('where.pattern', 'must be a string')
    if (Array.from(input.pattern).length > MAX_PATTERN_LENGTH) {
      throw tooComplex('regex pattern is too long', { limit: MAX_PATTERN_LENGTH })
    }
    const flags = input.flags ?? ''
    if (typeof flags !== 'string') throw invalid('where.flags', 'must be a string')
    const regex = compileLinearRegex(input.pattern, flags)
    return { kind: 'matches', field: field as StringField, pattern: input.pattern, flags, regex }
  }

  if (op === 'between') {
    if (!isNumeric)
      throw invalid('where.op', `operator between does not apply to string field ${field}`)
    assertAllowedKeys(input, ['field', 'op', 'value'], 'where')
    if (!Array.isArray(input.value) || input.value.length !== 2) {
      throw invalid('where.value', 'between expects a two-element numeric array')
    }
    const lower = checkNumberValue(input.value[0], 'where.value[0]')
    const upper = checkNumberValue(input.value[1], 'where.value[1]')
    return { kind: 'between', field: field as NumericField, value: [lower, upper] }
  }

  if (op === 'in' || op === 'notIn') {
    assertAllowedKeys(input, ['field', 'op', 'value', 'caseSensitive'], 'where')
    if (!Array.isArray(input.value)) throw invalid('where.value', 'must be an array')
    if (input.value.length > MAX_IN_VALUES) {
      throw tooComplex('in/notIn array is too long', { limit: MAX_IN_VALUES })
    }
    const negated = op === 'notIn'
    if (isNumeric) {
      const values = input.value.map((item, index) =>
        checkNumberValue(item, `where.value[${index}]`),
      )
      return { kind: 'numericIn', field: field as NumericField, values, negated }
    }
    const caseSensitive = checkCaseSensitive(input.caseSensitive, 'where.caseSensitive')
    const values = input.value.map((item, index) => checkStringValue(item, `where.value[${index}]`))
    return { kind: 'stringIn', field: field as StringField, values, negated, caseSensitive }
  }

  if (op === 'eq' || op === 'neq' || op === 'gt' || op === 'gte' || op === 'lt' || op === 'lte') {
    assertAllowedKeys(input, ['field', 'op', 'value', 'caseSensitive'], 'where')
    if (isNumeric) {
      const value = checkNumberValue(input.value, 'where.value')
      return { kind: 'numericCompare', field: field as NumericField, op, value }
    }
    if (op === 'gt' || op === 'gte' || op === 'lt' || op === 'lte') {
      throw invalid('where.op', `operator ${op} does not apply to string field ${field}`)
    }
    const value = checkStringValue(input.value, 'where.value')
    const caseSensitive = checkCaseSensitive(input.caseSensitive, 'where.caseSensitive')
    return { kind: 'stringCompare', field: field as StringField, op, value, caseSensitive }
  }

  if (op === 'contains' || op === 'notContains' || op === 'startsWith' || op === 'endsWith') {
    if (isNumeric)
      throw invalid('where.op', `operator ${op} does not apply to numeric field ${field}`)
    assertAllowedKeys(input, ['field', 'op', 'value', 'caseSensitive'], 'where')
    const value = checkStringValue(input.value, 'where.value')
    const caseSensitive = checkCaseSensitive(input.caseSensitive, 'where.caseSensitive')
    return { kind: 'stringSearch', field: field as StringField, op, value, caseSensitive }
  }

  throw invalid('where.op', 'unknown operator')
}

export function validateQueryInput(input: unknown): ValidatedQuery {
  if (!isPlainObject(input)) throw invalid('input', 'must be an object')
  assertAllowedKeys(
    input,
    [
      'path',
      'directory',
      'recursive',
      'select',
      'where',
      'orderBy',
      'limit',
      'offset',
      'includeTotal',
      'lang',
    ],
    'input',
  )
  if (input.path !== undefined && typeof input.path !== 'string')
    throw invalid('path', 'must be a string')
  if (input.directory !== undefined && typeof input.directory !== 'string') {
    throw invalid('directory', 'must be a string')
  }
  if (input.path !== undefined && input.directory !== undefined) {
    throw invalid('directory', 'path and directory are mutually exclusive')
  }
  if (input.recursive !== undefined && typeof input.recursive !== 'boolean') {
    throw invalid('recursive', 'must be a boolean')
  }
  const recursive = input.recursive ?? true

  let select: QueryField[] = [...DEFAULT_SELECT]
  if (input.select !== undefined) {
    if (!Array.isArray(input.select)) throw invalid('select', 'must be an array')
    if (input.select.length === 0) throw invalid('select', 'must not be empty')
    const seen = new Set<QueryField>()
    select = []
    for (let i = 0; i < input.select.length; i++) {
      const field = input.select[i]
      if (!isQueryField(field)) throw invalid(`select[${i}]`, 'unknown query field')
      if (seen.has(field)) throw invalid(`select[${i}]`, 'duplicate field')
      seen.add(field)
      select.push(field)
    }
  }

  let where: WhereNode | undefined
  if (input.where !== undefined && input.where !== null) {
    if (typeof input.where === 'string') {
      throw invalid('where', 'SQL text is not accepted; provide a JSON AST')
    }
    where = parseWhereNode(input.where, 1, { nodes: 0 })
  }

  const orderBy: OrderEntry[] = []
  if (input.orderBy !== undefined) {
    if (!Array.isArray(input.orderBy)) throw invalid('orderBy', 'must be an array')
    if (input.orderBy.length > MAX_ORDER_BY) {
      throw invalid('orderBy', `at most ${MAX_ORDER_BY} entries are allowed`)
    }
    for (let i = 0; i < input.orderBy.length; i++) {
      const entry = input.orderBy[i]
      if (!isPlainObject(entry)) throw invalid(`orderBy[${i}]`, 'must be an object')
      assertAllowedKeys(entry, ['field', 'direction'], `orderBy[${i}]`)
      if (!isQueryField(entry.field)) throw invalid(`orderBy[${i}].field`, 'unknown query field')
      const direction = entry.direction ?? 'asc'
      if (direction !== 'asc' && direction !== 'desc') {
        throw invalid(`orderBy[${i}].direction`, 'must be asc or desc')
      }
      orderBy.push({ field: entry.field, direction })
    }
  }
  orderBy.push({ field: 'path', direction: 'asc' }, { field: 'sourceLine', direction: 'asc' })

  let limit = QUERY_LIMIT_DEFAULT
  if (input.limit !== undefined) {
    if (typeof input.limit !== 'number' || !Number.isInteger(input.limit)) {
      throw invalid('limit', 'must be an integer')
    }
    if (input.limit < 1 || input.limit > QUERY_LIMIT_MAX) {
      throw invalid('limit', `must be between 1 and ${QUERY_LIMIT_MAX}`)
    }
    limit = input.limit
  }
  let offset = 0
  if (input.offset !== undefined) {
    if (typeof input.offset !== 'number' || !Number.isInteger(input.offset) || input.offset < 0) {
      throw invalid('offset', 'must be a non-negative integer')
    }
    offset = input.offset
  }
  let includeTotal = false
  if (input.includeTotal !== undefined) {
    if (typeof input.includeTotal !== 'boolean') throw invalid('includeTotal', 'must be a boolean')
    includeTotal = input.includeTotal
  }

  return {
    path: input.path as string | undefined,
    directory: input.directory as string | undefined,
    recursive,
    select,
    where,
    orderBy,
    limit,
    offset,
    includeTotal,
  }
}
