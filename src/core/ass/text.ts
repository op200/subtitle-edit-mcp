export interface TextSegment {
  isTag: boolean
  text: string
}

/** Mirrors EasyRip Event_data.parse_text with use_libass_spec=true */
export function parseEventText(text: string): TextSegment[] {
  const result: TextSegment[] = []
  let current = ''
  let inTag = false
  let escapeNext = false

  const flush = (isTag: boolean): void => {
    if (current) {
      result.push({ isTag, text: current })
      current = ''
    }
  }

  for (const char of text) {
    if (escapeNext) {
      current += char
      escapeNext = false
    } else if (char === '\\') {
      current += char
      escapeNext = true
    } else if (char === '{') {
      if (!inTag) {
        flush(false)
        current += char
        inTag = true
      } else {
        current += char
      }
    } else if (char === '}') {
      if (inTag) {
        current += char
        flush(true)
        inTag = false
      } else {
        current += char
      }
    } else {
      current += char
    }
  }
  if (current) result.push({ isTag: inTag, text: current })
  return result
}

/** Plain text for query field plainText: strip override tags, map \N/\n to newline and \h to NBSP */
export function toPlainText(text: string): string {
  let out = ''
  for (const segment of parseEventText(text)) {
    if (segment.isTag) continue
    out += segment.text.replace(/\\[nN]/g, '\n').replace(/\\h/g, '\u00a0')
  }
  return out
}
