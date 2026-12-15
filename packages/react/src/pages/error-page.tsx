import { errorPageContent, type ErrorPageProps } from '@alfakit/core'
import { buttonVariants } from '../components/ui/button'
import { useT } from '../context'

/**
 * The built-in `Error` page, used when a server answers with an Inertia page named `Error`
 * (403, 404 from the Rust and Go ports) and the application registered none of its own.
 */
export function AlfakitErrorPage(props: ErrorPageProps) {
  const t = useT()
  const { status, message, homeUrl, backLabel } = errorPageContent(props, t)

  return (
    <div
      data-slot="error-page"
      className="bg-background text-foreground flex min-h-screen items-center justify-center px-6"
    >
      <main className="flex flex-col items-center gap-6 text-center">
        <div className="text-muted-foreground flex items-center gap-4">
          {status && (
            <span className="border-border text-foreground border-e pe-4 text-lg font-medium">
              {status}
            </span>
          )}
          <p className="text-sm">{message}</p>
        </div>
        <a href={homeUrl} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          {backLabel}
        </a>
      </main>
    </div>
  )
}
