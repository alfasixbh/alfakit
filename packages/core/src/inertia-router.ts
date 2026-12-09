import { router as coreRouter, type Router } from '@inertiajs/core'

let adapterRouter: Router | null = null

/**
 * Makes AlfaKit call the router of the app's Inertia adapter (`@inertiajs/react`, `vue3` or
 * `svelte`); each renderer does it from its entry points (`createAlfakit()`, standalone
 * components, the starter kit). Every adapter pins one exact
 * `@inertiajs/core`, and the package manager can't always share that copy with AlfaKit (an
 * adapter older or newer than the hoisted core, or a second adapter in the app): AlfaKit's
 * own import is then a router the page never started, and every visit it makes fails.
 */
export function setInertiaRouter(router: Router): void {
  adapterRouter = router
}

/**
 * The router AlfaKit calls: the adapter's (see `setInertiaRouter()`), else `@inertiajs/core`'s.
 * Without an adapter router it is `@inertiajs/core`'s router itself, so spies set on it work.
 */
export const router: Router = new Proxy(coreRouter, {
  get(target, key) {
    const current = adapterRouter ?? target
    const value: unknown = Reflect.get(current, key, current)

    return typeof value === 'function' && current !== target
      ? (value as (...args: unknown[]) => unknown).bind(current)
      : value
  },
})
