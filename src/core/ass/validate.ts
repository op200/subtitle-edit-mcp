import { AppError } from '../errors.ts'
import { hasOwn, isFiniteNumber, isInteger, isPlainObject } from '../json.ts'
import type { SubtitleDocument, SubtitleDraft, SubtitleEvent, SubtitleStyle } from './types.ts'

export interface NormalizedDraft {
  scriptInfo: string[]
  styles: SubtitleStyle[]
  events: Omit<SubtitleEvent, 'id' | 'sourceLine'>[]
}

export interface ValidateDraftOptions {
  create: boolean
  maxEvents: number
}

function invalid(field: string, reason: string, extra: Record<string, unknown> = {}): AppError {
  return new AppError('INVALID_DOCUMENT', { field, reason, ...extra })
}

function requireString(obj: Record<string, unknown>, field: string, where: string): string {
  const value = obj[field]
  if (typeof value !== 'string') throw invalid(`${where}.${field}`, 'must be a string')
  return value
}

function requireNoNewline(value: string, field: string): void {
  if (value.includes('\n') || value.includes('\r'))
    throw invalid(field, 'must not contain CR or LF')
}

function requireNumber(obj: Record<string, unknown>, field: string, where: string): number {
  const value = obj[field]
  if (!isFiniteNumber(value)) throw invalid(`${where}.${field}`, 'must be a finite number')
  return value
}

function requireInt(obj: Record<string, unknown>, field: string, where: string): number {
  const value = obj[field]
  if (!isInteger(value)) throw invalid(`${where}.${field}`, 'must be an integer')
  return value
}

const STYLE_STRING_FIELDS = [
  'name',
  'fontName',
  'primaryColour',
  'secondaryColour',
  'outlineColour',
  'backColour',
] as const
const STYLE_FLOAT_FIELDS = [
  'fontSize',
  'scaleX',
  'scaleY',
  'spacing',
  'angle',
  'outline',
  'shadow',
] as const
const STYLE_INT_FIELDS = [
  'bold',
  'italic',
  'underline',
  'strikeOut',
  'borderStyle',
  'alignment',
  'marginL',
  'marginR',
  'marginV',
  'encoding',
] as const

function normalizeStyle(raw: unknown, index: number): SubtitleStyle {
  const where = `styles[${index}]`
  if (!isPlainObject(raw)) throw invalid(where, 'must be an object')
  for (const key of [...STYLE_STRING_FIELDS, ...STYLE_FLOAT_FIELDS, ...STYLE_INT_FIELDS]) {
    if (!hasOwn(raw, key)) throw invalid(`${where}.${key}`, 'field is required')
  }
  const style: SubtitleStyle = {
    name: requireString(raw, 'name', where),
    fontName: requireString(raw, 'fontName', where),
    fontSize: requireNumber(raw, 'fontSize', where),
    primaryColour: requireString(raw, 'primaryColour', where),
    secondaryColour: requireString(raw, 'secondaryColour', where),
    outlineColour: requireString(raw, 'outlineColour', where),
    backColour: requireString(raw, 'backColour', where),
    bold: requireInt(raw, 'bold', where),
    italic: requireInt(raw, 'italic', where),
    underline: requireInt(raw, 'underline', where),
    strikeOut: requireInt(raw, 'strikeOut', where),
    scaleX: requireNumber(raw, 'scaleX', where),
    scaleY: requireNumber(raw, 'scaleY', where),
    spacing: requireNumber(raw, 'spacing', where),
    angle: requireNumber(raw, 'angle', where),
    borderStyle: requireInt(raw, 'borderStyle', where),
    outline: requireNumber(raw, 'outline', where),
    shadow: requireNumber(raw, 'shadow', where),
    alignment: requireInt(raw, 'alignment', where),
    marginL: requireInt(raw, 'marginL', where),
    marginR: requireInt(raw, 'marginR', where),
    marginV: requireInt(raw, 'marginV', where),
    encoding: requireInt(raw, 'encoding', where),
  }
  if (!style.name) throw invalid(`${where}.name`, 'must not be empty')
  for (const key of STYLE_STRING_FIELDS) {
    if (typeof style[key] === 'string' && (style[key] as string).includes('\n')) {
      throw invalid(`${where}.${key}`, 'must not contain line breaks')
    }
  }
  return style
}

function normalizeEvent(raw: unknown, index: number): Omit<SubtitleEvent, 'id' | 'sourceLine'> {
  const where = `events[${index}]`
  if (!isPlainObject(raw)) throw invalid(where, 'must be an object')
  const type = raw.type
  if (type !== 'dialogue' && type !== 'comment') {
    throw invalid(`${where}.type`, 'must be "dialogue" or "comment"')
  }
  const startMs = requireInt(raw, 'startMs', where)
  const endMs = requireInt(raw, 'endMs', where)
  if (startMs < 0) throw invalid(`${where}.startMs`, 'must be non-negative')
  if (endMs < 0) throw invalid(`${where}.endMs`, 'must be non-negative')
  if (endMs < startMs) throw invalid(`${where}.endMs`, 'must not be earlier than startMs')
  const text = requireString(raw, 'text', where)
  requireNoNewline(text, `${where}.text`)
  return {
    type,
    layer: requireInt(raw, 'layer', where),
    startMs,
    endMs,
    style: requireString(raw, 'style', where),
    name: requireString(raw, 'name', where),
    marginL: requireInt(raw, 'marginL', where),
    marginR: requireInt(raw, 'marginR', where),
    marginV: requireInt(raw, 'marginV', where),
    effect: requireString(raw, 'effect', where),
    text,
  }
}

function hasScriptTypeV4Plus(scriptInfo: string[]): boolean {
  return scriptInfo.some((line) => {
    const trimmed = line.trim()
    const match = trimmed.match(/^ScriptType\s*:\s*(.*)$/i)
    return match !== null && match[1]?.trim() === 'v4.00+'
  })
}

export function validateDraft(input: unknown, options: ValidateDraftOptions): NormalizedDraft {
  if (!isPlainObject(input)) throw invalid('document', 'must be an object')
  if (input.schemaVersion !== 1) throw invalid('schemaVersion', 'must be 1')

  if (!Array.isArray(input.scriptInfo)) throw invalid('scriptInfo', 'must be an array of strings')
  const scriptInfo: string[] = []
  input.scriptInfo.forEach((item, index) => {
    if (typeof item !== 'string') throw invalid(`scriptInfo[${index}]`, 'must be a string')
    requireNoNewline(item, `scriptInfo[${index}]`)
    scriptInfo.push(item)
  })
  if (options.create && !hasScriptTypeV4Plus(scriptInfo)) {
    throw invalid('scriptInfo', 'new documents must contain ScriptType: v4.00+')
  }
  if (!Array.isArray(input.styles)) throw invalid('styles', 'must be an array')
  if (!Array.isArray(input.events)) throw invalid('events', 'must be an array')
  if (input.events.length > options.maxEvents) {
    throw new AppError('TOO_MANY_EVENTS', { count: input.events.length, limit: options.maxEvents })
  }
  const styles = input.styles.map((item, index) => normalizeStyle(item, index))
  const names = new Set<string>()
  styles.forEach((style, index) => {
    if (names.has(style.name))
      throw invalid(`styles[${index}].name`, 'duplicate style name', { name: style.name })
    names.add(style.name)
  })
  const events = input.events.map((item, index) => normalizeEvent(item, index))
  return { scriptInfo, styles, events }
}

export function draftFromDocument(document: SubtitleDocument): SubtitleDraft {
  return {
    schemaVersion: 1,
    scriptInfo: [...document.scriptInfo],
    styles: document.styles.map((style) => ({ ...style })),
    events: document.events.map((event) => ({ ...event })),
  }
}
