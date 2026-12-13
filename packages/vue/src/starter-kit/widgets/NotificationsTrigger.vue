<script setup lang="ts">
import { LocaleFormatter, unreadCountLabel, type StarterKitWidgets } from '@alfakit/core'
import { BellIcon } from '@lucide/vue'
import { computed } from 'vue'

/** The bell and its unread count until the menu has loaded. */
const props = defineProps<{ source: StarterKitWidgets }>()

const notifications = computed(() => props.source.widgets.notifications)
const count = computed(() => notifications.value?.unreadCount ?? 0)
// No panel context yet: the digits of the panel's language when it sends one.
const format = computed(
  () => new LocaleFormatter(props.source.widgets.language?.current.tag ?? 'en'),
)
</script>

<template>
  <button
    type="button"
    data-slot="notifications-trigger"
    class="hover:bg-accent hover:text-accent-foreground relative inline-flex size-9 items-center justify-center rounded-md"
  >
    <BellIcon class="size-4" aria-hidden="true" />
    <!-- Text, not aria-label, so the accessible name also carries the visible count. -->
    <span class="sr-only">{{ notifications?.label }}</span>{{ ' ' }}
    <span
      v-if="count > 0"
      class="bg-primary text-primary-foreground absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium"
      >{{ unreadCountLabel(count, (value) => format.number(value)) }}</span
    >
  </button>
</template>
