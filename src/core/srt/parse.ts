import type { ParseMeta } from '../ass/parse.ts'
import type { SubtitleDocument, SubtitleEvent } from '../ass/types.ts'
import type { DecodedText } from '../encoding.ts'
import { splitLines } from '../encoding.ts'
import type { RawWarning } from '../errors.ts'
import { AppError } from '../errors.ts'
import type { ParsedSrtCue, ParsedSrtFile } from './types.ts'

export interface ParsedSrtResult {
  document: SubtitleDocument
  parsed: ParsedSrtFile
  rawWarnings: RawWarning[]
}

const SRT_TIMESTAMP_RE = /^(\d+):([0-5]\d):([0-5]\d)[,.](\d{3})$/
const SRT_INDEX_RE = /^\s*\d+\s*$/

function parseTimestamp(raw: string, line: number): number {
  const match = SRT_TIMESTAMP_RE.exec(raw.trim())
  if (!match) {
    throw new AppError('PARSE_ERROR', { line, field: 'timestamp', value: raw })
  }
  const hours = Number(match[1])
  const minutes = Number(match[2])
  const seconds = Number(match[3])
  const millis = Number(match[4])
  const total = ((hours * 60 + minutes) * 60 + seconds) * 1000 + millis
  if (!Number.isSafeInteger(total)) {
    throw new AppError('PARSE_ERROR', { line, field: 'timestamp', value: raw })
  }
  return total
}

function parseTimingLine(line: string, lineNumber: number): { startMs: number; endMs: number } {
  const parts = line.split('-->')
  if (parts.length !== 2) {
    throw new AppError('PARSE_ERROR', { line: lineNumber, field: 'timing', value: line })
  }
  const startMs = parseTimestamp(parts[0]!.trim(), lineNumber)
  const endMs = parseTimestamp(parts[1]!.trim(), lineNumber)
  if (endMs < startMs) {
    throw new AppError('PARSE_ERROR', {
      line: lineNumber,
      field: 'End',
      value: line,
      startMs,
      endMs,
    })
  }
  return { startMs, endMs }
}

function buildEvent(
  cueIndex: number,
  sourceLine: number,
  values: { startMs: number; endMs: number; text: string },
): SubtitleEvent {
  return {
    id: `ev:${cueIndex}`,
    type: 'dialogue',
    layer: 0,
    startMs: values.startMs,
    endMs: values.endMs,
    style: '',
    name: '',
    marginL: 0,
    marginR: 0,
    marginV: 0,
    effect: '',
    text: values.text,
    sourceLine,
  }
}

export function parseSrtText(text: string, decoded: DecodedText, meta: ParseMeta): ParsedSrtResult {
  const lines = splitLines(text)
  const rawWarnings: RawWarning[] = [...decoded.warnings]
  const cues: ParsedSrtCue[] = []

  let i = 0
  while (i < lines.length) {
    if ((lines[i] ?? '').trim().length === 0) {
      i += 1
      continue
    }
    const blockStart = i
    const blockLines: string[] = []
    while (i < lines.length && (lines[i] ?? '').trim().length > 0) {
      blockLines.push(lines[i] ?? '')
      i += 1
    }

    let timingIndex = 0
    let hasIndex = false
    if (blockLines.length > 0 && SRT_INDEX_RE.test(blockLines[0]!)) {
      hasIndex = true
      timingIndex = 1
    }
    if (timingIndex >= blockLines.length) {
      rawWarnings.push({ code: 'SKIPPED_SRT_BLOCK', line: blockStart + 1 })
      continue
    }
    const timingLine = blockLines[timingIndex]!
    if (!timingLine.includes('-->')) {
      rawWarnings.push({ code: 'SKIPPED_SRT_BLOCK', line: blockStart + 1 })
      continue
    }
    const timingLineNumber = blockStart + timingIndex + 1
    const timing = parseTimingLine(timingLine, timingLineNumber)
    const textLines = blockLines.slice(timingIndex + 1)
    if (textLines.length === 0) {
      rawWarnings.push({ code: 'SKIPPED_SRT_BLOCK', line: blockStart + 1 })
      continue
    }
    const cueIndex = cues.length
    const event = buildEvent(cueIndex, blockStart + 1, {
      startMs: timing.startMs,
      endMs: timing.endMs,
      text: textLines.join('\n'),
    })
    cues.push({
      sourceLine: blockStart + 1,
      blockLines,
      hasIndex,
      event,
    })
  }

  const events = cues.map((cue) => cue.event)
  const parsed: ParsedSrtFile = {
    format: 'srt',
    lines,
    decoding: {
      encoding: decoded.encoding,
      hasBom: decoded.hasBom,
      lineEnding: decoded.lineEnding,
    },
    cues,
    warnings: rawWarnings,
  }
  const document: SubtitleDocument = {
    schemaVersion: 1,
    source: {
      path: meta.path,
      format: 'srt',
      encoding: decoded.encoding,
      hasBom: decoded.hasBom,
      lineEnding: decoded.lineEnding,
      revision: meta.revision,
      sizeBytes: meta.sizeBytes,
      modifiedAt: meta.modifiedAt,
    },
    formats: null,
    scriptInfo: [],
    styles: [],
    events,
    attachments: [],
    unknownSections: [],
    warnings: [],
  }
  return { document, parsed, rawWarnings }
}
