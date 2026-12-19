import { formatMsToAssTime } from '../ass/time.ts'
import { EVENT_FORMAT_FIELDS, STYLE_FORMAT_FIELDS } from '../ass/types.ts'
import type { SubtitleDocument } from '../ass/types.ts'

export interface RenderViewport {
  width: number
  height: number
}

function expandHexColor(value: string): string | null {
  const hex = value.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{6}$/.test(hex)) return hex.toUpperCase()
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return hex
      .split('')
      .map((ch) => ch + ch)
      .join('')
      .toUpperCase()
  }
  return null
}

function rgbToAssColor(hex: string): string {
  const rr = hex.slice(0, 2)
  const gg = hex.slice(2, 4)
  const bb = hex.slice(4, 6)
  return `{\\c&H${bb}${gg}${rr}&}`
}

function convertSrtTags(line: string): string {
  let out = line
  out = out.replace(
    /<font\b[^>]*\bcolor\s*=\s*["']?(#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3}))(?=["'\s>])[^>]*>/gi,
    (_m, color: string) => {
      const hex = expandHexColor(color)
      return hex ? rgbToAssColor(hex) : ''
    },
  )
  out = out.replace(/<\/font\s*>/gi, '{\\c&HFFFFFF&}')
  out = out.replace(/<i\s*>/gi, '{\\i1}').replace(/<\/i\s*>/gi, '{\\i0}')
  out = out.replace(/<b\s*>/gi, '{\\b1}').replace(/<\/b\s*>/gi, '{\\b0}')
  out = out.replace(/<u\s*>/gi, '{\\u1}').replace(/<\/u\s*>/gi, '{\\u0}')
  return out
}

function convertSrtText(text: string): string {
  return text
    .split('\n')
    .map((line) => convertSrtTags(line))
    .join('\\N')
}

export function buildSrtAss(document: SubtitleDocument, viewport: RenderViewport): string {
  const fontSize = Math.max(16, Math.round(viewport.height * 0.055))
  const outline = Math.max(1, Math.round(viewport.height * 0.003))
  const marginLR = Math.max(8, Math.round(viewport.width * 0.03))
  const marginV = Math.max(8, Math.round(viewport.height * 0.05))
  const styleLine = `Style: ${[
    'Default',
    'Liberation Sans',
    String(fontSize),
    '&H00FFFFFF',
    '&H000000FF',
    '&H00000000',
    '&H80000000',
    '0',
    '0',
    '0',
    '0',
    '100',
    '100',
    '0',
    '0',
    '1',
    String(outline),
    '0',
    '2',
    String(marginLR),
    String(marginLR),
    String(marginV),
    '1',
  ].join(',')}`

  const lines = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${viewport.width}`,
    `PlayResY: ${viewport.height}`,
    'ScaledBorderAndShadow: yes',
    'WrapStyle: 0',
    '',
    '[V4+ Styles]',
    `Format: ${STYLE_FORMAT_FIELDS.join(', ')}`,
    styleLine,
    '',
    '[Events]',
    `Format: ${EVENT_FORMAT_FIELDS.join(', ')}`,
  ]

  for (const event of document.events) {
    if (event.type !== 'dialogue') continue
    const start = formatMsToAssTime(event.startMs).text
    const end = formatMsToAssTime(event.endMs).text
    lines.push(`Dialogue: 0,${start},${end},Default,,0,0,0,,${convertSrtText(event.text)}`)
  }
  return lines.join('\n')
}
