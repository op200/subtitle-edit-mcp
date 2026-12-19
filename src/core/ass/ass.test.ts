import { describe, expect, it } from 'vitest'

import { detectAndDecode } from '../encoding.ts'
import { NEW_FILE_ENCODING } from '../encoding.ts'
import { parseAssText } from './parse.ts'
import { applyDraftToParsed, buildCreatePlan, checkEventStyleUsage } from './serialize.ts'
import { parseEventText, toPlainText } from './text.ts'
import { formatMsToAssTime, parseAssTimeToMs, roundHalfEven } from './time.ts'
import { draftFromDocument, validateDraft } from './validate.ts'

const STYLE_FORMAT =
  'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding'
const EVENT_FORMAT =
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
const STYLE_LINE =
  'Style: Default,Liberation Sans,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2,0,2,20,20,20,1'

function sampleAss(extra = ''): string {
  return [
    '[Script Info]',
    'Title: Sample',
    'ScriptType: v4.00+',
    '; comment line',
    '',
    '[V4+ Styles]',
    STYLE_FORMAT,
    STYLE_LINE,
    '',
    '[Events]',
    EVENT_FORMAT,
    'Dialogue: 0,0:00:00.00,0:00:05.00,Default,Alice,0,0,0,,Hello, {\\b1}world{\\b0}!',
    'Comment: 0,0:00:01.00,0:00:02.00,Default,Bob,0,0,0,,note',
    extra,
  ].join('\n')
}

function parse(text: string, hasBom = true) {
  const decoded = detectAndDecode(
    Buffer.concat([
      hasBom ? Buffer.from([0xef, 0xbb, 0xbf]) : Buffer.alloc(0),
      Buffer.from(text, 'utf8'),
    ]),
  )
  return parseAssText(decoded.text, decoded, {
    path: 'sample.ass',
    revision: 'sha256:sample',
    sizeBytes: Buffer.byteLength(text, 'utf8'),
    modifiedAt: '2026-01-01T00:00:00.000Z',
  })
}

describe('ASS time and text', () => {
  it('rounds half to even', () => {
    expect(roundHalfEven(0.5)).toBe(0)
    expect(roundHalfEven(1.5)).toBe(2)
    expect(roundHalfEven(2.5)).toBe(2)
    expect(roundHalfEven(-1.5)).toBe(-2)
  })

  it('parses and formats ASS times with centisecond truncation', () => {
    expect(parseAssTimeToMs('0:00:01.23')).toBe(1230)
    expect(parseAssTimeToMs('1:02:03.005')).toBe(3723005)
    expect(parseAssTimeToMs('0:00:01.5')).toBe(1500)
    expect(formatMsToAssTime(0)).toEqual({ text: '00:00:00.00', truncated: false })
    expect(formatMsToAssTime(1234)).toEqual({ text: '00:00:01.23', truncated: true })
    expect(formatMsToAssTime(3723005)).toEqual({ text: '01:02:03.00', truncated: true })
  })

  it('parses override tags and renders plain text', () => {
    const segments = parseEventText('Hello, {\\b1}world{\\b0}!')
    expect(segments.map((segment) => `${segment.isTag ? 'T' : 'P'}:${segment.text}`)).toEqual([
      'P:Hello, ',
      'T:{\\b1}',
      'P:world',
      'T:{\\b0}',
      'P:!',
    ])
    expect(toPlainText('Hello, {\\b1}world{\\b0}!')).toBe('Hello, world!')
    expect(toPlainText('a\\Nb\\nc\\hd')).toBe('a\nb\nc\u00a0d')
  })
})

describe('ASS parsing', () => {
  it('parses a standard file', () => {
    const { document, rawWarnings } = parse(sampleAss())
    expect(document.source.encoding).toBe('utf-8')
    expect(document.source.hasBom).toBe(true)
    expect(document.formats?.styles).toHaveLength(23)
    expect(document.formats?.events).toHaveLength(10)
    expect(document.styles).toHaveLength(1)
    expect(document.styles[0]).toMatchObject({
      name: 'Default',
      fontName: 'Liberation Sans',
      fontSize: 48,
      alignment: 2,
    })
    expect(document.events).toHaveLength(2)
    expect(document.events[0]).toMatchObject({
      id: 'ev:0',
      type: 'dialogue',
      startMs: 0,
      endMs: 5000,
      style: 'Default',
      name: 'Alice',
    })
    expect(document.events[0]!.text).toBe('Hello, {\\b1}world{\\b0}!')
    expect(document.events[1]).toMatchObject({
      id: 'ev:1',
      type: 'comment',
      startMs: 1000,
      endMs: 2000,
      name: 'Bob',
    })
    expect(document.events[0]!.sourceLine).toBe(12)
    expect(rawWarnings).toEqual([])
    expect(document.warnings).toEqual([])
  })

  it('warns for missing BOM, unknown style, duplicate style, skipped lines and legacy aliases', () => {
    const text = [
      '[Script Info]',
      'ScriptType: v4.00+',
      '[V4+ Styles]',
      STYLE_FORMAT,
      STYLE_LINE,
      STYLE_LINE,
      'Style: Broken,too,few',
      '[Events]',
      'Format: Marked, Start, End, Style, Actor, MarginL, MarginR, MarginV, Effects, Text',
      'Dialogue: 0,0:00:00.00,0:00:01.01,Default,Alice,0,0,0,,Hi',
      'Bad line without colon',
      'Dialogue: 0,0:00:02.00,0:00:03.00,Missing,Alice,0,0,0,,Later',
    ].join('\n')
    const { document, rawWarnings } = parse(text, false)
    const codes = rawWarnings.map((warning) => warning.code)
    expect(codes).toContain('ENCODING_NO_BOM')
    expect(codes).toContain('DUPLICATE_STYLE')
    expect(codes).toContain('SKIPPED_STYLE_LINE')
    expect(codes).toContain('LEGACY_FORMAT_ALIAS')
    expect(codes).toContain('SKIPPED_EVENT_LINE')
    expect(codes).toContain('UNKNOWN_STYLE')
    expect(rawWarnings.find((warning) => warning.code === 'LEGACY_FORMAT_ALIAS')?.line).toBe(9)
    expect(document.events[0]!.text).toBe('Hi')
    expect(document.events[0]!.name).toBe('Alice')
    expect(document.events[0]!.endMs).toBe(1010)
  })

  it('preserves attachments and unknown sections', () => {
    const text = [
      '[Script Info]',
      'ScriptType: v4.00+',
      '[Fonts]',
      'fontname: Fake.ttf',
      'AAAA',
      'BBBB',
      '[Graphics]',
      'filename: img.png',
      'CCCC',
      '[Custom Stuff]',
      'key=value',
      '[Events]',
      EVENT_FORMAT,
    ].join('\n')
    const { document } = parse(text)
    expect(document.attachments).toEqual([
      { type: 'fonts', name: 'Fake.ttf', data: 'AAAA\nBBBB\n' },
      { type: 'graphics', name: 'img.png', data: 'CCCC\n' },
    ])
    expect(document.unknownSections).toEqual([{ head: 'Custom Stuff', lines: ['key=value'] }])
  })

  it('rejects wrong ScriptType and bad formats', () => {
    expect(() => parse('ScriptType: v4.00\n')).toThrowError(
      expect.objectContaining({ code: 'PARSE_ERROR' }),
    )
    expect(() => parse('[Script Info]\nScriptType: v4.00\n')).toThrowError(
      expect.objectContaining({ code: 'UNSUPPORTED_FORMAT' }),
    )
    expect(() => parse('[Events]\nFormat: Layer, Start, End\n')).toThrowError(
      expect.objectContaining({ code: 'UNSUPPORTED_EVENT_FORMAT' }),
    )
    expect(() => parse('[V4+ Styles]\nFormat: Name, Fontname\n')).toThrowError(
      expect.objectContaining({ code: 'UNSUPPORTED_FORMAT' }),
    )
  })
})

describe('ASS writing', () => {
  it('applies minimal line diff and preserves untouched lines', () => {
    const { parsed, document } = parse(sampleAss())
    const draft = validateDraft(
      {
        schemaVersion: 1,
        scriptInfo: document.scriptInfo,
        styles: document.styles,
        events: [
          { ...document.events[0], text: 'Changed' },
          { ...document.events[1] },
          {
            type: 'dialogue',
            layer: 0,
            startMs: 6000,
            endMs: 7123,
            style: 'Default',
            name: 'Alice',
            marginL: 0,
            marginR: 0,
            marginV: 0,
            effect: '',
            text: 'New',
          },
        ],
      },
      { create: false, maxEvents: 20000 },
    )
    const plan = applyDraftToParsed(parsed, draft)
    expect(plan.changed).toBe(true)
    expect(plan.diff).toMatchObject({
      eventsModified: 1,
      eventsAdded: 1,
      eventsRemoved: 0,
      linesRemoved: 1,
      linesAdded: 2,
    })
    const output = plan.lines.join('\n')
    expect(output).toContain('Comment: 0,0:00:01.00,0:00:02.00,Default,Bob,0,0,0,,note')
    expect(output).toContain('Dialogue: 0,00:00:00.00,00:00:05.00,Default,Alice,0,0,0,,Changed')
    expect(output).toContain('Dialogue: 0,00:00:06.00,00:00:07.12,Default,Alice,0,0,0,,New')
    const warning = plan.warnings.find((item) => item.code === 'TIME_PRECISION_TRUNCATED')
    expect(warning).toMatchObject({ code: 'TIME_PRECISION_TRUNCATED', eventId: 'ev:2' })
  })

  it('is a noop when the document is unchanged', () => {
    const { parsed, document } = parse(sampleAss())
    const draft = draftFromDocument(document)
    const plan = applyDraftToParsed(parsed, draft)
    expect(plan.changed).toBe(false)
    expect(plan.diff).toEqual({
      eventsAdded: 0,
      eventsModified: 0,
      eventsRemoved: 0,
      stylesAdded: 0,
      stylesModified: 0,
      stylesRemoved: 0,
      scriptInfoChanged: 0,
      linesAdded: 0,
      linesRemoved: 0,
    })
  })

  it('blocks removing a style still in use', () => {
    const { document } = parse(sampleAss())
    const draft = validateDraft(
      {
        schemaVersion: 1,
        scriptInfo: document.scriptInfo,
        styles: [],
        events: document.events,
      },
      { create: false, maxEvents: 20000 },
    )
    expect(() =>
      checkEventStyleUsage(
        document.styles.map((style) => style.name),
        draft,
      ),
    ).toThrowError(expect.objectContaining({ code: 'STYLE_IN_USE' }))
  })

  it('builds a create plan with standard sections and warnings', () => {
    const draft = validateDraft(
      {
        schemaVersion: 1,
        scriptInfo: ['Title: New', 'ScriptType: v4.00+'],
        styles: [
          {
            name: 'Default',
            fontName: 'Liberation Sans',
            fontSize: 48,
            primaryColour: '&H00FFFFFF',
            secondaryColour: '&H000000FF',
            outlineColour: '&H00000000',
            backColour: '&H80000000',
            bold: 0,
            italic: 0,
            underline: 0,
            strikeOut: 0,
            scaleX: 100,
            scaleY: 100,
            spacing: 0,
            angle: 0,
            borderStyle: 1,
            outline: 2,
            shadow: 0,
            alignment: 2,
            marginL: 20,
            marginR: 20,
            marginV: 20,
            encoding: 1,
          },
        ],
        events: [
          {
            type: 'dialogue',
            layer: 0,
            startMs: 1,
            endMs: 10,
            style: 'Default',
            name: '',
            marginL: 0,
            marginR: 0,
            marginV: 0,
            effect: '',
            text: 'Hi',
          },
        ],
      },
      { create: true, maxEvents: 20000 },
    )
    const plan = buildCreatePlan(draft)
    expect(NEW_FILE_ENCODING).toEqual({ encoding: 'utf-8', hasBom: true, lineEnding: 'lf' })
    const text = plan.lines.join('\n')
    expect(
      text.startsWith(
        '[Script Info]\nTitle: New\nScriptType: v4.00+\n\n[V4+ Styles]\nFormat: Name, ',
      ),
    ).toBe(true)
    expect(text).toContain(
      '[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    )
    expect(plan.warnings.map((warning) => warning.code)).toContain('TIME_PRECISION_TRUNCATED')
  })

  it('validates drafts', () => {
    expect(() =>
      validateDraft(
        { schemaVersion: 2, scriptInfo: [], styles: [], events: [] },
        { create: false, maxEvents: 10 },
      ),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_DOCUMENT' }))
    expect(() =>
      validateDraft(
        { schemaVersion: 1, scriptInfo: ['bad\nline'], styles: [], events: [] },
        { create: false, maxEvents: 10 },
      ),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_DOCUMENT' }))
    expect(() =>
      validateDraft(
        {
          schemaVersion: 1,
          scriptInfo: [],
          styles: [],
          events: [
            {
              type: 'dialogue',
              layer: 0,
              startMs: 10,
              endMs: 5,
              style: 'S',
              name: '',
              marginL: 0,
              marginR: 0,
              marginV: 0,
              effect: '',
              text: 'x',
            },
          ],
        },
        { create: false, maxEvents: 10 },
      ),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_DOCUMENT' }))
  })
})
