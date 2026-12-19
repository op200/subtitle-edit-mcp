import type { Stats } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'

import type { SubtitleFormat } from './ass/types.ts'
import { AppError } from './errors.ts'
import { toPosixPath } from './json.ts'

const WINDOWS_DEVICE_RE = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i
const WINDOWS_DRIVE_RE = /^[A-Za-z]:[\\/]/

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}

export interface ResolvedTarget {
  /** Absolute filesystem path built from the root and the requested relative segments */
  absolute: string
  /** POSIX-style path relative to the root, or "." for the root itself */
  relative: string
}

export interface ExistingTarget extends ResolvedTarget {
  real: string
  stat: Stats
}

export interface FileTarget extends ResolvedTarget {
  exists: boolean
  real?: string
  stat?: Stats
}

export interface SubtitleFileInfo {
  path: string
  format: SubtitleFormat
  sizeBytes: number
  modifiedAt: string
}

export interface ListFilesResult {
  files: SubtitleFileInfo[]
  truncated: boolean
}

function isInside(root: string, target: string): boolean {
  const rel = path.relative(root, target)
  if (rel === '') return true
  if (rel === '..' || rel.startsWith(`..${path.sep}`)) return false
  if (path.isAbsolute(rel)) return false
  return true
}

function checkSyntax(input: unknown): string {
  if (typeof input !== 'string') {
    throw new AppError('INVALID_ARGUMENT', { field: 'path', reason: 'must be a string' })
  }
  if (input.length === 0) {
    throw new AppError('PATH_INVALID', { reason: 'empty path' })
  }
  if (hasControlChar(input)) {
    throw new AppError('PATH_INVALID', { reason: 'control characters are not allowed' })
  }
  if (
    input.startsWith('\\\\') ||
    input.startsWith('//') ||
    input.startsWith('\\\\?\\') ||
    input.startsWith('//?/')
  ) {
    throw new AppError('PATH_INVALID', { reason: 'UNC and device paths are not allowed' })
  }
  const normalized = input.replaceAll('\\', '/')
  if (normalized.startsWith('//')) {
    throw new AppError('PATH_INVALID', { reason: 'UNC paths are not allowed' })
  }
  const isDriveAbsolute = WINDOWS_DRIVE_RE.test(normalized)
  const rest = isDriveAbsolute ? normalized.slice(2) : normalized
  const segments = rest.split('/')
  const meaningful: string[] = []
  for (const segment of segments) {
    if (segment === '' || segment === '.') continue
    if (segment === '..') {
      throw new AppError('PATH_INVALID', { reason: 'parent directory segments are not allowed' })
    }
    if (segment.includes(':')) {
      throw new AppError('PATH_INVALID', { reason: 'colon is not allowed in path segments' })
    }
    const trimmed = segment.replace(/[. ]+$/g, '')
    if (WINDOWS_DEVICE_RE.test(trimmed) || WINDOWS_DEVICE_RE.test(segment)) {
      throw new AppError('PATH_INVALID', { reason: 'Windows device names are not allowed' })
    }
    meaningful.push(segment)
  }
  return normalized
}

export function detectSubtitleFormat(filePath: string): SubtitleFormat | null {
  const lower = filePath.toLowerCase()
  if (lower.endsWith('.ass')) return 'ass'
  if (lower.endsWith('.srt')) return 'srt'
  return null
}

export function requireSubtitleFormat(filePath: string): SubtitleFormat {
  const format = detectSubtitleFormat(filePath)
  if (!format) {
    throw new AppError('UNSUPPORTED_FORMAT', { extension: path.extname(filePath) })
  }
  return format
}

function checkExtension(relative: string, required: boolean): void {
  if (!required) return
  requireSubtitleFormat(relative)
}

export class RootSandbox {
  readonly rootReal: string
  private readonly rootAbs: string

  private constructor(rootReal: string, rootAbs: string) {
    this.rootReal = rootReal
    this.rootAbs = rootAbs
  }

  static async create(rootInput: string): Promise<RootSandbox> {
    if (!rootInput || hasControlChar(rootInput)) {
      throw new AppError('PATH_INVALID', { reason: 'invalid root path' })
    }
    const absolute = path.resolve(rootInput)
    let real: string
    try {
      real = await fs.realpath(absolute)
    } catch {
      throw new AppError('NOT_FOUND', { path: rootInput })
    }
    const stat = await fs.stat(real)
    if (!stat.isDirectory()) {
      throw new AppError('NOT_A_DIRECTORY', { path: rootInput })
    }
    return new RootSandbox(real, absolute)
  }

  resolveSyntax(input: unknown): ResolvedTarget {
    const normalized = checkSyntax(input)
    const isAbsolute = normalized.startsWith('/') || WINDOWS_DRIVE_RE.test(normalized)
    let absolute: string
    if (isAbsolute) {
      const candidate = path.resolve(normalized)
      if (isInside(this.rootReal, candidate)) {
        absolute = candidate
      } else if (isInside(this.rootAbs, candidate)) {
        const relCandidate = path.relative(this.rootAbs, candidate)
        absolute = relCandidate ? path.resolve(this.rootReal, relCandidate) : this.rootReal
      } else {
        throw new AppError('PATH_OUTSIDE_ROOT', { path: input as string })
      }
    } else {
      absolute = path.resolve(this.rootReal, normalized)
    }
    if (!isInside(this.rootReal, absolute)) {
      throw new AppError('PATH_OUTSIDE_ROOT', { path: input as string })
    }
    const relRaw = toPosixPath(path.relative(this.rootReal, absolute))
    const relative = relRaw === '' ? '.' : relRaw
    return { absolute, relative }
  }

  private async realpathOrNull(target: string): Promise<string | null> {
    try {
      return await fs.realpath(target)
    } catch {
      return null
    }
  }

  private async assertRealInside(real: string, inputPath: string): Promise<void> {
    if (!isInside(this.rootReal, real)) {
      throw new AppError('PATH_OUTSIDE_ROOT', { path: inputPath })
    }
  }

  async resolveExistingFile(
    input: unknown,
    options: { requireSubtitle?: boolean } = {},
  ): Promise<ExistingTarget> {
    const target = this.resolveSyntax(input)
    checkExtension(target.relative, options.requireSubtitle ?? false)
    let real: string | null
    try {
      real = await fs.realpath(target.absolute)
    } catch {
      throw new AppError('NOT_FOUND', { path: target.relative })
    }
    if (!real) throw new AppError('NOT_FOUND', { path: target.relative })
    await this.assertRealInside(real, target.relative)
    const stat = await fs.stat(real)
    if (!stat.isFile()) {
      throw new AppError('NOT_FOUND', { path: target.relative })
    }
    return { ...target, real, stat }
  }

  async resolveExistingDirectory(input: unknown): Promise<ExistingTarget> {
    const target = this.resolveSyntax(input)
    let real: string | null
    try {
      real = await fs.realpath(target.absolute)
    } catch {
      throw new AppError('NOT_FOUND', { path: target.relative })
    }
    if (!real) throw new AppError('NOT_FOUND', { path: target.relative })
    await this.assertRealInside(real, target.relative)
    const stat = await fs.stat(real)
    if (!stat.isDirectory()) {
      throw new AppError('NOT_A_DIRECTORY', { path: target.relative })
    }
    return { ...target, real, stat }
  }

  async resolveFileTarget(input: unknown): Promise<FileTarget> {
    const target = this.resolveSyntax(input)
    if (target.relative === '.') {
      throw new AppError('PATH_INVALID', { reason: 'file path cannot be the root directory' })
    }
    checkExtension(target.relative, true)
    const parent = path.dirname(target.absolute)
    const parentReal = await this.realpathOrNull(parent)
    if (!parentReal) {
      throw new AppError('NOT_FOUND', { path: toPosixPath(path.dirname(target.relative)) })
    }
    await this.assertRealInside(parentReal, target.relative)

    let lstat: Stats | null = null
    try {
      lstat = await fs.lstat(target.absolute)
    } catch {
      lstat = null
    }
    if (lstat) {
      const real = await this.realpathOrNull(target.absolute)
      if (real) {
        await this.assertRealInside(real, target.relative)
        const stat = await fs.stat(real)
        if (!stat.isFile()) throw new AppError('NOT_FOUND', { path: target.relative })
        return { ...target, exists: true, real, stat }
      }
      return { ...target, exists: true }
    }
    const parentStat = await fs.stat(parentReal)
    if (!parentStat.isDirectory()) {
      throw new AppError('NOT_A_DIRECTORY', { path: toPosixPath(path.dirname(target.relative)) })
    }
    return { ...target, exists: false }
  }

  async listSubtitleFiles(directory: unknown, recursive: boolean): Promise<ListFilesResult> {
    const dirTarget = await this.resolveExistingDirectory(directory)
    const files: SubtitleFileInfo[] = []
    const visited = new Set<string>()

    const walk = async (dirReal: string, relativeDir: string): Promise<void> => {
      if (visited.has(dirReal)) return
      visited.add(dirReal)
      let entries: import('node:fs').Dirent[]
      try {
        entries = await fs.readdir(dirReal, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        const childPath = path.join(dirReal, entry.name)
        const childRelative = relativeDir === '.' ? entry.name : `${relativeDir}/${entry.name}`
        let real: string | null = null
        try {
          real = await fs.realpath(childPath)
        } catch {
          continue
        }
        if (!isInside(this.rootReal, real)) continue
        let stat: Stats
        try {
          stat = await fs.stat(real)
        } catch {
          continue
        }
        if (stat.isDirectory()) {
          if (recursive) await walk(real, childRelative)
          continue
        }
        if (!stat.isFile()) continue
        const format = detectSubtitleFormat(entry.name)
        if (!format) continue
        files.push({
          path: childRelative,
          format,
          sizeBytes: stat.size,
          modifiedAt: stat.mtime.toISOString(),
        })
      }
    }

    await walk(dirTarget.real, dirTarget.relative)
    files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    return { files, truncated: false }
  }
}

export function validateRelativePosix(relative: string): boolean {
  return !relative.startsWith('/') && !relative.split('/').includes('..')
}
