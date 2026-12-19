import { describe, expect, it } from 'vitest'

import {
  detectAndDecode,
  encodeText,
  joinLines,
  NEW_FILE_ENCODING,
  splitLines,
} from './encoding.ts'
import { AppError } from './errors.ts'

describe('encoding', () => {
  it('decodes UTF-8 with BOM without warning', () => {
    const decoded = detectAndDecode(Buffer.from('\uFEFFhello', 'utf8'))
    expect(decoded.encoding).toBe('utf-8')
    expect(decoded.hasBom).toBe(true)
    expect(decoded.text).toBe('hello')
    expect(decoded.warnings).toEqual([])
  })

  it('adds ENCODING_NO_BOM warning for BOM-less UTF-8', () => {
    const decoded = detectAndDecode(Buffer.from('hello', 'utf8'))
    expect(decoded.encoding).toBe('utf-8')
    expect(decoded.hasBom).toBe(false)
    expect(decoded.warnings.map((warning) => warning.code)).toEqual(['ENCODING_NO_BOM'])
  })

  it('rejects invalid UTF-8 without BOM with warning details', () => {
    try {
      detectAndDecode(Buffer.from([0xc3, 0x28]))
      throw new Error('expected failure')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      const appError = error as AppError
      expect(appError.code).toBe('UNSUPPORTED_ENCODING')
      expect(appError.details.warnings).toEqual([{ code: 'ENCODING_NO_BOM' }])
    }
  })

  it('rejects invalid UTF-8 with BOM without warning', () => {
    try {
      detectAndDecode(Buffer.from([0xef, 0xbb, 0xbf, 0xc3, 0x28]))
      throw new Error('expected failure')
    } catch (error) {
      const appError = error as AppError
      expect(appError.code).toBe('UNSUPPORTED_ENCODING')
      expect(appError.details.warnings).toEqual([])
    }
  })

  it('decodes and encodes UTF-16LE / UTF-16BE with BOM', () => {
    const le = Buffer.from('\uFEFFHello', 'utf16le')
    const decodedLe = detectAndDecode(le)
    expect(decodedLe.encoding).toBe('utf-16le')
    expect(decodedLe.hasBom).toBe(true)
    expect(decodedLe.text).toBe('Hello')
    const encodedLe = encodeText('Hello', { encoding: 'utf-16le', hasBom: true, lineEnding: 'lf' })
    expect(encodedLe.subarray(0, 2).toString('hex')).toBe('fffe')
    expect(encodedLe.subarray(2).toString('utf16le')).toBe('Hello')

    const encodedBe = encodeText('Hello', { encoding: 'utf-16be', hasBom: true, lineEnding: 'lf' })
    expect(encodedBe.subarray(0, 2).toString('hex')).toBe('feff')
    const decodedBe = detectAndDecode(encodedBe)
    expect(decodedBe.encoding).toBe('utf-16be')
    expect(decodedBe.hasBom).toBe(true)
    expect(decodedBe.text).toBe('Hello')
  })

  it('rejects odd-length UTF-16 BOM data', () => {
    try {
      detectAndDecode(Buffer.from([0xff, 0xfe, 0x41]))
      throw new Error('expected failure')
    } catch (error) {
      expect((error as AppError).code).toBe('UNSUPPORTED_ENCODING')
    }
  })

  it('detects line endings and preserves trailing newline on join', () => {
    const crlf = splitLines('a\r\nb\r\n')
    expect(crlf).toEqual(['a', 'b', ''])
    expect(joinLines(crlf, 'crlf')).toBe('a\r\nb\r\n')
    expect(NEW_FILE_ENCODING).toEqual({ encoding: 'utf-8', hasBom: true, lineEnding: 'lf' })
  })
})
