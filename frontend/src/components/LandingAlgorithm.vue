<template>
  <section class="rounded-2xl bg-primary/6 text-base-content border border-primary/20 p-3 sm:p-8 scroll-mt-6" aria-labelledby="algorithm-title">
    <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4 mb-3 sm:mb-7">
      <div>
        <h2 id="algorithm-title" class="text-xl sm:text-3xl font-bold tracking-tight">Kako tvoje reakcije utječu na poredak?</h2>
        <p class="text-sm opacity-75 mt-2">Pogledaj kako NewsCombo slaže tvoj feed. Izvorni kod je javan.</p>
      </div>
      <a href="https://github.com/MarioBarisa/NewsCombo/blob/main/frontend/src/Services/recommender.js" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm shrink-0 self-start max-sm:btn-ghost max-sm:h-10 max-sm:px-0">Pogledaj kod <span aria-hidden="true">↗</span></a>
    </div>
    <div v-if="example" class="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 sm:gap-5">
      <div class="grid gap-3 sm:gap-4">
        <div class="rounded-box bg-base-100 p-3 sm:p-4">
          <h3 class="font-semibold text-sm mb-2 sm:mb-3">{{ example.sample ? 'Primjer reakcije' : 'Tvoja zadnja radnja' }}</h3>
          <div class="flex items-center gap-3">
            <span class="signal text-2xl" :key="example.signal" :class="example.signal === 'heart' ? 'text-error' : 'text-(--landing-ink)'" aria-hidden="true">{{ signalSymbols[example.signal] }}</span>
            <p class="font-semibold text-sm">{{ example.title }}</p>
          </div>
          <p class="text-sm opacity-75 mt-2">{{ signalDescriptions[example.signal] }}</p>
        </div>
        <div class="rounded-box bg-base-100 p-3 sm:p-4">
          <h3 class="font-semibold text-sm mb-2 sm:mb-3">Kako se računaju preporuke</h3>
          <div class="flex justify-between gap-1">
            <div v-for="weight in weights" :key="weight.name">
              <p class="text-lg font-bold tabular-nums">{{ weight.percent }}%</p>
              <p class="text-xs text-base-content/70">{{ weight.name }}</p>
            </div>
          </div>
          <div class="weights flex h-2 rounded-full overflow-hidden mt-3" aria-hidden="true">
            <span v-for="weight in weights" :key="weight.name" :class="weight.color" :style="{ width: weight.percent + '%' }"></span>
          </div>
        </div>
      </div>
      <div class="rounded-box bg-base-100 p-3 sm:p-4 flex flex-col gap-3">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <h3 class="font-semibold text-sm sm:text-base">Poredak članaka</h3>
          <div class="join" role="group" aria-label="Usporedi poredak">
            <button type="button" class="btn btn-sm join-item max-sm:h-10" :class="showBefore ? 'btn-neutral' : 'btn-ghost'"
              :aria-pressed="showBefore" @click="showBefore = true">Prije</button>
            <button type="button" class="btn btn-sm join-item max-sm:h-10" :class="showBefore ? 'btn-ghost' : 'btn-neutral'"
              :aria-pressed="!showBefore" @click="showBefore = false">Poslije</button>
          </div>
        </div>
        <TransitionGroup tag="ol" class="grid grow text-sm" aria-label="Poredak članaka" move-class="motion-safe:transition-transform motion-safe:duration-500">
          <li v-for="(article, index) in order" :key="article.id" class="flex items-center gap-2 sm:gap-3 px-2 py-2 rounded-field"
            :class="{ 'bg-primary/10': article.title === example.title }">
            <span class="text-xs text-base-content/65 tabular-nums">{{ index + 1 }}.</span>
            <img class="size-10! object-cover rounded-field hidden sm:block" :src="article.imageUrl" width="40" height="40" alt="" />
            <span class="flex-1 font-medium leading-snug">{{ article.title }}</span>
            <span class="text-xs font-bold tabular-nums text-(--landing-ink)">{{ positionChange(article, index) }}</span>
          </li>
        </TransitionGroup>
        <p class="text-xs text-base-content/75" role="status">{{ result }}</p>
      </div>
    </div>
    <a v-if="example?.sample" :href="overviewHref" class="link link-hover text-sm font-semibold mt-3 sm:mt-5 inline-flex items-center max-sm:min-h-11">↑ Označi članak srcem za vlastitu usporedbu</a>
  </section>
</template>

<script setup>
import { computed, watch, ref, TransitionGroup } from 'vue';
import { COMBO_CONFIG } from '../Services/recommender.js';
const weights = [
  { name: 'Teme', percent: COMBO_CONFIG.weights.top * 100, color: 'bg-primary' },
  { name: 'Izvori', percent: COMBO_CONFIG.weights.src * 100, color: 'bg-secondary' },
  { name: 'Kategorije', percent: COMBO_CONFIG.weights.cat * 100, color: 'bg-accent' },
];
const props = defineProps({
  example: { type: Object, default: null },
  overviewHref: String,
});
const showBefore = ref(false);
watch(() => props.example, () => { showBefore.value = false; });
const order = computed(() => showBefore.value ? props.example.before : props.example.after);

function positionChange(article, index) {
  if (showBefore.value) return '';
  const previous = props.example.before.findIndex(item => item.id === article.id);
  if (previous > index) return '↑ ' + (previous - index);
  if (previous < index) return '↓ ' + (index - previous);
  return '–';
}

const result = computed(() => {
  const example = props.example;
  const title = order.value[0].title;
  if (showBefore.value) return 'Na vrhu prije radnje · ' + title;
  if (example.sample) return 'Nakon reakcije na vrhu je „' + title + '”.';
  const changed = example.after.some((item, index) => example.before[index].id !== item.id);
  if (!changed) return 'Poredak je ostao isti. Trenutni prvi članak je „' + title + '”.';
  return 'Trenutni prvi članak je „' + title + '”.';
});
const signalSymbols = { heart: '♥', dislike: '×', bookmark: '▣', open: '↗', undo: '↶' };
const signalDescriptions = {
  heart: 'Srce daje prednost sličnim člancima.',
  dislike: 'Slični članci dobivaju manji prioritet.',
  bookmark: 'Spremanje bilježi interes za temu.',
  open: 'Otvaranje ima manji utjecaj od srca.',
  undo: 'Oznaka je uklonjena.',
};
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .signal {
    animation: reveal 300ms ease-out;
  }

  @supports (animation-timeline: view()) {
    .weights {
      animation: fill ease-out both;
      animation-timeline: view();
      animation-range-end: 25%;
      transform-origin: left;
    }
  }

  @keyframes fill {
    from { transform: scaleX(0); }
  }

  @keyframes reveal {
    from { transform: scale(0.5) rotate(-25deg); }
  }
}
</style>
