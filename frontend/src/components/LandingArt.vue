<template>
  <div class="section-art grid place-items-center absolute inset-y-0 pointer-events-none"
    :class="right ? 'left-full' : 'right-full'" aria-hidden="true">
    <svg class="trail absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path v-if="step === 'add'" d="M50 0V50"/>
      <path v-else-if="step !== 'read'" d="M50 0 C50 19 18 27 50 50"/>
      <path v-if="step !== 'add'" d="M50 50 C82 73 50 81 50 100"/>
    </svg>
    <svg v-if="step !== 'add'" class="trail bridge" :class="{ reverse: right }"
      viewBox="0 0 1000 100" preserveAspectRatio="none">
      <path v-if="step === 'read'" d="M0 0 C0 88 102 44 208 44 S337 78 372 55 C408 26 355 12 365 49 S558 54 689 45 S1000 25 1000 100"/>
      <path v-else-if="step === 'react'" d="M0 0 C0 78 122 40 256 47 S480 74 655 48 S1000 22 1000 100"/>
      <path v-else-if="step === 'group'" d="M0 0 C0 82 110 49 240 44 S562 22 610 51 C645 79 588 89 598 52 S753 53 853 55 S1000 30 1000 100"/>
      <path v-else d="M0 0 C0 82 140 56 280 43 S530 62 706 53 S1000 24 1000 100"/>
    </svg>
    <svg ref="art" class="illustration" :class="{ visible }" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3"
      stroke-linecap="round" stroke-linejoin="round">
      <path v-if="step === 'group'" d="M17 86V33q0-5 5-5h22l9 9h43q5 0 5 5v44Z" fill="currentColor"/>
      <g v-if="step === 'sync'">
        <rect x="30" y="9" width="60" height="102" rx="10" class="paper"/>
        <path d="M54 17h12m-12 86h12" class="ink"/>
      </g>

      <g :transform="step === 'sync' ? 'translate(18 18) scale(.7)' : 'rotate(-6 60 60)'">
        <g :key="group" :class="{ insert: group }">
          <rect x="27" y="18" width="66" :height="step === 'group' ? 70 : 84" rx="8" class="paper"/>
          <path class="ink" d="M37 29h23m-23 45h45M37 84h31"/>
          <rect x="37" y="38" width="46" height="27" rx="3" fill="currentColor" opacity=".16" stroke="none"/>
          <circle cx="72" cy="46" r="4" class="orange"/>
          <path d="m37 58 12-12 13 12 7-6 14 9v4H37Z" stroke="none" fill="currentColor"/>
        </g>
      </g>

      <g v-if="step === 'read'" class="detail">
        <circle cx="78" cy="70" r="16" class="paper"/>
        <path d="m90 82 13 13" stroke-width="7" stroke="#ff653d"/>
        <path d="M71 66h14m-14 8h9" class="ink"/>
      </g>
      <g v-else-if="step === 'react'" :key="signal" class="detail">
        <circle cx="86" cy="82" r="21" class="paper"/>
        <path v-if="signal === 'dislike'" d="m78 74 16 16m0-16L78 90" stroke="#ff653d" stroke-width="5"/>
        <path v-else-if="signal === 'bookmark'" d="M77 70h18v25l-9-6-9 6Z" class="orange"/>
        <path v-else-if="signal === 'open'" d="m78 90 16-16m-14 0h14v14" stroke="#ff653d" stroke-width="4"/>
        <path v-else-if="signal === 'undo'" d="M75 79h14a7 7 0 0 1 0 14h-6m-2-20-6 6 6 6" stroke="#ff653d"/>
        <path v-else d="M86 96 73 83C64 71 79 64 86 74 93 64 108 71 99 83Z" class="orange"/>
      </g>
      <g v-else-if="step === 'group'">
        <path d="m17 92 6-33q1-4 5-4h73q5 0 4 5l-7 34q-1 5-6 5H23q-7 0-6-7Z" class="paper"/>
        <path d="M34 71h23" stroke="#ff653d" stroke-width="5"/>
      </g>
      <g v-else-if="step === 'sync'" class="detail">
        <circle cx="87" cy="84" r="20" class="paper"/>
        <path d="M75 81a12 12 0 0 1 21-5l-1-6m1 6-6 1M99 87a12 12 0 0 1-21 5l1 6m-1-6 6-1" stroke="#ff653d"/>
      </g>
      <g v-else-if="step === 'add'" class="detail">
        <rect x="10" y="9" width="38" height="38" rx="10" class="orange"/>
        <path d="M20 19a18 18 0 0 1 18 18M20 27a10 10 0 0 1 10 10" stroke="white"/>
        <circle cx="21" cy="36" r="2" fill="white" stroke="none"/>
        <circle cx="86" cy="83" r="18" class="paper"/>
        <path d="M77 83h18m-9-9v18" stroke-width="5"/>
      </g>
    </svg>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';

defineProps({ step: String, right: Boolean, signal: String, group: String });
const art = ref(null);
const visible = ref(false);
let observer;

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    visible.value = true;
    return;
  }
  observer = new IntersectionObserver(([entry]) => {
    visible.value = entry.intersectionRatio >= 0.35;
  }, { threshold: 0.35 });
  observer.observe(art.value);
});

onUnmounted(() => observer?.disconnect());
</script>

<style scoped>
.section-art {
  color: var(--landing-ink);
  width: calc((100cqw - 100%) / 2);
  grid-template-rows: minmax(0, 1fr);
}

.trail {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-dasharray: 4 9;
  opacity: 0.5;
  overflow: visible;
}

.trail path { vector-effect: non-scaling-stroke; }

.bridge {
  position: absolute;
  top: 100%;
  left: 50%;
  width: calc(100cqw - 100%);
  height: 5rem;
}

.reverse {
  left: auto;
  right: 50%;
  scale: -1 1;
}

.illustration {
  position: relative;
  width: min(72%, 7.5rem);
}
.paper { fill: var(--color-base-200); }
.ink { stroke: var(--color-base-content); opacity: 0.55; stroke-width: 4; }
.orange { fill: #ff653d; stroke: none; }

@media (width < 64rem) {
  .section-art {
    inset: -5rem 0 auto;
    height: 5rem;
    width: 100%;
  }

  .illustration { width: 3.75rem; }
  .trail { display: none; }

  .section-art::before, .section-art::after {
    content: "";
    position: absolute;
    width: min(25%, 7rem);
    border-top: 2px dashed currentColor;
    opacity: 0.35;
  }

  .section-art::before { right: calc(50% + 2.5rem); }
  .section-art::after { left: calc(50% + 2.5rem); }
}

@media (width < 40rem) {
  .section-art { top: -3.75rem; height: 3.75rem; }
  .illustration { width: 2.75rem; }
}

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .trail path {
      animation: trace ease-out both;
      animation-timeline: view();
      animation-range-end: 55%;
    }

    .bridge path {
      animation-name: cross;
      animation-range-end: 25%;
    }

    @keyframes trace { from { clip-path: inset(-10% -30% 100%); } to { clip-path: inset(-10% -30%); } }
    @keyframes cross { from { clip-path: inset(-10% 100% -10% -1%); } to { clip-path: inset(-10% -1%); } }
  }

  .trail { animation: flow 6s linear infinite; }
  .illustration:not(.visible) { opacity: 0; }
  .illustration.visible { animation: enter 420ms ease-out backwards; }
  .visible .detail {
    transform-box: fill-box;
    transform-origin: center;
    animation: pop 450ms 160ms ease-out backwards;
  }
  .visible .insert { animation: enter 400ms ease-out backwards; }

  @keyframes flow { to { stroke-dashoffset: -130; } }
  @keyframes enter {
    from { opacity: 0; transform: translateY(10px); }
  }
  @keyframes pop {
    from { opacity: 0; transform: scale(0.65); }
    65% { transform: scale(1.08); }
  }
}
</style>

<style>
.backdrop[data-paused="true"] ~ * .section-art svg,
.backdrop[data-paused="true"] ~ * .section-art svg * {
  animation: none;
}
</style>
