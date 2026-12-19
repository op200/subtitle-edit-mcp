import type { DecodedText } from '../encoding.ts'
import { splitLines } from '../encoding.ts'
import type { RawWarning } from '../errors.ts'
import { AppError } from '../errors.ts'
import { parseAssTimeToMs } from './time.ts'
import type {
  Attachment,
  EventFormatField,
  FormatInfo,
  ParsedAssFile,
  ParsedEventEntity,
  ParsedScriptInfoLine,
  ParsedSection,
  ParsedStyleEntity,
  StyleFormatField,
  SubtitleDocument,
  SubtitleEvent,
  SubtitleStyle,
  UnknownSection,
} from './types.ts'
import { EVENT_FORMAT_FIELDS, STYLE_FORMAT_FIELDS, STYLE_PROPERTY_BY_FIELD } from './types.ts'

export interface ParseMeta {
  path: string
  revision: string
  sizeBytes: number
  modifiedAt: string
}

export interface ParsedAssResult {
  document: SubtitleDocument
  parsed: ParsedAssFile
  rawWarnings: RawWarning[]
}

const LEGACY_ALIASES: Record<string, EventFormatField> = {
  Marked: 'Layer',
  Effects: 'Effect',
  Actor: 'Name',
}

const STYLE_FIELD_SET = new Set<string>(STYLE_FORMAT_FIELDS)
const EVENT_FIELD_SET = new Set<string>(EVENT_FORMAT_FIELDS)

function parseAssInt(raw: string, line: number, field: string): number {
  const text = raw.trim()
  if (!/^[+-]?\d+$/.test(text)) {
    throw new AppError('PARSE_ERROR', { line, field, value: raw })
  }
  const value = Number(text)
  if (!Number.isSafeInteger(value)) {
    throw new AppError('PARSE_ERROR', { line, field, value: raw })
  }
  return value
}

function parseAssFloat(raw: string, line: number, field: string): number {
  const text = raw.trim()
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) {
    throw new AppError('PARSE_ERROR', { line, field, value: raw })
  }
  const value = Number(text)
  if (!Number.isFinite(value)) {
    throw new AppError('PARSE_ERROR', { line, field, value: raw })
  }
  return value
}

function parseStyleFormat(line: string): StyleFormatField[] {
  const fields = line
    .slice(7)
    .split(',')
    .map((item) => item.trim())
  if (fields.length !== 23 || new Set(fields).size !== 23) {
    throw new AppError('UNSUPPORTED_FORMAT', {
      reason: 'style format must contain exactly 23 fields',
    })
  }
  for (const field of fields) {
    if (!STYLE_FIELD_SET.has(field)) {
      throw new AppError('UNSUPPORTED_FORMAT', { reason: 'unknown style format field', field })
    }
  }
  return fields as StyleFormatField[]
}

function parseEventFormat(
  line: string,
  warnings: RawWarning[],
  lineNumber: number,
): EventFormatField[] {
  const rawFields = line
    .slice(7)
    .split(',')
    .map((item) => item.trim())
  if (rawFields.length !== 10) {
    throw new AppError('UNSUPPORTED_EVENT_FORMAT', {
      reason: 'event format must contain exactly 10 fields',
    })
  }
  const mapped: EventFormatField[] = []
  let usedLegacy = false
  for (const field of rawFields) {
    const alias = LEGACY_ALIASES[field]
    if (alias) {
      mapped.push(alias)
      usedLegacy = true
      continue
    }
    if (!EVENT_FIELD_SET.has(field)) {
      throw new AppError('UNSUPPORTED_EVENT_FORMAT', {
        reason: 'unknown event format field',
        field,
      })
    }
    mapped.push(field as EventFormatField)
  }
  if (new Set(mapped).size !== 10) {
    throw new AppError('UNSUPPORTED_EVENT_FORMAT', { reason: 'duplicate event format fields' })
  }
  if (usedLegacy) warnings.push({ code: 'LEGACY_FORMAT_ALIAS', line: lineNumber })
  return mapped
}

function buildStyle(values: Map<StyleFormatField, string>, lineNumber: number): SubtitleStyle {
  const intField = (field: StyleFormatField): number =>
    parseAssInt(values.get(field) ?? '', lineNumber, field)
  const floatField = (field: StyleFormatField): number =>
    parseAssFloat(values.get(field) ?? '', lineNumber, field)
  return {
    name: values.get('Name') ?? '',
    fontName: values.get('Fontname') ?? '',
    fontSize: floatField('Fontsize'),
    primaryColour: values.get('PrimaryColour') ?? '',
    secondaryColour: values.get('SecondaryColour') ?? '',
    outlineColour: values.get('OutlineColour') ?? '',
    backColour: values.get('BackColour') ?? '',
    bold: intField('Bold'),
    italic: intField('Italic'),
    underline: intField('Underline'),
    strikeOut: intField('StrikeOut'),
    scaleX: floatField('ScaleX'),
    scaleY: floatField('ScaleY'),
    spacing: floatField('Spacing'),
    angle: floatField('Angle'),
    borderStyle: intField('BorderStyle'),
    outline: floatField('Outline'),
    shadow: floatField('Shadow'),
    alignment: intField('Alignment'),
    marginL: intField('MarginL'),
    marginR: intField('MarginR'),
    marginV: intField('MarginV'),
    encoding: intField('Encoding'),
  }
}

function splitEventBody(body: string): string[] {
  const parts: string[] = []
  let start = 0
  for (let i = 0; i < body.length && parts.length < 9; i++) {
    if (body[i] === ',') {
      parts.push(body.slice(start, i).trim())
      start = i + 1
    }
  }
  parts.push(body.slice(start).trim())
  return parts
}

function parseEventTime(raw: string, lineNumber: number, field: string): number {
  try {
    return parseAssTimeToMs(raw)
  } catch (error) {
    if (error instanceof AppError) {
      throw new AppError('PARSE_ERROR', { ...error.details, line: lineNumber, field, value: raw })
    }
    throw error
  }
}

function buildEvent(
  type: 'dialogue' | 'comment',
  values: Map<EventFormatField, string>,
  lineNumber: number,
  index: number,
): SubtitleEvent {
  return {
    id: `ev:${index}`,
    type,
    layer: parseAssInt(values.get('Layer') ?? '', lineNumber, 'Layer'),
    startMs: parseEventTime(values.get('Start') ?? '', lineNumber, 'Start'),
    endMs: parseEventTime(values.get('End') ?? '', lineNumber, 'End'),
    style: values.get('Style') ?? '',
    name: values.get('Name') ?? '',
    marginL: parseAssInt(values.get('MarginL') ?? '', lineNumber, 'MarginL'),
    marginR: parseAssInt(values.get('MarginR') ?? '', lineNumber, 'MarginR'),
    marginV: parseAssInt(values.get('MarginV') ?? '', lineNumber, 'MarginV'),
    effect: values.get('Effect') ?? '',
    text: values.get('Text') ?? '',
    sourceLine: lineNumber,
  }
}

export function parseAssText(text: string, decoded: DecodedText, meta: ParseMeta): ParsedAssResult {
  const lines = splitLines(text)
  const rawWarnings: RawWarning[] = [...decoded.warnings]

  let formats: FormatInfo = {
    styles: [...STYLE_FORMAT_FIELDS],
    events: [...EVENT_FORMAT_FIELDS],
  }
  let styleFormatLine: number | undefined
  let eventFormatLine: number | undefined

  const sections: ParsedSection[] = []
  const scriptInfoEntities: ParsedScriptInfoLine[] = []
  const styleEntities: ParsedStyleEntity[] = []
  const eventEntities: ParsedEventEntity[] = []
  const attachments: Attachment[] = []
  const unknownSections: UnknownSection[] = []
  const skippedLineIndexes = new Set<number>()

  type State = 'none' | 'scriptInfo' | 'styles' | 'fonts' | 'graphics' | 'events' | 'unknown'
  let state: State = 'none'
  let currentSection: ParsedSection | undefined
  let currentUnknown: UnknownSection | undefined
  let currentAttachment: Attachment | undefined
  let eventIndex = 0
  let styleNamesSeen = new Set<string>()

  const closeSection = (endLine: number): void => {
    if (currentSection) {
      currentSection.endLine = endLine
      sections.push(currentSection)
      currentSection = undefined
    }
    currentUnknown = undefined
    currentAttachment = undefined
  }

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1
    const raw = lines[i] ?? ''
    const trimmed = raw.trim()
    if (!trimmed) continue

    if (trimmed.startsWith('[') && trimmed.endsWith(']') && trimmed.length >= 2) {
      closeSection(i)
      const head = trimmed.slice(1, -1)
      let kind: ParsedSection['kind']
      if (head === 'Script Info') {
        state = 'scriptInfo'
        kind = 'scriptInfo'
      } else if (head === 'V4+ Styles') {
        state = 'styles'
        kind = 'styles'
      } else if (head === 'Fonts') {
        state = 'fonts'
        kind = 'attachments'
      } else if (head === 'Graphics') {
        state = 'graphics'
        kind = 'attachments'
      } else if (head === 'Events') {
        state = 'events'
        kind = 'events'
      } else {
        state = 'unknown'
        kind = 'unknown'
        currentUnknown = { head, lines: [] }
        unknownSections.push(currentUnknown)
      }
      currentSection = { kind, headLine: i, endLine: lines.length }
      continue
    }

    if (trimmed.startsWith('Format:')) {
      if (state === 'styles') {
        formats = { ...formats, styles: parseStyleFormat(trimmed) }
        styleFormatLine = i
        continue
      }
      if (state === 'events') {
        formats = { ...formats, events: parseEventFormat(trimmed, rawWarnings, lineNumber) }
        eventFormatLine = i
        continue
      }
    }

    switch (state) {
      case 'scriptInfo': {
        const scriptTypeMatch = trimmed.match(/^ScriptType\s*:\s*(.*)$/i)
        if (scriptTypeMatch && scriptTypeMatch[1]?.trim() !== 'v4.00+') {
          throw new AppError('UNSUPPORTED_FORMAT', {
            reason: 'ScriptType must be v4.00+',
            value: scriptTypeMatch[1]?.trim() ?? '',
          })
        }
        scriptInfoEntities.push({ lineIndex: i, raw, text: trimmed })
        break
      }
      case 'styles': {
        if (!trimmed.startsWith('Style:')) {
          rawWarnings.push({ code: 'SKIPPED_STYLE_LINE', line: lineNumber })
          skippedLineIndexes.add(i)
          continue
        }
        const values = trimmed
          .slice(6)
          .split(',')
          .map((item) => item.trim())
        if (values.length !== 23) {
          rawWarnings.push({ code: 'SKIPPED_STYLE_LINE', line: lineNumber })
          skippedLineIndexes.add(i)
          continue
        }
        const fieldMap = new Map<StyleFormatField, string>()
        formats.styles.forEach((field, index) => fieldMap.set(field, values[index] ?? ''))
        const style = buildStyle(fieldMap, lineNumber)
        if (styleNamesSeen.has(style.name)) {
          rawWarnings.push({ code: 'DUPLICATE_STYLE', line: lineNumber })
        } else {
          styleNamesSeen.add(style.name)
        }
        styleEntities.push({ lineIndex: i, raw, value: style })
        break
      }
      case 'events': {
        let type: 'dialogue' | 'comment'
        if (trimmed.startsWith('Dialogue:')) type = 'dialogue'
        else if (trimmed.startsWith('Comment:')) type = 'comment'
        else {
          rawWarnings.push({ code: 'SKIPPED_EVENT_LINE', line: lineNumber })
          skippedLineIndexes.add(i)
          continue
        }
        const body = trimmed.slice(trimmed.indexOf(':') + 1)
        const parts = splitEventBody(body)
        if (parts.length !== 10) {
          rawWarnings.push({ code: 'SKIPPED_EVENT_LINE', line: lineNumber })
          skippedLineIndexes.add(i)
          continue
        }
        const fieldMap = new Map<EventFormatField, string>()
        formats.events.forEach((field, index) => fieldMap.set(field, parts[index] ?? ''))
        const event = buildEvent(type, fieldMap, lineNumber, eventIndex)
        eventIndex += 1
        eventEntities.push({ lineIndex: i, raw, value: event })
        break
      }
      case 'fonts':
      case 'graphics': {
        const prefix = state === 'fonts' ? 'fontname:' : 'filename:'
        if (trimmed.startsWith(prefix)) {
          if (!currentAttachment) {
            // start of a new attachment list entry
          }
          currentAttachment = {
            type: state === 'fonts' ? 'fonts' : 'graphics',
            name: trimmed.slice(prefix.length).trim(),
            data: '',
          }
          attachments.push(currentAttachment)
        } else if (currentAttachment) {
          currentAttachment.data += `${trimmed}\n`
        } else {
          throw new AppError('PARSE_ERROR', {
            line: lineNumber,
            reason: 'attachment data without a name header',
          })
        }
        break
      }
      case 'unknown': {
        if (currentUnknown) currentUnknown.lines.push(trimmed)
        break
      }
      case 'none': {
        throw new AppError('PARSE_ERROR', {
          line: lineNumber,
          reason: 'content before any section header',
        })
      }
    }
  }
  closeSection(lines.length)

  const scriptInfo = scriptInfoEntities.map((entry) => entry.text)
  const styles = styleEntities.map((entry) => entry.value)
  const events = eventEntities.map((entry) => entry.value)

  const definedStyles = new Set(styles.map((style) => style.name))
  for (const event of events) {
    if (!definedStyles.has(event.style)) {
      rawWarnings.push({
        code: 'UNKNOWN_STYLE',
        line: event.sourceLine,
        eventId: event.id,
      })
    }
  }

  const parsed: ParsedAssFile = {
    format: 'ass',
    lines,
    decoding: {
      encoding: decoded.encoding,
      hasBom: decoded.hasBom,
      lineEnding: decoded.lineEnding,
    },
    sections,
    formats,
    scriptInfo: scriptInfoEntities,
    styleFormatLine,
    styles: styleEntities,
    eventFormatLine,
    events: eventEntities,
    attachments,
    unknownSections,
    warnings: rawWarnings,
    skippedLineIndexes,
  }

  const document: SubtitleDocument = {
    schemaVersion: 1,
    source: {
      path: meta.path,
      format: 'ass',
      encoding: decoded.encoding,
      hasBom: decoded.hasBom,
      lineEnding: decoded.lineEnding,
      revision: meta.revision,
      sizeBytes: meta.sizeBytes,
      modifiedAt: meta.modifiedAt,
    },
    formats,
    scriptInfo,
    styles,
    events,
    attachments,
    unknownSections,
    warnings: [],
  }

  return { document, parsed, rawWarnings }
}

export function styleFieldValue(style: SubtitleStyle, field: StyleFormatField): string | number {
  return style[STYLE_PROPERTY_BY_FIELD[field]]
}

export function parseStyleFromUnknown(value: unknown): SubtitleStyle | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const candidate = value as SubtitleStyle
  if (typeof candidate.name !== 'string') return undefined
  return candidate
}
