import { afterEach, describe, expect, it, vi } from 'vitest'

import { ArtifactStore } from './artifacts.ts'

const stores: ArtifactStore[] = []

function createStore(): ArtifactStore {
  const store = new ArtifactStore()
  stores.push(store)
  return store
}

afterEach(async () => {
  for (const store of stores.splice(0)) await store.clear()
  vi.useRealTimers()
})

describe('ArtifactStore', () => {
  it('stores bytes and validates signed URLs', async () => {
    const store = createStore()
    const ticket = await store.store(Buffer.from([1, 2, 3]), 'image/png', 10, 20, 15)
    expect(ticket.urlPath).toBe(`/renders/${ticket.id}?expires=${ticket.expires}&sig=${ticket.sig}`)
    const artifact = await store.get(ticket.id, String(ticket.expires), ticket.sig)
    expect(artifact?.bytes).toEqual(Buffer.from([1, 2, 3]))
    expect(artifact?.mimeType).toBe('image/png')
    expect(artifact?.width).toBe(10)
    expect(await store.get(ticket.id, String(ticket.expires + 1), ticket.sig)).toBeNull()
    expect(await store.get(ticket.id, String(ticket.expires), 'deadbeef')).toBeNull()
    expect(await store.get(ticket.id, null, ticket.sig)).toBeNull()
    expect(await store.get('other', String(ticket.expires), ticket.sig)).toBeNull()
  })

  it('rejects expired artifacts and sweeps them', async () => {
    vi.useFakeTimers()
    const store = createStore()
    const ticket = await store.store(Buffer.from([9]), 'image/jpeg', 1, 1, 1)
    expect((await store.get(ticket.id, String(ticket.expires), ticket.sig))?.bytes).toEqual(
      Buffer.from([9]),
    )
    await vi.advanceTimersByTimeAsync(61_000)
    expect(await store.get(ticket.id, String(ticket.expires), ticket.sig)).toBeNull()
    const second = await store.store(Buffer.from([8]), 'image/png', 1, 1, 1)
    await vi.advanceTimersByTimeAsync(61_000)
    await store.sweep()
    expect(await store.get(second.id, String(second.expires), second.sig)).toBeNull()
  })

  it('removes the temporary artifact directory on clear', async () => {
    const store = createStore()
    const ticket = await store.store(Buffer.from([7]), 'image/png', 1, 1, 5)
    expect(await store.get(ticket.id, String(ticket.expires), ticket.sig)).not.toBeNull()
    await store.clear()
    expect(await store.get(ticket.id, String(ticket.expires), ticket.sig)).toBeNull()
    const again = await store.store(Buffer.from([6]), 'image/png', 1, 1, 5)
    expect(await store.get(again.id, String(again.expires), again.sig)).not.toBeNull()
  })
})
