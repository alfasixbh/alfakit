<script lang="ts">
  import { errorPageContent, type ErrorPageProps } from '@alfakit/core'
  import { buttonVariants } from '../components/ui/button'
  import { useT } from '../context.svelte'

  /**
   * The built-in `Error` page, used when a server answers with an Inertia page named `Error`
   * (403, 404 from the Rust and Go ports) and the application registered none of its own.
   */
  let { error, alfakit }: ErrorPageProps = $props()

  const t = useT()
  const content = $derived(errorPageContent({ error, alfakit }, t))
</script>

<div
  data-slot="error-page"
  class="bg-background text-foreground flex min-h-screen items-center justify-center px-6"
>
  <main class="flex flex-col items-center gap-6 text-center">
    <div class="text-muted-foreground flex items-center gap-4">
      {#if content.status}
        <span class="border-border text-foreground border-e pe-4 text-lg font-medium">
          {content.status}
        </span>
      {/if}
      <p class="text-sm">{content.message}</p>
    </div>
    <a href={content.homeUrl} class={buttonVariants({ variant: 'outline', size: 'sm' })}>
      {content.backLabel}
    </a>
  </main>
</div>
