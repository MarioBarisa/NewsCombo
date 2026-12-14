<template>
  <div class="min-h-screen relative isolate text-base-content">
    <LandingBackdrop :paused="!themeStore.backdropMotion"
      :liked="algorithmExample?.liked" :saved="algorithmExample?.saved" />
    <div class="fixed left-4 top-4 z-50">
      <a href="#sadrzaj" class="btn btn-primary sr-only focus:not-sr-only">Preskoči na sadržaj</a>
    </div>
    <main id="sadrzaj">
      <section class="hero pt-4 pb-4 sm:pt-14 sm:pb-16" aria-labelledby="hero-title">
        <div class="hero-content text-center flex-col px-4 max-w-3xl gap-0">
          <div class="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-6">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-20 w-20 sm:h-28 sm:w-28 shrink-0" fill="none" viewBox="0 0 24 24" stroke="#F74420" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
            </svg>
            <h1 id="hero-title" class="text-[clamp(2.35rem,11vw,3rem)] sm:text-7xl font-extrabold tracking-tighter">NewsCombo</h1>
          </div>
          <p class="text-base sm:text-2xl text-base-content/70 mt-3 sm:mt-5 max-w-xl text-balance">Personalizirano praćenje vijesti putem RSS feedova</p>
          <div class="flex flex-wrap justify-center gap-2 sm:gap-3 mt-5 sm:mt-7">
            <button type="button" class="btn btn-primary h-11 sm:h-12 px-3 min-[375px]:px-5 sm:px-6 text-sm sm:text-base motion-safe:hover:-translate-y-0.5" @click="openAuth(true)">Registracija <span aria-hidden="true">→</span></button>
            <button type="button" class="btn btn-outline border-base-content/25 h-11 sm:h-12 px-3 min-[375px]:px-5 sm:px-6 text-sm sm:text-base" @click="openAuth(false)">Prijava</button>
          </div>
          <a href="#pregled" class="btn btn-ghost btn-sm text-base-content/70 mt-2 sm:mt-4 max-sm:h-10 group">
            Pogledaj aplikaciju <span class="motion-safe:transition-transform motion-safe:group-hover:translate-y-1" aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <div class="journey max-w-6xl lg:w-[87%] mx-auto px-3 min-[375px]:px-4 sm:px-8 pb-8 sm:pb-16">
        <div class="relative">
          <LandingArt step="read" />
          <LandingShowcase id="pregled" algorithm-href="#algoritam" class="scroll-mt-6" @algorithm-update="updateExample" />
        </div>
        <div class="relative">
          <LandingArt step="react" right :signal="algorithmExample?.signal" />
          <LandingAlgorithm id="algoritam" overview-href="#pregled" :example="algorithmExample" />
        </div>

        <section id="znacajke" class="relative grid lg:grid-cols-[1fr_1fr] gap-5 items-stretch scroll-mt-6" aria-label="Grupe izvora i izgled aplikacije">
          <LandingArt step="group" :group="selectedGroup.name" />
          <article class="card card-border rounded-2xl bg-base-200/50 border-base-content/10 m-0! min-w-0">
            <div class="card-body p-4! sm:p-6! gap-4 sm:gap-5">
              <div>
                <span class="badge bg-primary/10 border-0 landing-ink mb-2 sm:mb-3">Grupe izvora</span>
                <h2 class="card-title text-xl sm:text-2xl tracking-tight">Svaka grupa ima svoj feed</h2>
                <p class="text-sm text-base-content/70 mt-2 leading-relaxed">{{ suggestedGroup ? 'Prema tvojoj reakciji izdvajamo grupu ' + suggestedGroup + '.' : 'Odaberi grupu i pogledaj koje vijesti donosi.' }}</p>
              </div>
              <div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2" role="group" aria-label="Odaberi grupu izvora">
                <button v-for="group in sourceGroups" :key="group.name" type="button"
                  class="btn h-12 justify-between px-3 text-sm"
                  :class="selectedGroup.name === group.name ? 'btn-primary' : 'btn-ghost border-base-300'"
                  :aria-pressed="selectedGroup.name === group.name" :aria-label="`Grupa ${group.name}`" @click="selectedGroup = group">
                  {{ group.name }}
                  <span v-if="suggestedGroup === group.name" aria-hidden="true">♥</span>
                  <span v-else-if="selectedGroup.name === group.name" aria-hidden="true">✓</span>
                </button>
              </div>
              <div class="rounded-box bg-base-100 border border-base-300 overflow-hidden grow flex flex-col" aria-live="polite" aria-atomic="true">
                <div class="bg-base-200 px-4 py-3 flex items-center justify-between gap-2">
                  <h3 class="text-sm font-semibold">Feed: {{ selectedGroup.name }}</h3>
                  <span class="badge badge-ghost badge-sm">3 izvora</span>
                </div>
                <ul class="list grow" aria-label="Primjer vijesti iz odabrane grupe">
                  <li v-for="article in selectedGroup.articles" :key="article.title" class="group-story list-row items-center grow gap-3 px-3 py-3 sm:p-4">
                    <span class="text-xs text-base-content/65 tabular-nums">{{ article.time }}</span>
                    <div>
                      <p class="text-xs font-semibold landing-ink mb-1">{{ article.source }}</p>
                      <p class="text-sm font-semibold leading-snug">{{ article.title }}</p>
                    </div>
                  </li>
                </ul>
              </div>
              <p class="text-xs text-base-content/60 grow-0">Primjer feeda s ilustrativnim naslovima.</p>
            </div>
          </article>

          <article class="card card-border rounded-2xl bg-base-200/50 border-base-content/10 m-0! min-w-0">
            <div class="card-body p-4! sm:p-6! gap-4 sm:gap-5">
              <div>
                <span class="badge bg-primary/10 border-0 landing-ink mb-2 sm:mb-3">Izgled aplikacije</span>
                <h2 class="card-title text-xl sm:text-2xl tracking-tight">Čitaj u svojim bojama</h2>
                <p class="text-sm text-base-content/70 mt-2">Isprobaj temu na cijeloj stranici. Odabir je privremen.</p>
              </div>
              <div class="grid gap-5">
                <div class="grid grid-cols-[repeat(2,minmax(0,1fr))] min-[360px]:grid-cols-3 gap-2 sm:gap-3 p-1" role="group" aria-label="Isprobaj DaisyUI teme">
                  <button v-for="theme in previewThemes" :key="theme" :data-theme="theme" type="button"
                    class="btn h-auto block rounded-box bg-base-100 text-base-content border border-base-300 p-2 sm:p-3 text-left transition-transform motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    :class="{ 'ring-2 ring-primary ring-offset-1 ring-offset-base-200': previewTheme === theme }"
                    :aria-pressed="previewTheme === theme" :aria-label="`Tema ${theme}`" @click="changeTheme(theme)">
                    <span class="flex gap-1.5 mb-2 sm:mb-3" aria-hidden="true"><span class="h-3 w-3 sm:h-4 sm:w-4 rounded-full bg-primary"></span><span class="h-3 w-3 sm:h-4 sm:w-4 rounded-full bg-secondary"></span><span class="h-3 w-3 sm:h-4 sm:w-4 rounded-full bg-accent"></span></span>
                    <span class="text-xs sm:text-sm font-medium">{{ theme }}</span>
                  </button>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span role="status">Tema · {{ previewTheme }}</span>
                  <button type="button" class="btn btn-sm btn-ghost max-sm:h-11" :disabled="previewTheme === themeStore.currentTheme"
                    @click="restoreTheme" aria-label="Vrati izvornu temu">↺ Vrati izvornu temu</button>
                </div>
                <div :data-theme="previewTheme" class="rounded-box bg-base-100 text-base-content border border-base-300 p-4 transition-colors shadow-sm">
                  <div class="flex items-center justify-between gap-2 mb-4">
                    <span class="font-semibold text-sm">NewsCombo</span>
                    <a href="#pregled" class="btn btn-primary btn-xs">Pogledaj feed ↑</a>
                  </div>
                  <div v-for="article in themeArticles" :key="article.id" class="flex items-center gap-3 border-t border-base-300 py-3">
                    <img :src="article.imageUrl" alt="" width="56" height="56" class="size-14! object-cover rounded-field" />
                    <div class="min-w-0">
                      <p class="text-xs mb-1">{{ article.category }} · {{ article.time }}</p>
                      <p class="text-sm font-semibold leading-snug">{{ article.title }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </section>

        <section id="privatnost" class="relative scroll-mt-6 grid md:grid-cols-2 gap-5" aria-label="Sinkronizacija i privatnost">
          <LandingArt step="sync" right />
          <article class="card card-border rounded-2xl bg-base-200/50 border-base-content/10 m-0! group motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1">
            <div class="card-body p-4! sm:p-6! gap-3 sm:gap-4">
              <div class="flex items-center gap-3" aria-hidden="true">
                <Icon :icon="devicesIcon" class="h-8 w-8 text-primary" aria-hidden="true" />
                <Icon :icon="syncIcon" class="h-5 w-5 text-primary motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:rotate-180" aria-hidden="true" />
              </div>
              <h2 class="card-title text-xl">Tvoj NewsCombo na svakom uređaju</h2>
              <p class="text-sm text-base-content/70">Izvori, spremljeni članci i interesi povezani su s tvojim računom.</p>
            </div>
          </article>
          <article class="card card-border rounded-2xl bg-base-200/50 border-base-content/10 m-0! group motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1">
            <div class="card-body p-4! sm:p-6! gap-3 sm:gap-4">
              <Icon :icon="shieldCheckIcon" class="h-8 w-8 text-primary motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-110" aria-hidden="true" />
              <h2 class="card-title text-xl">Tvoji podaci ostaju tvoji</h2>
              <p class="text-sm text-base-content/70">Personalizacija radi u tvom pregledniku, a profil interesa sinkronizira se između tvojih uređaja. Podatke ne prodajemo, ne dijelimo s trećim stranama i ne koristimo za treniranje AI modela.</p>
            </div>
          </article>
        </section>


        <section class="relative flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-5 rounded-2xl bg-primary/8 border border-primary/20 p-4! sm:p-8!" aria-label="Prijava i registracija">
          <LandingArt step="add" />
          <div class="text-center sm:text-left">
            <h2 class="text-xl sm:text-2xl tracking-tight font-bold text-balance">Dodaj izvore koje voliš čitati.</h2>
          </div>
          <div class="flex flex-wrap justify-center gap-2 sm:gap-3 shrink-0">
            <button type="button" class="btn btn-primary h-11 sm:h-12 px-3 min-[375px]:px-5 sm:px-6 text-sm sm:text-base motion-safe:hover:-translate-y-0.5" @click="openAuth(true)">Registracija <span aria-hidden="true">→</span></button>
            <button type="button" class="btn btn-outline border-base-content/25 h-11 sm:h-12 px-3 min-[375px]:px-5 sm:px-6 text-sm sm:text-base" @click="openAuth(false)">Prijava</button>
          </div>
        </section>
      </div>
    </main>

    <dialog ref="authDialog" class="modal" aria-labelledby="auth-title" @close="clearAuthError">
      <div class="modal-box max-w-md max-sm:w-[94%] max-sm:p-4">
        <form method="dialog"><button class="btn btn-sm btn-circle btn-ghost absolute right-3 top-3 max-sm:size-11 max-sm:top-1 max-sm:right-1" aria-label="Zatvori prijavu">✕</button></form>
        <h2 id="auth-title" class="font-bold text-xl mb-5 pr-8">{{ showRegister ? 'Registracija' : 'Prijava u NewsCombo' }}</h2>
        <div v-if="!secondStep" class="tabs tabs-box bg-base-200 mb-5" role="group" aria-label="Prijava ili registracija">
          <button type="button" class="tab flex-1 max-sm:h-11" :class="{ 'tab-active': !showRegister }" :aria-pressed="!showRegister"
            :disabled="isSubmitting" @click="setAuthMode(false)">Prijava</button>
          <button type="button" class="tab flex-1 max-sm:h-11" :class="{ 'tab-active': showRegister }" :aria-pressed="showRegister"
            :disabled="isSubmitting" @click="setAuthMode(true)">Registracija</button>
        </div>
        <form @submit.prevent="handleSubmit" class="space-y-4" :aria-busy="isSubmitting">
          <div v-if="secondStep" class="space-y-2">
            <label for="login-code" class="font-semibold">Kod iz aplikacije ili kod za oporavak</label>
            <input id="login-code" ref="codeInput" class="input w-full font-mono" autocomplete="one-time-code" v-model.trim="code" required maxlength="20">
            <button type="button" class="btn btn-ghost btn-sm" :disabled="isSubmitting" @click="clearAuthError">Natrag</button>
          </div>
          <template v-else>
          <div v-if="showRegister" class="space-y-2">
            <label for="landing-name" class="label text-sm font-medium">Ime</label>
            <input id="landing-name" ref="nameInput" v-model="name" type="text" placeholder="Tvoje ime" autocomplete="name"
              required :disabled="isSubmitting" class="input w-full max-sm:h-11 max-sm:text-base" />
          </div>
          <div class="space-y-2">
            <label for="landing-email" class="label text-sm font-medium">Email</label>
            <input id="landing-email" ref="emailInput" v-model="email" type="email" placeholder="tvoj@email.com" autocomplete="email"
              required :disabled="isSubmitting" class="input w-full max-sm:h-11 max-sm:text-base" />
          </div>
          <div class="space-y-2">
            <label for="landing-password" class="label text-sm font-medium">Lozinka</label>
            <input id="landing-password" v-model="password" type="password" placeholder="••••••••"
              :autocomplete="showRegister ? 'new-password' : 'current-password'" required :disabled="isSubmitting" class="input w-full max-sm:h-11 max-sm:text-base" />
          </div>
          <label v-if="showRegister" class="flex items-start gap-3 text-sm leading-relaxed cursor-pointer">
            <input v-model="acceptedLegal" type="checkbox" required :disabled="isSubmitting" class="checkbox checkbox-primary checkbox-sm mt-1 shrink-0" />
            <span>Prihvaćam <router-link to="/tos" target="_blank" rel="noopener noreferrer" class="link link-primary">Uvjete korištenja</router-link> i <router-link to="/privacy" target="_blank" rel="noopener noreferrer" class="link link-primary">Pravila privatnosti</router-link>.</span>
          </label>
          </template>
          <div v-if="error" class="alert alert-error text-sm py-3" role="alert">{{ error }}</div>
          <button type="submit" class="btn btn-primary w-full max-sm:h-11" :disabled="isSubmitting">
            <span v-if="isSubmitting" class="loading loading-spinner loading-sm" aria-hidden="true"></span>
            {{ isSubmitting ? 'Pričekaj…' : showRegister ? 'Registriraj se' : 'Prijavi se' }}
          </button>
        </form>
      </div>
      <form method="dialog" class="modal-backdrop"><button aria-label="Zatvori prijavu">Zatvori</button></form>
    </dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import { Icon } from '@iconify/vue';
import devicesIcon from '@iconify-icons/lucide/monitor-smartphone';
import syncIcon from '@iconify-icons/lucide/refresh-cw';
import shieldCheckIcon from '@iconify-icons/lucide/shield-check';
import { useRouter } from 'vue-router';
import { useThemeStore } from '../stores/theme';
import { useAuthStore } from '../stores/authStore';
import LandingBackdrop from '../components/LandingBackdrop.vue';
import LandingArt from '../components/LandingArt.vue';
import LandingShowcase from '../components/LandingShowcase.vue';
import LandingAlgorithm from '../components/LandingAlgorithm.vue';

const authStore = useAuthStore();
const router = useRouter();
const algorithmExample = ref(null);
const sourceGroups = [
  {
    name: 'Politika',
    articles: [
      { title: 'Kako se donose zakoni', source: 'BBC News', time: '10:42' },
      { title: 'Uloga parlamenta u demokraciji', source: 'The Guardian', time: '10:30' },
      { title: 'O čemu razgovaraju svjetski čelnici', source: 'Al Jazeera', time: '10:15' },
    ],
  },
  {
    name: 'Tech', category: 'Tehnologija',
    articles: [
      { title: 'Otvoreni kod: alati za razvoj weba', source: 'TechCrunch', time: '10:35' },
      { title: 'Kako zajednice razvijaju nove aplikacije', source: 'Ars Technica', time: '10:20' },
      { title: 'Tehnologija koja mijenja svakodnevicu', source: 'WIRED', time: '10:05' },
    ],
  },
  {
    name: 'Znanost', category: 'Znanost',
    articles: [
      { title: 'Kako gradovi postaju zeleniji', source: 'National Geographic', time: '10:42' },
      { title: 'Kako stabla hlade gradske ulice', source: 'Nature', time: '10:30' },
      { title: 'Život pod krošnjama gradskih parkova', source: 'New Scientist', time: '10:12' },
    ],
  },
  {
    name: 'Kultura', category: 'Kultura',
    articles: [
      { title: 'Nove priče iz svijeta kulture', source: 'BBC Culture', time: '10:28' },
      { title: 'Što se čita u gradskim knjižnicama', source: 'Literary Hub', time: '10:16' },
      { title: 'Mali muzeji otvaraju vrata zajednici', source: 'The Art Newspaper', time: '10:05' },
    ],
  },
];
const selectedGroup = ref(sourceGroups[0]);
const previewThemes = ['nord', 'dracula', 'cupcake', 'retro', 'cyberpunk', 'forest'];
const themeStore = useThemeStore();
const temporaryTheme = ref(null);
const previewTheme = computed(() => temporaryTheme.value || themeStore.currentTheme);
const suggestedGroup = ref('');
const themeArticles = computed(() => {
  const example = algorithmExample.value;
  if (!example) return [];
  const order = example.sample ? example.before : example.after;
  return order.slice(0, 3);
});

function updateExample(example) {
  algorithmExample.value = example;
  suggestedGroup.value = '';
  if (example.sample) {
    selectedGroup.value = sourceGroups[0];
    return;
  }
  if (example.signal !== 'heart' && example.signal !== 'bookmark') return;
  for (const group of sourceGroups) {
    if (group.category !== example.category) continue;
    suggestedGroup.value = group.name;
    selectedGroup.value = group;
    break;
  }
}

function changeTheme(theme) {
  temporaryTheme.value = theme;
  themeStore.applyTheme(theme);
}

function restoreTheme() {
  temporaryTheme.value = null;
  themeStore.applyTheme(themeStore.currentTheme);
}

onBeforeUnmount(restoreTheme);

const authDialog = ref(null);
const secondStep = ref(false);
const code = ref('');
const codeInput = ref(null);
const emailInput = ref(null);
const nameInput = ref(null);
const email = ref('');
const password = ref('');
const name = ref('');
const showRegister = ref(false);
const error = ref('');
const isSubmitting = ref(false);
const acceptedLegal = ref(false);

function setAuthMode(register) {
  if (isSubmitting.value) return;
  showRegister.value = register;
  error.value = '';
}

async function openAuth(register) {
  setAuthMode(register);
  await nextTick();
  if (!authDialog.value.open) authDialog.value.showModal();
  if (showRegister.value) nameInput.value.focus();
  else emailInput.value.focus();
}

function clearAuthError() {
  secondStep.value = false;
  code.value = '';
  password.value = '';
  error.value = '';
}

async function handleSubmit() {
  if (isSubmitting.value) return;
  if (showRegister.value && !acceptedLegal.value) {
    error.value = 'Prihvati Uvjete korištenja i Pravila privatnosti.';
    return;
  }
  isSubmitting.value = true;
  error.value = '';
  try {
    if (showRegister.value) {
      await authStore.register(email.value, password.value, name.value, acceptedLegal.value);
    } else {
      if (secondStep.value) {
        await authStore.login(email.value, password.value, code.value);
      } else if (await authStore.login(email.value, password.value)) {
        if (!authDialog.value.open) return;
        secondStep.value = true;
        await nextTick();
        codeInput.value?.focus();
        return;
      }
    }
    await router.push('/');
  } catch (e) {
    error.value = e.message || 'Pokušaj ponovno. Pristup trenutno nije uspio.';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<style scoped>
main {
  container-type: inline-size;
  --section-reveal-end: entry 22%;
  --landing-ink: color-mix(in oklab, var(--color-primary) 60%, var(--color-base-content));
}

.landing-ink {
  color: var(--landing-ink);
}

.journey > * + * {
  margin-top: 5rem;
}

@media (width < 64rem) {
  .journey {
    padding-top: 2rem;
  }
}

@media (width < 40rem) {
  .journey { padding-top: 1.5rem; }
  .journey > * + * { margin-top: 3.75rem; }
}

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .journey > section > article,
    .journey > div > #algoritam {
      animation: reveal ease-out both;
      animation-timeline: view();
      animation-range-end: var(--section-reveal-end);
    }
  }

  @keyframes reveal {
    from { translate: 0 8px; }
  }

  .group-story {
    animation: slide 350ms ease-out backwards;
  }

  .group-story:nth-child(2) { animation-delay: 60ms; }
  .group-story:nth-child(3) { animation-delay: 120ms; }

  @keyframes slide {
    from { opacity: 0; transform: translateX(10px); }
  }
}
</style>
