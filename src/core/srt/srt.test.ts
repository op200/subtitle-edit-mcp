import { describe, expect, it } from 'vitest'

import { detectAndDecode } from '../encoding.ts'
import { parseSrtText } from './parse.ts'
import { buildSrtAss } from './render.ts'
import { applySrtDraft, buildSrtCreatePlan, formatSrtTimestamp } from './serialize.ts'
import { toSrtPlainText } from './text.ts'
import { validateSrtDraft } from './validate.ts'

const SRT_SAMPLE = [
  '1',
  '00:00:01,000 --> 00:00:03,500',
  'Hello <i>world</i>',
  'Second line',
  '',
  '00:00:04.250  -->  00:00:05.000',
  'No index',
  '',
  '3',
  '00:00:05,000 --> 00:00:05,000',
  'Zero duration',
].join('\n')

function parse(text: string, hasBom = true) {
  const bytes = Buffer.concat([
    hasBom ? Buffer.from([0xef, 0xbb, 0xbf]) : Buffer.alloc(0),
    Buffer.from(text, 'utf8'),
  ])
  const decoded = detectAndDecode(bytes)
  return parseSrtText(decoded.text, decoded, {
    path: 'sample.srt',
    revision: 'sha256:sample',
    sizeBytes: bytes.length,
    modifiedAt: '2026-01-01T00:00:00.000Z',
  })
}

function draftFrom(
  document: ReturnType<typeof parse>['document'],
  events: unknown[] = document.events,
) {
  return validateSrtDraft(
    {
      schemaVersion: 1,
      scriptInfo: document.scriptInfo,
      styles: document.styles,
      events,
    },
    { create: false, maxEvents: 20000 },
  )
}

function ev(startMs: number, endMs: number, text: string) {
  return { type: 'dialogue', startMs, endMs, text }
}

const EMPTY_DIFF = {
  eventsAdded: 0,
  eventsModified: 0,
  eventsRemoved: 0,
  stylesAdded: 0,
  stylesModified: 0,
  stylesRemoved: 0,
  scriptInfoChanged: 0,
  linesAdded: 0,
  linesRemoved: 0,
}

describe('SRT parsing', () => {
  it('parses indexed, unindexed, dotted and zero-duration cues with defaults', () => {
    const { document, parsed, rawWarnings } = parse(SRT_SAMPLE)
    expect(document.source).toMatchObject({
      path: 'sample.srt',
      format: 'srt',
      encoding: 'utf-8',
      hasBom: true,
      lineEnding: 'lf',
      revision: 'sha256:sample',
    })
    expect(document.formats).toBeNull()
    expect(document.scriptInfo).toEqual([])
    expect(document.styles).toEqual([])
    expect(document.attachments).toEqual([])
    expect(document.unknownSections).toEqual([])
    expect(document.warnings).toEqual([])
    expect(document.events).toHaveLength(3)
    expect(document.events[0]).toEqual({
      id: 'ev:0',
      type: 'dialogue',
      layer: 0,
      startMs: 1000,
      endMs: 3500,
      style: '',
      name: '',
      marginL: 0,
      marginR: 0,
      marginV: 0,
      effect: '',
      text: 'Hello <i>world</i>\nSecond line',
      sourceLine: 1,
    })
    expect(document.events[1]).toMatchObject({
      id: 'ev:1',
      startMs: 4250,
      endMs: 5000,
      text: 'No index',
      sourceLine: 6,
    })
    expect(document.events[2]).toMatchObject({
      id: 'ev:2',
      startMs: 5000,
      endMs: 5000,
      text: 'Zero duration',
      sourceLine: 9,
    })
    expect(parsed.format).toBe('srt')
    expect(parsed.cues.map((cue) => cue.hasIndex)).toEqual([true, false, true])
    expect(parsed.cues[1]!.blockLines).toEqual(['00:00:04.250  -->  00:00:05.000', 'No index'])
    expect(rawWarnings).toEqual([])
  })

  it('accepts single-digit hours, CRLF text and reports missing BOM', () => {
    const { document, rawWarnings } = parse('1\r\n1:02:03,004 --> 1:02:04,000\r\nHi\r\n', false)
    expect(document.source).toMatchObject({
      encoding: 'utf-8',
      hasBom: false,
      lineEnding: 'crlf',
    })
    expect(document.events).toHaveLength(1)
    expect(document.events[0]).toMatchObject({ startMs: 3723004, endMs: 3724000, text: 'Hi' })
    expect(rawWarnings).toEqual([{ code: 'ENCODING_NO_BOM' }])
    expect(document.warnings).toEqual([])
  })

  it('skips unrecognized blocks with SKIPPED_SRT_BLOCK warnings', () => {
    const text = [
      '1',
      '00:00:00,000 --> 00:00:01,000',
      'Valid',
      '',
      '2',
      'not a timing line',
      'ignored',
      '',
      '3',
      '',
      '4',
      '00:00:02,000 --> 00:00:03,000',
      '',
      'orphan text',
    ].join('\n')
    const { document, rawWarnings } = parse(text)
    expect(document.events).toHaveLength(1)
    expect(document.events[0]!.text).toBe('Valid')
    expect(rawWarnings.map((warning) => warning.code)).toEqual([
      'SKIPPED_SRT_BLOCK',
      'SKIPPED_SRT_BLOCK',
      'SKIPPED_SRT_BLOCK',
      'SKIPPED_SRT_BLOCK',
    ])
    expect(rawWarnings.map((warning) => warning.line)).toEqual([5, 9, 11, 14])
  })

  it('rejects malformed, overflowing and reversed timestamps with PARSE_ERROR', () => {
    expect(() => parse('1\n00:00:60,000 --> 00:00:61,000\nX')).toThrowError(
      expect.objectContaining({
        code: 'PARSE_ERROR',
        details: { line: 2, field: 'timestamp', value: '00:00:60,000' },
      }),
    )
    expect(() => parse('00:00:00,000 --> 00:00:01,000 --> 00:00:02,000\nX')).toThrowError(
      expect.objectContaining({
        code: 'PARSE_ERROR',
        details: {
          line: 1,
          field: 'timing',
          value: '00:00:00,000 --> 00:00:01,000 --> 00:00:02,000',
        },
      }),
    )
    expect(() => parse('99999999999999999999:00:00,000 --> 00:00:01,000\nX')).toThrowError(
      expect.objectContaining({
        code: 'PARSE_ERROR',
        details: expect.objectContaining({ line: 1, field: 'timestamp' }),
      }),
    )
    expect(() => parse('00:00:02,000 --> 00:00:01,000\nX')).toThrowError(
      expect.objectContaining({
        code: 'PARSE_ERROR',
        details: {
          line: 1,
          field: 'End',
          value: '00:00:02,000 --> 00:00:01,000',
          startMs: 2000,
          endMs: 1000,
        },
      }),
    )
  })
})

describe('SRT validation', () => {
  const base = {
    schemaVersion: 1,
    scriptInfo: [],
    styles: [],
    events: [ev(0, 1000, 'Hi')],
  }
  const options = { create: true, maxEvents: 10 }

  function expectInvalid(input: unknown, field: string) {
    expect(() => validateSrtDraft(input, options)).toThrowError(
      expect.objectContaining({
        code: 'INVALID_DOCUMENT',
        details: expect.objectContaining({ field }),
      }),
    )
  }

  it('accepts minimal events and ignores ASS-only fields', () => {
    const normalized = validateSrtDraft(
      {
        ...base,
        scriptInfo: ['Title: ignored', 'ScriptType: v4.00'],
        styles: [{ anything: true }],
        events: [
          {
            type: 'dialogue',
            layer: 5,
            startMs: 0,
            endMs: 2500,
            style: 'Missing',
            name: 'Actor',
            marginL: 10,
            marginR: 10,
            marginV: 10,
            effect: 'fx',
            text: 'Line 1\n Line 2',
            id: 'ev:99',
            sourceLine: 42,
          },
        ],
      },
      options,
    )
    expect(normalized).toEqual({
      events: [{ startMs: 0, endMs: 2500, text: 'Line 1\n Line 2' }],
    })
  })

  it('rejects invalid document structure, event fields and limits', () => {
    expectInvalid(null, 'document')
    expectInvalid([], 'document')
    expectInvalid({ ...base, schemaVersion: 2 }, 'schemaVersion')
    expectInvalid({ ...base, scriptInfo: undefined }, 'scriptInfo')
    expectInvalid({ ...base, styles: undefined }, 'styles')
    expectInvalid({ ...base, events: undefined }, 'events')
    expectInvalid({ ...base, events: [null] }, 'events[0]')
    expectInvalid(
      { ...base, events: [{ ...ev(0, 1000, 'Hi'), type: 'comment' }] },
      'events[0].type',
    )
    expectInvalid({ ...base, events: [{ startMs: 0, endMs: 1, text: 'x' }] }, 'events[0].type')
    expectInvalid({ ...base, events: [{ ...ev(0, 1, 'x'), startMs: -1 }] }, 'events[0].startMs')
    expectInvalid({ ...base, events: [{ ...ev(0, 1, 'x'), startMs: 1.5 }] }, 'events[0].startMs')
    expectInvalid({ ...base, events: [{ ...ev(0, 1, 'x'), startMs: '0' }] }, 'events[0].startMs')
    expectInvalid({ ...base, events: [{ ...ev(0, 1, 'x'), endMs: undefined }] }, 'events[0].endMs')
    expectInvalid({ ...base, events: [ev(20, 10, 'x')] }, 'events[0].endMs')
    expectInvalid({ ...base, events: [{ ...ev(0, 1, 'x'), text: undefined }] }, 'events[0].text')
    expectInvalid({ ...base, events: [ev(0, 1, '')] }, 'events[0].text')
    expectInvalid({ ...base, events: [ev(0, 1, 'a\rb')] }, 'events[0].text')
    expectInvalid({ ...base, events: [ev(0, 1, '\na')] }, 'events[0].text')
    expectInvalid({ ...base, events: [ev(0, 1, 'a\n')] }, 'events[0].text')
    expectInvalid({ ...base, events: [ev(0, 1, 'a\n\nb')] }, 'events[0].text')

    expect(() =>
      validateSrtDraft(
        { ...base, events: [ev(0, 1, 'a'), ev(1, 2, 'b')] },
        { create: true, maxEvents: 1 },
      ),
    ).toThrowError(
      expect.objectContaining({ code: 'TOO_MANY_EVENTS', details: { count: 2, limit: 1 } }),
    )
  })
})

describe('SRT serialization', () => {
  it('formats timestamps with fixed HH:MM:SS,mmm', () => {
    expect(formatSrtTimestamp(0)).toBe('00:00:00,000')
    expect(formatSrtTimestamp(1234)).toBe('00:00:01,234')
    expect(formatSrtTimestamp(3723005)).toBe('01:02:03,005')
    expect(formatSrtTimestamp(360_000_000)).toBe('100:00:00,000')
  })

  it('builds a create plan numbered sequentially with multiline text', () => {
    const draft = validateSrtDraft(
      {
        schemaVersion: 1,
        scriptInfo: [],
        styles: [],
        events: [ev(0, 2000, 'Hello\nWorld'), ev(2000, 2500, 'Next')],
      },
      { create: true, maxEvents: 10 },
    )
    const plan = buildSrtCreatePlan(draft)
    expect(plan.changed).toBe(true)
    expect(plan.warnings).toEqual([])
    expect(plan.lines).toEqual([
      '1',
      '00:00:00,000 --> 00:00:02,000',
      'Hello',
      'World',
      '',
      '2',
      '00:00:02,000 --> 00:00:02,500',
      'Next',
    ])
    expect(plan.diff).toEqual({
      ...EMPTY_DIFF,
      eventsAdded: 2,
      linesAdded: 8,
    })
  })

  it('returns a noop plan with original lines when nothing changes', () => {
    const { parsed, document } = parse(SRT_SAMPLE)
    const plan = applySrtDraft(parsed, draftFrom(document))
    expect(plan.changed).toBe(false)
    expect(plan.lines).toEqual(parsed.lines)
    expect(plan.diff).toEqual(EMPTY_DIFF)
    expect(plan.warnings).toEqual([])
  })

  it('preserves unchanged cue lines and reserializes only modified cues', () => {
    const original = [
      '1',
      '00:00:01.250 --> 00:00:03.500',
      'Keep <i>me</i>',
      '',
      '2',
      '00:00:04.000 --> 00:00:05.000',
      'Old',
    ].join('\n')
    const { parsed, document } = parse(original)
    const plan = applySrtDraft(
      parsed,
      draftFrom(document, [ev(1250, 3500, 'Keep <i>me</i>'), ev(4250, 5000, 'New\nLine')]),
    )
    expect(plan.changed).toBe(true)
    expect(plan.lines).toEqual([
      '1',
      '00:00:01.250 --> 00:00:03.500',
      'Keep <i>me</i>',
      '',
      '2',
      '00:00:04,250 --> 00:00:05,000',
      'New',
      'Line',
    ])
    expect(plan.diff).toEqual({
      ...EMPTY_DIFF,
      eventsModified: 1,
      linesAdded: 4,
      linesRemoved: 3,
    })
  })

  it('renumbers all following cues after inserting a middle cue', () => {
    const original = [
      '1',
      '00:00:00,000 --> 00:00:01,000',
      'One',
      '',
      ' 2 ',
      '00:00:01,000  -->  00:00:02,000',
      'Two',
      '',
      '3',
      '00:00:02,000  -->  00:00:03,000',
      'Three',
    ].join('\n')
    const { parsed, document } = parse(original)
    const plan = applySrtDraft(
      parsed,
      draftFrom(document, [
        ev(0, 1000, 'One'),
        ev(1000, 1500, 'Inserted'),
        ev(1000, 2000, 'Two'),
        ev(2000, 3000, 'Three'),
      ]),
    )
    expect(plan.changed).toBe(true)
    expect(plan.lines).toEqual([
      '1',
      '00:00:00,000 --> 00:00:01,000',
      'One',
      '',
      '2',
      '00:00:01,000 --> 00:00:01,500',
      'Inserted',
      '',
      '3',
      '00:00:01,000  -->  00:00:02,000',
      'Two',
      '',
      '4',
      '00:00:02,000  -->  00:00:03,000',
      'Three',
    ])
    expect(plan.diff).toEqual({
      ...EMPTY_DIFF,
      eventsAdded: 1,
      linesAdded: 5,
      linesRemoved: 2,
    })
  })

  it('renumbers all following cues after deleting a middle cue', () => {
    const original = [
      '1',
      '00:00:00,000 --> 00:00:01,000',
      'One',
      '',
      '2',
      '00:00:01,000 --> 00:00:02,000',
      'Two',
      '',
      '3',
      '00:00:02,000  -->  00:00:03,000',
      'Three',
    ].join('\n')
    const { parsed, document } = parse(original)
    const plan = applySrtDraft(
      parsed,
      draftFrom(document, [ev(0, 1000, 'One'), ev(2000, 3000, 'Three')]),
    )
    expect(plan.changed).toBe(true)
    expect(plan.lines).toEqual([
      '1',
      '00:00:00,000 --> 00:00:01,000',
      'One',
      '',
      '2',
      '00:00:02,000  -->  00:00:03,000',
      'Three',
    ])
    expect(plan.diff).toEqual({
      ...EMPTY_DIFF,
      eventsRemoved: 1,
      linesAdded: 1,
      linesRemoved: 4,
    })
  })

  it('adds missing indexes when writing unindexed cues and keeps encoding warnings', () => {
    const original = [
      '00:00:00,000 --> 00:00:01,000',
      'One',
      '',
      '00:00:01,000 --> 00:00:02,000',
      'Two',
    ].join('\n')
    const { parsed, document } = parse(original, false)
    const noop = applySrtDraft(parsed, draftFrom(document))
    expect(noop.changed).toBe(false)
    expect(noop.lines).toEqual(parsed.lines)
    expect(noop.warnings).toEqual([{ code: 'ENCODING_NO_BOM' }])

    const plan = applySrtDraft(
      parsed,
      draftFrom(document, [ev(0, 1000, 'One'), ev(1000, 2000, 'Two'), ev(2000, 3000, 'Added')]),
    )
    expect(plan.changed).toBe(true)
    expect(plan.lines).toEqual([
      '1',
      '00:00:00,000 --> 00:00:01,000',
      'One',
      '',
      '2',
      '00:00:01,000 --> 00:00:02,000',
      'Two',
      '',
      '3',
      '00:00:02,000 --> 00:00:03,000',
      'Added',
    ])
    expect(plan.diff).toEqual({
      ...EMPTY_DIFF,
      eventsAdded: 1,
      linesAdded: 5,
    })
    expect(plan.warnings).toEqual([{ code: 'ENCODING_NO_BOM' }])
  })
})

describe('SRT rendering helpers', () => {
  it('derives plain text by stripping HTML-like and brace tags', () => {
    expect(toSrtPlainText('<i>Hello</i> <font color="#FF0000">red</font>\nNext')).toBe(
      'Hello red\nNext',
    )
    expect(toSrtPlainText('A {\\an8}B &amp; C')).toBe('A B &amp; C')
    expect(toSrtPlainText('plain\nlines')).toBe('plain\nlines')
  })

  it('builds a temporary ASS script with converted tags and scaled style', () => {
    const text = [
      '1',
      '00:00:01,000 --> 00:00:03,000',
      '<i>Hello</i> <font color="#FF0000">red</font>',
      '<b>Bold</b> <u>under</u> <font color="#00F">blue</font>',
    ].join('\n')
    const { document } = parse(text)
    const ass = buildSrtAss(document, { width: 1280, height: 720 })
    const lines = ass.split('\n')
    expect(lines[0]).toBe('[Script Info]')
    expect(lines).toContain('ScriptType: v4.00+')
    expect(lines).toContain('PlayResX: 1280')
    expect(lines).toContain('PlayResY: 720')
    expect(lines).toContain(
      'Style: Default,Liberation Sans,40,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2,0,2,38,38,36,1',
    )
    expect(lines).toContain(
      'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    )
    expect(lines).toContain(
      'Dialogue: 0,00:00:01.00,00:00:03.00,Default,,0,0,0,,{\\i1}Hello{\\i0} {\\c&H0000FF&}red{\\c&HFFFFFF&}\\N{\\b1}Bold{\\b0} {\\u1}under{\\u0} {\\c&HFF0000&}blue{\\c&HFFFFFF&}',
    )

    const small = buildSrtAss(document, { width: 64, height: 64 })
    expect(small).toContain(
      'Style: Default,Liberation Sans,16,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,1,0,2,8,8,8,1',
    )
  })
})
