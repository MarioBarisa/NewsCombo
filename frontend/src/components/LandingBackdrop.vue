<script setup>
defineProps({ paused: Boolean, liked: Boolean, saved: Boolean });
</script>

<template>
  <div :data-paused="paused" :data-liked="liked" :data-saved="saved" class="backdrop absolute inset-0 -z-10 pointer-events-none overflow-hidden" aria-hidden="true">
    <div class="paper fixed inset-0"></div>
    <div class="illustrations">
      <svg class="source" viewBox="0 0 360 340" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path class="route" d="M-50 86C46 68 90 204 62 233S10 176 85 184C172 193 208 321 301 261Q323 246 343 242"/>
        <circle cx="343" cy="242" r="4" fill="currentColor"/>
        <g class="float">
          <g transform="rotate(-12 158 166)">
            <rect class="sheet" x="90" y="82" width="146" height="180" rx="14" transform="rotate(10 163 172)"/>
            <rect class="sheet" x="78" y="75" width="146" height="180" rx="14"/>
            <path class="ink" d="M94 94h60m10 0h8"/>
            <rect x="94" y="109" width="114" height="77" rx="6" fill="currentColor" opacity=".12"/>
            <circle cx="181" cy="130" r="10" fill="#ff693d"/>
            <path d="M94 165l29-30 30 30 13-13 42 23v5q0 6-6 6H100q-6 0-6-6Z" fill="currentColor" opacity=".45"/>
            <path d="M94 176l32-21 22 17 30-22 30 21v9q0 6-6 6H100q-6 0-6-6Z" fill="currentColor"/>
            <path class="ink" d="M95 202h110m-110 14h94m-94 14h61"/>
          </g>
          <g transform="translate(40 104) rotate(-17)">
            <rect width="52" height="52" rx="14" fill="#f74420"/>
            <path d="M14 14a24 24 0 0 1 24 24M14 24a14 14 0 0 1 14 14" stroke="white" stroke-width="4"/>
            <circle cx="16" cy="36" r="3" fill="white"/>
          </g>
        </g>
        <path class="twinkle" fill="currentColor" d="M257 37q2 19 18 21-16 2-18 20-2-18-18-20 16-2 18-21"/>
        <path d="M244 166l14-10m-9 22 20-1m-21 12 11 8" stroke="#ff673d" stroke-width="4"/>
        <circle cx="124" cy="298" r="4" fill="currentColor"/>
      </svg>

      <svg class="collection" viewBox="0 0 360 340" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path class="route" d="M17 246C32 245 92 209 70 180S25 248 140 238C241 230 265 79 395 105"/>
        <circle cx="17" cy="246" r="4" fill="currentColor"/>
        <g class="float">
          <g transform="rotate(11 202 156)">
            <rect class="sheet" x="116" y="69" width="167" height="170" rx="16" transform="rotate(-10 200 155)"/>
            <rect class="sheet" x="126" y="69" width="167" height="170" rx="16"/>
            <path class="ink" d="M144 89h54"/>
            <g class="ribbon">
              <path d="M245 69v43l14-9 14 9V69Z" fill="#f74420"/>
              <path d="m252 84 5 5 9-10" stroke="white" stroke-width="3" class="check"/>
            </g>
            <g v-for="i in 3" :key="i" :transform="`translate(144 ${71 + i * 40})`">
              <rect width="32" height="29" rx="6" fill="currentColor" :opacity="1 - (i - 1) * 0.25"/>
              <path class="ink" d="M46 8h52M46 21h78"/>
            </g>
          </g>
          <g class="heart">
            <path class="rays" stroke="#ff653d" stroke-width="4" d="M78 237l-12 3m22 16-9 10m28 0-3 13"/>
            <circle class="sheet" cx="117" cy="228" r="30"/>
            <path fill="#ff653d" d="M117 245l-16-16c-11-14 8-24 16-13 8-11 27-1 16 13Z"/>
          </g>
        </g>
        <path class="twinkle" fill="currentColor" d="M79 73q3 21 21 24-18 2-21 23-3-21-21-23 18-3 21-24"/>
        <path stroke="currentColor" stroke-width="4" d="M271 264v18m-9-9h18"/>
        <circle cx="191" cy="37" r="4" fill="#ff653d"/>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  color: color-mix(in oklab, var(--color-primary) 72%, var(--color-base-content));
}

.paper {
  background-image: radial-gradient(circle, currentColor 1.1px, transparent 1.3px);
  background-size: 24px 24px;
  mask-image: linear-gradient(90deg, black, transparent 37% 63%, black);
  opacity: 0.24;
}

.illustrations {
  position: absolute;
  inset: 0;
  height: 26rem;
}

svg {
  position: absolute;
  top: 50%;
  translate: 0 -50%;
  width: min(27%, 24rem, (100% - 34rem) / 2);
  overflow: visible;
}

.source { right: max(73%, 50% + 17rem); }
.collection { left: max(73%, 50% + 17rem); }

.sheet {
  fill: var(--color-base-200);
  stroke: color-mix(in oklab, var(--color-base-content) 32%, var(--color-base-200));
  stroke-width: 2;
}

.float {
  filter: drop-shadow(0 10px 12px rgb(0 0 0 / 0.15));
}

.heart, .ribbon {
  transform-box: fill-box;
  transform-origin: center;
}

.ribbon { transform-origin: top; }
.rays, .check { opacity: 0; }

.backdrop[data-liked="true"] .rays,
.backdrop[data-saved="true"] .check {
  opacity: 1;
}

.ink {
  stroke: var(--color-base-content);
  stroke-width: 6;
  opacity: 0.48;
}

.route {
  stroke: currentColor;
  stroke-width: 2;
  stroke-dasharray: 4 9;
  opacity: 0.7;
}

@media (max-width: 1000px) {
  .source { right: auto; left: 0; }
  .collection { left: auto; right: 0; }
  svg { width: 21%; }
  svg { top: 77%; }
}

@media (max-width: 639px) {
  svg { top: 4.5rem; width: min(30%, 7.5rem); }
  .source { left: 1%; }
  .collection { right: 1%; }
}

@media (prefers-reduced-motion: no-preference) {
  .paper {
    inset: -24px;
    animation: scroll-paper 12s linear infinite;
  }

  .float {
    animation: hover-card 5s ease-in-out infinite alternate;
    transform-origin: center;
  }

  .collection .float { animation-delay: -4s; }

  .route { animation: flow 6s linear infinite; }

  .twinkle {
    transform-box: fill-box;
    transform-origin: center;
    animation: pulse 4s ease-in-out infinite;
  }

  .collection .twinkle { animation-delay: -2s; }

  .backdrop[data-paused="false"][data-liked="true"] .heart {
    animation: beat 550ms ease-out;
  }

  .backdrop[data-paused="false"][data-saved="true"] .ribbon {
    animation: mark 500ms ease-out;
  }

  .backdrop[data-paused="true"] * { animation-play-state: paused; }

  @keyframes beat {
    35% { transform: scale(1.3) rotate(-8deg); }
    65% { transform: scale(0.94); }
  }

  @keyframes mark {
    35% { transform: scaleY(1.42); }
    65% { transform: scaleY(0.9); }
  }

  @keyframes scroll-paper {
    to { transform: translateY(24px); }
  }

  @keyframes hover-card {
    from { transform: translateY(-10px) rotate(-3deg); }
    to { transform: translateY(12px) rotate(3deg); }
  }

  @keyframes flow {
    to { stroke-dashoffset: -130; }
  }

  @keyframes pulse {
    45%, 65% { transform: scale(1); }
    55% { transform: scale(1.22); }
  }
}
</style>
