import { matchSequences } from '../ass/serialize.ts'
import type { SubtitleEvent, WriteDiffSummary, WritePlan } from '../ass/types.ts'
import type { RawWarning } from '../errors.ts'
import type { NormalizedSrtDraft, ParsedSrtFile, SrtDraftEvent } from './types.ts'

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0')
}

export function formatSrtTimestamp(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const millis = ms % 1000
  const seconds = totalSeconds % 60
  const totalMinutes = Math.floor(totalSeconds / 60)
  const minutes = totalMinutes % 60
  const hours = Math.floor(totalMinutes / 60)
  return `${pad(hours, 2)}:${pad(minutes, 2)}:${pad(seconds, 2)},${pad(millis, 3)}`
}

function semanticKey(event: Pick<SubtitleEvent, 'startMs' | 'endMs' | 'text'>): string {
  return JSON.stringify([event.startMs, event.endMs, event.text])
}

function buildCueBlock(index: number, event: SrtDraftEvent): string[] {
  return [
    String(index),
    `${formatSrtTimestamp(event.startMs)} --> ${formatSrtTimestamp(event.endMs)}`,
    ...event.text.split('\n'),
  ]
}

function emptyDiff(): WriteDiffSummary {
  return {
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
}

function encodingWarnings(parsed: ParsedSrtFile): RawWarning[] {
  return parsed.warnings.filter((warning) => warning.code === 'ENCODING_NO_BOM')
}

function blocksEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

export function applySrtDraft(parsed: ParsedSrtFile, draft: NormalizedSrtDraft): WritePlan {
  const originalKeys = parsed.cues.map((cue) => semanticKey(cue.event))
  const newKeys = draft.events.map((event) => semanticKey(event))
  const { pairs, matchedOriginal, matchedNew } = matchSequences(originalKeys, newKeys)
  const warnings = encodingWarnings(parsed)

  const unchanged = pairs.length === parsed.cues.length && pairs.length === draft.events.length
  if (unchanged) {
    return { lines: parsed.lines.slice(), diff: emptyDiff(), warnings, changed: false }
  }

  const originalIndexByNew = new Map<number, number>()
  for (const pair of pairs) originalIndexByNew.set(pair.newIndex, pair.originalIndex)

  const blocks: string[][] = []
  for (let j = 0; j < draft.events.length; j++) {
    const newIndex = j + 1
    const originalIndex = originalIndexByNew.get(j)
    if (originalIndex !== undefined) {
      const cue = parsed.cues[originalIndex]!
      const block = cue.hasIndex
        ? [String(newIndex), ...cue.blockLines.slice(1)]
        : [String(newIndex), ...cue.blockLines]
      blocks.push(block)
    } else {
      blocks.push(buildCueBlock(newIndex, draft.events[j]!))
    }
  }

  const diff = emptyDiff()
  const processGap = (oldIndexes: number[], newIndexes: number[]): void => {
    const pairCount = Math.min(oldIndexes.length, newIndexes.length)
    for (let t = 0; t < pairCount; t++) {
      const oldCue = parsed.cues[oldIndexes[t]!]!
      const newBlock = blocks[newIndexes[t]!]!
      diff.eventsModified += 1
      diff.linesRemoved += oldCue.blockLines.length
      diff.linesAdded += newBlock.length
    }
    for (let t = pairCount; t < oldIndexes.length; t++) {
      const oldCue = parsed.cues[oldIndexes[t]!]!
      diff.eventsRemoved += 1
      diff.linesRemoved += oldCue.blockLines.length
    }
    for (let t = pairCount; t < newIndexes.length; t++) {
      const newBlock = blocks[newIndexes[t]!]!
      diff.eventsAdded += 1
      diff.linesAdded += newBlock.length
    }
  }

  let prevOriginal = -1
  let prevNew = -1
  for (const pair of pairs) {
    const oldIndexes: number[] = []
    for (let i = prevOriginal + 1; i < pair.originalIndex; i++) {
      if (!matchedOriginal[i]) oldIndexes.push(i)
    }
    const newIndexes: number[] = []
    for (let j = prevNew + 1; j < pair.newIndex; j++) {
      if (!matchedNew[j]) newIndexes.push(j)
    }
    processGap(oldIndexes, newIndexes)
    prevOriginal = pair.originalIndex
    prevNew = pair.newIndex
  }
  const tailOld: number[] = []
  for (let i = prevOriginal + 1; i < parsed.cues.length; i++) {
    if (!matchedOriginal[i]) tailOld.push(i)
  }
  const tailNew: number[] = []
  for (let j = prevNew + 1; j < draft.events.length; j++) {
    if (!matchedNew[j]) tailNew.push(j)
  }
  processGap(tailOld, tailNew)

  for (const pair of pairs) {
    const cue = parsed.cues[pair.originalIndex]!
    const block = blocks[pair.newIndex]!
    if (blocksEqual(cue.blockLines, block)) continue
    if (block.length === cue.blockLines.length) {
      diff.linesAdded += 1
      diff.linesRemoved += 1
    } else if (block.length > cue.blockLines.length) {
      diff.linesAdded += block.length - cue.blockLines.length
    } else {
      diff.linesRemoved += cue.blockLines.length - block.length
    }
  }

  const lines: string[] = []
  for (let i = 0; i < blocks.length; i++) {
    if (i > 0) lines.push('')
    lines.push(...blocks[i]!)
  }
  return { lines, diff, warnings, changed: true }
}

export function buildSrtCreatePlan(draft: NormalizedSrtDraft): WritePlan {
  const diff = emptyDiff()
  const lines: string[] = []
  for (let i = 0; i < draft.events.length; i++) {
    if (i > 0) lines.push('')
    lines.push(...buildCueBlock(i + 1, draft.events[i]!))
  }
  diff.eventsAdded = draft.events.length
  diff.linesAdded = lines.length
  return { lines, diff, warnings: [], changed: true }
}
