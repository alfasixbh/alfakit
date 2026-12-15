/**
 * The built-in `Error` page: what a renderer shows when a server answers a visit with an
 * Inertia page named `Error` (`{ error: { status, message } }`, as the Rust and Go ports do
 * for 403 and 404) and the application didn't pass an `Error` page to `createAlfakit()`.
 */
export const ERROR_PAGE_COMPONENT = 'Error'

export interface ErrorPageProps {
  error?: { status?: number | string | null; message?: string | null } | null
  alfakit?: { url?: string | null } | null
}

let lastPanelUrl: string | null = null

/** Remember the panel the browser was last in, for the error page's link back. */
export function rememberPanelUrl(url: string | null | undefined): void {
  if (url) lastPanelUrl = url
}

export interface ErrorPageContent {
  status: string
  message: string
  homeUrl: string
  backLabel: string
}

/**
 * What the error page shows: the status, the server's (translated) message or a generic one,
 * and a link back to the panel's dashboard (the page's panel, else the last panel visited,
 * else the site root).
 */
export function errorPageContent(
  props: ErrorPageProps,
  t: (key: string, replacements?: Record<string, string | number>, fallback?: string) => string,
): ErrorPageContent {
  const status = props.error?.status
  const message = props.error?.message?.trim()

  return {
    status: status === null || status === undefined || status === '' ? '' : String(status),
    message: message || t('error_page_message', {}, 'The page could not be shown.'),
    homeUrl: props.alfakit?.url || lastPanelUrl || '/',
    backLabel: t('error_page_back', {}, 'Back to the dashboard'),
  }
}
