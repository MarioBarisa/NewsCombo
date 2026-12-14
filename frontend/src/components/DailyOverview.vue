<script setup>
import { computed } from 'vue';
import { useReaderStore } from '../stores/readerStore';
import { useFeedsStore } from '../stores/feedStore';
import { useAuthStore } from '../stores/authStore';
import { useNewsGlobal } from '../Services/NewsGlobal';

const feeds = useFeedsStore();
const reader = useReaderStore();
const auth = useAuthStore();
const { cachedNews } = useNewsGlobal(() => 'all');
const overview = computed(() => {
  const today = new Date().setHours(0, 0, 0, 0);
  const counts = new Map();
  let unread = 0;
  for (const item of cachedNews.value) {
    if (!(Date.parse(item.pubDate) >= today) || reader.isRead(item)) continue;
    unread++;
    const name = item.category || 'Ostalo';
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return { unread, categories: [...counts].sort((a,b) => b[1] - a[1]).slice(0, 4) };
});
const hour = new Date().getHours();
const greeting = hour < 12 ? 'Dobro jutro' : hour < 18 ? 'Dobar dan' : 'Dobra večer';
const labels = new Map([['world', 'Svijet'], ['tech', 'Tehnologija'], ['business', 'Poslovanje']]);
const colors = ['bg-primary', 'bg-info', 'bg-accent', 'bg-warning'];
</script>

<template>
  <details v-if="reader.daily && cachedNews.length"
    class="group mx-2 mt-4 rounded-box border border-base-content/10 bg-base-200 sm:mx-auto sm:max-w-4xl">
    <summary class="flex cursor-pointer list-none items-center gap-3 rounded-box px-3 py-3 sm:px-5 sm:py-4">
      <span class="grid size-10 shrink-0 place-items-center rounded-full bg-warning/10 text-warning">
        <svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor"
          stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path v-if="hour >= 18" d="M21 13A9 9 0 0 1 11 3a7 7 0 0 0 10 10Z"/>
          <path v-else d="M2 17h20M6 21h12M6 17a6 6 0 0 1 12 0M12 3v4M3 8l2 2M21 8l-2 2"/>
        </svg>
      </span>
      <span class="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <strong class="text-sm leading-snug wrap-anywhere sm:text-base">{{ greeting }}{{ auth.user?.name ? ', ' + auth.user.name : '' }}!</strong>
        <span class="flex shrink-0 items-center gap-2 text-xs text-base-content/75 sm:text-sm">
          Danas nepročitano
          <b class="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-content tabular-nums">{{ overview.unread }}</b>
        </span>
      </span>
      <svg class="size-4 shrink-0 opacity-70 motion-safe:transition-transform group-open:rotate-180"
        viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="m5 9 7 7 7-7"/>
      </svg>
    </summary>
    <div class="mx-3 border-t border-base-content/10 py-4 sm:mx-5">
      <div v-if="overview.categories.length" class="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4 sm:gap-6">
        <div v-for="([name, count], i) in overview.categories" :key="name" class="min-w-0">
          <div class="mb-2 flex items-center justify-between gap-2 text-sm">
            <span class="truncate capitalize text-base-content/80">{{ labels.get(name) || name }}</span>
            <b class="tabular-nums">{{ count }}</b>
          </div>
          <div class="h-1 overflow-hidden rounded-full bg-base-content/10" aria-hidden="true">
            <div class="h-full rounded-full" :class="colors[i]" :style="{ width: count / overview.unread * 100 + '%' }"></div>
          </div>
        </div>
      </div>
      <p v-else class="text-sm">Sve današnje vijesti su pročitane.</p>
      <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs text-base-content/70">Izvori · {{ feeds.availableFeeds.length }} &nbsp; Grupe · {{ feeds.categories.length - 1 }}</span>
        <button class="btn btn-sm btn-soft btn-primary" @click="feeds.selectCategory('ai-summary')">
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
            <path d="m10 4 2.5 7L20 14l-7.5 2.5L10 23l-2.5-6.5L1 14l6.5-3ZM19 1v7m-3.5-3.5h7"/>
          </svg>
          AI sažetak
        </button>
      </div>
    </div>
  </details>
</template>

<style scoped>
summary::-webkit-details-marker { display: none; }
</style>
