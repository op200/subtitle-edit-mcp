import { toPlainText } from '../ass/text.ts'
import type { SubtitleEvent, SubtitleFormat } from '../ass/types.ts'
import { toSrtPlainText } from '../srt/text.ts'
import type { OrderEntry, QueryField, ValidatedQuery, WhereNode } from './ast.ts'

export type RowValue = string | number
export type QueryRow = Record<QueryField, RowValue>

export interface QueryRowSource {
  path: string
  event: SubtitleEvent
  format?: SubtitleFormat
}

export function buildRow(source: QueryRowSource): QueryRow {
  const { event } = source
  return {
    path: source.path,
    id: event.id,
    type: event.type,
    layer: event.layer,
    startMs: event.startMs,
    endMs: event.endMs,
    durationMs: event.endMs - event.startMs,
    style: event.style,
    name: event.name,
    marginL: event.marginL,
    marginR: event.marginR,
    marginV: event.marginV,
    effect: event.effect,
    text: event.text,
    plainText: source.format === 'srt' ? toSrtPlainText(event.text) : toPlainText(event.text),
    sourceLine: event.sourceLine,
  }
}

function normalizeString(value: string, caseSensitive: boolean): string {
  return caseSensitive ? value : value.toLowerCase()
}

function compareNumbers(
  a: number,
  b: number,
  op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte',
): boolean {
  switch (op) {
    case 'eq':
      return a === b
    case 'neq':
      return a !== b
    case 'gt':
      return a > b
    case 'gte':
      return a >= b
    case 'lt':
      return a < b
    case 'lte':
      return a <= b
  }
}

export function matchesWhere(node: WhereNode, row: QueryRow): boolean {
  switch (node.kind) {
    case 'and':
      return node.items.every((item) => matchesWhere(item, row))
    case 'or':
      return node.items.some((item) => matchesWhere(item, row))
    case 'not':
      return !matchesWhere(node.item, row)
    case 'numericCompare': {
      const value = row[node.field]
      return typeof value === 'number' && compareNumbers(value, node.value, node.op)
    }
    case 'between': {
      const value = row[node.field]
      return typeof value === 'number' && value >= node.value[0] && value <= node.value[1]
    }
    case 'numericIn': {
      const value = row[node.field]
      if (typeof value !== 'number') return false
      const found = node.values.includes(value)
      return node.negated ? !found : found
    }
    case 'stringCompare': {
      const value = row[node.field]
      if (typeof value !== 'string') return false
      const a = normalizeString(value, node.caseSensitive)
      const b = normalizeString(node.value, node.caseSensitive)
      return node.op === 'eq' ? a === b : a !== b
    }
    case 'stringSearch': {
      const value = row[node.field]
      if (typeof value !== 'string') return false
      const haystack = normalizeString(value, node.caseSensitive)
      const needle = normalizeString(node.value, node.caseSensitive)
      let found: boolean
      if (node.op === 'contains' || node.op === 'notContains') found = haystack.includes(needle)
      else if (node.op === 'startsWith') found = haystack.startsWith(needle)
      else found = haystack.endsWith(needle)
      return node.op === 'notContains' ? !found : found
    }
    case 'stringIn': {
      const value = row[node.field]
      if (typeof value !== 'string') return false
      const haystack = normalizeString(value, node.caseSensitive)
      const found = node.values.some(
        (item) => normalizeString(item, node.caseSensitive) === haystack,
      )
      return node.negated ? !found : found
    }
    case 'matches': {
      const value = row[node.field]
      if (typeof value !== 'string') return false
      return node.regex.test(value)
    }
  }
}

export function compareRows(a: QueryRow, b: QueryRow, orderBy: OrderEntry[]): number {
  for (const entry of orderBy) {
    const left = a[entry.field]
    const right = b[entry.field]
    let cmp: number
    if (typeof left === 'number' && typeof right === 'number') {
      cmp = left - right
    } else {
      const ls = String(left)
      const rs = String(right)
      cmp = ls < rs ? -1 : ls > rs ? 1 : 0
    }
    if (cmp !== 0) return entry.direction === 'asc' ? cmp : -cmp
  }
  return 0
}

export function projectRow(
  row: QueryRow,
  select: QueryField[],
): Partial<Record<QueryField, RowValue>> & { path: string } {
  const out: Partial<Record<QueryField, RowValue>> = {}
  out.path = row.path
  for (const field of select) {
    if (field === 'path') continue
    out[field] = row[field]
  }
  return out as Partial<Record<QueryField, RowValue>> & { path: string }
}

export interface EvaluatedQuery {
  rows: Array<Partial<Record<QueryField, RowValue>> & { path: string }>
  returned: number
  total?: number
  nextOffset?: number
}

export function evaluateQuery(
  allRows: QueryRow[],
  query: Pick<ValidatedQuery, 'where' | 'orderBy' | 'select' | 'limit' | 'offset' | 'includeTotal'>,
): EvaluatedQuery {
  const filtered = query.where
    ? allRows.filter((row) => matchesWhere(query.where!, row))
    : allRows.slice()
  filtered.sort((a, b) => compareRows(a, b, query.orderBy))
  const total = filtered.length
  const slice = filtered.slice(query.offset, query.offset + query.limit)
  const result: EvaluatedQuery = {
    rows: slice.map((row) => projectRow(row, query.select)),
    returned: slice.length,
  }
  if (query.includeTotal) result.total = total
  if (query.offset + slice.length < total) result.nextOffset = query.offset + slice.length
  return result
}
