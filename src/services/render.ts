import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'

import type { ServerConfig } from '../config.ts'
import { AppError, localizeWarnings } from '../core/errors.ts'
import type { RawWarning } from '../core/errors.ts'
import type { Warning } from '../core/errors.ts'
import { isFiniteNumber, isInteger, isPlainObject } from '../core/json.ts'
import type { RootSandbox } from '../core/paths.ts'
import { buildSrtAss } from '../core/srt/render.ts'
import type { Locale } from '../i18n/locales.ts'
import { t } from '../i18n/messages.ts'
import type { ArtifactStore, ArtifactTicket } from '../render/artifacts.ts'
import type { RenderBrowser } from '../render/browser.ts'
import { RenderBrowser as Browser } from '../render/browser.ts'
import { detectChrome, validateBrowserPath } from '../render/browser.ts'
import type { RenderHarnessServer } from '../render/harness.ts'
import { decodeUuencode } from '../render/uuencode.ts'
import { sha256Revision } from './subtitles.ts'
import type { LoadedSubtitle, SubtitleService } from './subtitles.ts'

export type RenderFit = 'contain' | 'cover' | 'stretch'
export type RenderCapture = 'full' | 'background' | 'subtitles'
export type BackgroundSource =
  | { type: 'none' }
  | { type: 'color'; color: string }
  | { type: 'image'; path: string; fit?: RenderFit }
  | { type: 'video'; path: string; fit?: RenderFit }

export interface RenderImageArtifact {
  id: string
  url: string
  expiresAt: string
  sizeBytes: number
  width: number
  height: number
}

export interface RenderPreviewResult {
  path: string
  sourceRevision: string
  timestampMs: number
  mode: RenderCapture
  width: number
  height: number
  format: 'png' | 'jpeg' | 'webp'
  mimeType: string
  sizeBytes: number
  activeEventIds: string[]
  background: {
    type: 'none' | 'color' | 'image' | 'video'
    path?: string
    revision?: string
    seekMs?: number
    fit?: RenderFit
  }
  image: {
    mode: 'inline' | 'inline+artifact' | 'artifact'
    inlineWidth?: number
    inlineHeight?: number
    downscaled?: boolean
    artifact?: RenderImageArtifact
  }
  warnings: Warning[]
}

export interface RenderInlineImage {
  data: string
  mimeType: string
}

export interface RenderResourceLink {
  uri: string
  name: string
  mimeType: string
  description: string
}

export interface RenderOutput {
  result: RenderPreviewResult
  inlineImage?: RenderInlineImage
  resourceLink?: RenderResourceLink
  summary: string
}

interface NormalizedRenderInput {
  path: string
  timestampMs: number
  viewport: { width: number; height: number }
  mode: RenderCapture
  background: BackgroundSource
  browserPath?: string
  format: 'png' | 'jpeg' | 'webp'
  quality: number
  delivery: 'auto' | 'inline' | 'file'
}

const COLOR_RE = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp'])
const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mkv'])
const MIME_BY_BACKGROUND_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
}
const MIME_BY_FORMAT: Record<'png' | 'jpeg' | 'webp', string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}
const IDLE_CLOSE_MS = 60_000

function invalid(field: string, reason: string): AppError {
  return new AppError('INVALID_ARGUMENT', { field, reason })
}

export function formatTimestampMs(ms: number): string {
  const safe = Math.max(0, Math.trunc(ms))
  const h = Math.floor(safe / 3_600_000)
  const m = Math.floor((safe % 3_600_000) / 60_000)
  const s = Math.floor((safe % 60_000) / 1000)
  const milli = safe % 1000
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${milli.toString().padStart(3, '0')}`
}

function normalizeFontName(name: string): string {
  return name.trim().replace(/^@/, '').toLowerCase()
}

async function hashFile(absolute: string, relative: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    const stream = createReadStream(absolute)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('error', () => reject(new AppError('READ_FAILED', { path: relative })))
    stream.on('end', () => resolve(`sha256:${hash.digest('hex')}`))
  })
}

function validateKeys(input: Record<string, unknown>, allowed: string[]): void {
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) throw invalid(key, 'unknown property')
  }
}

function parseBackground(input: unknown, mode: RenderCapture): BackgroundSource {
  if (input === undefined) return { type: 'none' }
  if (!isPlainObject(input)) throw invalid('background', 'must be an object')
  const type = input.type
  if (type === 'none') {
    validateKeys(input, ['type'])
    return { type: 'none' }
  }
  if (type === 'color') {
    validateKeys(input, ['type', 'color'])
    if (typeof input.color !== 'string' || !COLOR_RE.test(input.color)) {
      throw invalid('background.color', 'must be #RRGGBB or #RRGGBBAA')
    }
    if (mode === 'subtitles')
      throw invalid('background', 'subtitles mode does not allow a background')
    return { type: 'color', color: input.color }
  }
  if (type === 'image' || type === 'video') {
    validateKeys(input, ['type', 'path', 'fit'])
    if (typeof input.path !== 'string' || input.path.length === 0) {
      throw invalid('background.path', 'must be a non-empty string')
    }
    if (mode === 'subtitles')
      throw invalid('background', 'subtitles mode does not allow a background')
    const fit = input.fit ?? 'contain'
    if (fit !== 'contain' && fit !== 'cover' && fit !== 'stretch') {
      throw invalid('background.fit', 'must be contain, cover, or stretch')
    }
    return { type, path: input.path, fit }
  }
  throw invalid('background.type', 'must be none, color, image, or video')
}

function validateRenderInput(input: unknown, config: ServerConfig): NormalizedRenderInput {
  if (!isPlainObject(input)) throw invalid('input', 'must be an object')
  validateKeys(input, [
    'path',
    'timestampMs',
    'viewport',
    'mode',
    'background',
    'browserPath',
    'format',
    'quality',
    'delivery',
    'lang',
  ])
  if (typeof input.path !== 'string') throw invalid('path', 'must be a string')
  if (typeof input.timestampMs !== 'number' || !Number.isInteger(input.timestampMs)) {
    throw invalid('timestampMs', 'must be an integer')
  }
  if (input.timestampMs < 0) {
    throw new AppError('TIMESTAMP_OUT_OF_RANGE', { timestampMs: input.timestampMs })
  }
  if (!isPlainObject(input.viewport)) throw invalid('viewport', 'must be an object')
  validateKeys(input.viewport, ['width', 'height'])
  const width = input.viewport.width
  const height = input.viewport.height
  if (!isInteger(width) || !isInteger(height)) {
    throw invalid('viewport', 'width and height must be integers')
  }
  if (width < 64 || height < 64) {
    throw invalid('viewport', 'width and height must be at least 64')
  }
  if (width > config.renderMaxWidth || height > config.renderMaxHeight) {
    throw invalid(
      'viewport',
      `viewport exceeds maximum ${config.renderMaxWidth}x${config.renderMaxHeight}`,
    )
  }
  const modeInput = input.mode ?? 'full'
  if (modeInput !== 'full' && modeInput !== 'background' && modeInput !== 'subtitles') {
    throw invalid('mode', 'must be full, background, or subtitles')
  }
  const mode = modeInput as RenderCapture
  const background = parseBackground(input.background, mode)
  let browserPath: string | undefined
  if (input.browserPath !== undefined) {
    if (typeof input.browserPath !== 'string') throw invalid('browserPath', 'must be a string')
    browserPath = input.browserPath
  }
  const formatInput = input.format ?? 'png'
  if (formatInput !== 'png' && formatInput !== 'jpeg' && formatInput !== 'webp') {
    throw invalid('format', 'must be png, jpeg, or webp')
  }
  const format = formatInput as 'png' | 'jpeg' | 'webp'
  if (mode === 'subtitles' && format === 'jpeg') {
    throw invalid('format', 'subtitles mode only supports png and webp')
  }
  let quality = 90
  if (input.quality !== undefined) {
    if (!isFiniteNumber(input.quality) || input.quality < 1 || input.quality > 100) {
      throw invalid('quality', 'must be between 1 and 100')
    }
    quality = input.quality
  }
  const deliveryInput = input.delivery ?? 'auto'
  if (deliveryInput !== 'auto' && deliveryInput !== 'inline' && deliveryInput !== 'file') {
    throw invalid('delivery', 'must be auto, inline, or file')
  }
  const delivery = deliveryInput as 'auto' | 'inline' | 'file'
  return {
    path: input.path,
    timestampMs: input.timestampMs,
    viewport: { width, height },
    mode,
    background,
    browserPath,
    format,
    quality,
    delivery,
  }
}

interface PageRenderResult {
  ok?: boolean
  width?: number
  height?: number
  mimeType?: string
  sizeBytes?: number
  originalBase64?: string
  inline?: {
    base64?: string
    width?: number
    height?: number
    sizeBytes?: number
    downscaled?: boolean
  }
  error?: { code?: string; details?: { durationMs?: number } }
}

export class RenderService {
  private browser: RenderBrowser | null = null
  private cachedBrowserPath: string | undefined
  private idleTimer: NodeJS.Timeout | null = null
  private readonly config: ServerConfig
  private readonly sandbox: RootSandbox
  private readonly subtitles: SubtitleService
  private readonly artifacts: ArtifactStore
  private readonly harness: RenderHarnessServer

  constructor(
    config: ServerConfig,
    sandbox: RootSandbox,
    subtitles: SubtitleService,
    artifacts: ArtifactStore,
    harness: RenderHarnessServer,
  ) {
    this.config = config
    this.sandbox = sandbox
    this.subtitles = subtitles
    this.artifacts = artifacts
    this.harness = harness
  }

  private clearIdleTimer(): void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer)
      this.idleTimer = null
    }
  }

  private scheduleIdleClose(): void {
    this.clearIdleTimer()
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null
      void this.killBrowser()
    }, IDLE_CLOSE_MS)
    this.idleTimer.unref?.()
  }

  private async killBrowser(): Promise<void> {
    const browser = this.browser
    this.browser = null
    if (browser) await browser.close()
  }

  async close(): Promise<void> {
    this.clearIdleTimer()
    await this.killBrowser()
    await this.harness.close()
  }

  private defaultOrigin(origin: string | undefined): string {
    if (origin && /^https?:\/\/[^\s]+$/i.test(origin)) return origin.replace(/\/+$/, '')
    return `http://127.0.0.1:${this.config.port}`
  }

  async renderPreview(
    input: unknown,
    locale: Locale,
    context: { origin?: string } = {},
  ): Promise<RenderOutput> {
    if (!this.config.renderEnabled) {
      throw new AppError('RENDER_DISABLED', {})
    }
    const normalized = validateRenderInput(input, this.config)
    const startedAt = Date.now()
    return await new Promise<RenderOutput>((resolve, reject) => {
      let settled = false
      const timer = setTimeout(
        () => {
          if (settled) return
          settled = true
          void this.killBrowser()
          reject(new AppError('RENDER_TIMEOUT', { phase: 'render' }))
        },
        Math.max(1, this.config.renderTimeoutMs),
      )
      this.executeRender(normalized, locale, context, startedAt).then(
        (output) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          resolve(output)
        },
        (error: unknown) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          reject(error instanceof Error ? error : new AppError('RENDER_FAILED', {}))
        },
      )
    })
  }

  private async executeRender(
    normalized: NormalizedRenderInput,
    locale: Locale,
    context: { origin?: string },
    startedAt: number,
  ): Promise<RenderOutput> {
    const remaining = (): number => this.config.renderTimeoutMs - (Date.now() - startedAt)
    const assertRemaining = (): number => {
      const left = remaining()
      if (left <= 0) throw new AppError('RENDER_TIMEOUT', { phase: 'render' })
      return left
    }

    const target = await this.sandbox.resolveExistingFile(normalized.path, {
      requireSubtitle: true,
    })
    const rawWarnings: RawWarning[] = []
    let loaded: LoadedSubtitle | null = null
    let sourceRevision: string
    let activeEventIds: string[] = []
    let fontsPayload: Array<{ data: string }> = []
    let subContent: string | undefined
    const pathForMessages = target.relative

    if (normalized.mode === 'background') {
      if (target.stat.size > this.config.maxFileSize) {
        throw new AppError('FILE_TOO_LARGE', {
          sizeBytes: target.stat.size,
          limit: this.config.maxFileSize,
        })
      }
      let bytes: Buffer
      try {
        bytes = await fs.readFile(target.real)
      } catch {
        throw new AppError('READ_FAILED', { path: target.relative })
      }
      sourceRevision = sha256Revision(bytes)
    } else {
      loaded = await this.subtitles.loadSubtitle(target, locale)
      sourceRevision = loaded.revision
      const document = loaded.document
      const isSrt = document.source.format === 'srt'
      subContent = isSrt ? buildSrtAss(document, normalized.viewport) : loaded.text
      const active = document.events.filter(
        (event) =>
          event.type === 'dialogue' &&
          event.startMs <= normalized.timestampMs &&
          normalized.timestampMs < event.endMs,
      )
      activeEventIds = active.map((event) => event.id)
      if (active.length === 0) rawWarnings.push({ code: 'NO_ACTIVE_EVENTS' })
      if (!isSrt) {
        const availableFonts = new Set<string>(['liberation sans'])
        for (const attachment of document.attachments) {
          if (attachment.type === 'fonts') {
            const attached = normalizeFontName(attachment.name).replace(
              /\.(?:ttf|otf|ttc|woff2?)$/i,
              '',
            )
            if (attached) availableFonts.add(attached)
          }
        }
        const styleMap = new Map(document.styles.map((style) => [style.name, style]))
        const missingFonts = new Set<string>()
        for (const event of active) {
          const style = styleMap.get(event.style)
          if (!style) continue
          const fontName = normalizeFontName(style.fontName)
          if (!availableFonts.has(fontName) && !missingFonts.has(fontName)) {
            missingFonts.add(fontName)
            rawWarnings.push({ code: 'FONT_FALLBACK', params: { font: style.fontName } })
          }
        }
        for (const attachment of document.attachments) {
          if (attachment.type !== 'fonts') continue
          const decoded = decodeUuencode(attachment.data)
          if (decoded && decoded.length > 0) {
            fontsPayload.push({ data: Buffer.from(decoded).toString('base64') })
          }
        }
      }
    }

    let backgroundResult: RenderPreviewResult['background'] = { type: 'none' }
    let backgroundPayload: { type: string; color?: string; fit?: string; url?: string } = {
      type: 'none',
    }
    let backgroundMedia: { absolute: string; ext: string } | null = null
    let mediaToken: string | null = null
    let harnessBase: string | null = null

    try {
      if (normalized.mode !== 'subtitles') {
        if (normalized.background.type === 'color') {
          backgroundResult = { type: 'color' }
          backgroundPayload = { type: 'color', color: normalized.background.color }
        } else if (
          normalized.background.type === 'image' ||
          normalized.background.type === 'video'
        ) {
          const bgTarget = await this.sandbox.resolveExistingFile(normalized.background.path, {
            requireSubtitle: false,
          })
          const ext = path.extname(bgTarget.relative).toLowerCase()
          const allowed =
            normalized.background.type === 'image' ? IMAGE_EXTENSIONS : VIDEO_EXTENSIONS
          if (!allowed.has(ext)) {
            throw new AppError('UNSUPPORTED_BACKGROUND_FORMAT', {
              path: bgTarget.relative,
              extension: ext,
            })
          }
          const revision = await hashFile(bgTarget.real, bgTarget.relative)
          backgroundResult = {
            type: normalized.background.type,
            path: bgTarget.relative,
            revision,
            fit: normalized.background.fit ?? 'contain',
          }
          if (normalized.background.type === 'video')
            backgroundResult.seekMs = normalized.timestampMs
          backgroundPayload = {
            type: normalized.background.type,
            fit: normalized.background.fit ?? 'contain',
          }
          backgroundMedia = { absolute: bgTarget.real, ext }
        }
      }

      // Resolve the browser only after local validation succeeded.
      let browserPath: string
      if (normalized.browserPath !== undefined) {
        browserPath = await validateBrowserPath(normalized.browserPath)
      } else {
        if (!this.cachedBrowserPath) {
          const detected = await detectChrome()
          if (!detected) throw new AppError('RENDERER_UNAVAILABLE', { reason: 'not_found' })
          this.cachedBrowserPath = detected
        }
        browserPath = this.cachedBrowserPath
      }

      harnessBase = await this.harness.ensureStarted()
      if (backgroundMedia) {
        const mimeType = MIME_BY_BACKGROUND_EXT[backgroundMedia.ext] ?? 'application/octet-stream'
        const token = this.harness.registerMedia(backgroundMedia.absolute, mimeType)
        mediaToken = token
        backgroundPayload.url = `${harnessBase}/media/${token}`
      }

      if (!this.browser || !this.browser.isAlive()) {
        await this.killBrowser()
        const browser = new Browser()
        this.browser = browser
        try {
          await browser.launch(browserPath, `${harnessBase}/harness.html`, assertRemaining())
        } catch (error) {
          this.browser = null
          await browser.close().catch(() => undefined)
          throw error
        }
      }

      const payload = {
        viewport: normalized.viewport,
        timestampMs: normalized.timestampMs,
        mode: normalized.mode,
        format: normalized.format,
        quality: normalized.quality,
        delivery: normalized.delivery,
        inlineMaxBytes: this.config.renderInlineMaxBytes,
        subContent,
        fonts: fontsPayload,
        background: backgroundPayload,
      }
      let pageResult: PageRenderResult
      try {
        const timeout = assertRemaining()
        pageResult = await this.browser.evaluateJson<PageRenderResult>(
          `window.__renderRequest(${JSON.stringify(payload)})`,
          timeout,
        )
      } catch (error) {
        if (error instanceof AppError && error.code === 'RENDER_TIMEOUT') {
          await this.killBrowser()
          throw error
        }
        await this.killBrowser()
        throw new AppError('RENDER_FAILED', {})
      }
      if (!pageResult || pageResult.ok !== true) {
        const code = pageResult?.error?.code
        if (code === 'BACKGROUND_DECODE_FAILED') throw new AppError('BACKGROUND_DECODE_FAILED', {})
        if (code === 'TIMESTAMP_OUT_OF_RANGE') {
          const durationMs = pageResult?.error?.details?.durationMs
          throw new AppError('TIMESTAMP_OUT_OF_RANGE', {
            durationMs: typeof durationMs === 'number' ? durationMs : 0,
          })
        }
        throw new AppError('RENDER_FAILED', {})
      }
      if (
        pageResult.width !== normalized.viewport.width ||
        pageResult.height !== normalized.viewport.height
      ) {
        throw new AppError('RENDER_FAILED', {})
      }

      const mimeType = MIME_BY_FORMAT[normalized.format]
      const originalBytes = pageResult.originalBase64
        ? Buffer.from(pageResult.originalBase64, 'base64')
        : undefined
      const sizeBytes =
        typeof pageResult.sizeBytes === 'number'
          ? pageResult.sizeBytes
          : (originalBytes?.length ?? 0)
      const origin = this.defaultOrigin(context.origin)

      let inlineImage: RenderInlineImage | undefined
      let resourceLink: RenderResourceLink | undefined
      const imageMeta: RenderPreviewResult['image'] = { mode: 'inline' }
      let downscaled = false
      let inlineWidth: number | undefined
      let inlineHeight: number | undefined

      const registerArtifact = async (): Promise<ArtifactTicket> => {
        if (!originalBytes) throw new AppError('RENDER_FAILED', {})
        return this.artifacts.store(
          originalBytes,
          mimeType,
          normalized.viewport.width,
          normalized.viewport.height,
          this.config.renderArtifactTtlMinutes,
        )
      }
      const buildResourceLink = (ticket: ArtifactTicket): RenderResourceLink => {
        const base = path.basename(pathForMessages).replace(/\.(?:ass|srt)$/i, '')
        const extension = normalized.format === 'jpeg' ? 'jpg' : normalized.format
        return {
          uri: `${origin}${ticket.urlPath}`,
          name: `${base}-${normalized.timestampMs}.${extension}`,
          mimeType,
          description: t(locale, 'render.artifact.description', {
            width: normalized.viewport.width,
            height: normalized.viewport.height,
            expiresAt: ticket.expiresAtIso,
          }),
        }
      }
      const artifactMeta = (ticket: ArtifactTicket, bytes: Buffer): RenderImageArtifact => ({
        id: ticket.id,
        url: `${origin}${ticket.urlPath}`,
        expiresAt: ticket.expiresAtIso,
        sizeBytes: bytes.length,
        width: normalized.viewport.width,
        height: normalized.viewport.height,
      })

      if (normalized.delivery === 'file') {
        const ticket = await registerArtifact()
        const bytes = originalBytes!
        imageMeta.mode = 'artifact'
        imageMeta.artifact = artifactMeta(ticket, bytes)
        resourceLink = buildResourceLink(ticket)
      } else if (normalized.delivery === 'inline') {
        const inline = pageResult.inline
        if (!inline || typeof inline.base64 !== 'string') throw new AppError('RENDER_FAILED', {})
        imageMeta.mode = 'inline'
        if (inline.downscaled) {
          downscaled = true
          inlineWidth = inline.width ?? 0
          inlineHeight = inline.height ?? 0
          imageMeta.inlineWidth = inlineWidth
          imageMeta.inlineHeight = inlineHeight
          imageMeta.downscaled = true
        }
        inlineImage = { data: inline.base64, mimeType }
      } else {
        // auto
        const inline = pageResult.inline
        if (!inline || typeof inline.base64 !== 'string') throw new AppError('RENDER_FAILED', {})
        if (inline.downscaled) {
          const ticket = await registerArtifact()
          const bytes = originalBytes!
          imageMeta.mode = 'inline+artifact'
          downscaled = true
          inlineWidth = inline.width ?? 0
          inlineHeight = inline.height ?? 0
          imageMeta.inlineWidth = inlineWidth
          imageMeta.inlineHeight = inlineHeight
          imageMeta.downscaled = true
          imageMeta.artifact = artifactMeta(ticket, bytes)
          resourceLink = buildResourceLink(ticket)
        } else {
          imageMeta.mode = 'inline'
        }
        inlineImage = { data: inline.base64, mimeType }
      }

      if (downscaled)
        rawWarnings.push({
          code: 'INLINE_DOWNSCALED',
          params: { width: inlineWidth ?? 0, height: inlineHeight ?? 0 },
        })
      const warnings = localizeWarnings(rawWarnings, locale)

      const result: RenderPreviewResult = {
        path: pathForMessages,
        sourceRevision,
        timestampMs: normalized.timestampMs,
        mode: normalized.mode,
        width: normalized.viewport.width,
        height: normalized.viewport.height,
        format: normalized.format,
        mimeType,
        sizeBytes,
        activeEventIds,
        background: backgroundResult,
        image: imageMeta,
        warnings,
      }
      let summary = t(locale, 'summary.render', {
        path: pathForMessages,
        time: formatTimestampMs(normalized.timestampMs),
        width: normalized.viewport.width,
        height: normalized.viewport.height,
        active: activeEventIds.length,
      })
      if (resourceLink) {
        summary += ` ${t(locale, 'summary.render.artifact', {
          url: resourceLink.uri,
          expiresAt: imageMeta.artifact?.expiresAt ?? '',
        })}`
      }
      if (downscaled) {
        summary += ` ${t(locale, 'summary.render.downscaled', {
          width: inlineWidth ?? 0,
          height: inlineHeight ?? 0,
        })}`
      }
      this.scheduleIdleClose()
      return { result, inlineImage, resourceLink, summary }
    } finally {
      if (mediaToken) this.harness.unregisterMedia(mediaToken)
      if (this.browser && this.browser.isAlive()) this.scheduleIdleClose()
    }
  }
}
