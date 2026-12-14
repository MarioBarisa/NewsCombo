<template>
  <div class="container mx-auto p-6 max-w-4xl">
    <h1 class="text-3xl font-bold mb-6">Postavke</h1>

    <section class="card bg-base-200 shadow-xl mb-6">
      <div class="card-body">
        <h2 class="card-title">Čitanje</h2>
        <template v-if="reader.canSwipe">
          <label class="flex items-center justify-between gap-3 py-2">Geste na člancima
            <input type="checkbox" class="toggle toggle-primary" v-model="reader.gestures" @change="reader.save">
          </label>
          <p class="opacity-70">Povuci karticu udesno za srce ili ulijevo za spremanje.</p>
        </template>
        <button class="btn btn-sm btn-outline w-fit mt-2" :disabled="!reader.read.size" @click="clearRead">Označi sve kao nepročitano</button>
      </div>
    </section>
    <section class="card hidden md:block bg-base-200 shadow-xl mb-6">
      <div class="card-body">
        <h2 class="card-title">Tipkovnički prečaci</h2>
        <div class="grid grid-cols-2 gap-x-8 gap-y-4 mt-2">
          <div v-for="group in shortcuts" :key="group.title" :class="{ 'row-span-2': group.title === 'U članku' }">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-base-content/65 mb-1">{{ group.title }}</h3>
            <dl class="divide-y divide-base-content/10">
              <div v-for="[action, keys] in group.items" :key="action" class="flex items-center justify-between gap-2 py-2">
                <dt>{{ action }}</dt>
                <dd class="flex shrink-0 gap-1">
                  <kbd v-for="key in keys" :key="key" class="kbd kbd-sm">{{ key }}</kbd>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
    <!-- Veličina teksta -->
    <div class="card bg-base-200 shadow-xl mb-6">
      <div class="card-body">
        <h2 class="card-title mb-1">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
          </svg>
          Veličina teksta
        </h2>

        <p class="text-sm opacity-70 mb-4">
          Podesi veličinu teksta u aplikaciji. Utječe samo na desktop prikaz.
        </p>
        <div class="flex items-center gap-4">
          <span class="text-xs opacity-60 w-4">A</span>
          <input
            type="range"
            min="0.9"
            max="1.4"
            step="0.05"
            :value="themeStore.fontScale"
            @input="onFontInput"
            class="range range-primary range-sm flex-1"
            aria-label="Veličina teksta"
          />
          <span class="font-mono text-sm w-12 text-right">{{ Math.round(themeStore.fontScale * 100) }}%</span>
          <button
            v-if="themeStore.fontScale !== themeStore.DEFAULT_FONT_SCALE"
            @click="themeStore.setFontScale(themeStore.DEFAULT_FONT_SCALE)"
            class="btn btn-ghost btn-xs"
          >
            Resetiraj
          </button>
        </div>
      </div>
    </div>

    <div class="card bg-base-200 shadow-xl mb-6">
      <div class="card-body">
        <h2 class="card-title">Sučelje</h2>
        <label class="flex items-center justify-between gap-4 cursor-pointer border-b border-base-content/10 py-3">
          <span>
            <span class="font-semibold">Sakrij dnevni pregled</span>
            <span class="block text-sm opacity-70 mt-1">Sakrij pozdrav i broj nepročitanih vijesti na početnoj stranici.</span>
          </span>
          <input type="checkbox" class="toggle toggle-primary shrink-0" :checked="!reader.daily"
            @change="reader.daily = !$event.target.checked; reader.save()" />
        </label>
        <label class="flex items-center justify-between gap-4 cursor-pointer">
          <span>
            <span class="font-semibold">Animacije vijesti</span>
            <span class="block text-sm opacity-70 mt-2">Animiraj promjene redoslijeda i prijelaze istaknutih vijesti.</span>
          </span>
          <input type="checkbox" class="toggle toggle-primary shrink-0"
            :checked="themeStore.timelineAnimations"
            @change="themeStore.setTimelineAnimations($event.target.checked)" />
        </label>
      </div>
    </div>

    <div class="card bg-base-200 shadow-xl">
      <div class="card-body">
        <h2 class="card-title mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
          </svg>
          Tema
        </h2>
        
        <p class="text-sm opacity-70 mb-4">
          Trenutna tema: <span class="font-bold">{{ themeStore.currentTheme }}</span>
        </p>
        <div class="divider">Pregled tema</div>
        
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          <div 
            v-for="theme in themeStore.availableThemes" 
            :key="theme"
            :data-theme="theme"
            @click="themeStore.setTheme(theme)"
            class="card cursor-pointer hover:scale-105 transition-transform border-2"
            :class="{ 'border-primary': themeStore.currentTheme === theme, 'border-base-300': themeStore.currentTheme !== theme }"
          >
            <div class="card-body p-3">
              <div class="flex flex-col gap-1">
                <div class="font-bold text-sm">{{ formatThemeName(theme) }}</div>
                <div class="flex gap-1">
                  <div class="bg-primary rounded w-2 h-4"></div>
                  <div class="bg-secondary rounded w-2 h-4"></div>
                  <div class="bg-accent rounded w-2 h-4"></div>
                  <div class="bg-neutral rounded w-2 h-4"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { useReaderStore } from '../stores/readerStore'
const shortcuts = [
  { title: 'U aplikaciji', items: [
    ['Pretraži', ['⌘ K', 'Ctrl K', '/']],
    ['Brza promjena feeda', ['G']],
    ['Poništi zadnju radnju (5 s)', ['Z']]
  ] },
  { title: 'U članku', items: [
    ['Uključi ili isključi fokus', ['F']],
    ['Smanji tekst', ['−']],
    ['Povećaj tekst', ['+', '=']],
    ['Promijeni font', ['T']],
    ['Zatvori članak', ['Esc']]
  ] },
  { title: 'U pretrazi', items: [
    ['Pomakni odabir', ['↑', '↓']],
    ['Otvori odabir', ['Enter']],
    ['Zatvori pretragu', ['Esc']]
  ] }
]

const reader = useReaderStore()
function clearRead() {
  const previous = reader.read
  reader.read = new Set()
  reader.save()
  reader.notify('Oznake čitanja uklonjene.', () => {
    reader.read = new Set([...previous, ...reader.read])
    reader.save()
  })
}
import { useThemeStore } from '../stores/theme'

const themeStore = useThemeStore()

// slider -> store (store radi clamp)
const onFontInput = (event) => {
  themeStore.setFontScale(parseFloat(event.target.value))
}

// formatiraj naziv teme
const formatThemeName = (theme) => {
  return theme
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
</script>
