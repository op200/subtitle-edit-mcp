import { AppError } from '../errors.ts'
import { isInteger, isPlainObject } from '../json.ts'
import type { NormalizedSrtDraft, SrtDraftEvent } from './types.ts'

export interface ValidateSrtDraftOptions {
  create: boolean
  maxEvents: number
}

function invalid(field: string, reason: string): AppError {
  return new AppError('INVALID_DOCUMENT', { field, reason })
}

function normalizeEvent(raw: unknown, index: number): SrtDraftEvent {
  const where = `events[${index}]`
  if (!isPlainObject(raw)) throw invalid(where, 'must be an object')
  if (raw.type !== 'dialogue') {
    throw invalid(`${where}.type`, 'must be "dialogue" for SRT')
  }
  const startMs = raw.startMs
  const endMs = raw.endMs
  if (!isInteger(startMs)) throw invalid(`${where}.startMs`, 'must be an integer')
  if (!isInteger(endMs)) throw invalid(`${where}.endMs`, 'must be an integer')
  if (startMs < 0) throw invalid(`${where}.startMs`, 'must be non-negative')
  if (endMs < 0) throw invalid(`${where}.endMs`, 'must be non-negative')
  if (endMs < startMs) throw invalid(`${where}.endMs`, 'must not be earlier than startMs')
  const text = raw.text
  if (typeof text !== 'string') throw invalid(`${where}.text`, 'must be a string')
  if (text.length === 0) throw invalid(`${where}.text`, 'must not be empty')
  if (text.includes('\r')) throw invalid(`${where}.text`, 'must not contain CR')
  if (text.startsWith('\n') || text.endsWith('\n') || text.includes('\n\n')) {
    throw invalid(`${where}.text`, 'must not contain empty lines')
  }
  return { startMs, endMs, text }
}

export function validateSrtDraft(
  input: unknown,
  options: ValidateSrtDraftOptions,
): NormalizedSrtDraft {
  if (!isPlainObject(input)) throw invalid('document', 'must be an object')
  if (input.schemaVersion !== 1) throw invalid('schemaVersion', 'must be 1')
  if (!Array.isArray(input.scriptInfo)) throw invalid('scriptInfo', 'must be an array')
  if (!Array.isArray(input.styles)) throw invalid('styles', 'must be an array')
  if (!Array.isArray(input.events)) throw invalid('events', 'must be an array')
  if (input.events.length > options.maxEvents) {
    throw new AppError('TOO_MANY_EVENTS', { count: input.events.length, limit: options.maxEvents })
  }
  return { events: input.events.map((item, index) => normalizeEvent(item, index)) }
}
