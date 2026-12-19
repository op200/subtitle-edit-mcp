import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { validateBrowserPath } from './browser.ts'

let dir = ''

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'subedit-browser-'))
})

afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true })
})

async function makeExecutableFile(name: string, bytes: Buffer): Promise<string> {
  const file = path.join(dir, name)
  await fs.writeFile(file, bytes)
  if (process.platform !== 'win32') await fs.chmod(file, 0o755)
  return file
}

describe('validateBrowserPath', () => {
  it('rejects non-strings, relative paths, control characters and UNC paths', async () => {
    await expect(validateBrowserPath(123)).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
      details: { field: 'browserPath' },
    })
    await expect(validateBrowserPath('chrome.exe')).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
      details: { reason: 'must be an absolute path' },
    })
    await expect(validateBrowserPath(`${dir}${path.sep}chro\u0000me.exe`)).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
      details: { reason: 'must be an absolute path' },
    })
    await expect(validateBrowserPath('\\\\server\\share\\chrome.exe')).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
      details: { reason: 'must be an absolute path' },
    })
  })

  it('rejects non-Chrome and Edge executable names', async () => {
    const firefox = await makeExecutableFile('firefox.exe', Buffer.from('MZfake'))
    await expect(validateBrowserPath(firefox)).rejects.toMatchObject({
      code: 'RENDERER_UNAVAILABLE',
      details: { reason: 'unsupported_browser' },
    })
    const edge = await makeExecutableFile('msedge.exe', Buffer.from('MZfake'))
    await expect(validateBrowserPath(edge)).rejects.toMatchObject({
      code: 'RENDERER_UNAVAILABLE',
      details: { reason: 'unsupported_browser' },
    })
  })

  it('rejects missing files, directories and non-executable files', async () => {
    await expect(validateBrowserPath(path.join(dir, 'chrome.exe'))).rejects.toMatchObject({
      code: 'RENDERER_UNAVAILABLE',
      details: { reason: 'not_found' },
    })

    const directoryPath = path.join(dir, 'chrome.exe')
    await fs.mkdir(directoryPath)
    await expect(validateBrowserPath(directoryPath)).rejects.toMatchObject({
      code: 'RENDERER_UNAVAILABLE',
      details: { reason: 'not_a_file' },
    })

    const notExecutable = path.join(dir, 'chromium.exe')
    await fs.writeFile(notExecutable, 'not a PE binary')
    await expect(validateBrowserPath(notExecutable)).rejects.toMatchObject({
      code: 'RENDERER_UNAVAILABLE',
      details: { reason: 'not_executable' },
    })
  })

  it('accepts an absolute Chrome executable path', async () => {
    const chrome = await makeExecutableFile('chrome.exe', Buffer.from('MZfake-binary'))
    await expect(validateBrowserPath(chrome)).resolves.toBe(path.resolve(chrome))
    const chromium = await makeExecutableFile(
      process.platform === 'win32' ? 'chromium.exe' : 'chrome',
      Buffer.from('MZfake-binary'),
    )
    await expect(validateBrowserPath(chromium)).resolves.toBe(path.resolve(chromium))
  })
})
