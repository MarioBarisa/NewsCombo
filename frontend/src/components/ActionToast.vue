<script setup>
import { useReaderStore } from '../stores/readerStore';
const reader = useReaderStore();
</script>

<template>
  <Teleport to="body">
    <div v-if="reader.notice?.message" :key="reader.notice.message" role="status"
      class="fixed z-[1100] left-1/2 -translate-x-1/2 bottom-[calc(1rem+env(safe-area-inset-bottom))] w-max max-w-[94vw] bg-neutral text-neutral-content rounded-box shadow-xl overflow-hidden">
      <div class="flex items-center gap-3 px-4 py-2 text-sm">
        {{ reader.notice.message }}
        <button v-if="reader.notice.undo" class="btn btn-ghost btn-sm" @click="reader.undoLast">Poništi</button>
      </div>
      <div class="duration-line h-0.5 bg-neutral-content/60"></div>
    </div>
  </Teleport>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .duration-line { transform-origin: left; animation: countdown 5s linear forwards; }
  @keyframes countdown { to { transform: scaleX(0); } }
}
</style>
