import { describe, expect, it } from 'vitest'

import { decodeUuencode } from './uuencode.ts'

function uuLine(bytes: number[]): string {
  let line = String.fromCharCode(bytes.length + 32)
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0
    const b = bytes[i + 1] ?? 0
    const c = bytes[i + 2] ?? 0
    line += String.fromCharCode(
      (a >> 2) + 32,
      (((a & 3) << 4) | (b >> 4)) + 32,
      (((b & 15) << 2) | (c >> 6)) + 32,
      (c & 63) + 32,
    )
  }
  return line
}

describe('decodeUuencode', () => {
  it('decodes uuencoded attachments with headers, CRLF, padding and terminator', () => {
    const payload = [72, 101, 108, 108, 111, 0, 255, 1, 128, 64]
    const data = [
      'begin 644 font.ttf',
      uuLine(payload.slice(0, 5)),
      uuLine(payload.slice(5)),
      '`',
      'end',
      '',
    ].join('\r\n')
    const decoded = decodeUuencode(data)
    expect(decoded).not.toBeNull()
    expect(Array.from(decoded ?? [])).toEqual(payload)
  })

  it('returns null for empty, header-only or malformed attachments', () => {
    expect(decodeUuencode('')).toBeNull()
    expect(decodeUuencode('begin 644 font.ttf\r\nend\r\n')).toBeNull()
    expect(decodeUuencode(`${uuLine([1, 2, 3]).slice(0, 3)}\r\n`)).toBeNull()
  })
})
