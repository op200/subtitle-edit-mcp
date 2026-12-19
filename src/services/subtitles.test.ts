import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { DEFAULT_CONFIG } from '../config.ts'
import type { ServerConfig } from '../config.ts'
import type { SubtitleStyle } from '../core/ass/types.ts'
import type { LineEnding } from '../core/encoding.ts'
import { encodeText, joinLines, NEW_FILE_ENCODING } from '../core/encoding.ts'
import { RootSandbox } from '../core/paths.ts'
import { DEFAULT_SELECT } from '../core/query/ast.ts'
import { sha256Revision, SubtitleService } from './subtitles.ts'

const STYLE_FORMAT =
  'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding'
const EVENT_FORMAT =
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
const STYLE_LINE =
  'Style: Default,Liberation Sans,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2,0,2,20,20,20,1'

const STYLE: SubtitleStyle = {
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
}

function sampleText(title: string, events: string[], lineEnding: LineEnding = 'lf'): string {
  return joinLines(
    [
      '[Script Info]',
      `Title: ${title}`,
      'ScriptType: v4.00+',
      '',
      '[V4+ Styles]',
      STYLE_FORMAT,
      STYLE_LINE,
      '',
      '[Events]',
      EVENT_FORMAT,
      ...events,
    ],
    lineEnding,
  )
}

function newEvent(text: string, startMs = 1000, endMs = 2500) {
  return {
    type: 'dialogue' as const,
    layer: 0,
    startMs,
    endMs,
    style: 'Default',
    name: 'New',
    marginL: 0,
    marginR: 0,
    marginV: 0,
    effect: '',
    text,
  }
}

function validDraft(events = [newEvent('Fresh')]) {
  return {
    schemaVersion: 1,
    scriptInfo: ['Title: New', 'ScriptType: v4.00+'],
    styles: [STYLE],
    events,
  }
}

let dir = ''
let service: SubtitleService

async function createService(overrides: Partial<ServerConfig> = {}): Promise<SubtitleService> {
  const config: ServerConfig = { ...DEFAULT_CONFIG, root: dir, ...overrides }
  const sandbox = await RootSandbox.create(dir)
  return new SubtitleService(config, sandbox)
}

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'subedit-subtitles-'))
  service = await createService()
})

afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true })
})

describe('SubtitleService reading', () => {
  it('reads BOM-less UTF-8 files and localizes the ENCODING_NO_BOM warning', async () => {
    await fs.writeFile(
      path.join(dir, 'plain.ass'),
      sampleText('Plain', ['Dialogue: 0,0:00:00.00,0:00:02.00,Default,Alice,0,0,0,,Hello']),
      'utf8',
    )
    const en = await service.readSubtitle({ path: 'plain.ass' }, 'en')
    expect(en.document.source).toMatchObject({
      path: 'plain.ass',
      encoding: 'utf-8',
      hasBom: false,
      lineEnding: 'lf',
    })
    expect(en.document.warnings.map((warning) => warning.code)).toEqual(['ENCODING_NO_BOM'])
    expect(en.document.events).toHaveLength(1)

    const zh = await service.readSubtitle({ path: 'plain.ass' }, 'zh-Hans-CN')
    expect(zh.document.warnings[0]?.message).not.toBe(en.document.warnings[0]?.message)
  })

  it('rejects non-ASS files, invalid paths and invalid argument shapes', async () => {
    await fs.writeFile(path.join(dir, 'note.txt'), 'x')
    await expect(service.readSubtitle({ path: 'note.txt' }, 'en')).rejects.toMatchObject({
      code: 'UNSUPPORTED_FORMAT',
    })
    await expect(service.readSubtitle({ path: '../outside.ass' }, 'en')).rejects.toMatchObject({
      code: 'PATH_INVALID',
    })
    await expect(
      service.readSubtitle({ path: path.join(dir, '..', 'outside.ass') }, 'en'),
    ).rejects.toMatchObject({ code: 'PATH_OUTSIDE_ROOT' })
    await expect(service.readSubtitle({}, 'en')).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
      details: { field: 'path' },
    })
    await expect(
      service.readSubtitle({ path: 'note.txt', extra: true }, 'en'),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT', details: { field: 'extra' } })
    await expect(service.readSubtitle({ path: 'missing.ass' }, 'en')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
  })

  it('enforces maxEvents and maxFileSize limits', async () => {
    await fs.writeFile(
      path.join(dir, 'sample.ass'),
      encodeText(
        sampleText('Limits', [
          'Dialogue: 0,0:00:00.00,0:00:02.00,Default,Alice,0,0,0,,One',
          'Dialogue: 0,0:00:03.00,0:00:04.00,Default,Bob,0,0,0,,Two',
        ]),
        NEW_FILE_ENCODING,
      ),
    )
    const tinyEvents = await createService({ maxEvents: 1 })
    await expect(tinyEvents.readSubtitle({ path: 'sample.ass' }, 'en')).rejects.toMatchObject({
      code: 'TOO_MANY_EVENTS',
      details: { count: 2, limit: 1 },
    })
    const revision = sha256Revision(await fs.readFile(path.join(dir, 'sample.ass')))
    await expect(
      tinyEvents.writeSubtitle(
        {
          path: 'sample.ass',
          expectedRevision: revision,
          document: validDraft([newEvent('One'), newEvent('Two', 3000, 4000)]),
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'TOO_MANY_EVENTS', details: { count: 2, limit: 1 } })

    await fs.writeFile(path.join(dir, 'big.ass'), 'x'.repeat(200))
    const tinyFile = await createService({ maxFileSize: 100 })
    await expect(tinyFile.readSubtitle({ path: 'big.ass' }, 'en')).rejects.toMatchObject({
      code: 'FILE_TOO_LARGE',
      details: { limit: 100 },
    })
  })
})

describe('SubtitleService writing', () => {
  it('round-trips UTF-16LE BOM files with CRLF line endings and minimal line edits', async () => {
    const originalText = sampleText(
      'UTF16',
      [
        'Dialogue: 0,0:00:00.00,0:00:02.00,Default,Alice,0,0,0,,Original',
        'Dialogue: 0,0:00:03.00,0:00:04.00,Default,Bob,0,0,0,,Untouched',
      ],
      'crlf',
    )
    const file = path.join(dir, 'utf16.ass')
    await fs.writeFile(
      file,
      encodeText(originalText, { encoding: 'utf-16le', hasBom: true, lineEnding: 'crlf' }),
    )
    const loaded = await service.readSubtitle({ path: 'utf16.ass' }, 'en')
    expect(loaded.document.source).toMatchObject({
      encoding: 'utf-16le',
      hasBom: true,
      lineEnding: 'crlf',
    })
    expect(loaded.document.warnings).toEqual([])

    const events = loaded.document.events.map((event) => ({ ...event }))
    events[0]!.text = 'Changed'
    const result = await service.writeSubtitle(
      {
        path: 'utf16.ass',
        expectedRevision: loaded.document.source.revision,
        document: {
          schemaVersion: 1,
          scriptInfo: loaded.document.scriptInfo,
          styles: loaded.document.styles,
          events,
        },
      },
      'en',
    )
    expect(result).toMatchObject({ path: 'utf16.ass', created: false, noop: false })
    expect(result.diff.eventsModified).toBe(1)
    expect(result.diff.eventsAdded).toBe(0)
    expect(result.diff.eventsRemoved).toBe(0)
    expect(result.warnings).toEqual([])

    const bytes = await fs.readFile(file)
    expect(bytes.subarray(0, 2).toString('hex')).toBe('fffe')
    const text = bytes.subarray(2).toString('utf16le')
    expect(text).toContain('\r\n')
    expect(text.replace(/\r\n/g, '')).not.toContain('\n')
    expect(text).toContain('Dialogue: 0,00:00:00.00,00:00:02.00,Default,Alice,0,0,0,,Changed')
    expect(text).toContain('Dialogue: 0,0:00:03.00,0:00:04.00,Default,Bob,0,0,0,,Untouched')
    expect(sha256Revision(bytes)).toBe(result.revision)
  })

  it('creates new files as UTF-8 BOM LF and validates revisions and documents', async () => {
    const draft = validDraft()
    const created = await service.writeSubtitle(
      { path: 'fresh.ass', create: true, document: draft },
      'en',
    )
    expect(created).toMatchObject({ path: 'fresh.ass', created: true, noop: false })
    expect(created.revision).toMatch(/^sha256:[0-9a-f]{64}$/)
    const bytes = await fs.readFile(path.join(dir, 'fresh.ass'))
    expect(bytes.subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]))
    const text = bytes.subarray(3).toString('utf8')
    expect(text).toContain('\n')
    expect(text).not.toContain('\r\n')
    expect(text).toContain('Dialogue: 0,00:00:01.00,00:00:02.50,Default,New,0,0,0,,Fresh')
    expect(created.revision).toBe(sha256Revision(bytes))

    await expect(
      service.writeSubtitle({ path: 'fresh.ass', create: true, document: draft }, 'en'),
    ).rejects.toMatchObject({ code: 'ALREADY_EXISTS', details: { path: 'fresh.ass' } })
    await expect(
      service.writeSubtitle({ path: 'fresh.ass', document: draft }, 'en'),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT', details: { field: 'expectedRevision' } })
    await expect(
      service.writeSubtitle(
        { path: 'missing.ass', expectedRevision: created.revision, document: draft },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await expect(
      service.writeSubtitle(
        { path: 'fresh.ass', expectedRevision: `sha256:${'0'.repeat(64)}`, document: draft },
        'en',
      ),
    ).rejects.toMatchObject({
      code: 'REVISION_CONFLICT',
      details: {
        expectedRevision: `sha256:${'0'.repeat(64)}`,
        currentRevision: created.revision,
      },
    })

    await expect(
      service.writeSubtitle(
        {
          path: 'bad.ass',
          create: true,
          document: { ...draft, scriptInfo: ['Title: No ScriptType'] },
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'scriptInfo' } })
    await expect(fs.stat(path.join(dir, 'bad.ass'))).rejects.toMatchObject({ code: 'ENOENT' })

    const loaded = await service.readSubtitle({ path: 'fresh.ass' }, 'en')
    const noop = await service.writeSubtitle(
      {
        path: 'fresh.ass',
        expectedRevision: loaded.document.source.revision,
        document: {
          schemaVersion: 1,
          scriptInfo: loaded.document.scriptInfo,
          styles: loaded.document.styles,
          events: loaded.document.events,
        },
      },
      'en',
    )
    expect(noop).toMatchObject({ noop: true, revision: loaded.document.source.revision })
  })

  it('writes a .bak copy of original bytes when backup is enabled', async () => {
    const backupService = await createService({ backup: true })
    const original = encodeText(
      sampleText('Backup', ['Dialogue: 0,0:00:00.00,0:00:02.00,Default,Alice,0,0,0,,Before']),
      NEW_FILE_ENCODING,
    )
    const file = path.join(dir, 'backup.ass')
    await fs.writeFile(file, original)
    const loaded = await backupService.readSubtitle({ path: 'backup.ass' }, 'en')
    const events = loaded.document.events.map((event) => ({ ...event }))
    events[0]!.text = 'After'
    await backupService.writeSubtitle(
      {
        path: 'backup.ass',
        expectedRevision: loaded.document.source.revision,
        document: {
          schemaVersion: 1,
          scriptInfo: loaded.document.scriptInfo,
          styles: loaded.document.styles,
          events,
        },
      },
      'en',
    )
    const backup = await fs.readFile(`${file}.bak`)
    expect(backup.equals(original)).toBe(true)
    expect((await fs.readFile(file)).toString('utf8')).toContain('After')
  })

  it('blocks writes in read-only mode and validates draft fields', async () => {
    const readOnly = await createService({ readOnly: true })
    await expect(
      readOnly.writeSubtitle({ path: 'ro.ass', create: true, document: validDraft() }, 'en'),
    ).rejects.toMatchObject({ code: 'READ_ONLY' })
    await expect(fs.stat(path.join(dir, 'ro.ass'))).rejects.toMatchObject({ code: 'ENOENT' })

    await expect(
      service.writeSubtitle(
        { path: 'x.ass', create: true, document: { ...validDraft(), schemaVersion: 2 } },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'schemaVersion' } })
    await expect(
      service.writeSubtitle(
        {
          path: 'x.ass',
          create: true,
          document: validDraft([{ ...newEvent('Hi'), text: 'a\nb' }]),
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'events[0].text' } })
    await expect(
      service.writeSubtitle(
        {
          path: 'x.ass',
          create: true,
          document: validDraft([{ ...newEvent('Hi'), startMs: 20, endMs: 10 }]),
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'events[0].endMs' } })
    await expect(
      service.writeSubtitle(
        { path: 'x.ass', create: true, document: { ...validDraft(), styles: [STYLE, STYLE] } },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'styles[1].name' } })
    await expect(
      service.writeSubtitle(
        {
          path: 'x.ass',
          create: true,
          document: { ...validDraft(), styles: [{ ...STYLE, name: '' }] },
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'styles[0].name' } })
    await expect(
      service.writeSubtitle(
        {
          path: 'x.ass',
          create: true,
          document: { ...validDraft(), scriptInfo: ['ScriptType: v4.00+\n'] },
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'scriptInfo[0]' } })
  })

  it('blocks removing a style still referenced by events', async () => {
    const file = path.join(dir, 'used.ass')
    await fs.writeFile(
      file,
      encodeText(
        sampleText('Used', ['Dialogue: 0,0:00:00.00,0:00:01.00,Default,Alice,0,0,0,,Hi']),
        NEW_FILE_ENCODING,
      ),
    )
    const loaded = await service.readSubtitle({ path: 'used.ass' }, 'en')
    await expect(
      service.writeSubtitle(
        {
          path: 'used.ass',
          expectedRevision: loaded.document.source.revision,
          document: {
            schemaVersion: 1,
            scriptInfo: loaded.document.scriptInfo,
            styles: [],
            events: loaded.document.events,
          },
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'STYLE_IN_USE' })
  })
})

describe('SubtitleService listing and querying', () => {
  it('lists subtitle files with recursion, limit and truncation', async () => {
    await fs.writeFile(path.join(dir, 'a.ass'), 'x')
    await fs.writeFile(path.join(dir, 'b.ASS'), 'x')
    await fs.writeFile(path.join(dir, 'note.txt'), 'x')
    await fs.mkdir(path.join(dir, 'sub'), { recursive: true })
    await fs.writeFile(path.join(dir, 'sub', 'c.ass'), 'x')

    const flat = await service.listSubtitles({ directory: '.', recursive: false })
    expect(flat.files.map((file) => file.path)).toEqual(['a.ass', 'b.ASS'])
    expect(flat.truncated).toBe(false)

    const all = await service.listSubtitles({})
    expect(all.files.map((file) => file.path)).toEqual(['a.ass', 'b.ASS', 'sub/c.ass'])
    expect(all.truncated).toBe(false)
    for (const file of all.files) {
      expect(file.format).toBe('ass')
      expect(typeof file.modifiedAt).toBe('string')
      expect(file.sizeBytes).toBeGreaterThanOrEqual(0)
    }

    const limited = await service.listSubtitles({ limit: 2 })
    expect(limited.files).toHaveLength(2)
    expect(limited.truncated).toBe(true)

    const nested = await service.listSubtitles({ directory: 'sub' })
    expect(nested.files.map((file) => file.path)).toEqual(['sub/c.ass'])

    await expect(service.listSubtitles({ directory: 'missing' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
    await expect(service.listSubtitles({ directory: 'a.ass' })).rejects.toMatchObject({
      code: 'NOT_A_DIRECTORY',
    })
    await expect(service.listSubtitles({ recursive: 'yes' })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
      details: { field: 'recursive' },
    })
    await expect(service.listSubtitles({ limit: 0 })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
      details: { field: 'limit' },
    })
  })

  it('queries events across files with filters, projection, sorting and pagination', async () => {
    await fs.writeFile(path.join(dir, 'note.txt'), 'x')
    await fs.writeFile(
      path.join(dir, 'a.ass'),
      encodeText(
        sampleText('A', [
          'Dialogue: 0,0:00:00.00,0:00:02.00,Default,Alice,0,0,0,,Hello {\\i1}World{\\i0}',
          'Comment: 0,0:00:01.00,0:00:03.00,Default,Bob,0,0,0,,Second line',
        ]),
        NEW_FILE_ENCODING,
      ),
    )
    await fs.mkdir(path.join(dir, 'sub'), { recursive: true })
    await fs.writeFile(
      path.join(dir, 'sub', 'b.ass'),
      encodeText(
        sampleText('B', ['Dialogue: 0,0:00:02.00,0:00:04.00,Default,Carol,0,0,0,,hello again']),
        NEW_FILE_ENCODING,
      ),
    )

    const defaults = await service.queryEvents({ directory: '.' }, 'en')
    expect(defaults.filesScanned).toBe(2)
    expect(defaults.returned).toBe(3)
    expect(defaults.truncated).toBe(false)
    expect(Object.keys(defaults.rows[0] ?? {})).toEqual([...DEFAULT_SELECT])
    expect(defaults.rows[0]).toMatchObject({ path: 'a.ass', id: 'ev:0', type: 'dialogue' })

    const filtered = await service.queryEvents(
      {
        directory: '.',
        select: ['id', 'plainText'],
        where: { field: 'plainText', op: 'contains', value: 'HELLO', caseSensitive: false },
        includeTotal: true,
      },
      'en',
    )
    expect(filtered.total).toBe(2)
    expect(filtered.rows).toEqual([
      { path: 'a.ass', id: 'ev:0', plainText: 'Hello World' },
      { path: 'sub/b.ass', id: 'ev:0', plainText: 'hello again' },
    ])

    const page = await service.queryEvents(
      {
        directory: '.',
        select: ['id'],
        orderBy: [{ field: 'startMs', direction: 'desc' }],
        limit: 1,
        offset: 1,
        includeTotal: true,
      },
      'en',
    )
    expect(page.returned).toBe(1)
    expect(page.total).toBe(3)
    expect(page.nextOffset).toBe(2)
    expect(page.rows[0]).toEqual({ path: 'a.ass', id: 'ev:1' })

    const single = await service.queryEvents({ path: 'sub/b.ass', select: ['id'] }, 'en')
    expect(single.filesScanned).toBe(1)
    expect(single.rows).toEqual([{ path: 'sub/b.ass', id: 'ev:0' }])

    await expect(
      service.queryEvents({ path: 'a.ass', directory: '.' }, 'en'),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' })
    await expect(service.queryEvents({ path: 'note.txt' }, 'en')).rejects.toMatchObject({
      code: 'UNSUPPORTED_FORMAT',
    })
  })
})

function srtEvent(startMs: number, endMs: number, text: string) {
  return {
    type: 'dialogue' as const,
    layer: 0,
    startMs,
    endMs,
    style: '',
    name: '',
    marginL: 0,
    marginR: 0,
    marginV: 0,
    effect: '',
    text,
  }
}

function srtDocument(events: unknown[]) {
  return { schemaVersion: 1, scriptInfo: [], styles: [], events }
}

describe('SubtitleService SRT support', () => {
  it('reads SRT documents with unified defaults and localized warnings', async () => {
    await fs.writeFile(
      path.join(dir, 'sample.srt'),
      encodeText(
        [
          '1',
          '00:00:01,000 --> 00:00:02,500',
          'Hello <i>world</i>',
          'Second line',
          '',
          'bad block',
          '',
          '3',
          '00:00:03,000 --> 00:00:04,000',
          'Third',
        ].join('\n'),
        NEW_FILE_ENCODING,
      ),
    )
    const en = await service.readSubtitle({ path: 'sample.srt' }, 'en')
    expect(en.document.source).toMatchObject({
      path: 'sample.srt',
      format: 'srt',
      encoding: 'utf-8',
      hasBom: true,
      lineEnding: 'lf',
    })
    expect(en.document.formats).toBeNull()
    expect(en.document.scriptInfo).toEqual([])
    expect(en.document.styles).toEqual([])
    expect(en.document.attachments).toEqual([])
    expect(en.document.unknownSections).toEqual([])
    expect(en.document.events).toHaveLength(2)
    expect(en.document.events[0]).toEqual({
      id: 'ev:0',
      type: 'dialogue',
      layer: 0,
      startMs: 1000,
      endMs: 2500,
      style: '',
      name: '',
      marginL: 0,
      marginR: 0,
      marginV: 0,
      effect: '',
      text: 'Hello <i>world</i>\nSecond line',
      sourceLine: 1,
    })
    expect(en.document.events[1]).toMatchObject({
      id: 'ev:1',
      startMs: 3000,
      endMs: 4000,
      text: 'Third',
      sourceLine: 8,
    })
    expect(en.document.warnings.map((warning) => warning.code)).toEqual(['SKIPPED_SRT_BLOCK'])
    expect(en.document.warnings[0]?.line).toBe(6)

    const zh = await service.readSubtitle({ path: 'sample.srt' }, 'zh-Hans-CN')
    expect(zh.document.warnings[0]?.code).toBe('SKIPPED_SRT_BLOCK')
    expect(zh.document.warnings[0]?.message).not.toBe(en.document.warnings[0]?.message)

    const tiny = await createService({ maxEvents: 1 })
    await expect(tiny.readSubtitle({ path: 'sample.srt' }, 'en')).rejects.toMatchObject({
      code: 'TOO_MANY_EVENTS',
      details: { count: 2, limit: 1 },
    })
  })

  it('lists and queries ASS and SRT files together', async () => {
    await fs.writeFile(
      path.join(dir, 'a.ass'),
      encodeText(
        sampleText('A', [
          'Dialogue: 0,0:00:00.00,0:00:02.00,Default,Alice,0,0,0,,Hello {\\i1}World{\\i0}',
        ]),
        NEW_FILE_ENCODING,
      ),
    )
    await fs.mkdir(path.join(dir, 'sub'), { recursive: true })
    await fs.writeFile(
      path.join(dir, 'sub', 'b.srt'),
      encodeText(
        ['1', '00:00:01,000 --> 00:00:02,000', '<i>Hello</i> {\\an8}SRT', 'line two'].join('\n'),
        NEW_FILE_ENCODING,
      ),
    )

    const listed = await service.listSubtitles({})
    expect(listed.files.map((file) => ({ path: file.path, format: file.format }))).toEqual([
      { path: 'a.ass', format: 'ass' },
      { path: 'sub/b.srt', format: 'srt' },
    ])

    const queried = await service.queryEvents(
      {
        directory: '.',
        select: ['id', 'type', 'layer', 'style', 'name', 'marginL', 'effect', 'text', 'plainText'],
        where: { field: 'plainText', op: 'contains', value: 'hello', caseSensitive: false },
        includeTotal: true,
      },
      'en',
    )
    expect(queried.filesScanned).toBe(2)
    expect(queried.total).toBe(2)
    expect(queried.rows).toEqual([
      {
        path: 'a.ass',
        id: 'ev:0',
        type: 'dialogue',
        layer: 0,
        style: 'Default',
        name: 'Alice',
        marginL: 0,
        effect: '',
        text: 'Hello {\\i1}World{\\i0}',
        plainText: 'Hello World',
      },
      {
        path: 'sub/b.srt',
        id: 'ev:0',
        type: 'dialogue',
        layer: 0,
        style: '',
        name: '',
        marginL: 0,
        effect: '',
        text: '<i>Hello</i> {\\an8}SRT\nline two',
        plainText: 'Hello SRT\nline two',
      },
    ])

    const single = await service.queryEvents(
      { path: 'sub/b.srt', select: ['id', 'plainText'] },
      'en',
    )
    expect(single.filesScanned).toBe(1)
    expect(single.rows).toEqual([
      { path: 'sub/b.srt', id: 'ev:0', plainText: 'Hello SRT\nline two' },
    ])
  })

  it('creates SRT files as UTF-8 BOM LF and validates SRT drafts', async () => {
    const draft = srtDocument([srtEvent(0, 1500, 'Hello\nWorld'), srtEvent(1500, 2500, 'Next')])
    const created = await service.writeSubtitle(
      { path: 'fresh.srt', create: true, document: draft },
      'en',
    )
    expect(created).toMatchObject({ path: 'fresh.srt', created: true, noop: false, warnings: [] })
    expect(created.diff).toEqual({
      eventsAdded: 2,
      eventsModified: 0,
      eventsRemoved: 0,
      stylesAdded: 0,
      stylesModified: 0,
      stylesRemoved: 0,
      scriptInfoChanged: 0,
      linesAdded: 8,
      linesRemoved: 0,
    })
    const bytes = await fs.readFile(path.join(dir, 'fresh.srt'))
    expect(bytes.subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]))
    const text = bytes.subarray(3).toString('utf8')
    expect(text).toBe(
      [
        '1',
        '00:00:00,000 --> 00:00:01,500',
        'Hello',
        'World',
        '',
        '2',
        '00:00:01,500 --> 00:00:02,500',
        'Next',
      ].join('\n'),
    )
    expect(created.revision).toBe(sha256Revision(bytes))

    const loaded = await service.readSubtitle({ path: 'fresh.srt' }, 'en')
    const noop = await service.writeSubtitle(
      {
        path: 'fresh.srt',
        expectedRevision: loaded.document.source.revision,
        document: srtDocument(loaded.document.events),
      },
      'en',
    )
    expect(noop).toMatchObject({ noop: true, revision: loaded.document.source.revision })

    await expect(
      service.writeSubtitle({ path: 'fresh.srt', create: true, document: draft }, 'en'),
    ).rejects.toMatchObject({ code: 'ALREADY_EXISTS', details: { path: 'fresh.srt' } })

    const minimal = await service.writeSubtitle(
      {
        path: 'minimal.srt',
        create: true,
        document: {
          schemaVersion: 1,
          scriptInfo: [],
          styles: [],
          events: [{ type: 'dialogue', startMs: 0, endMs: 1000, text: 'Min' }],
        },
      },
      'en',
    )
    expect(minimal.created).toBe(true)

    await expect(
      service.writeSubtitle(
        {
          path: 'bad.srt',
          create: true,
          document: srtDocument([{ ...srtEvent(0, 1000, 'x'), type: 'comment' }]),
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'events[0].type' } })
    await expect(
      service.writeSubtitle(
        { path: 'bad2.srt', create: true, document: srtDocument([srtEvent(0, 1000, 'a\n\nb')]) },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_DOCUMENT', details: { field: 'events[0].text' } })
    await expect(fs.stat(path.join(dir, 'bad.srt'))).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.stat(path.join(dir, 'bad2.srt'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('preserves UTF-16LE CRLF SRT files and renumbers following cues after insertion', async () => {
    const original = [
      '1',
      '00:00:00.500  -->  00:00:01.000',
      'One',
      '',
      '2',
      '00:00:02,000  -->  00:00:03,000',
      'Two',
      '',
      '3',
      '00:00:04,000  -->  00:00:05,000',
      'Three',
    ]
    const file = path.join(dir, 'utf16.srt')
    await fs.writeFile(
      file,
      encodeText(joinLines(original, 'crlf'), {
        encoding: 'utf-16le',
        hasBom: true,
        lineEnding: 'crlf',
      }),
    )
    const loaded = await service.readSubtitle({ path: 'utf16.srt' }, 'en')
    expect(loaded.document.source).toMatchObject({
      format: 'srt',
      encoding: 'utf-16le',
      hasBom: true,
      lineEnding: 'crlf',
    })
    expect(loaded.document.warnings).toEqual([])

    const result = await service.writeSubtitle(
      {
        path: 'utf16.srt',
        expectedRevision: loaded.document.source.revision,
        document: srtDocument([
          srtEvent(500, 1000, 'One'),
          srtEvent(1500, 1800, 'Inserted\nLine'),
          srtEvent(2000, 3000, 'Two'),
          srtEvent(4000, 5000, 'Three'),
        ]),
      },
      'en',
    )
    expect(result).toMatchObject({
      path: 'utf16.srt',
      created: false,
      noop: false,
      warnings: [],
    })
    expect(result.diff).toMatchObject({
      eventsAdded: 1,
      eventsModified: 0,
      eventsRemoved: 0,
      linesAdded: 6,
      linesRemoved: 2,
    })

    const bytes = await fs.readFile(file)
    expect(bytes.subarray(0, 2).toString('hex')).toBe('fffe')
    const body = bytes.subarray(2).toString('utf16le')
    expect(body).toBe(
      joinLines(
        [
          '1',
          '00:00:00.500  -->  00:00:01.000',
          'One',
          '',
          '2',
          '00:00:01,500 --> 00:00:01,800',
          'Inserted',
          'Line',
          '',
          '3',
          '00:00:02,000  -->  00:00:03,000',
          'Two',
          '',
          '4',
          '00:00:04,000  -->  00:00:05,000',
          'Three',
        ],
        'crlf',
      ),
    )
    expect(body.replace(/\r\n/g, '')).not.toContain('\n')
    expect(sha256Revision(bytes)).toBe(result.revision)

    const reread = await service.readSubtitle({ path: 'utf16.srt' }, 'en')
    expect(reread.document.events.map((event) => event.text)).toEqual([
      'One',
      'Inserted\nLine',
      'Two',
      'Three',
    ])
  })

  it('keeps missing BOM on SRT updates and reports ENCODING_NO_BOM', async () => {
    const file = path.join(dir, 'plain.srt')
    await fs.writeFile(file, ['1', '00:00:01,000 --> 00:00:02,000', 'Hello'].join('\n'), 'utf8')
    const loaded = await service.readSubtitle({ path: 'plain.srt' }, 'en')
    expect(loaded.document.warnings.map((warning) => warning.code)).toEqual(['ENCODING_NO_BOM'])

    const result = await service.writeSubtitle(
      {
        path: 'plain.srt',
        expectedRevision: loaded.document.source.revision,
        document: srtDocument([srtEvent(1000, 2000, 'Changed')]),
      },
      'zh-Hans-CN',
    )
    expect(result).toMatchObject({ created: false, noop: false })
    expect(result.warnings.map((warning) => warning.code)).toEqual(['ENCODING_NO_BOM'])
    expect(result.warnings[0]?.message.length).toBeGreaterThan(0)

    const bytes = await fs.readFile(file)
    expect(bytes.subarray(0, 3)).not.toEqual(Buffer.from([0xef, 0xbb, 0xbf]))
    expect(bytes.toString('utf8')).toBe(
      ['1', '00:00:01,000 --> 00:00:02,000', 'Changed'].join('\n'),
    )
  })
})
