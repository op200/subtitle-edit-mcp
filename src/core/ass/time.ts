import { AppError } from '../errors.ts'

/** Python-style round-half-to-even to match EasyRip Ass_time.from_str */
export function roundHalfEven(value: number): number {
  const floor = Math.floor(value)
  const diff = value - floor
  if (diff > 0.5) return floor + 1
  if (diff < 0.5) return floor
  return floor % 2 === 0 ? floor : floor + 1
}

/** Mirrors EasyRip utils.time_str_to_sec: sum(float(part) * 60**i) over reversed ':' parts */
export function parseAssTimeToMs(input: string): number {
  const raw = input.trim()
  if (!raw) throw new AppError('PARSE_ERROR', { reason: 'empty timestamp' })
  const parts = raw.split(':').reverse()
  let seconds = 0
  let factor = 1
  for (const part of parts) {
    const trimmed = part.trim()
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
      throw new AppError('PARSE_ERROR', { reason: 'invalid timestamp', value: input })
    }
    const value = Number(trimmed)
    if (!Number.isFinite(value)) {
      throw new AppError('PARSE_ERROR', { reason: 'invalid timestamp', value: input })
    }
    seconds += value * factor
    factor *= 60
  }
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new AppError('PARSE_ERROR', { reason: 'invalid timestamp', value: input })
  }
  return roundHalfEven(seconds * 1000)
}

export interface FormatTimeResult {
  text: string
  truncated: boolean
}

/** Mirrors EasyRip Ass_time.__str__: HH:MM:SS.cc with centiseconds floored */
export function formatMsToAssTime(ms: number): FormatTimeResult {
  const safe = Math.max(0, Math.trunc(ms))
  const h = Math.floor(safe / 3_600_000)
  const m = Math.floor((safe % 3_600_000) / 60_000)
  const s = Math.floor((safe % 60_000) / 1000)
  const cs = Math.floor((safe % 1000) / 10)
  const pad2 = (n: number): string => n.toString().padStart(2, '0')
  return {
    text: `${pad2(h)}:${pad2(m)}:${pad2(s)}.${pad2(cs)}`,
    truncated: safe % 10 !== 0,
  }
}
