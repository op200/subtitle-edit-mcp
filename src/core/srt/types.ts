import type { SubtitleEvent } from '../ass/types.ts'
import type { LineEnding, TextEncoding } from '../encoding.ts'
import type { RawWarning } from '../errors.ts'

export interface ParsedSrtCue {
  /** 1-based line number of the first line of this cue block */
  sourceLine: number
  /** Raw lines of the block, excluding surrounding blank lines */
  blockLines: string[]
  hasIndex: boolean
  event: SubtitleEvent
}

export interface ParsedSrtFile {
  format: 'srt'
  lines: string[]
  decoding: {
    encoding: TextEncoding
    hasBom: boolean
    lineEnding: LineEnding
  }
  cues: ParsedSrtCue[]
  warnings: RawWarning[]
}

export interface SrtDraftEvent {
  startMs: number
  endMs: number
  text: string
}

export interface NormalizedSrtDraft {
  events: SrtDraftEvent[]
}
