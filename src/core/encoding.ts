import type { RawWarning } from './errors.ts'
import { AppError } from './errors.ts'

export type TextEncoding = 'utf-8' | 'utf-16le' | 'utf-16be'
export type LineEnding = 'lf' | 'crlf' | 'cr'

export interface DecodedText {
  text: string
  encoding: TextEncoding
  hasBom: boolean
  lineEnding: LineEnding
  warnings: RawWarning[]
}

export interface EncodeOptions {
  encoding: TextEncoding
  hasBom: boolean
  lineEnding: LineEnding
}

const UTF8_BOM = [0xef, 0xbb, 0xbf]
const UTF16LE_BOM = [0xff, 0xfe]
const UTF16BE_BOM = [0xfe, 0xff]

function detectLineEnding(text: string): LineEnding {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (code === 0x0d) {
      if (i + 1 < text.length && text.charCodeAt(i + 1) === 0x0a) return 'crlf'
      return 'cr'
    }
    if (code === 0x0a) return 'lf'
  }
  return 'lf'
}

export function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/)
}

export function joinLines(lines: string[], lineEnding: LineEnding): string {
  const sep = lineEnding === 'crlf' ? '\r\n' : lineEnding === 'cr' ? '\r' : '\n'
  return lines.join(sep)
}

export function detectAndDecode(buffer: Buffer): DecodedText {
  const hasUtf32Le =
    buffer.length >= 4 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xfe &&
    buffer[2] === 0x00 &&
    buffer[3] === 0x00
  const hasUtf32Be =
    buffer.length >= 4 &&
    buffer[0] === 0x00 &&
    buffer[1] === 0x00 &&
    buffer[2] === 0xfe &&
    buffer[3] === 0xff
  if (hasUtf32Le || hasUtf32Be) {
    throw new AppError('UNSUPPORTED_ENCODING', { encoding: 'utf-32' }, 'UTF-32 is not supported')
  }

  const noBomWarning: RawWarning[] = [{ code: 'ENCODING_NO_BOM' }]

  if (
    buffer.length >= 3 &&
    buffer[0] === UTF8_BOM[0] &&
    buffer[1] === UTF8_BOM[1] &&
    buffer[2] === UTF8_BOM[2]
  ) {
    const text = decodeUtf8Bom(buffer.subarray(3))
    return finishDecode(text, 'utf-8', true, [])
  }
  if (buffer.length >= 2 && buffer[0] === UTF16LE_BOM[0] && buffer[1] === UTF16LE_BOM[1]) {
    const text = decodeUtf16(buffer.subarray(2), 'utf-16le')
    return finishDecode(text, 'utf-16le', true, [])
  }
  if (buffer.length >= 2 && buffer[0] === UTF16BE_BOM[0] && buffer[1] === UTF16BE_BOM[1]) {
    const text = decodeUtf16(buffer.subarray(2), 'utf-16be')
    return finishDecode(text, 'utf-16be', true, [])
  }

  const text = decodeUtf8OrThrow(buffer, noBomWarning)
  return finishDecode(text, 'utf-8', false, noBomWarning)
}

function decodeUtf8Bom(bytes: Buffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new AppError('UNSUPPORTED_ENCODING', { warnings: [] }, 'Invalid UTF-8')
  }
}

function decodeUtf16(bytes: Buffer, encoding: 'utf-16le' | 'utf-16be'): string {
  if (bytes.length % 2 !== 0) {
    throw new AppError('UNSUPPORTED_ENCODING', { warnings: [] }, 'Invalid UTF-16 byte length')
  }
  try {
    if (encoding === 'utf-16le') {
      return new TextDecoder('utf-16le', { fatal: true }).decode(bytes)
    }
    const swapped = swap16(bytes)
    return new TextDecoder('utf-16le', { fatal: true }).decode(swapped)
  } catch {
    throw new AppError('UNSUPPORTED_ENCODING', { warnings: [] }, 'Invalid UTF-16')
  }
}

function decodeUtf8OrThrow(bytes: Buffer, warnings: RawWarning[]): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new AppError('UNSUPPORTED_ENCODING', { warnings }, 'Invalid UTF-8 without BOM')
  }
}

function finishDecode(
  text: string,
  encoding: TextEncoding,
  hasBom: boolean,
  warnings: RawWarning[],
): DecodedText {
  const normalized = text.startsWith('\ufeff') ? text.slice(1) : text
  return {
    text: normalized,
    encoding,
    hasBom,
    lineEnding: detectLineEnding(normalized),
    warnings,
  }
}

function swap16(input: Buffer): Buffer {
  const out = Buffer.allocUnsafe(input.length - (input.length % 2))
  for (let i = 0; i + 1 < input.length; i += 2) {
    out[i] = input[i + 1]!
    out[i + 1] = input[i]!
  }
  return out
}

export function encodeText(text: string, options: EncodeOptions): Buffer {
  const body = encodeBody(text, options.encoding)
  const bom = options.hasBom ? bomFor(options.encoding) : Buffer.alloc(0)
  return Buffer.concat([bom, body])
}

function encodeBody(text: string, encoding: TextEncoding): Buffer {
  if (encoding === 'utf-8') return Buffer.from(text, 'utf8')
  if (encoding === 'utf-16le') return Buffer.from(text, 'utf16le')
  const le = Buffer.from(text, 'utf16le')
  return swap16(le)
}

function bomFor(encoding: TextEncoding): Buffer {
  if (encoding === 'utf-8') return Buffer.from(UTF8_BOM)
  if (encoding === 'utf-16le') return Buffer.from(UTF16LE_BOM)
  return Buffer.from(UTF16BE_BOM)
}

export const NEW_FILE_ENCODING: EncodeOptions = {
  encoding: 'utf-8',
  hasBom: true,
  lineEnding: 'lf',
}
