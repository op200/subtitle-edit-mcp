import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import http from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'

const MIME_BY_EXT: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
}

interface MediaEntry {
  absolute: string
  mimeType: string
}

function isInside(baseDir: string, target: string): boolean {
  const rel = path.relative(baseDir, target)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

function rewriteBareImports(source: string): string {
  return source
    .replace(/from\s+['"]rvfc-polyfill['"]/g, "from '/assets/jassub/deps/rvfc-polyfill/index.js'")
    .replace(
      /import\s+['"]rvfc-polyfill['"]/g,
      "import '/assets/jassub/deps/rvfc-polyfill/index.js'",
    )
    .replace(/from\s+['"]abslink\/w3c['"]/g, "from '/assets/jassub/deps/abslink/adapters/w3c.js'")
    .replace(/from\s+['"]abslink['"]/g, "from '/assets/jassub/deps/abslink/src/abslink.js'")
    .replace(/from\s+['"]lfa-ponyfill['"]/g, "from '/assets/jassub/deps/lfa-ponyfill/index.js'")
    .replace(/from\s+['"]throughput['"]/g, "from '/assets/jassub/deps/throughput/index.js'")
}

function resolveAssetRoots(): {
  jassubDir: string
  abslinkDir: string
  rvfcDir: string
  throughputDir: string
  lfaDir: string
} {
  const requireFromHere = createRequire(import.meta.url)
  const jassubEntry = requireFromHere.resolve('jassub/dist/jassub.js')
  const jassubDir = path.dirname(jassubEntry)
  const jassubRequire = createRequire(jassubEntry)
  const abslinkEntry = jassubRequire.resolve('abslink')
  return {
    jassubDir,
    abslinkDir: path.dirname(path.dirname(abslinkEntry)),
    rvfcDir: path.dirname(jassubRequire.resolve('rvfc-polyfill')),
    throughputDir: path.dirname(jassubRequire.resolve('throughput')),
    lfaDir: path.dirname(jassubRequire.resolve('lfa-ponyfill')),
  }
}

const HARNESS_HTML = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
canvas { display: block; }
</style>
</head>
<body>
<script type="module">
let JASSUB = null
try {
  JASSUB = (await import('/assets/jassub/dist/jassub.js')).default
  window.__harnessReady = true
} catch (error) {
  window.__harnessError = String(error && error.message ? error.message : error)
  throw error
}

const MIME_BY_FORMAT = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' }

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function bytesToBase64(bytes) {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function base64ToBytes(base64) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function pageError(code, details) {
  const error = new Error(code)
  error.__renderCode = code
  error.__renderDetails = details || {}
  return error
}

function decodeFailed() {
  return pageError('BACKGROUND_DECODE_FAILED', {})
}

function waitEvent(target, eventName, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      target.removeEventListener(eventName, onEvent)
      reject(new Error('timeout waiting for ' + eventName))
    }, timeoutMs)
    function onEvent() {
      clearTimeout(timer)
      target.removeEventListener(eventName, onEvent)
      resolve()
    }
    target.addEventListener(eventName, onEvent)
  })
}

function drawWithFit(ctx, source, sourceWidth, sourceHeight, targetWidth, targetHeight, fit) {
  if (!sourceWidth || !sourceHeight) throw decodeFailed()
  if (fit === 'stretch') {
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight)
    return
  }
  if (fit === 'cover') {
    const scale = Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight)
    const cropWidth = targetWidth / scale
    const cropHeight = targetHeight / scale
    const sx = (sourceWidth - cropWidth) / 2
    const sy = (sourceHeight - cropHeight) / 2
    ctx.drawImage(source, sx, sy, cropWidth, cropHeight, 0, 0, targetWidth, targetHeight)
    return
  }
  const scale = Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight)
  const drawWidth = sourceWidth * scale
  const drawHeight = sourceHeight * scale
  const dx = (targetWidth - drawWidth) / 2
  const dy = (targetHeight - drawHeight) / 2
  ctx.drawImage(source, dx, dy, drawWidth, drawHeight)
}

function parseColor(color) {
  const hex = color.slice(1)
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
  return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'
}

async function renderBackground(req) {
  const width = req.viewport.width
  const height = req.viewport.height
  const background = req.background || { type: 'none' }
  if (background.type === 'none') return null
  const canvas = makeCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw pageError('RENDER_FAILED', { reason: 'canvas unavailable' })
  if (background.type === 'color') {
    ctx.fillStyle = parseColor(background.color)
    ctx.fillRect(0, 0, width, height)
    return canvas
  }
  if (background.type === 'image') {
    const image = new Image()
    image.src = background.url
    try {
      await image.decode()
    } catch (error) {
      throw decodeFailed()
    }
    if (!image.naturalWidth || !image.naturalHeight) throw decodeFailed()
    drawWithFit(ctx, image, image.naturalWidth, image.naturalHeight, width, height, background.fit || 'contain')
    return canvas
  }
  if (background.type === 'video') {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.style.display = 'none'
    video.src = background.url
    document.body.appendChild(video)
    let cleanup = true
    try {
      await waitEvent(video, 'loadedmetadata', 5000).catch(() => {
        throw decodeFailed()
      })
      const duration = video.duration
      if (!Number.isFinite(duration) || duration <= 0) throw decodeFailed()
      const durationMs = Math.round(duration * 1000)
      if (req.timestampMs < 0 || req.timestampMs > durationMs) {
        throw pageError('TIMESTAMP_OUT_OF_RANGE', { durationMs })
      }
      const targetSeconds = req.timestampMs / 1000
      if (Math.abs(video.currentTime - targetSeconds) > 1e-6) {
        video.currentTime = targetSeconds
        await waitEvent(video, 'seeked', 5000).catch(() => {
          throw decodeFailed()
        })
      } else if (video.readyState < 2) {
        await waitEvent(video, 'loadeddata', 5000).catch(() => {
          throw decodeFailed()
        })
      }
      if (!video.videoWidth || !video.videoHeight) throw decodeFailed()
      await new Promise((resolve) => {
        let finished = false
        const timer = setTimeout(() => {
          if (!finished) {
            finished = true
            resolve()
          }
        }, 120)
        if (typeof video.requestVideoFrameCallback === 'function') {
          try {
            video.requestVideoFrameCallback(() => {
              if (!finished) {
                finished = true
                clearTimeout(timer)
                resolve()
              }
            })
          } catch (error) {
            // ignore and rely on timer
          }
        }
      })
      drawWithFit(ctx, video, video.videoWidth, video.videoHeight, width, height, background.fit || 'contain')
      cleanup = true
      return canvas
    } finally {
      if (cleanup) {
        video.removeAttribute('src')
        video.load()
        video.remove()
      }
    }
  }
  throw pageError('RENDER_FAILED', { reason: 'unknown background type' })
}

async function renderSubtitles(req) {
  const width = req.viewport.width
  const height = req.viewport.height
  const jcanvas = document.createElement('canvas')
  jcanvas.width = width
  jcanvas.height = height
  jcanvas.style.width = width + 'px'
  jcanvas.style.height = height + 'px'
  jcanvas.style.position = 'fixed'
  jcanvas.style.left = '0'
  jcanvas.style.top = '0'
  document.body.appendChild(jcanvas)
  const fonts = ['/assets/jassub/dist/default.woff2']
  for (const font of req.fonts || []) {
    if (font && font.data) fonts.push(base64ToBytes(font.data))
  }
  let instance = null
  try {
    instance = new JASSUB({
      canvas: jcanvas,
      subContent: req.subContent,
      fonts,
      defaultFont: 'Liberation Sans',
      workerUrl: '/assets/jassub/dist/worker/worker.js',
      wasmUrl: '/assets/jassub/dist/wasm/jassub-worker.wasm',
      modernWasmUrl: '/assets/jassub/dist/wasm/jassub-worker-modern.wasm',
      wasmWorkerUrl: '/assets/jassub/dist/wasm/jassub-worker.js',
      modernWasmWorkerUrl: '/assets/jassub/dist/wasm/jassub-worker-modern.js',
      queryFonts: false,
      debug: false,
    })
    await instance.ready
    const mediaTime = req.timestampMs / 1000
    await instance.manualRender({ expectedDisplayTime: performance.now(), width, height, mediaTime })
    await instance.manualRender({ expectedDisplayTime: performance.now(), width, height, mediaTime })
    const capture = await instance.renderer._drawCapture(mediaTime)
    if (!capture) throw pageError('RENDER_FAILED', { reason: 'capture unavailable' })
    const rawData = capture.data instanceof Uint8ClampedArray ? capture.data : new Uint8ClampedArray(capture.data)
    const canvas = makeCanvas(capture.width, capture.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw pageError('RENDER_FAILED', { reason: 'canvas unavailable' })
    ctx.putImageData(new ImageData(rawData, capture.width, capture.height), 0, 0)
    return canvas
  } finally {
    if (instance) {
      try {
        await instance.destroy()
      } catch (error) {
        // ignore cleanup failures
      }
    }
    jcanvas.remove()
  }
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    const callback = (blob) => {
      if (blob) resolve(blob)
      else reject(pageError('RENDER_FAILED', { reason: 'encode failed' }))
    }
    if (mimeType === 'image/png') canvas.toBlob(callback, mimeType)
    else canvas.toBlob(callback, mimeType, quality)
  })
}

async function canvasToBytes(canvas, mimeType, quality) {
  const blob = await canvasToBlob(canvas, mimeType, quality)
  return new Uint8Array(await blob.arrayBuffer())
}

async function renderInternal(req) {
  const width = req.viewport.width
  const height = req.viewport.height
  const mode = req.mode
  const format = req.format
  const mimeType = MIME_BY_FORMAT[format]
  const quality = (req.quality || 90) / 100

  let backgroundCanvas = null
  if (mode !== 'subtitles') {
    backgroundCanvas = await renderBackground(req)
  }
  let subtitleCanvas = null
  if (mode === 'full' || mode === 'subtitles') {
    subtitleCanvas = await renderSubtitles(req)
  }

  const output = makeCanvas(width, height)
  const ctx = output.getContext('2d')
  if (!ctx) throw pageError('RENDER_FAILED', { reason: 'canvas unavailable' })
  if (format === 'jpeg') {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, width, height)
  }
  if (backgroundCanvas) {
    ctx.drawImage(backgroundCanvas, 0, 0, width, height)
  }
  if (subtitleCanvas) {
    ctx.drawImage(subtitleCanvas, 0, 0, width, height)
  }

  const originalBytes = await canvasToBytes(output, mimeType, quality)
  let originalBase64
  let inline
  if (req.delivery === 'file') {
    originalBase64 = bytesToBase64(originalBytes)
  } else if (originalBytes.length <= req.inlineMaxBytes) {
    const encoded = bytesToBase64(originalBytes)
    inline = { base64: encoded, width, height, sizeBytes: originalBytes.length, downscaled: false }
  } else {
    if (req.delivery === 'auto' || req.delivery === 'file') originalBase64 = bytesToBase64(originalBytes)
    if (req.delivery === 'auto' || req.delivery === 'inline') {
      let scale = Math.min(0.9, Math.sqrt(req.inlineMaxBytes / originalBytes.length) * 0.95)
      let best = null
      for (let attempt = 0; attempt < 10; attempt++) {
        const nextWidth = Math.max(1, Math.floor(width * scale))
        const nextHeight = Math.max(1, Math.floor(height * scale))
        if (nextWidth < 16 || nextHeight < 16) break
        const scaled = makeCanvas(nextWidth, nextHeight)
        const scaledCtx = scaled.getContext('2d')
        if (!scaledCtx) throw pageError('RENDER_FAILED', { reason: 'canvas unavailable' })
        scaledCtx.imageSmoothingEnabled = true
        scaledCtx.imageSmoothingQuality = 'high'
        scaledCtx.drawImage(output, 0, 0, nextWidth, nextHeight)
        const bytes = await canvasToBytes(scaled, mimeType, quality)
        best = { bytes, width: nextWidth, height: nextHeight }
        if (bytes.length <= req.inlineMaxBytes) break
        scale *= Math.max(0.5, Math.min(0.85, Math.sqrt(req.inlineMaxBytes / bytes.length) * 0.95))
      }
      if (!best) {
        const fallback = makeCanvas(16, 16)
        const fallbackCtx = fallback.getContext('2d')
        if (!fallbackCtx) throw pageError('RENDER_FAILED', { reason: 'canvas unavailable' })
        fallbackCtx.drawImage(output, 0, 0, 16, 16)
        const bytes = await canvasToBytes(fallback, mimeType, quality)
        best = { bytes, width: 16, height: 16 }
      }
      inline = {
        base64: bytesToBase64(best.bytes),
        width: best.width,
        height: best.height,
        sizeBytes: best.bytes.length,
        downscaled: true,
      }
    }
  }

  return {
    ok: true,
    width,
    height,
    mimeType,
    sizeBytes: originalBytes.length,
    originalBase64,
    inline,
  }
}

window.__renderRequest = async (req) => {
  try {
    return await renderInternal(req)
  } catch (error) {
    if (error && error.__renderCode) {
      return { ok: false, error: { code: error.__renderCode, details: error.__renderDetails || {} } }
    }
    return { ok: false, error: { code: 'RENDER_FAILED', details: {} } }
  }
}
</script>
</body>
</html>`

export class RenderHarnessServer {
  private server: http.Server | null = null
  private baseUrlValue: string | null = null
  private readonly media = new Map<string, MediaEntry>()
  private roots: ReturnType<typeof resolveAssetRoots> | null = null

  async ensureStarted(): Promise<string> {
    if (this.server && this.baseUrlValue) return this.baseUrlValue
    const server = http.createServer((req, res) => {
      void this.handleRequest(req, res)
    })
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(0, '127.0.0.1', () => {
        server.removeListener('error', reject)
        resolve()
      })
    })
    const address = server.address()
    if (!address || typeof address === 'string') {
      server.close()
      throw new Error('failed to bind render harness server')
    }
    this.server = server
    this.baseUrlValue = `http://127.0.0.1:${address.port}`
    return this.baseUrlValue
  }

  registerMedia(absolute: string, mimeType: string): string {
    const token = randomBytes(16).toString('hex')
    this.media.set(token, { absolute, mimeType })
    return token
  }

  unregisterMedia(token: string): void {
    this.media.delete(token)
  }

  async close(): Promise<void> {
    if (!this.server) return
    const server = this.server
    this.server = null
    this.baseUrlValue = null
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }

  private getRoots(): ReturnType<typeof resolveAssetRoots> {
    if (!this.roots) this.roots = resolveAssetRoots()
    return this.roots
  }

  private resolveAsset(pathname: string): { file: string; base: string } | null {
    const roots = this.getRoots()
    const prefix = '/assets/jassub/'
    if (!pathname.startsWith(prefix)) return null
    const rest = pathname.slice(prefix.length)
    let base: string
    let relative: string
    if (rest.startsWith('dist/')) {
      base = roots.jassubDir
      relative = rest.slice('dist/'.length)
    } else if (rest.startsWith('deps/abslink/')) {
      base = roots.abslinkDir
      relative = rest.slice('deps/abslink/'.length)
    } else if (rest.startsWith('deps/rvfc-polyfill/')) {
      base = roots.rvfcDir
      relative = rest.slice('deps/rvfc-polyfill/'.length)
    } else if (rest.startsWith('deps/throughput/')) {
      base = roots.throughputDir
      relative = rest.slice('deps/throughput/'.length)
    } else if (rest.startsWith('deps/lfa-ponyfill/')) {
      base = roots.lfaDir
      relative = rest.slice('deps/lfa-ponyfill/'.length)
    } else {
      return null
    }
    if (!relative || relative.includes('..') || relative.includes('\\')) return null
    let file = path.resolve(base, relative)
    if (!isInside(base, file)) return null
    if (!fs.existsSync(file) && fs.existsSync(`${file}.js`)) file = `${file}.js`
    return { file, base }
  }

  private async handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    try {
      if (!req.url) {
        res.writeHead(400)
        res.end()
        return
      }
      const url = new URL(req.url, 'http://127.0.0.1')
      if (url.pathname === '/harness.html') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        })
        res.end(HARNESS_HTML)
        return
      }
      if (url.pathname.startsWith('/assets/jassub/')) {
        const resolved = this.resolveAsset(url.pathname)
        if (!resolved) {
          res.writeHead(404)
          res.end()
          return
        }
        const file = resolved.file
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
          res.writeHead(404)
          res.end()
          return
        }
        const ext = path.extname(file).toLowerCase()
        if (ext === '.js' || ext === '.mjs') {
          let source = await fsp.readFile(file, 'utf8')
          if (url.pathname.startsWith('/assets/jassub/deps/throughput/')) {
            source = source.replace('module.exports = ', 'export default ')
          } else {
            source = rewriteBareImports(source)
          }
          res.writeHead(200, {
            'Content-Type': MIME_BY_EXT[ext] ?? 'text/javascript; charset=utf-8',
            'Cache-Control': 'no-store',
          })
          res.end(source)
          return
        }
        const data = await fsp.readFile(file)
        res.writeHead(200, {
          'Content-Type': MIME_BY_EXT[ext] ?? 'application/octet-stream',
          'Cache-Control': 'no-store',
          'Content-Length': data.length,
        })
        res.end(data)
        return
      }
      if (url.pathname.startsWith('/media/')) {
        const token = url.pathname.slice('/media/'.length)
        const entry = this.media.get(token)
        if (!entry) {
          res.writeHead(404)
          res.end()
          return
        }
        await this.serveMedia(req, res, entry)
        return
      }
      res.writeHead(404)
      res.end()
    } catch {
      if (!res.headersSent) res.writeHead(500)
      res.end()
    }
  }

  private async serveMedia(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    entry: MediaEntry,
  ): Promise<void> {
    let stat: fs.Stats
    try {
      stat = await fsp.stat(entry.absolute)
    } catch {
      res.writeHead(404)
      res.end()
      return
    }
    const total = stat.size
    const baseHeaders: Record<string, string | number> = {
      'Content-Type': entry.mimeType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
    }
    const rangeHeader = req.headers.range
    if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
      const spec = rangeHeader.slice('bytes='.length).split(',')[0]?.trim() ?? ''
      const [startRaw, endRaw] = spec.split('-')
      let start = Number(startRaw)
      let end: number
      if (startRaw === '') {
        const suffixLength = Number(endRaw)
        if (!Number.isFinite(suffixLength) || suffixLength <= 0) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` })
          res.end()
          return
        }
        start = Math.max(0, total - suffixLength)
        end = total - 1
      } else {
        if (!Number.isFinite(start) || start < 0 || start >= total) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` })
          res.end()
          return
        }
        end = endRaw === undefined || endRaw === '' ? total - 1 : Number(endRaw)
        if (!Number.isFinite(end) || end >= total) end = total - 1
        if (end < start) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` })
          res.end()
          return
        }
      }
      res.writeHead(206, {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Content-Length': end - start + 1,
      })
      if (req.method === 'HEAD') {
        res.end()
        return
      }
      const stream = fs.createReadStream(entry.absolute, { start, end })
      stream.on('error', () => {
        res.destroy()
      })
      stream.pipe(res)
      return
    }
    res.writeHead(200, { ...baseHeaders, 'Content-Length': total })
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    const stream = fs.createReadStream(entry.absolute)
    stream.on('error', () => {
      res.destroy()
    })
    stream.pipe(res)
  }
}
