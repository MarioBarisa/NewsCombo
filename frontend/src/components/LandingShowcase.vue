<template>
  <section class="demo" aria-labelledby="showcase-title">
    <div class="rounded-2xl bg-base-200 border border-base-content/15 shadow-xl shadow-base-300/50 overflow-hidden">
      <div class="flex justify-between items-center gap-2 px-3 min-h-11 sm:min-h-16 sm:px-4">
        <h2 id="showcase-title" class="text-sm sm:text-xl font-bold tracking-tight">
          Isprobaj NewsCombo
        </h2>
        <button v-if="hasInteractions || !newestFirst" type="button" class="btn btn-ghost btn-sm max-sm:h-10 px-1" aria-label="Vrati primjer na početak" @click="resetDemo">↺ Ponovi</button>
        <span v-else class="text-xs text-base-content/65">Bez prijave<span class="hidden sm:inline"> · 4 ogledna članka</span></span>
      </div>
      <div class="grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div class="grid grid-cols-4 lg:grid-cols-1 lg:gap-2 gap-1 px-2 sm:px-3 pb-2 sm:pb-3 lg:p-4 lg:border-t lg:border-r border-base-content/10" role="group" aria-label="Isprobaj značajke">
          <button v-for="feature in features" :key="feature.id" type="button"
            class="btn relative max-sm:flex-col h-11 sm:h-10 px-0 sm:px-1 text-[11px] min-[375px]:text-xs gap-0.5 sm:gap-1.5 lg:h-auto lg:px-4 lg:text-sm lg:text-left lg:justify-start lg:items-start lg:py-4 lg:gap-3 lg:whitespace-normal"
            :class="activeFeature === feature.id ? 'btn-primary' : 'btn-ghost'"
            :aria-pressed="activeFeature === feature.id" @click="activeFeature = feature.id">
            <svg class="size-4 shrink-0 lg:size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path :d="feature.icon" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>
              <span v-if="feature.short" class="sm:hidden">{{ feature.short }}</span>
              <span :class="{ 'hidden sm:inline': feature.short }">{{ feature.label }}</span>
              <span v-if="feature.id === 'saved' && savedIds.length" class="badge badge-xs max-sm:absolute max-sm:top-0 max-sm:right-0">{{ savedIds.length }}</span>
              <span class="hidden lg:block mt-1.5 text-xs leading-relaxed font-normal opacity-85">{{ feature.summary }}</span>
            </span>
          </button>
        </div>
        <div class="bg-base-100 border-t border-base-content/10">
          <div class="flex items-center justify-between flex-wrap gap-2 px-3 sm:px-5 py-0 sm:py-2 min-h-10 sm:min-h-14"
            :class="{ 'max-sm:hidden': activeFeature === 'ai' }">
            <h3 class="font-semibold text-sm" :class="{ 'max-sm:hidden': activeFeature === 'timeline' }" :key="activeFeature">{{ currentFeature.previewTitle }}</h3>
            <span v-if="activeFeature === 'timeline'" class="text-xs text-base-content/65 sm:hidden">{{ articles.length }} članka</span>
            <div v-if="activeFeature === 'timeline'" class="join" role="group" aria-label="Redoslijed vijesti">
              <button type="button" class="btn btn-sm join-item max-sm:px-2 max-sm:h-8" :class="newestFirst ? 'btn-neutral' : 'btn-ghost'"
                :aria-pressed="newestFirst" @click="newestFirst = true">Najnovije</button>
              <button type="button" class="btn btn-sm join-item max-sm:px-2 max-sm:h-8" :class="!newestFirst ? 'btn-neutral' : 'btn-ghost'"
                :aria-pressed="!newestFirst" @click="newestFirst = false">Najstarije</button>
            </div>
            <span v-else-if="activeFeature === 'combo'" class="badge badge-secondary badge-soft badge-sm">Reakcije: {{ reactionCount }}</span>
            <span v-else-if="activeFeature === 'ai'" class="badge badge-ghost badge-sm">Primjer sažetka</span>
            <span v-else class="badge badge-ghost badge-sm">{{ savedIds.length }} spremljeno</span>
          </div>

          <div ref="feed" class="sm:h-91 lg:h-104 sm:overflow-y-auto focus-visible:outline-2 focus-visible:outline-primary focus-visible:-outline-offset-2" tabindex="0" role="region" :aria-label="currentFeature.previewTitle">
            <div v-if="activeFeature === 'ai'" class="summary px-4 pt-3 pb-2 sm:p-5 space-y-3 sm:space-y-4">
              <div class="hidden sm:flex items-center gap-2 text-primary text-sm font-semibold">
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path :d="features[2].icon" stroke-linecap="round" stroke-linejoin="round" /></svg>
                AI Daily Spotlight
              </div>
              <h4 class="font-bold text-base sm:text-xl tracking-tight"><span class="sm:hidden">Primjer dnevnog sažetka</span><span class="hidden sm:inline">Tehnologija, gradovi i nove ideje</span></h4>
              <div class="border-l-2 sm:border-l-4 border-primary pl-3 sm:pl-4 space-y-1 sm:space-y-2">
                <p class="text-sm font-semibold text-(--landing-ink) sm:text-primary">Tehnologija</p>
                <p class="text-sm text-base-content/75">Otvoreni kod povezuje programere, a novi alati olakšavaju razvoj weba.</p>
                <button type="button" class="link link-hover text-sm text-left max-sm:min-h-9 max-sm:font-medium" @click="openArticle(articles[1])">Otvoreni kod: alati za razvoj weba ↗</button>
              </div>
              <div class="border-l-2 sm:border-l-4 border-secondary pl-3 sm:pl-4 space-y-1 sm:space-y-2">
                <p class="text-sm font-semibold text-secondary">Znanost</p>
                <p class="text-sm text-base-content/75">Zeleni prostori mijenjaju svakodnevicu u gradovima.</p>
                <button type="button" class="link link-hover text-sm text-left max-sm:min-h-9 max-sm:font-medium" @click="openArticle(articles[0])">Kako gradovi postaju zeleniji ↗</button>
              </div>
            </div>

            <div v-else class="h-full">
              <div v-if="activeFeature === 'saved' && !savedIds.length" class="summary flex flex-col items-center justify-center text-center min-h-full p-6 gap-3 max-sm:min-h-44">
                <svg class="h-10 w-10 text-primary/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path :d="features[3].icon" stroke-linecap="round" stroke-linejoin="round" /></svg>
                <p class="font-semibold">Nema spremljenih članaka.</p>
                <button type="button" class="btn btn-sm btn-outline" @click="activeFeature = 'timeline'">Odaberi članak i spremi ga</button>
              </div>
              <TransitionGroup v-else tag="ol" class="divide-y divide-base-content/10" aria-label="Primjer vijesti" move-class="motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out">
                <li v-for="article in visibleArticles" :key="article.id" class="px-3 sm:px-5 py-2 sm:py-3 transition-colors hover:bg-base-200/50"
                  :class="{ 'bg-primary/10': activeFeature === 'combo' && article.category === lastReactedCategory }">
                  <div class="story flex items-center gap-3 sm:gap-4">
                    <button type="button" class="shrink-0 rounded-lg sm:rounded-xl overflow-hidden" :aria-label="`Otvori članak: ${article.title}`" @click="openArticle(article)">
                      <img :src="article.imageUrl" alt="" width="112" height="96" class="w-16 h-16! min-[375px]:w-18 min-[375px]:h-18! sm:w-28 sm:h-24! lg:w-36 lg:h-28! object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-110" />
                    </button>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center flex-wrap gap-2 text-xs">
                        <span class="font-semibold text-(--landing-ink)">{{ article.category }}</span>
                        <time class="tabular-nums text-base-content/60" :datetime="article.pubDate">{{ article.time }}</time>
                        <span v-if="activeFeature === 'combo' && hasEnoughData(demoProfile)" class="badge badge-soft badge-xs" :class="scoreBadge(article._combo.pct)">{{ article._combo.pct }}%</span>
                      </div>
                      <button type="button" class="block min-h-6 text-left font-bold text-sm sm:text-base leading-snug hover:text-primary mt-0.5 sm:my-1" @click="openArticle(article)">{{ article.title }}</button>
                      <p class="hidden lg:block text-sm text-base-content/70 mb-1">{{ article.description }}</p>
                      <div class="flex items-center justify-between -ml-2.5 sm:-ml-2 max-sm:-mb-1">
                        <div class="flex gap-0 sm:gap-1">
                          <button type="button" class="btn btn-sm btn-circle max-sm:size-10"
                            :class="likedIds.includes(article.id) ? 'btn-error' : 'btn-ghost'"
                            :aria-pressed="likedIds.includes(article.id)" :aria-label="`Sviđa mi se: ${article.title}`" @click="toggleLike(article)">
                            <svg class="size-4" viewBox="0 0 24 24" :fill="likedIds.includes(article.id) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                          </button>
                          <button type="button" class="btn btn-sm btn-circle max-sm:size-10"
                            :class="dislikedIds.includes(article.id) ? 'btn-neutral' : 'btn-ghost'"
                            :aria-pressed="dislikedIds.includes(article.id)" :aria-label="`Ne sviđa mi se: ${article.title}`" @click="toggleDislike(article)">
                            <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                          <button type="button" class="btn btn-sm btn-circle max-sm:size-10"
                            :class="savedIds.includes(article.id) ? 'btn-primary' : 'btn-ghost'"
                            :aria-pressed="savedIds.includes(article.id)" :aria-label="`Spremi članak: ${article.title}`" @click="toggleSave(article)">
                            <svg class="size-4" viewBox="0 0 24 24" :fill="savedIds.includes(article.id) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                          </button>
                        </div>
                        <button type="button" class="btn btn-sm btn-ghost max-sm:h-10 px-1 text-xs inline-flex motion-safe:hover:translate-x-0.5" @click="openArticle(article)">Čitaj ↗</button>
                      </div>
                    </div>
                  </div>
                </li>
              </TransitionGroup>
            </div>
          </div>
        </div>
      </div>
      <div class="flex items-center justify-between gap-2 px-3 sm:px-5 min-h-11 sm:min-h-12 py-1 sm:py-2 text-xs text-base-content/75 border-t border-base-content/10">
        <p role="status" :class="{ 'max-sm:sr-only': compactFooter }">{{ feedback || currentFeature.hint }}</p>
        <a :href="algorithmHref" class="link link-hover text-(--landing-ink) font-semibold shrink-0 max-sm:flex max-sm:min-h-10 max-sm:items-center"
          :class="{ 'max-sm:mx-auto': compactFooter }">
          <span class="hidden sm:inline">Usporedi poredak ↓</span>
          <span class="sm:hidden">{{ compactFooter ? 'Usporedi poredak ↓' : 'Poredak ↓' }}</span>
        </a>
      </div>
    </div>

    <dialog ref="articleDialog" class="modal" aria-labelledby="demo-article-title">
      <div class="modal-box max-w-4xl w-[96%] max-h-[92dvh] max-sm:w-full p-0 flex flex-col overflow-hidden rounded-2xl shadow-2xl">
        <form method="dialog"><button class="btn btn-sm btn-circle max-sm:size-11 btn-ghost absolute right-3 top-3 z-10 bg-base-200/80" aria-label="Zatvori članak">✕</button></form>
        <template v-if="selectedArticle">
          <div class="min-h-0 overflow-y-auto flex-1">
            <article class="px-4 sm:px-8 md:px-12 py-4 sm:py-8 md:py-10">
              <img :src="selectedArticle.fullImageUrl" :alt="selectedArticle.title" width="1000" height="560" class="w-full max-h-80 object-cover rounded-xl mb-6" />
              <header class="mb-6">
                <h3 id="demo-article-title" class="text-2xl sm:text-4xl font-bold leading-snug tracking-tight">{{ selectedArticle.title }}</h3>
                <div class="flex flex-wrap items-center gap-3 text-sm text-base-content/60 mt-4">
                  <span class="font-semibold">{{ selectedArticle.source }}</span>
                  <span>{{ selectedArticle.time }}</span>
                  <span class="badge badge-info badge-soft badge-sm">Primjer članka</span>
                </div>
              </header>
              <p class="text-base sm:text-lg font-medium text-base-content/80 mb-6 p-4 bg-primary/5 border-l-4 border-primary rounded-r">{{ selectedArticle.description }}</p>
              <p class="text-base sm:text-lg leading-relaxed">{{ selectedArticle.body }}</p>
              <div class="border-t border-base-300 mt-8 pt-5"><span class="badge badge-outline">{{ selectedArticle.category }}</span></div>
            </article>
          </div>
          <div class="shrink-0 bg-base-100 border-t border-base-300 px-5 py-3 flex items-center justify-between gap-3">
            <div class="flex gap-0 sm:gap-1">
              <button type="button" class="btn btn-sm btn-circle max-sm:size-11"
                :class="likedIds.includes(selectedArticle.id) ? 'btn-error' : 'btn-ghost'"
                :aria-pressed="likedIds.includes(selectedArticle.id)" :aria-label="`Sviđa mi se: ${selectedArticle.title}`" @click="toggleLike(selectedArticle)">
                <svg class="h-4 w-4" viewBox="0 0 24 24" :fill="likedIds.includes(selectedArticle.id) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
              </button>
              <button type="button" class="btn btn-sm btn-circle max-sm:size-11"
                :class="dislikedIds.includes(selectedArticle.id) ? 'btn-neutral' : 'btn-ghost'"
                :aria-pressed="dislikedIds.includes(selectedArticle.id)" :aria-label="`Ne sviđa mi se: ${selectedArticle.title}`" @click="toggleDislike(selectedArticle)">
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
              <button type="button" class="btn btn-sm btn-circle max-sm:size-11"
                :class="savedIds.includes(selectedArticle.id) ? 'btn-primary' : 'btn-ghost'"
                :aria-pressed="savedIds.includes(selectedArticle.id)" :aria-label="`Spremi članak: ${selectedArticle.title}`" @click="toggleSave(selectedArticle)">
                <svg class="h-4 w-4" viewBox="0 0 24 24" :fill="savedIds.includes(selectedArticle.id) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
              </button>
            </div>
            <span class="text-xs text-base-content/60 hidden sm:inline">ESC za zatvaranje</span>
          </div>
        </template>
      </div>
      <form method="dialog" class="modal-backdrop"><button aria-label="Zatvori članak">Zatvori</button></form>
    </dialog>
  </section>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount, TransitionGroup } from 'vue';
import { applySignal, createEmptyProfile, hasEnoughData, rankFeed } from '../Services/recommender.js';

defineProps({ algorithmHref: String });
const emit = defineEmits(['algorithm-update']);
const activeFeature = ref('timeline');
const feedback = ref('');
const compactFooter = computed(() => !feedback.value && activeFeature.value !== 'timeline');
const feed = ref(null);
watch(activeFeature, () => {
  feed.value.scrollTop = 0;
  feedback.value = '';
}, { flush: 'sync' });

const newestFirst = ref(true);
const likedIds = ref([]);
const dislikedIds = ref([]);
const savedIds = ref([]);
const openedIds = new Set();
const lastReactedCategory = ref('');
let highlightTimer;
onBeforeUnmount(() => clearTimeout(highlightTimer));

function highlightCategory(category) {
  clearTimeout(highlightTimer);
  lastReactedCategory.value = category;
  highlightTimer = setTimeout(() => { lastReactedCategory.value = ''; }, 1000);
}
const articleDialog = ref(null);
const selectedArticle = ref(null);
const demoTime = Date.parse('2026-11-08T11:00:00+01:00');
const demoProfile = ref(createEmptyProfile(demoTime));

const features = [
  {
    id: 'timeline', label: 'Kronologija', short: 'Vijesti', previewTitle: 'Primjer vijesti',
    summary: 'Svi izvori po vremenu objave.',
    hint: 'Označi srcem za slične vijesti.',
    icon: 'M12 6v6l4 2m5-2a9 9 0 11-18 0 9 9 0 0118 0z'
  },
  {
    id: 'combo', label: 'NewsCombo', short: 'Combo', previewTitle: 'NewsCombo',
    summary: 'Redoslijed prema tvojim interesima.',
    hint: 'Srce daje prednost sličnim člancima, a × ih spušta.',
    icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z'
  },
  {
    id: 'ai', label: 'AI sažetak', previewTitle: 'AI sažetak',
    summary: 'Glavne teme na jednom mjestu.',
    hint: 'Otvori članak iz sažetka i pročitaj cijelu priču.',
    icon: 'm9 3 2.3 5.7L17 11l-5.7 2.3L9 19l-2.3-5.7L1 11l5.7-2.3L9 3zm10-2 1.1 2.9L23 5l-2.9 1.1L19 9l-1.1-2.9L15 5l2.9-1.1L19 1z'
  },
  {
    id: 'saved', label: 'Spremljeno', previewTitle: 'Spremljeni članci',
    summary: 'Tvoja zbirka za kasnije čitanje.',
    hint: 'Oznakom spremi članak ili ga ukloni iz zbirke.',
    icon: 'M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z'
  },
];

const articles = [
  { id: 1, imageUrl: '/landing/green-spaces.webp', fullImageUrl: '/landing/green-spaces.jpg', body: 'Zelene površine povezuju gradske četvrti i stvaraju prostor za odmor i susrete. Pri planiranju parkova važni su hlad, pristupačne staze i očuvanje postojećeg drveća.', title: 'Kako gradovi postaju zeleniji', source: 'Znanost', category: 'Znanost', time: '10:42', pubDate: '2026-11-08T10:42:00+01:00', link: 'https://znanost.example/gradovi', description: 'Više zelenih prostora znači više mjesta za šetnju, odmor i susrete.' },
  { id: 2, imageUrl: '/landing/development.webp', fullImageUrl: '/landing/development.jpg', body: 'Javno dostupan kod omogućuje zajednici da prouči kako alati rade i sudjeluje u njihovu razvoju. Dokumentacija, razmjena iskustava i male promjene pomažu održavanju zajedničkih projekata.', title: 'Otvoreni kod: alati za razvoj weba', source: 'Tech', category: 'Tehnologija', time: '10:35', pubDate: '2026-11-08T10:35:00+01:00', link: 'https://tech.example/otvoreni-kod', description: 'Zajednica otvorenog koda dijeli alate i znanje za razvoj weba.' },
  { id: 3, imageUrl: '/landing/culture.webp', fullImageUrl: '/landing/culture.jpg', body: 'Izložbe otvaraju prostor za susrete različitih ideja i pogleda. Kulturne ustanove predstavljaju radove umjetnika kroz stalne zbirke, gostujuće postave i razgovore s posjetiteljima.', title: 'Nove priče iz svijeta kulture', source: 'Kultura', category: 'Kultura', time: '10:28', pubDate: '2026-11-08T10:28:00+01:00', link: 'https://kultura.example/price', description: 'Knjige, izložbe i događanja mogu biti dio tvoje osobne grupe izvora.' },
  { id: 4, imageUrl: '/landing/programmers.webp', fullImageUrl: '/landing/programmers.jpg', body: 'Javno dostupan kod omogućuje zajednici da prouči kako alati rade i sudjeluje u njihovu razvoju. Dokumentacija, razmjena iskustava i male promjene pomažu održavanju zajedničkih projekata.', title: 'Otvoreni kod povezuje programere', source: 'Web', category: 'Tehnologija', time: '10:16', pubDate: '2026-11-08T10:16:00+01:00', link: 'https://web.example/otvoreni-kod', description: 'Otvoreni kod povezuje programere oko zajedničkih projekata.' },
];

const currentFeature = computed(() => {
  for (const feature of features) {
    if (feature.id === activeFeature.value) return feature;
  }
  return features[0];
});

const reactionCount = computed(() => demoProfile.value.st.likes + demoProfile.value.st.dislikes + demoProfile.value.st.opens + savedIds.value.length);
const hasInteractions = computed(() => Object.keys(demoProfile.value.src).length > 0);

const visibleArticles = computed(() => {
  const result = [];
  for (const article of articles) {
    if (activeFeature.value === 'saved' && !savedIds.value.includes(article.id)) continue;
    result.push({ ...article });
  }
  if (activeFeature.value === 'combo') return rankFeed(result, demoProfile.value, demoTime);
  if (activeFeature.value === 'timeline' && !newestFirst.value) result.reverse();
  return result;
});

let previousOrder = articles;

function updateAlgorithm(article, signal, sample = false) {
  let profile = demoProfile.value;
  if (sample) {
    profile = createEmptyProfile(demoTime);
    applySignal(profile, 'heart', article, demoTime);
  }

  const copies = [];
  for (const item of articles) copies.push({ ...item });
  const ranked = rankFeed(copies, profile, demoTime);
  emit('algorithm-update', {
    title: article.title,
    category: article.category,
    signal,
    liked: likedIds.value.length > 0,
    saved: savedIds.value.length > 0,
    sample,
    before: previousOrder,
    after: ranked,
  });
  if (!sample) previousOrder = ranked;
}

function showSample() {
  previousOrder = articles;
  updateAlgorithm(articles[1], 'heart', true);
}

onMounted(showSample);

function scoreBadge(pct) {
  if (pct >= 65) return 'badge-success';
  if (pct >= 40) return 'badge-warning';
  return 'badge-ghost';
}

function toggleLike(article) {
  if (activeFeature.value === 'timeline') activeFeature.value = 'combo';
  highlightCategory(article.category);
  const dislikeIndex = dislikedIds.value.indexOf(article.id);
  if (dislikeIndex !== -1) {
    dislikedIds.value.splice(dislikeIndex, 1);
    applySignal(demoProfile.value, 'undislike', article, demoTime);
  }
  const index = likedIds.value.indexOf(article.id);
  if (index === -1) {
    likedIds.value.push(article.id);
    applySignal(demoProfile.value, 'heart', article, demoTime);
    feedback.value = `Više interesa za temu: ${article.category}.`;
  } else {
    likedIds.value.splice(index, 1);
    applySignal(demoProfile.value, 'unheart', article, demoTime);
    feedback.value = 'Srce je uklonjeno.';
  }
  updateAlgorithm(article, likedIds.value.includes(article.id) ? 'heart' : 'undo');
}

function toggleDislike(article) {
  if (activeFeature.value === 'timeline') activeFeature.value = 'combo';
  highlightCategory(article.category);
  const index = dislikedIds.value.indexOf(article.id);
  if (index === -1) {
    dislikedIds.value.push(article.id);
    const likeIndex = likedIds.value.indexOf(article.id);
    if (likeIndex !== -1) {
      likedIds.value.splice(likeIndex, 1);
      applySignal(demoProfile.value, 'unheart', article, demoTime);
    }
    applySignal(demoProfile.value, 'dislike', article, demoTime);
    feedback.value = `Manje interesa za temu: ${article.category}.`;
  } else {
    dislikedIds.value.splice(index, 1);
    applySignal(demoProfile.value, 'undislike', article, demoTime);
    feedback.value = 'Dislike je uklonjen.';
  }
  updateAlgorithm(article, dislikedIds.value.includes(article.id) ? 'dislike' : 'undo');
}

function toggleSave(article) {
  const index = savedIds.value.indexOf(article.id);
  if (index === -1) {
    savedIds.value.push(article.id);
    applySignal(demoProfile.value, 'bookmark', article, demoTime);
    feedback.value = 'Članak je spremljen. Pronađi ga u prikazu „Spremljeno”.';
  } else {
    savedIds.value.splice(index, 1);
    applySignal(demoProfile.value, 'unbookmark', article, demoTime);
    feedback.value = 'Članak je uklonjen iz spremljenih.';
  }
  updateAlgorithm(article, savedIds.value.includes(article.id) ? 'bookmark' : 'undo');
}

function openArticle(article) {
  selectedArticle.value = article;
  if (!openedIds.has(article.id)) {
    openedIds.add(article.id);
    applySignal(demoProfile.value, 'open', article, demoTime);
    feedback.value = 'Članak je otvoren. Provjeri kako to utječe na poredak.';
    updateAlgorithm(article, 'open');
  }
  articleDialog.value.showModal();
}

function resetDemo() {
  clearTimeout(highlightTimer);
  lastReactedCategory.value = '';
  likedIds.value = [];
  dislikedIds.value = [];
  savedIds.value = [];
  openedIds.clear();
  activeFeature.value = 'timeline';
  newestFirst.value = true;
  demoProfile.value = createEmptyProfile(demoTime);
  feedback.value = 'Primjer je vraćen na početak.';
  showSample();
}
</script>

<style scoped>
@media (width < 40rem) {
  .join .btn-neutral {
    background: var(--color-base-300);
    color: var(--color-base-content);
    border-color: transparent;
    box-shadow: none;
    text-shadow: none;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .demo, .story, .summary, h3 {
    animation: arrive 480ms ease-out backwards;
  }

  li:nth-child(2) .story { animation-delay: 90ms; }
  li:nth-child(3) .story { animation-delay: 180ms; }
  li:nth-child(4) .story { animation-delay: 270ms; }

  @keyframes arrive {
    from { opacity: 0; transform: translateY(14px); }
  }
}
</style>
