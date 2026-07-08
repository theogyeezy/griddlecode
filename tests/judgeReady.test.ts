import { afterEach, describe, expect, it, vi } from 'vitest'
import { waitReady } from '../src/judge/judge'

class FakeWorker {
  private listeners: Array<(e: MessageEvent) => void> = []
  addEventListener(_type: string, fn: (e: MessageEvent) => void): void {
    this.listeners.push(fn)
  }
  removeEventListener(_type: string, fn: (e: MessageEvent) => void): void {
    this.listeners = this.listeners.filter((l) => l !== fn)
  }
  emit(data: unknown): void {
    for (const l of [...this.listeners]) l({ data } as MessageEvent)
  }
  get listenerCount(): number {
    return this.listeners.length
  }
}

const asWorker = (w: FakeWorker) => w as unknown as Worker

afterEach(() => {
  vi.useRealTimers()
})

describe('waitReady', () => {
  it('resolves when the worker posts ready', async () => {
    const w = new FakeWorker()
    const p = waitReady(asWorker(w))
    w.emit({ type: 'ready' })
    await expect(p).resolves.toBeUndefined()
    expect(w.listenerCount).toBe(0)
  })
  it('rejects with the boot error message when the worker fails to boot', async () => {
    const w = new FakeWorker()
    const p = waitReady(asWorker(w))
    w.emit({ type: 'boot_error', message: 'Could not load the Python runtime.' })
    await expect(p).rejects.toThrow('Could not load the Python runtime.')
    expect(w.listenerCount).toBe(0)
  })
  it('rejects when the worker never becomes ready within the timeout', async () => {
    vi.useFakeTimers()
    const w = new FakeWorker()
    const p = waitReady(asWorker(w), 60_000)
    const assertion = expect(p).rejects.toThrow('took too long')
    vi.advanceTimersByTime(60_001)
    await assertion
    expect(w.listenerCount).toBe(0)
  })
  it('ignores non-ready judge messages while waiting', async () => {
    const w = new FakeWorker()
    const p = waitReady(asWorker(w))
    w.emit({ type: 'done', runs: [] })
    w.emit({ type: 'ready' })
    await expect(p).resolves.toBeUndefined()
  })
})
