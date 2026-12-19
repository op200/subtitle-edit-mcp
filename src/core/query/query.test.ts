import { describe, expect, it } from 'vitest'

import type { SubtitleEvent } from '../ass/types.ts'
import { DEFAULT_SELECT, validateQueryInput } from './ast.ts'
import { evaluateQuery } from './engine.ts'
import { compileLinearRegex } from './regex.ts'

type QueryRow = SubtitleEvent & { path: string; plainText: string; durationMs: number }

function event(index: number, overrides: Partial<QueryRow> = {}): QueryRow {
  const startMs = overrides.startMs ?? index * 1000
  const endMs = overrides.endMs ?? startMs + 500
  return {
    id: `ev:${index}`,
    type: 'dialogue',
    layer: 0,
    startMs,
    endMs,
    durationMs: endMs - startMs,
    style: 'Default',
    name: 'Alice',
    marginL: 0,
    marginR: 0,
    marginV: 0,
    effect: '',
    text: `Line ${index}`,
    plainText: `Line ${index}`,
    sourceLine: index + 1,
    path: 'a.ass',
    ...overrides,
  }
}

describe('linear regex', () => {
  it('supports literals, classes, groups, alternation and anchors', () => {
    expect(compileLinearRegex('^hello\\s+world$', '').test('hello   world')).toBe(true)
    expect(compileLinearRegex('foo|bar', '').test('xxbarxx')).toBe(true)
    expect(compileLinearRegex('^(?:ab)+$', '').test('ababab')).toBe(true)
    expect(compileLinearRegex('[a-z]{2,3}\\d', '').test('abc7')).toBe(true)
    expect(compileLinearRegex('a.c', 's').test('a\nc')).toBe(true)
    expect(compileLinearRegex('HELLO', 'i').test('hello')).toBe(true)
    expect(compileLinearRegex('^b$', 'm').test('a\nb\nc')).toBe(true)
  })

  it('rejects unsupported constructs', () => {
    for (const pattern of ['(a)\\1', '(?=a)', '(?!a)', '(?<=a)', '(?<name>a)', 'a{3,2}', '\\q']) {
      expect(() => compileLinearRegex(pattern, '')).toThrowError(
        expect.objectContaining({ code: 'INVALID_ARGUMENT' }),
      )
    }
    expect(() => compileLinearRegex('x'.repeat(201), '')).toThrowError(
      expect.objectContaining({ code: 'QUERY_TOO_COMPLEX' }),
    )
    expect(() => compileLinearRegex('a', 'g')).toThrowError(
      expect.objectContaining({ code: 'INVALID_ARGUMENT' }),
    )
  })
})

describe('query AST validation', () => {
  it('rejects SQL strings, bad fields, bad operator types, empty logical groups and unknown keys', () => {
    expect(() => validateQueryInput({ where: 'SELECT * FROM events' })).toThrowError(
      expect.objectContaining({ code: 'INVALID_ARGUMENT' }),
    )
    expect(() => validateQueryInput({ where: { field: 'nope', op: 'eq', value: 1 } })).toThrowError(
      expect.objectContaining({ code: 'INVALID_ARGUMENT' }),
    )
    expect(() =>
      validateQueryInput({ where: { field: 'startMs', op: 'contains', value: 'x' } }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_ARGUMENT' }))
    expect(() => validateQueryInput({ where: { op: 'and', items: [] } })).toThrowError(
      expect.objectContaining({ code: 'INVALID_ARGUMENT' }),
    )
    expect(() => validateQueryInput({ path: 'a.ass', directory: '.' })).toThrowError(
      expect.objectContaining({ code: 'INVALID_ARGUMENT' }),
    )
    expect(() => validateQueryInput({ extra: true })).toThrowError(
      expect.objectContaining({ code: 'INVALID_ARGUMENT' }),
    )
    expect(() =>
      validateQueryInput({ where: { field: 'plainText', op: 'matches', pattern: '(a)\\1' } }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_ARGUMENT' }))
  })

  it('enforces complexity limits', () => {
    const items = Array.from({ length: 33 }, (_, i) => ({ field: 'startMs', op: 'gt', value: i }))
    expect(() => validateQueryInput({ where: { op: 'and', items } })).toThrowError(
      expect.objectContaining({ code: 'QUERY_TOO_COMPLEX' }),
    )
    expect(() =>
      validateQueryInput({ where: { field: 'plainText', op: 'contains', value: 'x'.repeat(513) } }),
    ).toThrowError(expect.objectContaining({ code: 'QUERY_TOO_COMPLEX' }))
    expect(() =>
      validateQueryInput({
        orderBy: [
          { field: 'startMs', direction: 'asc' },
          { field: 'endMs', direction: 'asc' },
          { field: 'layer', direction: 'asc' },
          { field: 'style', direction: 'asc' },
        ],
      }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_ARGUMENT' }))
    expect(() =>
      validateQueryInput({
        where: { field: 'plainText', op: 'matches', pattern: 'a'.repeat(201) },
      }),
    ).toThrowError(expect.objectContaining({ code: 'QUERY_TOO_COMPLEX' }))
  })

  it('adds deterministic order defaults', () => {
    const query = validateQueryInput({ path: 'a.ass' })
    expect(query.orderBy.map((entry) => `${entry.field} ${entry.direction}`)).toEqual([
      'path asc',
      'sourceLine asc',
    ])
  })
})

describe('query engine', () => {
  const rows = [
    event(0, {
      plainText: 'Hello World',
      text: 'Hello World',
      style: 'Default',
      startMs: 0,
      endMs: 2000,
      durationMs: 2000,
    }),
    event(1, {
      plainText: '你好世界',
      type: 'comment',
      style: 'Main',
      startMs: 1000,
      endMs: 3000,
      durationMs: 2000,
      name: 'Bob',
    }),
    event(2, {
      plainText: 'HELLO again',
      style: 'Default',
      startMs: 5000,
      endMs: 6000,
      durationMs: 1000,
    }),
  ]

  it('supports logical nesting and operators', () => {
    const query = validateQueryInput({
      select: ['id', 'startMs', 'plainText'],
      where: {
        op: 'and',
        items: [
          { field: 'startMs', op: 'lt', value: 4000 },
          { field: 'endMs', op: 'gt', value: 1500 },
          {
            op: 'or',
            items: [
              { field: 'plainText', op: 'contains', value: 'hello', caseSensitive: false },
              { field: 'style', op: 'in', value: ['Main'] },
            ],
          },
        ],
      },
      orderBy: [{ field: 'startMs', direction: 'desc' }],
      includeTotal: true,
    })
    const result = evaluateQuery(rows, query)
    expect(result.rows.map((row) => row.id)).toEqual(['ev:1', 'ev:0'])
    expect(result.rows[0]).toEqual({
      path: 'a.ass',
      id: 'ev:1',
      startMs: 1000,
      plainText: '你好世界',
    })
    expect(result.total).toBe(2)
  })

  it('supports not, between, in, notIn, startsWith, endsWith, matches and notContains', () => {
    const query = validateQueryInput({
      where: {
        op: 'not',
        item: {
          op: 'and',
          items: [
            { field: 'startMs', op: 'between', value: [0, 1500] },
            { field: 'layer', op: 'notIn', value: [5] },
            { field: 'plainText', op: 'startsWith', value: 'Hello' },
            { field: 'plainText', op: 'endsWith', value: 'World' },
            { field: 'plainText', op: 'matches', pattern: '^Hello\\s+World$' },
            { field: 'plainText', op: 'notContains', value: 'xyz' },
          ],
        },
      },
    })
    const result = evaluateQuery(rows, query)
    expect(result.rows.map((row) => row.id)).toEqual(['ev:1', 'ev:2'])
  })

  it('supports offset, limit and includeTotal', () => {
    const query = validateQueryInput({ limit: 1, offset: 1, includeTotal: true })
    const result = evaluateQuery(rows, query)
    expect(result.rows.map((row) => row.id)).toEqual(['ev:1'])
    expect(result.total).toBe(3)
    expect(result.returned).toBe(1)
    expect(result.nextOffset).toBe(2)
    const outOfRange = evaluateQuery(rows, validateQueryInput({ offset: 10, limit: 5 }))
    expect(outOfRange.rows).toEqual([])
    expect(outOfRange.nextOffset).toBeUndefined()
  })

  it('uses the documented default projection and deterministic tie-breakers', () => {
    const query = validateQueryInput({ where: { field: 'layer', op: 'eq', value: 0 } })
    expect(query.select).toEqual([...DEFAULT_SELECT])
    expect(query.orderBy.map((entry) => `${entry.field} ${entry.direction}`)).toEqual([
      'path asc',
      'sourceLine asc',
    ])
    const result = evaluateQuery(rows, query)
    expect(result.rows.map((row) => row.id)).toEqual(['ev:0', 'ev:1', 'ev:2'])
    expect(Object.keys(result.rows[0] ?? {})).toEqual([...DEFAULT_SELECT])
  })

  it('handles case sensitivity and string membership operators', () => {
    const caseSensitive = evaluateQuery(
      rows,
      validateQueryInput({
        where: { field: 'plainText', op: 'eq', value: 'hello world', caseSensitive: true },
      }),
    )
    expect(caseSensitive.rows).toEqual([])
    const caseInsensitive = evaluateQuery(
      rows,
      validateQueryInput({
        where: { field: 'plainText', op: 'eq', value: 'hello world', caseSensitive: false },
      }),
    )
    expect(caseInsensitive.rows.map((row) => row.id)).toEqual(['ev:0'])

    const inResult = evaluateQuery(
      rows,
      validateQueryInput({
        where: { field: 'style', op: 'in', value: ['main'], caseSensitive: false },
      }),
    )
    expect(inResult.rows.map((row) => row.id)).toEqual(['ev:1'])
    const notInResult = evaluateQuery(
      rows,
      validateQueryInput({ where: { field: 'style', op: 'notIn', value: ['Main'] } }),
    )
    expect(notInResult.rows.map((row) => row.id)).toEqual(['ev:0', 'ev:2'])
    const nEq = evaluateQuery(
      rows,
      validateQueryInput({ where: { field: 'name', op: 'neq', value: 'Bob' } }),
    )
    expect(nEq.rows.map((row) => row.id)).toEqual(['ev:0', 'ev:2'])
  })
})

describe('query AST extensions', () => {
  it('rejects invalid field/operator/value combinations', () => {
    const invalidCases: unknown[] = [
      { where: { field: 'plainText', op: 'gt', value: 'a' } },
      { where: { field: 'plainText', op: 'between', value: [0, 1] } },
      { where: { field: 'startMs', op: 'between', value: [1] } },
      { where: { field: 'startMs', op: 'between', value: [1, '2'] } },
      { where: { field: 'startMs', op: 'in', value: ['x'] } },
      { where: { field: 'startMs', op: 'eq', value: 'x' } },
      { where: { field: 'plainText', op: 'matches', pattern: 'a', flags: 'g' } },
      { where: { op: 'not' } },
      { where: { op: 'and', items: 'nope' } },
      { select: [] },
      { select: ['id', 'id'] },
      { select: ['nope'] },
      { orderBy: 'startMs' },
      { orderBy: [{ field: 'startMs', direction: 'down' }] },
      { limit: 501 },
      { limit: 1.5 },
      { offset: -1 },
    ]
    for (const input of invalidCases) {
      expect(() => validateQueryInput(input)).toThrowError(
        expect.objectContaining({ code: 'INVALID_ARGUMENT' }),
      )
    }
  })

  it('enforces depth, node count and in-list complexity limits', () => {
    let deep: Record<string, unknown> = { field: 'layer', op: 'eq', value: 0 }
    for (let i = 0; i < 8; i++) deep = { op: 'not', item: deep }
    expect(() => validateQueryInput({ where: deep })).toThrowError(
      expect.objectContaining({ code: 'QUERY_TOO_COMPLEX' }),
    )
    let allowed: Record<string, unknown> = { field: 'layer', op: 'eq', value: 0 }
    for (let i = 0; i < 7; i++) allowed = { op: 'not', item: allowed }
    expect(() => validateQueryInput({ where: allowed })).not.toThrow()

    const manyNodes = Array.from({ length: 32 }, () => ({
      op: 'not',
      item: { field: 'layer', op: 'eq', value: 0 },
    }))
    expect(() => validateQueryInput({ where: { op: 'and', items: manyNodes } })).toThrowError(
      expect.objectContaining({ code: 'QUERY_TOO_COMPLEX' }),
    )
    expect(() =>
      validateQueryInput({
        where: {
          field: 'plainText',
          op: 'in',
          value: Array.from({ length: 101 }, (_, index) => `value-${index}`),
        },
      }),
    ).toThrowError(expect.objectContaining({ code: 'QUERY_TOO_COMPLEX' }))
  })
})
