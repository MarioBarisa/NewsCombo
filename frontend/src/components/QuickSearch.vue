<script setup>
import { safeArticleUrl } from '../Services/articleHtml.js';
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useFeedsStore } from '../stores/feedStore';
import { useReaderStore } from '../stores/readerStore';
import { useNewsGlobal } from '../Services/NewsGlobal';
import { API_URL } from '../config';
import { Icon } from '@iconify/vue';
import { normalize, searchFeeds } from '../Services/feedSearch.js';
import { faviconUrl } from '../Services/favicon.js';
import searchIcon from '@iconify-icons/lucide/search';
import newspaperIcon from '@iconify-icons/lucide/newspaper';
import layersIcon from '@iconify-icons/lucide/layers';
import folderIcon from '@iconify-icons/lucide/folder';
import bookmarkIcon from '@iconify-icons/lucide/bookmark';
import settingsIcon from '@iconify-icons/lucide/settings';
import heartIcon from '@iconify-icons/lucide/heart';
import shieldIcon from '@iconify-icons/lucide/shield';
import slidersHorizontalIcon from '@iconify-icons/lucide/sliders-horizontal';
import sparklesIcon from '@iconify-icons/lucide/sparkles';
import cornerDownLeftIcon from '@iconify-icons/lucide/corner-down-left';
import NewsModal from './NewsModal.vue';

const router = useRouter();
const feeds = useFeedsStore();
const reader = useReaderStore();
const all = useNewsGlobal(() => 'all');
const active = useNewsGlobal();
const dialog = ref(null);
const input = ref(null);
const query = ref('');
const selected = ref(0);
const article = ref(null);
const summary = ref(null);
const saved = ref([]);
const summaries = ref([]);
const failed = ref(false);
const loading = ref(false);
const onlyFeeds = ref(false);
let request;
const missingIcons = ref(new Set());
const sections = {
  Feed: { title: 'Feedovi', icon: layersIcon, color: 'text-primary bg-primary/10' },
  Grupa: { title: 'Moje grupe', icon: folderIcon, color: 'text-warning bg-warning/10' },
  Stranica: { title: 'Brzi pristup', color: 'text-base-content/75 bg-base-content/5' },
  Izvor: { title: 'Izvori', color: 'bg-base-content/5' },
  Spremljeno: { title: 'Spremljeno', icon: bookmarkIcon, color: 'text-accent bg-accent/10' },
  Summary: { title: 'AI sažeci', icon: sparklesIcon, color: 'text-secondary bg-secondary/10' },
  Vijest: { title: 'Vijesti', icon: newspaperIcon, color: 'text-info bg-info/10' }
};
const pages = [
  ['Spremljeni članci', '/bookmarks', bookmarkIcon],
  ['Moji interesi', '/taste', heartIcon],
  ['Uredi izvore', '/settings/feeds', slidersHorizontalIcon],
  ['Postavke', '/settings', settingsIcon],
  ['Profil i sigurnost', '/profile', shieldIcon]
];

const results = computed(() => {
  const found = [];
  const term = normalize(query.value.trim());
  function add(label, kind, target, detail = '', icon = sections[kind].icon, hint = '') {
    if (normalize(label + ' ' + detail).includes(term)) found.push({ label, kind, target, icon, hint });
  }
  add('NewsCombo', 'Feed', 'combo', '', newspaperIcon);
  add('Svi feedovi', 'Feed', 'all');
  add('AI sažetak', 'Feed', 'ai-summary', '', sparklesIcon);
  const { sources, matches, sourcesFirst } = searchFeeds(feeds.categories.slice(1), feeds.availableFeeds, term);
  function addSources() {
    for (const { feed } of sources) {
      found.push({ label: feed.name, kind: 'Izvor', target: feed.id, hint: feed.domain });
    }
  }
  if (sourcesFirst) addSources();
  for (const { group, hint } of matches) {
    found.push({ label: group.name, kind: 'Grupa', target: group.id, icon: folderIcon, hint });
  }
  if (!onlyFeeds.value) {
    for (const [label, path, icon] of pages) add(label, 'Stranica', path, '', icon);
  }
  if (!sourcesFirst) addSources();
  if (!term || onlyFeeds.value) return found;
  for (const item of saved.value) add(item.title, 'Spremljeno', item, item.body);
  for (const item of summaries.value) {
    const data = item.summary;
    if (!data) continue;
    let text = '';
    for (const section of data.sections || []) {
      text += ' ' + section.category + ' ' + section.summary;
      for (const story of section.topArticles || []) text += ' ' + story.title;
    }
    add(data.headline, 'Summary', data, text);
  }
  const seen = new Set();
  for (const item of [...active.cachedNews.value, ...all.cachedNews.value]) {
    if (seen.has(item.guid)) continue;
    seen.add(item.guid);
    add(item.title, 'Vijest', item, item.description + ' ' + item.source, newspaperIcon, item.source);
  }
  return found;
});

async function fetchList(path, target, signal) {
  try {
    const response = await fetch(API_URL + path, { signal, headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } });
    if (!response.ok) {
      if (!signal.aborted) failed.value = true;
      return;
    }
    const data = await response.json();
    if (!signal.aborted && Array.isArray(data)) target.value = data;
  } catch {
    if (!signal.aborted) failed.value = true;
  }
}

async function open(quick) {
  if (dialog.value.open || article.value || document.querySelector('dialog[open], .modal-open')) return;
  onlyFeeds.value = quick;
  query.value = '';
  selected.value = 0;
  summary.value = null;
  failed.value = false;
  saved.value = [];
  summaries.value = [];
  if (list.value) list.value.scrollTop = 0;
  dialog.value.showModal();
  input.value.focus();
  loading.value = !quick;
  if (quick) return;
  request = new AbortController();
  const signal = request.signal;
  await Promise.all([
    fetchList('/bookmarks', saved, signal),
    fetchList('/api/ai-grupa/summaries', summaries, signal),
    all.fetchNews('all').catch(() => { if (!signal.aborted) failed.value = true; })
  ]);
  if (!signal.aborted) loading.value = false;
}

function choose(item) {
  if (!item) return;
  const target = item.target;
  if (item.kind === 'Summary') {
    summary.value = target;
    return;
  }
  dialog.value.close();
  if (item.kind === 'Stranica') return router.push(target);
  if (item.kind === 'Vijest') {
    article.value = target;
    return;
  }
  if (item.kind === 'Spremljeno') {
    article.value = { title: target.title, link: target.originalUrl, source: target.source,
      content: target.body, pubDate: target.publishedAt, hasFullContent: true };
    return;
  }
  const category = item.kind === 'Izvor' ? 'all' : target;
  feeds.selectCategory(category);
  reader.quickFeed = { category, id: item.kind === 'Izvor' ? target : null };
  router.push('/');
}

function shortcuts(event) {
  if (event.defaultPrevented || event.isComposing || event.altKey) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    open(false);
    return;
  }
  if (event.ctrlKey || event.metaKey || event.target.closest('input,textarea,select,[contenteditable]')) return;
  if (event.key === '/' || event.key === 'g') {
    event.preventDefault();
    open(event.key === 'g');
  }
  if (event.key === 'z' && reader.notice?.undo) reader.undoLast();
}

async function move(step) {
  const length = results.value.length;
  if (!length) return;
  selected.value = (selected.value + step + length) % length;
  await nextTick();
  dialog.value?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
}
const list = ref(null);
watch(query, () => {
  selected.value = 0;
  if (list.value) list.value.scrollTop = 0;
});
onMounted(() => window.addEventListener('keydown', shortcuts));
onUnmounted(() => {
  request?.abort();
  window.removeEventListener('keydown', shortcuts);
});
</script>

<template>
  <div class="flex items-center gap-1 mr-1 sm:mr-3">
    <button class="btn btn-ghost btn-sm min-h-10" aria-label="Pretraži" title="Pretraži (Ctrl / ⌘ K)" @click="open(false)">
      <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <kbd class="kbd kbd-sm hidden lg:inline-flex">⌘ K</kbd>
    </button>
  </div>
  <Teleport to="body">
    <dialog ref="dialog" class="modal" aria-label="Brzi pristup" @close="request?.abort()" @click.self="dialog.close()">
      <section class="modal-box max-w-xl p-0 flex flex-col max-h-[82dvh]">
        <header class="flex items-center gap-3 px-4 py-2 border-b border-base-content/10 focus-within:border-primary">
          <button v-if="summary" class="btn btn-sm" @click="summary = null">← Natrag</button>
          <Icon v-else :icon="searchIcon" class="size-5 opacity-65" />
          <input v-show="!summary" ref="input" type="search" class="h-10 flex-1 min-w-0 bg-transparent outline-none text-base"
            role="combobox" aria-controls="quick-results" :aria-expanded="!summary"
            :aria-activedescendant="results[selected] ? 'result-' + selected : undefined" v-model="query"
            :placeholder="onlyFeeds ? 'Pronađi grupu ili izvor' : 'Pretraži NewsCombo…'" aria-label="Upiši pojam"
            @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="choose(results[selected])">
          <button class="btn btn-circle btn-ghost btn-sm ml-auto" aria-label="Zatvori pretragu" @click="dialog.close()">✕</button>
        </header>
        <div v-if="summary" class="overflow-y-auto space-y-4 p-5">
          <h2 class="text-xl font-bold">{{ summary.headline }}</h2>
          <section v-for="part in summary.sections" :key="part.category">
            <h3 class="font-bold">{{ part.category }}</h3><p>{{ part.summary }}</p>
            <a v-for="story in part.topArticles" :key="story.link" class="link block mt-2" :href="safeArticleUrl(story.link)" target="_blank" rel="noopener noreferrer">{{ story.title }} ↗</a>
          </section>
        </div>
        <div v-else ref="list" id="quick-results" class="overflow-y-auto overscroll-contain p-2" role="listbox" aria-label="Rezultati">
          <template v-for="(item, index) in results" :key="index">
            <h3 v-if="results[index - 1]?.kind !== item.kind" role="presentation"
              class="px-3 pt-3 pb-1.5 text-xs font-semibold tracking-wider uppercase text-base-content/60"
              :class="{ 'mt-2 border-t border-base-content/10': index > 0 }">
              {{ sections[item.kind].title }}
            </h3>
            <button :id="'result-' + index" role="option" :aria-selected="selected === index" tabindex="-1"
              class="flex w-full rounded-field items-center gap-3 px-3 py-1.5 min-h-11 text-left cursor-pointer scroll-mt-10"
              :class="selected === index ? 'bg-primary/15' : 'hover:bg-base-content/5'"
              @click="choose(item)">
              <span class="grid size-8 shrink-0 place-items-center rounded-field"
                :class="item.target === 'combo' ? 'text-[#f7441f] bg-[#f7441f]/10' : sections[item.kind].color">
                <template v-if="item.kind === 'Izvor'">
                  <img v-if="item.hint && !missingIcons.has(item.hint)" :key="item.hint" :src="faviconUrl(item.hint)"
                    alt="" class="size-5 rounded-sm object-contain" loading="lazy" referrerpolicy="no-referrer"
                    @error="missingIcons.add(item.hint)" />
                  <span v-else aria-hidden="true" class="text-sm font-bold uppercase">{{ item.label.slice(0, 1) }}</span>
                </template>
                <Icon v-else :icon="item.icon" class="size-[1.125rem]" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="line-clamp-2 text-sm font-medium wrap-anywhere">{{ item.label }}</span>
                <span v-if="item.hint" class="block truncate text-xs text-base-content/65">{{ item.hint }}</span>
              </span>
              <Icon v-if="selected === index" :icon="cornerDownLeftIcon" class="size-4 shrink-0 opacity-75" />
            </button>
          </template>
          <p v-if="!results.length && !loading" class="p-5 text-center">Nema rezultata.</p>
        </div>
        <footer class="border-t border-base-300 px-4 py-3 text-xs opacity-75" :class="{ 'hidden sm:block': !loading && !failed }">
          <span v-if="loading">Učitavam…</span><span v-else-if="failed">Dio rezultata nije dostupan.</span>
          <span v-else class="hidden sm:flex items-center gap-2">
            <kbd class="kbd kbd-xs">↑</kbd><kbd class="kbd kbd-xs">↓</kbd> Odaberi
            <kbd class="kbd kbd-xs ml-2">Enter</kbd> Otvori
            <kbd class="kbd kbd-xs ml-auto">Esc</kbd> Zatvori
          </span>
        </footer>
      </section>
    </dialog>
  </Teleport>
  <NewsModal :news-item="article" :is-open="!!article" @close="article = null" />
</template>
