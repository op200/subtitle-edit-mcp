function sixBit(charCode: number): number {
  return (charCode - 32) & 0x3f
}

/** Decodes ASS [Fonts] attachment text in standard uuencode form. Returns null when malformed. */
export function decodeUuencode(data: string): Uint8Array | null {
  const lines = data.split(/\r?\n/)
  const chunks: number[] = []
  let sawData = false
  for (const rawLine of lines) {
    const line = rawLine.replace(/\r$/, '')
    if (!line) continue
    if (line.startsWith('begin') || line === 'end') continue
    const count = (line.charCodeAt(0) - 32) & 0x3f
    if (count === 0) continue
    sawData = true
    if (line.length < 1 + Math.ceil(count / 3) * 4) return null
    const bytes: number[] = []
    for (let i = 1; i + 3 < line.length; i += 4) {
      const a = sixBit(line.charCodeAt(i))
      const b = sixBit(line.charCodeAt(i + 1))
      const c = sixBit(line.charCodeAt(i + 2))
      const d = sixBit(line.charCodeAt(i + 3))
      bytes.push(((a << 2) | (b >> 4)) & 0xff)
      bytes.push(((b << 4) | (c >> 2)) & 0xff)
      bytes.push(((c << 6) | d) & 0xff)
    }
    for (let i = 0; i < count && i < bytes.length; i++) chunks.push(bytes[i]!)
  }
  if (!sawData) return null
  return Uint8Array.from(chunks)
}
