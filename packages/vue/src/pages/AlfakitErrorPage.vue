<script setup lang="ts">
import { errorPageContent, type ErrorPageProps } from '@alfakit/core'
import { computed } from 'vue'
import { buttonVariants } from '../components/ui/button'
import { useT } from '../context'

/**
 * The built-in `Error` page, used when a server answers with an Inertia page named `Error`
 * (403, 404 from the Rust and Go ports) and the application registered none of its own.
 */
const props = defineProps<{
  error?: ErrorPageProps['error']
  alfakit?: ErrorPageProps['alfakit']
}>()
// The page's other props (shared `errors`, `auth`…) are not attributes of the wrapper.
defineOptions({ inheritAttrs: false })
const t = useT()
const content = computed(() => errorPageContent({ error: props.error, alfakit: props.alfakit }, t))
</script>

<template>
  <div
    data-slot="error-page"
    class="bg-background text-foreground flex min-h-screen items-center justify-center px-6"
  >
    <main class="flex flex-col items-center gap-6 text-center">
      <div class="text-muted-foreground flex items-center gap-4">
        <span
          v-if="content.status"
          class="border-border text-foreground border-e pe-4 text-lg font-medium"
        >
          {{ content.status }}
        </span>
        <p class="text-sm">{{ content.message }}</p>
      </div>
      <a :href="content.homeUrl" :class="buttonVariants({ variant: 'outline', size: 'sm' })">
        {{ content.backLabel }}
      </a>
    </main>
  </div>
</template>
