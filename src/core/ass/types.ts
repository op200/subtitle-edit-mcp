import type { LineEnding, TextEncoding } from '../encoding.ts'
import type { RawWarning, Warning } from '../errors.ts'

export type SubtitleFormat = 'ass' | 'srt'

export const STYLE_FORMAT_FIELDS = [
  'Name',
  'Fontname',
  'Fontsize',
  'PrimaryColour',
  'SecondaryColour',
  'OutlineColour',
  'BackColour',
  'Bold',
  'Italic',
  'Underline',
  'StrikeOut',
  'ScaleX',
  'ScaleY',
  'Spacing',
  'Angle',
  'BorderStyle',
  'Outline',
  'Shadow',
  'Alignment',
  'MarginL',
  'MarginR',
  'MarginV',
  'Encoding',
] as const

export type StyleFormatField = (typeof STYLE_FORMAT_FIELDS)[number]

export const EVENT_FORMAT_FIELDS = [
  'Layer',
  'Start',
  'End',
  'Style',
  'Name',
  'MarginL',
  'MarginR',
  'MarginV',
  'Effect',
  'Text',
] as const

export type EventFormatField = (typeof EVENT_FORMAT_FIELDS)[number]

export type LegacyEventFormatField = 'Marked' | 'Effects' | 'Actor'

export interface FormatInfo {
  styles: StyleFormatField[]
  events: EventFormatField[]
}

export interface Attachment {
  type: 'fonts' | 'graphics'
  name: string
  data: string
}

export interface UnknownSection {
  head: string
  lines: string[]
}

export interface SourceInfo {
  path: string
  format: SubtitleFormat
  encoding: TextEncoding
  hasBom: boolean
  lineEnding: LineEnding
  revision: string
  sizeBytes: number
  modifiedAt: string
}

export interface SubtitleStyle {
  name: string
  fontName: string
  fontSize: number
  primaryColour: string
  secondaryColour: string
  outlineColour: string
  backColour: string
  bold: number
  italic: number
  underline: number
  strikeOut: number
  scaleX: number
  scaleY: number
  spacing: number
  angle: number
  borderStyle: number
  outline: number
  shadow: number
  alignment: number
  marginL: number
  marginR: number
  marginV: number
  encoding: number
}

export interface SubtitleEvent {
  id: string
  type: 'dialogue' | 'comment'
  layer: number
  startMs: number
  endMs: number
  style: string
  name: string
  marginL: number
  marginR: number
  marginV: number
  effect: string
  text: string
  sourceLine: number
}

export interface SubtitleDocument {
  schemaVersion: 1
  source: SourceInfo
  formats: FormatInfo | null
  scriptInfo: string[]
  styles: SubtitleStyle[]
  events: SubtitleEvent[]
  attachments: Attachment[]
  unknownSections: UnknownSection[]
  warnings: Warning[]
}

export interface SubtitleDraft {
  schemaVersion: 1
  scriptInfo: string[]
  styles: SubtitleStyle[]
  events: SubtitleEvent[]
}

export interface FormatFieldValueMap {
  Name: string
  Fontname: string
  Fontsize: number
  PrimaryColour: string
  SecondaryColour: string
  OutlineColour: string
  BackColour: string
  Bold: number
  Italic: number
  Underline: number
  StrikeOut: number
  ScaleX: number
  ScaleY: number
  Spacing: number
  Angle: number
  BorderStyle: number
  Outline: number
  Shadow: number
  Alignment: number
  MarginL: number
  MarginR: number
  MarginV: number
  Encoding: number
}

export const STYLE_PROPERTY_BY_FIELD: Record<StyleFormatField, keyof SubtitleStyle> = {
  Name: 'name',
  Fontname: 'fontName',
  Fontsize: 'fontSize',
  PrimaryColour: 'primaryColour',
  SecondaryColour: 'secondaryColour',
  OutlineColour: 'outlineColour',
  BackColour: 'backColour',
  Bold: 'bold',
  Italic: 'italic',
  Underline: 'underline',
  StrikeOut: 'strikeOut',
  ScaleX: 'scaleX',
  ScaleY: 'scaleY',
  Spacing: 'spacing',
  Angle: 'angle',
  BorderStyle: 'borderStyle',
  Outline: 'outline',
  Shadow: 'shadow',
  Alignment: 'alignment',
  MarginL: 'marginL',
  MarginR: 'marginR',
  MarginV: 'marginV',
  Encoding: 'encoding',
}

export interface ParsedStyleEntity {
  lineIndex: number
  raw: string
  value: SubtitleStyle
}

export interface ParsedEventEntity {
  lineIndex: number
  raw: string
  value: SubtitleEvent
}

export interface ParsedScriptInfoLine {
  lineIndex: number
  raw: string
  text: string
}

export interface ParsedSection {
  kind: 'scriptInfo' | 'styles' | 'events' | 'attachments' | 'unknown' | 'other'
  headLine: number
  endLine: number
}

export interface ParsedAssFile {
  format: 'ass'
  lines: string[]
  decoding: {
    encoding: TextEncoding
    hasBom: boolean
    lineEnding: LineEnding
  }
  sections: ParsedSection[]
  formats: FormatInfo
  scriptInfo: ParsedScriptInfoLine[]
  styleFormatLine?: number
  styles: ParsedStyleEntity[]
  eventFormatLine?: number
  events: ParsedEventEntity[]
  attachments: Attachment[]
  unknownSections: UnknownSection[]
  warnings: RawWarning[]
  skippedLineIndexes: Set<number>
}

export interface WriteDiffSummary {
  eventsAdded: number
  eventsModified: number
  eventsRemoved: number
  stylesAdded: number
  stylesModified: number
  stylesRemoved: number
  scriptInfoChanged: number
  linesAdded: number
  linesRemoved: number
}

export interface WritePlan {
  lines: string[]
  diff: WriteDiffSummary
  warnings: RawWarning[]
  changed: boolean
}
