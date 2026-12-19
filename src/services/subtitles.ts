import { createHash, randomBytes } from 'node:crypto'
import type { Stats } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'

import type { ServerConfig } from '../config.ts'
import { parseAssText } from '../core/ass/parse.ts'
import { applyDraftToParsed, buildCreatePlan, checkEventStyleUsage } from '../core/ass/serialize.ts'
import type {
  ParsedAssFile,
  SubtitleDocument,
  WriteDiffSummary,
  WritePlan,
} from '../core/ass/types.ts'
import { validateDraft } from '../core/ass/validate.ts'
import type { NormalizedDraft } from '../core/ass/validate.ts'
import { detectAndDecode, encodeText, joinLines, NEW_FILE_ENCODING } from '../core/encoding.ts'
import { AppError, localizeWarnings } from '../core/errors.ts'
import type { RawWarning, Warning } from '../core/errors.ts'
import { hasOwn, isInteger, isPlainObject } from '../core/json.ts'
import type { RootSandbox } from '../core/paths.ts'
import { requireSubtitleFormat } from '../core/paths.ts'
import type { ExistingTarget, SubtitleFileInfo } from '../core/paths.ts'
import { MAX_SCAN_EVENTS, MAX_SCAN_FILES, validateQueryInput } from '../core/query/ast.ts'
import type { QueryField } from '../core/query/ast.ts'
import { buildRow, evaluateQuery } from '../core/query/engine.ts'
import type { QueryRow, RowValue } from '../core/query/engine.ts'
import { parseSrtText } from '../core/srt/parse.ts'
import { applySrtDraft, buildSrtCreatePlan } from '../core/srt/serialize.ts'
import type { ParsedSrtFile } from '../core/srt/types.ts'
import { validateSrtDraft } from '../core/srt/validate.ts'
import type { Locale } from '../i18n/locales.ts'

export interface SubtitleFileInfoResult {
  files: SubtitleFileInfo[]
  truncated: boolean
}

export interface ReadSubtitleResult {
  document: SubtitleDocument
}

export interface QueryEventsResult {
  rows: Array<Partial<Record<QueryField, RowValue>> & { path: string }>
  returned: number
  total?: number
  filesScanned: number
  truncated: boolean
  nextOffset?: number
}

export interface WriteSubtitleResult {
  path: string
  revision: string
  created: boolean
  noop: boolean
  diff: WriteDiffSummary
  warnings: Warning[]
}

export interface LoadedSubtitle {
  target: ExistingTarget
  buffer: Buffer
  revision: string
  text: string
  parsed: ParsedAssFile | ParsedSrtFile
  document: SubtitleDocument
  rawWarnings: RawWarning[]
}

export function sha256Revision(buffer: Buffer): string {
  return `sha256:${createHash('sha256').update(buffer).digest('hex')}`
}

function validateKeys(input: Record<string, unknown>, allowed: string[]): void {
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) {
      throw new AppError('INVALID_ARGUMENT', { field: key, reason: 'unknown property' })
    }
  }
}

export class SubtitleService {
  private readonly locks = new Map<string, Promise<void>>()
  readonly config: ServerConfig
  readonly sandbox: RootSandbox

  constructor(config: ServerConfig, sandbox: RootSandbox) {
    this.config = config
    this.sandbox = sandbox
  }

  private async withLock<T>(key: string, task: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(key) ?? Promise.resolve()
    let release!: () => void
    const current = new Promise<void>((resolve) => {
      release = resolve
    })
    const chained = previous.then(
      () => current,
      () => current,
    )
    this.locks.set(key, chained)
    await previous.catch(() => undefined)
    try {
      return await task()
    } finally {
      release()
      if (this.locks.get(key) === chained) this.locks.delete(key)
    }
  }

  async loadSubtitle(target: ExistingTarget, locale: Locale): Promise<LoadedSubtitle> {
    if (target.stat.size > this.config.maxFileSize) {
      throw new AppError('FILE_TOO_LARGE', {
        sizeBytes: target.stat.size,
        limit: this.config.maxFileSize,
      })
    }
    let buffer: Buffer
    try {
      buffer = await fs.readFile(target.real)
    } catch {
      throw new AppError('READ_FAILED', { path: target.relative })
    }
    const revision = sha256Revision(buffer)
    const decoded = detectAndDecode(buffer)
    const format = requireSubtitleFormat(target.relative)
    const meta = {
      path: target.relative,
      revision,
      sizeBytes: buffer.length,
      modifiedAt: target.stat.mtime.toISOString(),
    }
    const result =
      format === 'srt'
        ? parseSrtText(decoded.text, decoded, meta)
        : parseAssText(decoded.text, decoded, meta)
    if (result.document.events.length > this.config.maxEvents) {
      throw new AppError('TOO_MANY_EVENTS', {
        count: result.document.events.length,
        limit: this.config.maxEvents,
      })
    }
    const document: SubtitleDocument = {
      ...result.document,
      warnings: localizeWarnings(result.rawWarnings, locale),
    }
    return {
      target,
      buffer,
      revision,
      text: decoded.text,
      parsed: result.parsed,
      document,
      rawWarnings: result.rawWarnings,
    }
  }

  async listSubtitles(input: unknown): Promise<SubtitleFileInfoResult> {
    if (!isPlainObject(input))
      throw new AppError('INVALID_ARGUMENT', { field: 'input', reason: 'must be an object' })
    validateKeys(input, ['directory', 'recursive', 'limit', 'lang'])
    const directory = input.directory ?? '.'
    if (typeof directory !== 'string')
      throw new AppError('INVALID_ARGUMENT', { field: 'directory', reason: 'must be a string' })
    if (hasOwn(input, 'recursive') && typeof input.recursive !== 'boolean') {
      throw new AppError('INVALID_ARGUMENT', { field: 'recursive', reason: 'must be a boolean' })
    }
    const recursive = (input.recursive as boolean | undefined) ?? true
    let limit = 200
    if (input.limit !== undefined) {
      if (!isInteger(input.limit) || input.limit < 1 || input.limit > 1000) {
        throw new AppError('INVALID_ARGUMENT', {
          field: 'limit',
          reason: 'must be an integer between 1 and 1000',
        })
      }
      limit = input.limit
    }
    const listed = await this.sandbox.listSubtitleFiles(directory, recursive)
    return {
      files: listed.files.slice(0, limit),
      truncated: listed.files.length > limit,
    }
  }

  async readSubtitle(input: unknown, locale: Locale): Promise<ReadSubtitleResult> {
    if (!isPlainObject(input))
      throw new AppError('INVALID_ARGUMENT', { field: 'input', reason: 'must be an object' })
    validateKeys(input, ['path', 'lang'])
    if (typeof input.path !== 'string')
      throw new AppError('INVALID_ARGUMENT', { field: 'path', reason: 'must be a string' })
    const target = await this.sandbox.resolveExistingFile(input.path, { requireSubtitle: true })
    const loaded = await this.loadSubtitle(target, locale)
    return { document: loaded.document }
  }

  async queryEvents(input: unknown, locale: Locale): Promise<QueryEventsResult> {
    const query = validateQueryInput(input)
    let files: Array<{ path: string; target?: ExistingTarget }> = []
    let truncatedByFiles = false
    if (query.path !== undefined) {
      const target = await this.sandbox.resolveExistingFile(query.path, {
        requireSubtitle: true,
      })
      files = [{ path: target.relative, target }]
    } else {
      const directory = query.directory ?? '.'
      const listed = await this.sandbox.listSubtitleFiles(directory, query.recursive)
      truncatedByFiles = listed.files.length > MAX_SCAN_FILES
      files = listed.files.slice(0, MAX_SCAN_FILES).map((file) => ({ path: file.path }))
    }

    let filesScanned = 0
    let eventsScanned = 0
    let truncated = truncatedByFiles
    const allRows: QueryRow[] = []

    for (const file of files) {
      if (eventsScanned >= MAX_SCAN_EVENTS) {
        truncated = true
        break
      }
      let target = file.target
      if (!target) {
        try {
          target = await this.sandbox.resolveExistingFile(file.path, {
            requireSubtitle: true,
          })
        } catch {
          continue
        }
      }
      const loaded = await this.loadSubtitle(target, locale)
      filesScanned += 1
      const format = loaded.document.source.format
      const events = loaded.document.events
      const remaining = MAX_SCAN_EVENTS - eventsScanned
      if (events.length > remaining) {
        truncated = true
        for (const event of events.slice(0, remaining)) {
          allRows.push(buildRow({ path: file.path, event, format }))
        }
        eventsScanned = MAX_SCAN_EVENTS
        break
      }
      for (const event of events) {
        allRows.push(buildRow({ path: file.path, event, format }))
      }
      eventsScanned += events.length
    }

    const evaluated = evaluateQuery(allRows, query)
    const result: QueryEventsResult = {
      rows: evaluated.rows,
      returned: evaluated.returned,
      filesScanned,
      truncated,
    }
    if (evaluated.total !== undefined) result.total = evaluated.total
    if (evaluated.nextOffset !== undefined) result.nextOffset = evaluated.nextOffset
    return result
  }

  async writeSubtitle(input: unknown, locale: Locale): Promise<WriteSubtitleResult> {
    if (!isPlainObject(input))
      throw new AppError('INVALID_ARGUMENT', { field: 'input', reason: 'must be an object' })
    validateKeys(input, ['path', 'document', 'expectedRevision', 'create', 'lang'])
    if (typeof input.path !== 'string')
      throw new AppError('INVALID_ARGUMENT', { field: 'path', reason: 'must be a string' })
    if (input.expectedRevision !== undefined && typeof input.expectedRevision !== 'string') {
      throw new AppError('INVALID_ARGUMENT', {
        field: 'expectedRevision',
        reason: 'must be a string',
      })
    }
    if (input.create !== undefined && typeof input.create !== 'boolean') {
      throw new AppError('INVALID_ARGUMENT', { field: 'create', reason: 'must be a boolean' })
    }
    const create = (input.create as boolean | undefined) ?? false
    if (this.config.readOnly) {
      throw new AppError('READ_ONLY', {})
    }
    const target = await this.sandbox.resolveFileTarget(input.path)
    const format = requireSubtitleFormat(target.relative)
    const expectedRevision = input.expectedRevision as string | undefined

    if (create) {
      if (target.exists) {
        throw new AppError('ALREADY_EXISTS', { path: target.relative })
      }
      let plan: WritePlan
      if (format === 'srt') {
        const draft = validateSrtDraft(input.document, {
          create: true,
          maxEvents: this.config.maxEvents,
        })
        plan = buildSrtCreatePlan(draft)
      } else {
        const draft = validateDraft(input.document, {
          create: true,
          maxEvents: this.config.maxEvents,
        })
        plan = buildCreatePlan(draft)
      }
      const text = joinLines(plan.lines, NEW_FILE_ENCODING.lineEnding)
      const bytes = encodeText(text, NEW_FILE_ENCODING)
      const revision = await this.withLock(target.absolute, async () => {
        try {
          await fs.lstat(target.absolute)
          throw new AppError('ALREADY_EXISTS', { path: target.relative })
        } catch (error) {
          if (error instanceof AppError) throw error
        }
        await this.atomicWrite(target.absolute, bytes)
        return sha256Revision(bytes)
      })
      return {
        path: target.relative,
        revision,
        created: true,
        noop: false,
        diff: plan.diff,
        warnings: localizeWarnings(plan.warnings, locale),
      }
    }

    if (!target.exists) {
      throw new AppError('NOT_FOUND', { path: target.relative })
    }
    if (expectedRevision === undefined) {
      throw new AppError('INVALID_ARGUMENT', {
        field: 'expectedRevision',
        reason: 'is required when updating an existing file',
      })
    }

    return this.withLock(target.absolute, async () => {
      let currentBuffer: Buffer
      let currentStat: Stats
      try {
        currentStat = await fs.stat(target.absolute)
        currentBuffer = await fs.readFile(target.absolute)
      } catch {
        throw new AppError('NOT_FOUND', { path: target.relative })
      }
      const currentRevision = sha256Revision(currentBuffer)
      if (currentRevision !== expectedRevision) {
        throw new AppError('REVISION_CONFLICT', {
          expectedRevision,
          currentRevision,
          currentModifiedAt: currentStat.mtime.toISOString(),
        })
      }
      if (currentBuffer.length > this.config.maxFileSize) {
        throw new AppError('FILE_TOO_LARGE', {
          sizeBytes: currentBuffer.length,
          limit: this.config.maxFileSize,
        })
      }
      const decoded = detectAndDecode(currentBuffer)
      const meta = {
        path: target.relative,
        revision: currentRevision,
        sizeBytes: currentBuffer.length,
        modifiedAt: currentStat.mtime.toISOString(),
      }
      let plan: WritePlan
      let originalDecoding: {
        encoding: 'utf-8' | 'utf-16le' | 'utf-16be'
        hasBom: boolean
        lineEnding: 'lf' | 'crlf' | 'cr'
      }
      if (format === 'srt') {
        const parsedResult = parseSrtText(decoded.text, decoded, meta)
        if (parsedResult.document.events.length > this.config.maxEvents) {
          throw new AppError('TOO_MANY_EVENTS', {
            count: parsedResult.document.events.length,
            limit: this.config.maxEvents,
          })
        }
        const draft = validateSrtDraft(input.document, {
          create: false,
          maxEvents: this.config.maxEvents,
        })
        plan = applySrtDraft(parsedResult.parsed, draft)
        originalDecoding = parsedResult.parsed.decoding
      } else {
        const parsedResult = parseAssText(decoded.text, decoded, meta)
        if (parsedResult.document.events.length > this.config.maxEvents) {
          throw new AppError('TOO_MANY_EVENTS', {
            count: parsedResult.document.events.length,
            limit: this.config.maxEvents,
          })
        }
        const draft: NormalizedDraft = validateDraft(input.document, {
          create: false,
          maxEvents: this.config.maxEvents,
        })
        checkEventStyleUsage(
          parsedResult.document.styles.map((style) => style.name),
          draft,
        )
        plan = applyDraftToParsed(parsedResult.parsed, draft)
        originalDecoding = parsedResult.parsed.decoding
      }
      const warnings = localizeWarnings(plan.warnings, locale)
      if (!plan.changed) {
        return {
          path: target.relative,
          revision: currentRevision,
          created: false,
          noop: true,
          diff: plan.diff,
          warnings,
        }
      }
      const text = joinLines(plan.lines, originalDecoding.lineEnding)
      const bytes = encodeText(text, {
        encoding: originalDecoding.encoding,
        hasBom: originalDecoding.hasBom,
        lineEnding: originalDecoding.lineEnding,
      })
      if (this.config.backup) {
        try {
          await fs.writeFile(`${target.absolute}.bak`, currentBuffer)
        } catch {
          throw new AppError('WRITE_FAILED', { path: target.relative, reason: 'backup failed' })
        }
      }
      await this.atomicWrite(target.absolute, bytes, currentStat.mode)
      return {
        path: target.relative,
        revision: sha256Revision(bytes),
        created: false,
        noop: false,
        diff: plan.diff,
        warnings,
      }
    })
  }

  private async atomicWrite(absolute: string, bytes: Buffer, mode?: number): Promise<void> {
    const dir = path.dirname(absolute)
    const base = path.basename(absolute)
    const tempName = `.${base}.tmp-${randomBytes(6).toString('hex')}`
    const tempPath = path.join(dir, tempName)
    try {
      await fs.writeFile(tempPath, bytes, { flag: 'wx' })
      if (mode !== undefined) {
        try {
          await fs.chmod(tempPath, mode & 0o777)
        } catch {
          // best effort on platforms without chmod semantics
        }
      }
      await fs.rename(tempPath, absolute)
    } catch (error) {
      try {
        await fs.unlink(tempPath)
      } catch {
        // ignore cleanup errors
      }
      if (error instanceof AppError) throw error
      throw new AppError('WRITE_FAILED', { reason: 'write failed' })
    }
  }
}
