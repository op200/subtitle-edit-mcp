import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export interface StoredArtifact {
  id: string
  bytes: Buffer
  mimeType: string
  width: number
  height: number
  expiresAt: number
}

export interface ArtifactTicket {
  id: string
  expires: number
  expiresAtIso: string
  sig: string
  urlPath: string
}

interface StoredArtifactMeta {
  id: string
  mimeType: string
  width: number
  height: number
  expiresAt: number
}

export class ArtifactStore {
  private readonly secret = randomBytes(32)
  private readonly items = new Map<string, StoredArtifactMeta>()
  private dir: string | null = null
  private dirPromise: Promise<string> | null = null

  private ensureDir(): Promise<string> {
    if (this.dir) return Promise.resolve(this.dir)
    if (!this.dirPromise) {
      this.dirPromise = fs
        .mkdtemp(path.join(os.tmpdir(), 'subtitle-edit-mcp-renders-'))
        .then((dir) => {
          this.dir = dir
          return dir
        })
    }
    return this.dirPromise
  }

  async store(
    bytes: Buffer,
    mimeType: string,
    width: number,
    height: number,
    ttlMinutes: number,
  ): Promise<ArtifactTicket> {
    await this.sweep()
    const now = Math.floor(Date.now() / 1000)
    const expires = now + Math.max(1, Math.round(ttlMinutes * 60))
    const id = randomBytes(16).toString('hex')
    const dir = await this.ensureDir()
    await fs.writeFile(path.join(dir, id), bytes, { flag: 'wx' })
    this.items.set(id, { id, mimeType, width, height, expiresAt: expires })
    const sig = this.sign(id, expires)
    return {
      id,
      expires,
      expiresAtIso: new Date(expires * 1000).toISOString(),
      sig,
      urlPath: `/renders/${id}?expires=${expires}&sig=${sig}`,
    }
  }

  sign(id: string, expires: number): string {
    return createHmac('sha256', this.secret).update(`${id}:${expires}`).digest('hex')
  }

  async get(
    id: string,
    expiresParam: string | null,
    sigParam: string | null,
  ): Promise<StoredArtifact | null> {
    await this.sweep()
    if (!expiresParam || !sigParam) return null
    if (!/^\d+$/.test(expiresParam)) return null
    const expires = Number(expiresParam)
    if (!Number.isSafeInteger(expires)) return null
    const expected = this.sign(id, expires)
    const providedBuffer = Buffer.from(sigParam, 'utf8')
    const expectedBuffer = Buffer.from(expected, 'utf8')
    if (providedBuffer.length !== expectedBuffer.length) return null
    if (!timingSafeEqual(providedBuffer, expectedBuffer)) return null
    const meta = this.items.get(id)
    if (!meta) return null
    const now = Math.floor(Date.now() / 1000)
    if (meta.expiresAt !== expires || meta.expiresAt <= now) return null
    if (!this.dir) return null
    try {
      const bytes = await fs.readFile(path.join(this.dir, id))
      return {
        id,
        bytes,
        mimeType: meta.mimeType,
        width: meta.width,
        height: meta.height,
        expiresAt: meta.expiresAt,
      }
    } catch {
      return null
    }
  }

  async sweep(): Promise<void> {
    const now = Math.floor(Date.now() / 1000)
    const dir = this.dir
    for (const [id, meta] of this.items) {
      if (meta.expiresAt <= now) {
        this.items.delete(id)
        if (dir) {
          try {
            await fs.unlink(path.join(dir, id))
          } catch {
            // ignore cleanup errors
          }
        }
      }
    }
  }

  async clear(): Promise<void> {
    this.items.clear()
    const dir = this.dir
    this.dir = null
    this.dirPromise = null
    if (dir) {
      try {
        await fs.rm(dir, { recursive: true, force: true })
      } catch {
        // ignore cleanup errors
      }
    }
  }
}
