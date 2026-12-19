import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { AppError } from './errors.ts'
import { RootSandbox } from './paths.ts'

let root: string
let sandbox: RootSandbox

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'subedit-paths-'))
  await fs.mkdir(path.join(root, 'sub'), { recursive: true })
  await fs.writeFile(path.join(root, 'b.ass'), 'x')
  await fs.writeFile(path.join(root, 'a.ASS'), 'x')
  await fs.writeFile(path.join(root, 'sub', 'c.ass'), 'x')
  await fs.writeFile(path.join(root, 'd.srt'), 'x')
  await fs.writeFile(path.join(root, 'note.txt'), 'x')
  sandbox = await RootSandbox.create(root)
})

afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true })
})

describe('RootSandbox', () => {
  it('resolves existing .ass files and directories', async () => {
    const target = await sandbox.resolveExistingFile('sub/c.ass', { requireSubtitle: true })
    expect(target.relative).toBe('sub/c.ass')
    expect(target.real).toContain('c.ass')
    const dir = await sandbox.resolveExistingDirectory('.')
    expect(dir.relative).toBe('.')
  })

  it('rejects invalid paths, traversal, UNC, device names and outside paths', async () => {
    for (const bad of [
      '',
      'a\u0000b',
      '../x.ass',
      'sub/../b.ass',
      '\\\\server\\share\\x.ass',
      'CON.ass',
      'sub/bad:name.ass',
    ]) {
      await expect(
        sandbox.resolveExistingFile(bad, { requireSubtitle: true }),
      ).rejects.toMatchObject({
        code: expect.stringMatching(/PATH_INVALID|PATH_OUTSIDE_ROOT/),
      })
    }
    await expect(
      sandbox.resolveExistingFile(path.join(root, '..', 'x.ass'), { requireSubtitle: true }),
    ).rejects.toMatchObject({ code: 'PATH_OUTSIDE_ROOT' })
    await expect(
      sandbox.resolveExistingFile('note.txt', { requireSubtitle: true }),
    ).rejects.toMatchObject({ code: 'UNSUPPORTED_FORMAT' })
    await expect(
      sandbox.resolveExistingFile('missing.ass', { requireSubtitle: true }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await expect(sandbox.resolveExistingDirectory('b.ass')).rejects.toMatchObject({
      code: 'NOT_A_DIRECTORY',
    })
  })

  it('allows absolute paths inside root', async () => {
    const abs = path.join(root, 'b.ass')
    const target = await sandbox.resolveExistingFile(abs, { requireSubtitle: true })
    expect(target.relative).toBe('b.ass')
  })

  it('returns file target info and requires existing parent', async () => {
    const target = await sandbox.resolveFileTarget('new.ass')
    expect(target.exists).toBe(false)
    await expect(sandbox.resolveFileTarget('missing-dir/new.ass')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
    const existing = await sandbox.resolveFileTarget('b.ass')
    expect(existing.exists).toBe(true)
  })

  it('lists subtitle files recursively and non-recursively in sorted order', async () => {
    const all = await sandbox.listSubtitleFiles('.', true)
    expect(all.files.map((file) => file.path)).toEqual(['a.ASS', 'b.ass', 'd.srt', 'sub/c.ass'])
    expect(all.files.find((file) => file.path === 'd.srt')?.format).toBe('srt')
    const flat = await sandbox.listSubtitleFiles('.', false)
    expect(flat.files.map((file) => file.path)).toEqual(['a.ASS', 'b.ass', 'd.srt'])
  })

  it('accepts .srt for existing subtitle resolution', async () => {
    const target = await sandbox.resolveExistingFile('d.srt', { requireSubtitle: true })
    expect(target.relative).toBe('d.srt')
  })

  it('returns serializable AppError via helper', () => {
    const error = new AppError('PATH_INVALID', { path: 'x' })
    expect(error.code).toBe('PATH_INVALID')
  })
})
