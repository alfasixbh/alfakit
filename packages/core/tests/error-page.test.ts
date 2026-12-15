import { describe, expect, it } from 'vitest'
import { Translator, errorPageContent, rememberPanelUrl } from '../src'

describe('errorPageContent', () => {
  const translator = new Translator({ error_page_back: 'Zurück zum Dashboard' })
  const t = translator.t.bind(translator)

  it("shows the server's status and message and links to the page's panel", () => {
    expect(
      errorPageContent(
        { error: { status: 403, message: 'Forbidden' }, alfakit: { url: 'https://x.test/admin' } },
        t,
      ),
    ).toEqual({
      status: '403',
      message: 'Forbidden',
      homeUrl: 'https://x.test/admin',
      backLabel: 'Zurück zum Dashboard',
    })
  })

  it('falls back to a generic message, the last panel visited, then the site root', () => {
    expect(errorPageContent({}, t)).toMatchObject({
      status: '',
      message: 'The page could not be shown.',
      homeUrl: '/',
    })

    rememberPanelUrl('https://x.test/team')

    expect(errorPageContent({ error: { status: 404, message: ' ' } }, t)).toMatchObject({
      status: '404',
      message: 'The page could not be shown.',
      homeUrl: 'https://x.test/team',
    })
  })
})
