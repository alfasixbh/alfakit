// @vitest-environment node
import type { Page } from '@inertiajs/core'
import { defineComponent, h } from 'vue'
import postsCreate from '../../core/tests/fixtures/ssr/posts-create.json'
import { createAlfakitServer } from '../src/server'

vi.unmock('@inertiajs/vue3')

/** An `Error` page as the Rust and Go ports send it: the shared props and `error`. */
function errorPage(): Page {
  const page = structuredClone(postsCreate) as unknown as Page
  const props = page.props as Record<string, unknown>
  delete props.page

  return {
    ...page,
    component: 'Error',
    props: { ...props, error: { status: 404, message: 'Not Found' } },
  } as unknown as Page
}

const CustomError = defineComponent({ setup: () => () => h('output', 'custom error page') })

describe('the built-in Error page (QA beta)', () => {
  it('renders the status, the message and a link back to the panel', async () => {
    const html = (await createAlfakitServer()(errorPage()))?.body ?? ''

    expect(html).toContain('data-slot="error-page"')
    expect(html).toContain('404')
    expect(html).toContain('Not Found')
    expect(html).toContain('href="http://localhost/admin"')
    expect(html).toContain('Back to the dashboard')
  })

  it("lets the application's own Error page win", async () => {
    const html = (await createAlfakitServer({ pages: { Error: CustomError } })(errorPage()))?.body

    expect(html).toContain('custom error page')
    expect(html).not.toContain('data-slot="error-page"')
  })
})
