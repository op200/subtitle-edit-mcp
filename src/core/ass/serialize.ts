import type { RawWarning } from '../errors.ts'
import { AppError } from '../errors.ts'
import { formatMsToAssTime } from './time.ts'
import type {
  EventFormatField,
  ParsedAssFile,
  ParsedSection,
  StyleFormatField,
  SubtitleStyle,
  WriteDiffSummary,
  WritePlan,
} from './types.ts'
import { EVENT_FORMAT_FIELDS, STYLE_FORMAT_FIELDS, STYLE_PROPERTY_BY_FIELD } from './types.ts'
import type { NormalizedDraft } from './validate.ts'

export type DraftEvent = Omit<import('./types.ts').SubtitleEvent, 'id' | 'sourceLine'>

function formatStyleNumber(value: number): string {
  if (Object.is(value, -0)) return '0'
  return String(value)
}

export function serializeStyleLine(style: SubtitleStyle, fields: StyleFormatField[]): string {
  const values = fields.map((field) => {
    const value = style[STYLE_PROPERTY_BY_FIELD[field]]
    return typeof value === 'number' ? formatStyleNumber(value) : value
  })
  return `Style: ${values.join(',')}`
}

export interface SerializedEvent {
  line: string
  truncated: boolean
}

export function serializeEventLine(event: DraftEvent, fields: EventFormatField[]): SerializedEvent {
  const start = formatMsToAssTime(event.startMs)
  const end = formatMsToAssTime(event.endMs)
  const values: Record<EventFormatField, string> = {
    Layer: String(event.layer),
    Start: start.text,
    End: end.text,
    Style: event.style,
    Name: event.name,
    MarginL: String(event.marginL),
    MarginR: String(event.marginR),
    MarginV: String(event.marginV),
    Effect: event.effect,
    Text: event.text,
  }
  const prefix = event.type === 'dialogue' ? 'Dialogue:' : 'Comment:'
  return {
    line: `${prefix} ${fields.map((field) => values[field]).join(',')}`,
    truncated: start.truncated || end.truncated,
  }
}

export function styleEquals(a: SubtitleStyle, b: SubtitleStyle): boolean {
  for (const field of STYLE_FORMAT_FIELDS) {
    const key = STYLE_PROPERTY_BY_FIELD[field]
    if (a[key] !== b[key]) return false
  }
  return true
}

export function eventEquals(a: DraftEvent, b: DraftEvent): boolean {
  return (
    a.type === b.type &&
    a.layer === b.layer &&
    a.startMs === b.startMs &&
    a.endMs === b.endMs &&
    a.style === b.style &&
    a.name === b.name &&
    a.marginL === b.marginL &&
    a.marginR === b.marginR &&
    a.marginV === b.marginV &&
    a.effect === b.effect &&
    a.text === b.text
  )
}

function eventKey(event: DraftEvent): string {
  return JSON.stringify([
    event.type,
    event.layer,
    event.startMs,
    event.endMs,
    event.style,
    event.name,
    event.marginL,
    event.marginR,
    event.marginV,
    event.effect,
    event.text,
  ])
}

function styleKey(style: SubtitleStyle): string {
  return JSON.stringify(STYLE_FORMAT_FIELDS.map((field) => style[STYLE_PROPERTY_BY_FIELD[field]]))
}

export interface MatchPair {
  originalIndex: number
  newIndex: number
}

/** Finds a common subsequence: unique keys via LIS, then greedy duplicate filling inside gaps. */
export function matchSequences(
  originalKeys: string[],
  newKeys: string[],
): { pairs: MatchPair[]; matchedOriginal: boolean[]; matchedNew: boolean[] } {
  const countOriginal = new Map<string, number>()
  const countNew = new Map<string, number>()
  const originalUniqueIndex = new Map<string, number>()
  for (let i = 0; i < originalKeys.length; i++) {
    const key = originalKeys[i]!
    countOriginal.set(key, (countOriginal.get(key) ?? 0) + 1)
    originalUniqueIndex.set(key, i)
  }
  for (let j = 0; j < newKeys.length; j++) {
    const key = newKeys[j]!
    countNew.set(key, (countNew.get(key) ?? 0) + 1)
  }

  const candidates: Array<{ originalIndex: number; newIndex: number }> = []
  for (let j = 0; j < newKeys.length; j++) {
    const key = newKeys[j]!
    if (countOriginal.get(key) === 1 && countNew.get(key) === 1) {
      const originalIndex = originalUniqueIndex.get(key)
      if (originalIndex !== undefined) candidates.push({ originalIndex, newIndex: j })
    }
  }

  // Longest increasing subsequence on originalIndex (candidates are ordered by newIndex)
  const tails: number[] = []
  const tailCandidateIndex: number[] = []
  const previous = new Array<number>(candidates.length).fill(-1)
  for (let c = 0; c < candidates.length; c++) {
    const value = candidates[c]!.originalIndex
    let lo = 0
    let hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (tails[mid]! < value) lo = mid + 1
      else hi = mid
    }
    tails[lo] = value
    tailCandidateIndex[lo] = c
    if (lo > 0) previous[c] = tailCandidateIndex[lo - 1]!
  }
  const chosen: Array<{ originalIndex: number; newIndex: number }> = []
  let cursor = tailCandidateIndex[tails.length - 1]
  while (cursor !== undefined && cursor >= 0) {
    chosen.push(candidates[cursor]!)
    cursor = previous[cursor]!
  }
  chosen.reverse()

  const matchedOriginal = new Array<boolean>(originalKeys.length).fill(false)
  const matchedNew = new Array<boolean>(newKeys.length).fill(false)
  for (const pair of chosen) {
    matchedOriginal[pair.originalIndex] = true
    matchedNew[pair.newIndex] = true
  }

  // Greedy matching for duplicate keys inside gaps between chosen anchors
  const anchors: MatchPair[] = chosen.map((pair) => ({
    originalIndex: pair.originalIndex,
    newIndex: pair.newIndex,
  }))
  const boundaries: Array<{
    originalStart: number
    originalEnd: number
    newStart: number
    newEnd: number
  }> = []
  let prevOriginal = -1
  let prevNew = -1
  for (const anchor of anchors) {
    boundaries.push({
      originalStart: prevOriginal + 1,
      originalEnd: anchor.originalIndex,
      newStart: prevNew + 1,
      newEnd: anchor.newIndex,
    })
    prevOriginal = anchor.originalIndex
    prevNew = anchor.newIndex
  }
  boundaries.push({
    originalStart: prevOriginal + 1,
    originalEnd: originalKeys.length,
    newStart: prevNew + 1,
    newEnd: newKeys.length,
  })

  for (const boundary of boundaries) {
    for (let j = boundary.newStart; j < boundary.newEnd; j++) {
      if (matchedNew[j]) continue
      const key = newKeys[j]!
      for (let i = boundary.originalStart; i < boundary.originalEnd; i++) {
        if (matchedOriginal[i]) continue
        if (originalKeys[i] === key) {
          matchedOriginal[i] = true
          matchedNew[j] = true
          anchors.push({ originalIndex: i, newIndex: j })
          break
        }
      }
    }
  }

  const pairs = anchors.sort((a, b) => a.originalIndex - b.originalIndex)
  return { pairs, matchedOriginal, matchedNew }
}

interface LineEdits {
  replace: Map<number, string[]>
  insertAfter: Map<number, string[]>
  touched: Set<number>
}

function createEdits(): LineEdits {
  return { replace: new Map(), insertAfter: new Map(), touched: new Set() }
}

function addInsertAfter(edits: LineEdits, anchor: number, lines: string[]): void {
  if (lines.length === 0) return
  const existing = edits.insertAfter.get(anchor)
  if (existing) existing.push(...lines)
  else edits.insertAfter.set(anchor, [...lines])
}

export interface ApplyDraftResult {
  plan: WritePlan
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

function findSection(
  parsed: ParsedAssFile,
  kind: ParsedSection['kind'],
): ParsedSection | undefined {
  return parsed.sections.find((section) => section.kind === kind)
}

function findLastSection(
  parsed: ParsedAssFile,
  kind: ParsedSection['kind'],
): ParsedSection | undefined {
  for (let i = parsed.sections.length - 1; i >= 0; i--) {
    if (parsed.sections[i]!.kind === kind) return parsed.sections[i]
  }
  return undefined
}

/** Applies a draft diff to an existing parsed file, producing the minimal new line array. */
export function applyDraftToParsed(parsed: ParsedAssFile, draft: NormalizedDraft): WritePlan {
  const edits = createEdits()
  const diff = emptyDiff()
  const warnings: RawWarning[] = []
  let changed = false

  // --- Script Info ---
  {
    const originalEntries = parsed.scriptInfo
    const originalKeys = originalEntries.map((entry) => entry.text)
    const newKeys = draft.scriptInfo.map((line) => line)
    const { pairs, matchedOriginal, matchedNew } = matchSequences(originalKeys, newKeys)
    const scriptSection = findSection(parsed, 'scriptInfo')
    const baseAnchor = scriptSection ? scriptSection.headLine : parsed.lines.length - 1

    const processGap = (
      oldIndexes: number[],
      newIndexes: number[],
      prevMatchedOriginal: number | undefined,
    ): void => {
      const pairCount = Math.min(oldIndexes.length, newIndexes.length)
      for (let t = 0; t < pairCount; t++) {
        const oldIndex = oldIndexes[t]!
        const newIndex = newIndexes[t]!
        const entry = originalEntries[oldIndex]!
        const nextLine = draft.scriptInfo[newIndex]!
        if (entry.text !== nextLine) {
          edits.replace.set(entry.lineIndex, [nextLine])
          edits.touched.add(entry.lineIndex)
          diff.scriptInfoChanged += 1
          diff.linesAdded += 1
          diff.linesRemoved += 1
          changed = true
        }
      }
      for (let t = pairCount; t < oldIndexes.length; t++) {
        const entry = originalEntries[oldIndexes[t]!]!
        edits.replace.set(entry.lineIndex, [])
        edits.touched.add(entry.lineIndex)
        diff.scriptInfoChanged += 1
        diff.linesRemoved += 1
        changed = true
      }
      const extraNew = newIndexes.slice(pairCount).map((index) => draft.scriptInfo[index]!)
      if (extraNew.length > 0) {
        const anchor =
          oldIndexes.length > 0
            ? originalEntries[oldIndexes[oldIndexes.length - 1]!]!.lineIndex
            : prevMatchedOriginal !== undefined
              ? originalEntries[prevMatchedOriginal]!.lineIndex
              : baseAnchor
        addInsertAfter(edits, anchor, extraNew)
        diff.scriptInfoChanged += extraNew.length
        diff.linesAdded += extraNew.length
        changed = true
      }
    }

    let prevOriginal = -1
    let prevNew = -1
    for (const pair of pairs) {
      const oldIndexes: number[] = []
      for (let i = prevOriginal + 1; i < pair.originalIndex; i++)
        if (!matchedOriginal[i]) oldIndexes.push(i)
      const newIndexes: number[] = []
      for (let j = prevNew + 1; j < pair.newIndex; j++) if (!matchedNew[j]) newIndexes.push(j)
      processGap(oldIndexes, newIndexes, prevOriginal >= 0 ? prevOriginal : undefined)
      prevOriginal = pair.originalIndex
      prevNew = pair.newIndex
    }
    const tailOld: number[] = []
    for (let i = prevOriginal + 1; i < originalEntries.length; i++)
      if (!matchedOriginal[i]) tailOld.push(i)
    const tailNew: number[] = []
    for (let j = prevNew + 1; j < draft.scriptInfo.length; j++) if (!matchedNew[j]) tailNew.push(j)
    processGap(tailOld, tailNew, prevOriginal >= 0 ? prevOriginal : undefined)

    if (!scriptSection && draft.scriptInfo.length > 0 && originalEntries.length === 0) {
      const sectionLines = ['[Script Info]', ...draft.scriptInfo]
      addInsertAfter(edits, baseAnchor, sectionLines)
      diff.scriptInfoChanged += draft.scriptInfo.length
      diff.linesAdded += sectionLines.length
      changed = true
    }
  }

  // --- Styles ---
  {
    const originalEntries = parsed.styles
    const originalKeys = originalEntries.map((entry) => styleKey(entry.value))
    const newKeys = draft.styles.map((style) => styleKey(style))
    const { pairs, matchedOriginal, matchedNew } = matchSequences(originalKeys, newKeys)
    const stylesSection = findSection(parsed, 'styles')
    const baseAnchor =
      parsed.styleFormatLine ??
      (stylesSection ? stylesSection.headLine : Math.max(0, parsed.lines.length - 2))

    const processGap = (
      oldIndexes: number[],
      newIndexes: number[],
      prevMatchedOriginal: number | undefined,
    ): void => {
      const pairCount = Math.min(oldIndexes.length, newIndexes.length)
      for (let t = 0; t < pairCount; t++) {
        const oldEntry = originalEntries[oldIndexes[t]!]!
        const newStyle = draft.styles[newIndexes[t]!]!
        edits.replace.set(oldEntry.lineIndex, [serializeStyleLine(newStyle, parsed.formats.styles)])
        edits.touched.add(oldEntry.lineIndex)
        diff.stylesModified += 1
        diff.linesAdded += 1
        diff.linesRemoved += 1
        changed = true
      }
      for (let t = pairCount; t < oldIndexes.length; t++) {
        const oldEntry = originalEntries[oldIndexes[t]!]!
        edits.replace.set(oldEntry.lineIndex, [])
        edits.touched.add(oldEntry.lineIndex)
        diff.stylesRemoved += 1
        diff.linesRemoved += 1
        changed = true
      }
      if (pairCount < newIndexes.length) {
        const addedLines = newIndexes
          .slice(pairCount)
          .map((index) => serializeStyleLine(draft.styles[index]!, parsed.formats.styles))
        const anchor =
          oldIndexes.length > 0
            ? originalEntries[oldIndexes[oldIndexes.length - 1]!]!.lineIndex
            : prevMatchedOriginal !== undefined
              ? originalEntries[prevMatchedOriginal]!.lineIndex
              : baseAnchor
        addInsertAfter(edits, anchor, addedLines)
        diff.stylesAdded += addedLines.length
        diff.linesAdded += addedLines.length
        changed = true
      }
    }

    let prevOriginal = -1
    let prevNew = -1
    for (const pair of pairs) {
      const oldIndexes: number[] = []
      for (let i = prevOriginal + 1; i < pair.originalIndex; i++)
        if (!matchedOriginal[i]) oldIndexes.push(i)
      const newIndexes: number[] = []
      for (let j = prevNew + 1; j < pair.newIndex; j++) if (!matchedNew[j]) newIndexes.push(j)
      processGap(oldIndexes, newIndexes, prevOriginal >= 0 ? prevOriginal : undefined)
      prevOriginal = pair.originalIndex
      prevNew = pair.newIndex
    }
    const tailOld: number[] = []
    for (let i = prevOriginal + 1; i < originalEntries.length; i++)
      if (!matchedOriginal[i]) tailOld.push(i)
    const tailNew: number[] = []
    for (let j = prevNew + 1; j < draft.styles.length; j++) if (!matchedNew[j]) tailNew.push(j)
    processGap(tailOld, tailNew, prevOriginal >= 0 ? prevOriginal : undefined)

    if (!stylesSection && originalEntries.length === 0 && draft.styles.length > 0) {
      const sectionLines = [
        '[V4+ Styles]',
        `Format: ${STYLE_FORMAT_FIELDS.join(', ')}`,
        ...draft.styles.map((style) => serializeStyleLine(style, [...STYLE_FORMAT_FIELDS])),
      ]
      const anchor = findLastSection(parsed, 'scriptInfo')?.endLine ?? parsed.lines.length - 1
      addInsertAfter(edits, Math.max(0, anchor - 1), sectionLines)
      diff.stylesAdded += draft.styles.length
      diff.linesAdded += sectionLines.length
      changed = true
    }
  }

  // --- Events ---
  {
    const originalEntries = parsed.events
    const originalKeys = originalEntries.map((entry) => eventKey(entry.value))
    const newKeys = draft.events.map((event) => eventKey(event))
    const { pairs, matchedOriginal, matchedNew } = matchSequences(originalKeys, newKeys)
    const eventsSection = findSection(parsed, 'events')
    const baseAnchor =
      parsed.eventFormatLine ??
      (eventsSection ? eventsSection.headLine : Math.max(0, parsed.lines.length - 2))
    const serializedCache = new Map<number, SerializedEvent>()
    const getSerialized = (newIndex: number): SerializedEvent => {
      let cached = serializedCache.get(newIndex)
      if (!cached) {
        cached = serializeEventLine(draft.events[newIndex]!, parsed.formats.events)
        serializedCache.set(newIndex, cached)
      }
      return cached
    }

    const processGap = (
      oldIndexes: number[],
      newIndexes: number[],
      prevMatchedOriginal: number | undefined,
    ): void => {
      const pairCount = Math.min(oldIndexes.length, newIndexes.length)
      for (let t = 0; t < pairCount; t++) {
        const oldEntry = originalEntries[oldIndexes[t]!]!
        const serialized = getSerialized(newIndexes[t]!)
        edits.replace.set(oldEntry.lineIndex, [serialized.line])
        edits.touched.add(oldEntry.lineIndex)
        diff.eventsModified += 1
        diff.linesAdded += 1
        diff.linesRemoved += 1
        changed = true
      }
      for (let t = pairCount; t < oldIndexes.length; t++) {
        const oldEntry = originalEntries[oldIndexes[t]!]!
        edits.replace.set(oldEntry.lineIndex, [])
        edits.touched.add(oldEntry.lineIndex)
        diff.eventsRemoved += 1
        diff.linesRemoved += 1
        changed = true
      }
      if (pairCount < newIndexes.length) {
        const addedLines = newIndexes.slice(pairCount).map((index) => getSerialized(index).line)
        const anchor =
          oldIndexes.length > 0
            ? originalEntries[oldIndexes[oldIndexes.length - 1]!]!.lineIndex
            : prevMatchedOriginal !== undefined
              ? originalEntries[prevMatchedOriginal]!.lineIndex
              : baseAnchor
        addInsertAfter(edits, anchor, addedLines)
        diff.eventsAdded += addedLines.length
        diff.linesAdded += addedLines.length
        changed = true
      }
    }

    let prevOriginal = -1
    let prevNew = -1
    for (const pair of pairs) {
      const oldIndexes: number[] = []
      for (let i = prevOriginal + 1; i < pair.originalIndex; i++)
        if (!matchedOriginal[i]) oldIndexes.push(i)
      const newIndexes: number[] = []
      for (let j = prevNew + 1; j < pair.newIndex; j++) if (!matchedNew[j]) newIndexes.push(j)
      processGap(oldIndexes, newIndexes, prevOriginal >= 0 ? prevOriginal : undefined)
      prevOriginal = pair.originalIndex
      prevNew = pair.newIndex
    }
    const tailOld: number[] = []
    for (let i = prevOriginal + 1; i < originalEntries.length; i++)
      if (!matchedOriginal[i]) tailOld.push(i)
    const tailNew: number[] = []
    for (let j = prevNew + 1; j < draft.events.length; j++) if (!matchedNew[j]) tailNew.push(j)
    processGap(tailOld, tailNew, prevOriginal >= 0 ? prevOriginal : undefined)

    if (!eventsSection && originalEntries.length === 0 && draft.events.length > 0) {
      const sectionLines = [
        '[Events]',
        `Format: ${EVENT_FORMAT_FIELDS.join(', ')}`,
        ...draft.events.map((event) => serializeEventLine(event, [...EVENT_FORMAT_FIELDS]).line),
      ]
      const anchor = findLastSection(parsed, 'styles')?.endLine ?? parsed.lines.length - 1
      addInsertAfter(edits, Math.max(0, anchor - 1), sectionLines)
      diff.eventsAdded += draft.events.length
      diff.linesAdded += sectionLines.length
      changed = true
    }

    for (let index = 0; index < draft.events.length; index++) {
      const event = draft.events[index]!
      if (event.startMs % 10 !== 0 || event.endMs % 10 !== 0) {
        warnings.push({ code: 'TIME_PRECISION_TRUNCATED', eventId: `ev:${index}` })
      }
    }
  }

  // Write-time warnings
  const submittedStyles = new Set(draft.styles.map((style) => style.name))
  for (let index = 0; index < draft.events.length; index++) {
    const event = draft.events[index]!
    if (!submittedStyles.has(event.style)) {
      warnings.push({ code: 'UNKNOWN_STYLE', eventId: `ev:${index}` })
    }
  }
  for (const warning of parsed.warnings) {
    if (warning.code === 'ENCODING_NO_BOM') warnings.push(warning)
  }
  const dedupedWarnings = dedupeWarnings(warnings)

  const lines = assembleLines(parsed.lines, edits)
  return { lines, diff, warnings: dedupedWarnings, changed }
}

function dedupeWarnings(warnings: RawWarning[]): RawWarning[] {
  const seen = new Set<string>()
  const out: RawWarning[] = []
  for (const warning of warnings) {
    const key = `${warning.code}|${warning.line ?? ''}|${warning.eventId ?? ''}|${warning.path ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(warning)
  }
  return out
}

function assembleLines(original: string[], edits: LineEdits): string[] {
  const out: string[] = []
  for (let i = 0; i < original.length; i++) {
    if (edits.replace.has(i)) {
      out.push(...edits.replace.get(i)!)
    } else {
      out.push(original[i]!)
    }
    const inserted = edits.insertAfter.get(i)
    if (inserted) out.push(...inserted)
  }
  if (edits.insertAfter.has(-1)) {
    out.unshift(...edits.insertAfter.get(-1)!)
  }
  return out
}

export function buildCreatePlan(draft: NormalizedDraft): WritePlan {
  const diff = emptyDiff()
  const warnings: RawWarning[] = []
  const lines: string[] = [
    '[Script Info]',
    ...draft.scriptInfo,
    '',
    '[V4+ Styles]',
    `Format: ${STYLE_FORMAT_FIELDS.join(', ')}`,
  ]
  for (const style of draft.styles) lines.push(serializeStyleLine(style, [...STYLE_FORMAT_FIELDS]))
  lines.push('', '[Events]', `Format: ${EVENT_FORMAT_FIELDS.join(', ')}`)
  const submittedStyles = new Set(draft.styles.map((style) => style.name))
  for (let index = 0; index < draft.events.length; index++) {
    const event = draft.events[index]!
    const serialized = serializeEventLine(event, [...EVENT_FORMAT_FIELDS])
    lines.push(serialized.line)
    if (serialized.truncated)
      warnings.push({ code: 'TIME_PRECISION_TRUNCATED', eventId: `ev:${index}` })
    if (!submittedStyles.has(event.style))
      warnings.push({ code: 'UNKNOWN_STYLE', eventId: `ev:${index}` })
  }
  lines.push('')
  diff.eventsAdded = draft.events.length
  diff.stylesAdded = draft.styles.length
  diff.scriptInfoChanged = draft.scriptInfo.length
  diff.linesAdded = lines.length - 1
  return { lines, diff, warnings: dedupeWarnings(warnings), changed: true }
}

export function checkEventStyleUsage(
  originalStyles: Iterable<string>,
  draft: NormalizedDraft,
): void {
  const original = new Set(originalStyles)
  const submitted = new Set(draft.styles.map((style) => style.name))
  const removed = new Set<string>()
  for (const name of original) if (!submitted.has(name)) removed.add(name)
  for (const event of draft.events) {
    if (removed.has(event.style)) {
      throw new AppError('STYLE_IN_USE', { style: event.style })
    }
  }
}
