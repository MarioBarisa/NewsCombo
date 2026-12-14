<script setup>
import { ref } from 'vue';
import { COMBO_CONFIG } from '../Services/recommender';
defineProps({ score: Object });
const dialog = ref(null);
const parts = [
  { name: 'Teme', field: 'topic', weight: COMBO_CONFIG.weights.top },
  { name: 'Izvor', field: 'src', weight: COMBO_CONFIG.weights.src },
  { name: 'Kategorija', field: 'cat', weight: COMBO_CONFIG.weights.cat }
];
</script>

<template>
  <button class="badge badge-sm cursor-pointer" :class="score.pct >= 65 ? 'badge-success' : score.pct >= 40 ? 'badge-warning' : 'badge-ghost'"
    :aria-label="score.pct + '% podudaranja. Zašto vidim ovo?'" @click.stop="dialog.showModal()">✧ {{ score.pct }}%</button>
  <Teleport to="body">
    <dialog ref="dialog" class="modal" aria-label="Zašto vidim ovo?" @click.stop="event => { if (event.target === dialog) dialog.close() }">
      <section class="modal-box max-w-sm">
        <button class="btn btn-ghost btn-circle btn-sm float-right" aria-label="Zatvori" @click="dialog.close()">✕</button>
        <h2 class="font-bold text-lg">Zašto vidim ovo?</h2>
        <p class="mt-1 mb-4 text-sm">{{ score.pct }}% podudaranja s tvojim interesima</p>
        <div v-for="part in parts" :key="part.field" class="grid grid-cols-[7rem_1fr_3rem] items-center gap-2 text-sm py-1">
          <span>{{ part.name }} · {{ part.weight * 100 }}%</span>
          <progress class="progress" :class="score[part.field] < 0 ? 'progress-error' : 'progress-primary'" :value="Math.abs(score[part.field])" max="1"></progress>
          <span class="text-right">{{ Math.round(score[part.field] * 100) }}%</span>
        </div>
        <p class="text-xs opacity-70 mt-3">Lijevo je težina u izračunu, desno tvoj interes. Negativne vrijednosti spuštaju članak u poretku.</p>
        <div class="flex flex-wrap gap-1 my-4"><span v-for="word in score.matched" :key="word" class="badge badge-soft badge-primary">#{{ word }}</span></div>
        <RouterLink class="link font-semibold" to="/taste" @click="dialog.close()">Uredi moje interese →</RouterLink>
      </section>
    </dialog>
  </Teleport>
</template>
