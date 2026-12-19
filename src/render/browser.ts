import { execFile, spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { constants as fsConstants } from 'node:fs'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import { AppError } from '../core/errors.ts'

const execFileAsync = promisify(execFile)

const CHROME_NAME_RE = /chrome|chromium/i

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}

function isAbsoluteExecutablePath(input: string): boolean {
  if (input.startsWith('\\\\') || input.startsWith('//')) return false
  return path.isAbsolute(input)
}

export async function validateBrowserPath(input: unknown): Promise<string> {
  if (typeof input !== 'string') {
    throw new AppError('INVALID_ARGUMENT', { field: 'browserPath', reason: 'must be a string' })
  }
  if (!input || hasControlChar(input) || !isAbsoluteExecutablePath(input)) {
    throw new AppError('INVALID_ARGUMENT', {
      field: 'browserPath',
      reason: 'must be an absolute path',
    })
  }
  const normalized = path.resolve(input)
  const base = path.basename(normalized).toLowerCase()
  if (base.includes('msedge') || !CHROME_NAME_RE.test(base)) {
    throw new AppError('RENDERER_UNAVAILABLE', { reason: 'unsupported_browser' })
  }
  let stat
  try {
    stat = await fs.stat(normalized)
  } catch {
    throw new AppError('RENDERER_UNAVAILABLE', { reason: 'not_found' })
  }
  if (!stat.isFile()) {
    throw new AppError('RENDERER_UNAVAILABLE', { reason: 'not_a_file' })
  }
  if (process.platform === 'win32') {
    try {
      const handle = await fs.open(normalized, 'r')
      try {
        const header = Buffer.alloc(2)
        await handle.read(header, 0, 2, 0)
        if (header.toString('latin1') !== 'MZ') {
          throw new AppError('RENDERER_UNAVAILABLE', { reason: 'not_executable' })
        }
      } finally {
        await handle.close()
      }
    } catch (error) {
      if (error instanceof AppError) throw error
      throw new AppError('RENDERER_UNAVAILABLE', { reason: 'not_executable' })
    }
  } else {
    try {
      await fs.access(normalized, fsConstants.X_OK)
    } catch {
      throw new AppError('RENDERER_UNAVAILABLE', { reason: 'not_executable' })
    }
  }
  return normalized
}

async function isUsableBrowserFile(candidate: string): Promise<boolean> {
  try {
    const stat = await fs.stat(candidate)
    if (!stat.isFile()) return false
    const base = path.basename(candidate).toLowerCase()
    if (base.includes('msedge') || !CHROME_NAME_RE.test(base)) return false
    if (process.platform !== 'win32') {
      await fs.access(candidate, fsConstants.X_OK)
    }
    return true
  } catch {
    return false
  }
}

async function queryWindowsRegistry(): Promise<string[]> {
  if (process.platform !== 'win32') return []
  const keys = [
    'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe',
    'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe',
    'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe',
  ]
  const found: string[] = []
  for (const key of keys) {
    try {
      const { stdout } = await execFileAsync('reg', ['query', key, '/ve'], {
        timeout: 1500,
        windowsHide: true,
        maxBuffer: 32 * 1024,
      })
      for (const line of stdout.split(/\r?\n/)) {
        const match = line.match(/REG_SZ\s+(.+?)\s*$/)
        if (match?.[1]) found.push(match[1])
      }
    } catch {
      // registry key missing or reg unavailable
    }
  }
  return found
}

function windowsCandidates(): string[] {
  const roots = [
    process.env.ProgramFiles,
    process.env['ProgramFiles(x86)'],
    process.env.ProgramW6432,
    process.env.LOCALAPPDATA,
  ].filter((value): value is string => typeof value === 'string' && value.length > 0)
  const candidates: string[] = []
  for (const root of roots) {
    candidates.push(path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'))
    candidates.push(path.join(root, 'Chromium', 'Application', 'chrome.exe'))
  }
  return candidates
}

function macCandidates(): string[] {
  const home = os.homedir()
  return [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    path.join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    path.join(home, 'Applications/Chromium.app/Contents/MacOS/Chromium'),
  ]
}

function linuxCandidates(): string[] {
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  const dirs = new Set<string>([
    '/usr/bin',
    '/usr/local/bin',
    '/snap/bin',
    '/opt/google/chrome',
    '/opt/chromium',
  ])
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (dir) dirs.add(dir)
  }
  const candidates: string[] = []
  for (const dir of dirs) {
    for (const name of names) candidates.push(path.join(dir, name))
  }
  candidates.push('/opt/google/chrome/chrome')
  return candidates
}

export async function detectChrome(): Promise<string | undefined> {
  const candidates: string[] = []
  if (process.platform === 'win32') {
    candidates.push(...(await queryWindowsRegistry()))
    candidates.push(...windowsCandidates())
  } else if (process.platform === 'darwin') {
    candidates.push(...macCandidates())
  } else {
    candidates.push(...linuxCandidates())
  }
  const seen = new Set<string>()
  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue
    seen.add(candidate)
    if (await isUsableBrowserFile(candidate)) return candidate
  }
  return undefined
}

interface PendingRequest {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  timer: NodeJS.Timeout
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export interface CdpReply {
  id?: number
  result?: unknown
  error?: { code?: number; message?: string }
  method?: string
  params?: Record<string, unknown>
  sessionId?: string
}

export class RenderBrowser {
  private proc: ChildProcess | null = null
  private ws: WebSocket | null = null
  private userDataDir: string | null = null
  private nextId = 1
  private readonly pending = new Map<number, PendingRequest>()
  private dead = true
  private stderrTail = ''
  private readonly onMessageBound = (event: MessageEvent): void => this.onMessage(event)
  private readonly onCloseBound = (): void => this.handleDisconnect()

  isAlive(): boolean {
    return (
      !this.dead && this.proc !== null && this.ws !== null && this.ws.readyState === WebSocket.OPEN
    )
  }

  async launch(browserPath: string, harnessUrl: string, timeoutMs: number): Promise<void> {
    if (this.isAlive()) return
    await this.cleanup()
    const deadline = Date.now() + Math.max(1000, timeoutMs)
    const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'subtitle-edit-mcp-chrome-'))
    this.userDataDir = userDataDir
    const args = [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-sync',
      '--disable-default-apps',
      '--mute-audio',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1280,720',
      '--disable-webgl',
      '--disable-webgl2',
      'about:blank',
    ]
    let proc: ChildProcess
    try {
      proc = spawn(browserPath, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
    } catch {
      await this.cleanup()
      throw new AppError('RENDERER_UNAVAILABLE', { reason: 'launch_failed' })
    }
    this.proc = proc
    this.dead = false
    proc.stderr?.on('data', (chunk: Buffer) => {
      this.stderrTail = (this.stderrTail + chunk.toString('utf8')).slice(-4000)
    })
    proc.on('exit', () => {
      this.handleDisconnect()
    })
    proc.on('error', () => {
      this.handleDisconnect()
    })

    const portFile = path.join(userDataDir, 'DevToolsActivePort')
    let port: number | null = null
    while (Date.now() < deadline) {
      if (this.proc !== proc) break
      if (proc.exitCode !== null) break
      try {
        const content = await fs.readFile(portFile, 'utf8')
        const lines = content.trim().split(/\r?\n/)
        const parsed = Number(lines[0])
        if (Number.isInteger(parsed) && parsed > 0) {
          port = parsed
          break
        }
      } catch {
        // wait for Chrome to write the file
      }
      await delay(50)
    }
    if (port === null) {
      await this.cleanup()
      throw new AppError('RENDERER_UNAVAILABLE', { reason: 'launch_failed' })
    }

    let pageWsUrl: string | null = null
    while (Date.now() < deadline) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/json/list`)
        const targets = (await response.json()) as Array<{
          type?: string
          webSocketDebuggerUrl?: string
          url?: string
        }>
        const page = targets.find((target) => target.type === 'page' && target.webSocketDebuggerUrl)
        if (page?.webSocketDebuggerUrl) {
          pageWsUrl = page.webSocketDebuggerUrl
          break
        }
      } catch {
        // wait for debugging endpoint
      }
      await delay(50)
    }
    if (!pageWsUrl) {
      await this.cleanup()
      throw new AppError('RENDERER_UNAVAILABLE', { reason: 'launch_failed' })
    }

    const ws = new WebSocket(pageWsUrl)
    this.ws = ws
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => {
          reject(new AppError('RENDERER_UNAVAILABLE', { reason: 'launch_failed' }))
        },
        Math.max(500, deadline - Date.now()),
      )
      ws.addEventListener(
        'open',
        () => {
          clearTimeout(timer)
          resolve()
        },
        { once: true },
      )
      ws.addEventListener(
        'error',
        () => {
          clearTimeout(timer)
          reject(new AppError('RENDERER_UNAVAILABLE', { reason: 'launch_failed' }))
        },
        { once: true },
      )
    }).catch(async (error) => {
      await this.cleanup()
      throw error
    })
    ws.addEventListener('message', this.onMessageBound)
    ws.addEventListener('close', this.onCloseBound)

    try {
      await this.send('Page.enable', {}, Math.max(500, deadline - Date.now()))
      await this.send('Runtime.enable', {}, Math.max(500, deadline - Date.now()))
      await this.send('Page.navigate', { url: harnessUrl }, Math.max(500, deadline - Date.now()))
    } catch (error) {
      await this.cleanup()
      if (error instanceof AppError) throw error
      throw new AppError('RENDER_FAILED', { reason: 'browser_start_failed' })
    }

    while (Date.now() < deadline) {
      try {
        const state = await this.evaluateJson<{ ready?: boolean; error?: string | null }>(
          '({ ready: window.__harnessReady === true, error: window.__harnessError || null })',
          Math.max(300, Math.min(1000, deadline - Date.now())),
        )
        if (state.error) {
          throw new AppError('RENDER_FAILED', { reason: 'harness_load_failed' })
        }
        if (state.ready) return
      } catch (error) {
        if (error instanceof AppError && error.code === 'RENDER_FAILED') throw error
        if (error instanceof AppError && error.code === 'RENDER_TIMEOUT') throw error
      }
      await delay(50)
    }
    await this.cleanup()
    throw new AppError('RENDER_TIMEOUT', { phase: 'browser_start' })
  }

  private onMessage(event: MessageEvent): void {
    let message: CdpReply
    try {
      message = JSON.parse(
        typeof event.data === 'string' ? event.data : String(event.data),
      ) as CdpReply
    } catch {
      return
    }
    if (typeof message.id !== 'number') return
    const request = this.pending.get(message.id)
    if (!request) return
    this.pending.delete(message.id)
    clearTimeout(request.timer)
    if (message.error) {
      request.reject(new Error(message.error.message ?? 'CDP error'))
    } else {
      request.resolve(message.result)
    }
  }

  private handleDisconnect(): void {
    this.dead = true
    for (const [, pending] of this.pending) {
      clearTimeout(pending.timer)
      pending.reject(new Error('browser disconnected'))
    }
    this.pending.clear()
  }

  private send(
    method: string,
    params: Record<string, unknown>,
    timeoutMs: number,
  ): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const ws = this.ws
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        reject(new Error('browser not connected'))
        return
      }
      const id = this.nextId++
      const timer = setTimeout(
        () => {
          this.pending.delete(id)
          reject(new AppError('RENDER_TIMEOUT', { phase: method }))
        },
        Math.max(100, timeoutMs),
      )
      this.pending.set(id, { resolve, reject, timer })
      try {
        ws.send(JSON.stringify({ id, method, params }))
      } catch (error) {
        this.pending.delete(id)
        clearTimeout(timer)
        reject(error instanceof Error ? error : new Error('send failed'))
      }
    })
  }

  async evaluateJson<T>(expression: string, timeoutMs: number): Promise<T> {
    const result = (await this.send(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true },
      timeoutMs,
    )) as {
      result?: { value?: unknown; description?: string }
      exceptionDetails?: { text?: string; exception?: { description?: string } }
    }
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ??
          result.exceptionDetails.text ??
          'page error',
      )
    }
    return result.result?.value as T
  }

  async close(): Promise<void> {
    await this.cleanup()
  }

  private async cleanup(): Promise<void> {
    this.dead = true
    for (const [, pending] of this.pending) {
      clearTimeout(pending.timer)
      pending.reject(new Error('browser closed'))
    }
    this.pending.clear()
    const ws = this.ws
    this.ws = null
    if (ws) {
      ws.removeEventListener('message', this.onMessageBound)
      ws.removeEventListener('close', this.onCloseBound)
      try {
        ws.close()
      } catch {
        // ignore
      }
    }
    const proc = this.proc
    this.proc = null
    if (proc && proc.exitCode === null) {
      try {
        proc.kill()
      } catch {
        // ignore
      }
    }
    const userDataDir = this.userDataDir
    this.userDataDir = null
    if (userDataDir) {
      try {
        await fs.rm(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
      } catch {
        // best effort cleanup
      }
    }
  }
}
