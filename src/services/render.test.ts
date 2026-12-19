import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { DEFAULT_CONFIG } from '../config.ts'
import type { ServerConfig } from '../config.ts'
import { detectChrome } from '../render/browser.ts'
import type { AppServices } from '../server/app.ts'
import { closeAppServices, createAppServices } from '../server/app.ts'

const STYLE_FORMAT =
  'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding'
const EVENT_FORMAT =
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
const STYLE_LINE =
  'Style: Default,Liberation Sans,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2,0,2,20,20,20,1'

const SAMPLE_ASS = [
  '[Script Info]',
  'Title: Render Sample',
  'ScriptType: v4.00+',
  '',
  '[V4+ Styles]',
  STYLE_FORMAT,
  STYLE_LINE,
  '',
  '[Events]',
  EVENT_FORMAT,
  'Dialogue: 0,0:00:00.00,0:00:05.00,Default,Alice,0,0,0,,Hello Render!',
  'Dialogue: 0,0:00:05.00,0:00:08.00,Default,Bob,0,0,0,,Second Line',
].join('\n')
const SAMPLE_SRT = [
  '1',
  '00:00:01,000 --> 00:00:03,000',
  'Hello <i>SRT</i>',
  'Second Line',
  '',
  '2',
  '00:00:05,000 --> 00:00:07,000',
  'Later',
].join('\n')
const RED_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lP2cAAAAAElFTkSuQmCC'

let dir = ''
let services: AppServices

beforeAll(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'subedit-render-'))
  await fs.writeFile(
    path.join(dir, 'sample.ass'),
    Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(SAMPLE_ASS, 'utf8')]),
  )
  await fs.writeFile(
    path.join(dir, 'sample.srt'),
    Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(SAMPLE_SRT, 'utf8')]),
  )
  await fs.writeFile(path.join(dir, 'red.png'), Buffer.from(RED_PNG_BASE64, 'base64'))
  const config: ServerConfig = { ...DEFAULT_CONFIG, root: dir }
  services = await createAppServices(config)
})

afterAll(async () => {
  await closeAppServices(services)
  await fs.rm(dir, { recursive: true, force: true })
})

describe('render_preview integration', () => {
  it('renders full, subtitles and background previews when Chrome is available', async (context) => {
    const chrome = await detectChrome()
    if (!chrome) {
      context.skip()
      return
    }

    const full = await services.render.renderPreview(
      {
        path: 'sample.ass',
        timestampMs: 1000,
        viewport: { width: 320, height: 180 },
        mode: 'full',
        format: 'png',
        delivery: 'inline',
        browserPath: chrome,
      },
      'en',
      { origin: 'https://example.test' },
    )
    expect(full.result.mode).toBe('full')
    expect(full.result.width).toBe(320)
    expect(full.result.height).toBe(180)
    expect(full.result.format).toBe('png')
    expect(full.result.mimeType).toBe('image/png')
    expect(full.result.activeEventIds).toEqual(['ev:0'])
    expect(full.result.background).toEqual({ type: 'none' })
    expect(full.result.image.mode).toBe('inline')
    expect(full.result.warnings).toEqual([])
    expect(full.resourceLink).toBeUndefined()
    expect(full.inlineImage?.mimeType).toBe('image/png')
    const fullBytes = Buffer.from(full.inlineImage?.data ?? '', 'base64')
    expect(fullBytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect(fullBytes.length).toBe(full.result.sizeBytes)

    const file = await services.render.renderPreview(
      {
        path: 'sample.ass',
        timestampMs: 6000,
        viewport: { width: 128, height: 72 },
        mode: 'subtitles',
        format: 'webp',
        delivery: 'file',
        browserPath: chrome,
      },
      'en',
      { origin: 'https://example.test' },
    )
    expect(file.result.mode).toBe('subtitles')
    expect(file.result.format).toBe('webp')
    expect(file.result.mimeType).toBe('image/webp')
    expect(file.result.activeEventIds).toEqual(['ev:1'])
    expect(file.result.image.mode).toBe('artifact')
    expect(file.inlineImage).toBeUndefined()
    const artifact = file.result.image.artifact
    expect(artifact).toBeDefined()
    expect(file.resourceLink?.uri).toBe(artifact?.url)
    expect(artifact?.url.startsWith('https://example.test/renders/')).toBe(true)
    if (artifact) {
      const parsed = new URL(artifact.url)
      const stored = await services.artifacts.get(
        artifact.id,
        parsed.searchParams.get('expires'),
        parsed.searchParams.get('sig'),
      )
      expect(stored?.mimeType).toBe('image/webp')
      expect(stored?.bytes.length).toBe(file.result.sizeBytes)
    }

    const colorBackground = await services.render.renderPreview(
      {
        path: 'sample.ass',
        timestampMs: 0,
        viewport: { width: 64, height: 64 },
        mode: 'background',
        background: { type: 'color', color: '#112233' },
        format: 'jpeg',
        delivery: 'inline',
        browserPath: chrome,
      },
      'en',
    )
    expect(colorBackground.result.mode).toBe('background')
    expect(colorBackground.result.activeEventIds).toEqual([])
    expect(colorBackground.result.background).toEqual({ type: 'color' })
    expect(colorBackground.inlineImage?.mimeType).toBe('image/jpeg')

    const noActive = await services.render.renderPreview(
      {
        path: 'sample.ass',
        timestampMs: 9000,
        viewport: { width: 64, height: 64 },
        mode: 'full',
        delivery: 'inline',
        browserPath: chrome,
      },
      'en',
    )
    expect(noActive.result.activeEventIds).toEqual([])
    expect(noActive.result.warnings.some((warning) => warning.code === 'NO_ACTIVE_EVENTS')).toBe(
      true,
    )

    const imageBackground = await services.render.renderPreview(
      {
        path: 'sample.ass',
        timestampMs: 1000,
        viewport: { width: 64, height: 64 },
        mode: 'full',
        background: { type: 'image', path: 'red.png', fit: 'cover' },
        delivery: 'inline',
        browserPath: chrome,
      },
      'en',
    )
    expect(imageBackground.result.background.type).toBe('image')
    expect(imageBackground.result.background.path).toBe('red.png')
    expect(imageBackground.result.background.fit).toBe('cover')
    expect(imageBackground.result.background.revision).toMatch(/^sha256:[0-9a-f]{64}$/)

    await expect(
      services.render.renderPreview(
        {
          path: 'sample.ass',
          timestampMs: 0,
          viewport: { width: 64, height: 64 },
          browserPath: 'chrome.exe',
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' })

    await expect(
      services.render.renderPreview(
        {
          path: 'sample.ass',
          timestampMs: 0,
          viewport: { width: 64, height: 64 },
          browserPath: path.join(dir, 'missing-chrome.exe'),
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'RENDERER_UNAVAILABLE' })

    await expect(
      services.render.renderPreview(
        {
          path: 'sample.ass',
          timestampMs: 0,
          viewport: { width: 64, height: 64 },
          mode: 'subtitles',
          background: { type: 'color', color: '#000000' },
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' })

    await expect(
      services.render.renderPreview(
        {
          path: 'sample.ass',
          timestampMs: 0,
          viewport: { width: 64, height: 64 },
          mode: 'subtitles',
          format: 'jpeg',
        },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' })

    await expect(
      services.render.renderPreview(
        { path: 'sample.ass', timestampMs: -1, viewport: { width: 64, height: 64 } },
        'en',
      ),
    ).rejects.toMatchObject({ code: 'TIMESTAMP_OUT_OF_RANGE', details: { timestampMs: -1 } })
  }, 60_000)

  it('renders SRT previews through temporary ASS conversion when Chrome is available', async (context) => {
    const chrome = await detectChrome()
    if (!chrome) {
      context.skip()
      return
    }

    const subtitles = await services.render.renderPreview(
      {
        path: 'sample.srt',
        timestampMs: 1500,
        viewport: { width: 320, height: 180 },
        mode: 'subtitles',
        format: 'png',
        delivery: 'inline',
        browserPath: chrome,
      },
      'en',
      { origin: 'https://example.test' },
    )
    expect(subtitles.result.path).toBe('sample.srt')
    expect(subtitles.result.mode).toBe('subtitles')
    expect(subtitles.result.activeEventIds).toEqual(['ev:0'])
    expect(subtitles.result.warnings).toEqual([])
    expect(subtitles.inlineImage?.mimeType).toBe('image/png')
    const bytes = Buffer.from(subtitles.inlineImage?.data ?? '', 'base64')
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect(bytes.length).toBe(subtitles.result.sizeBytes)

    const full = await services.render.renderPreview(
      {
        path: 'sample.srt',
        timestampMs: 1000,
        viewport: { width: 320, height: 180 },
        mode: 'full',
        background: { type: 'color', color: '#112233' },
        delivery: 'inline',
        browserPath: chrome,
      },
      'en',
    )
    expect(full.result.activeEventIds).toEqual(['ev:0'])
    expect(full.result.warnings).toEqual([])

    const background = await services.render.renderPreview(
      {
        path: 'sample.srt',
        timestampMs: 0,
        viewport: { width: 64, height: 64 },
        mode: 'background',
        background: { type: 'color', color: '#112233' },
        delivery: 'inline',
        browserPath: chrome,
      },
      'en',
    )
    expect(background.result.activeEventIds).toEqual([])
    expect(background.result.warnings).toEqual([])

    const noActive = await services.render.renderPreview(
      {
        path: 'sample.srt',
        timestampMs: 9000,
        viewport: { width: 64, height: 64 },
        mode: 'full',
        delivery: 'inline',
        browserPath: chrome,
      },
      'en',
    )
    expect(noActive.result.activeEventIds).toEqual([])
    expect(noActive.result.warnings.some((warning) => warning.code === 'NO_ACTIVE_EVENTS')).toBe(
      true,
    )
    expect(noActive.result.warnings.some((warning) => warning.code === 'FONT_FALLBACK')).toBe(false)
  }, 60_000)

  it('forces ctx.renderPreview to file delivery inside run_script', async (context) => {
    const chrome = await detectChrome()
    if (!chrome) {
      context.skip()
      return
    }
    const code = `async (ctx) => ctx.renderPreview({ path: 'sample.ass', timestampMs: 1000, viewport: { width: 64, height: 64 }, delivery: 'inline', browserPath: ${JSON.stringify(chrome)} })`
    const output = await services.script.runScript({ code }, 'en')
    expect(output.hostCalls).toBe(1)
    const rendered = output.result as {
      image: { mode: string; artifact?: { id: string; url: string } }
      activeEventIds: string[]
      timestampMs: number
    }
    expect(rendered.timestampMs).toBe(1000)
    expect(rendered.activeEventIds).toEqual(['ev:0'])
    expect(rendered.image.mode).toBe('artifact')
    expect(rendered.image.artifact?.url).toContain('/renders/')
    expect(JSON.stringify(rendered)).not.toContain('base64')
  }, 60_000)
})
