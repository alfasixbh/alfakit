import { router as coreRouter, type Router } from '@inertiajs/core'
import { afterEach, describe, expect, it, vi } from 'vitest'

// The module keeps the registered router: load a fresh copy for every test.
async function load() {
  vi.resetModules()

  return import('../src/inertia-router')
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the router AlfaKit visits through', () => {
  it("is @inertiajs/core's router until a renderer registers the adapter's", async () => {
    const { router } = await load()
    const visit = vi.spyOn(coreRouter, 'visit').mockImplementation(() => {})

    router.visit('/admin/posts')

    expect(visit).toHaveBeenCalledWith('/admin/posts')
  })

  it("calls the adapter's router, bound to it, once registered", async () => {
    const { router, setInertiaRouter } = await load()
    const core = vi.spyOn(coreRouter, 'visit').mockImplementation(() => {})
    const calls: unknown[] = []
    const adapter = {
      activePolls: 3,
      visit(this: unknown, href: string) {
        calls.push([this, href])
      },
    } as unknown as Router

    setInertiaRouter(adapter)
    router.visit('/admin/posts')

    // A copy of @inertiajs/core the page never started is left alone.
    expect(core).not.toHaveBeenCalled()
    expect(calls).toEqual([[adapter, '/admin/posts']])
    expect(router.activePolls).toBe(3)
  })
})
