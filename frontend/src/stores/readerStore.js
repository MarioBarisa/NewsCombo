import { defineStore } from 'pinia';
import { ref, onScopeDispose } from 'vue';
import { userStorageKey } from '../Services/sessionStorage.js';
import { hashLink } from '../Services/recommender.js';

export const useReaderStore = defineStore('reader', () => {
  const read = ref(new Set());
  const daily = ref(true);
  const unreadOnly = ref(false);
  const size = ref(18);
  const serif = ref(false);
  const gestures = ref(true);
  const mobile = globalThis.matchMedia?.('(max-width: 767px) and (pointer: coarse) and (hover: none)');
  const canSwipe = ref(mobile?.matches ?? false);
  function updateDevice() {
    canSwipe.value = mobile.matches;
  }
  mobile?.addEventListener('change', updateDevice);
  onScopeDispose(() => mobile?.removeEventListener('change', updateDevice));
  const interests = ref({});
  const positions = ref({});
  const notice = ref(null);
  const quickFeed = ref(null);
  let timer;
  let key;

  function load() {
    clearTimeout(timer);
    notice.value = null;
    quickFeed.value = null;
    key = userStorageKey('nc-reader');
    let data = {};
    try { data = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
    read.value = new Set(Array.isArray(data.read) ? data.read : []);
    daily.value = data.daily !== false;
    gestures.value = data.gestures !== false;
    unreadOnly.value = data.unreadOnly === true;
    size.value = data.size || 18;
    serif.value = data.serif === true;
    interests.value = data.interests || {};
    positions.value = data.positions || {};
  }

  function save() {
    if (key !== userStorageKey('nc-reader')) return;
    try {
      localStorage.setItem(key, JSON.stringify({
        read: [...read.value], daily: daily.value, unreadOnly: unreadOnly.value,
        interests: interests.value, size: size.value, serif: serif.value, gestures: gestures.value, positions: positions.value
      }));
    } catch { /* Ostaje u memoriji. */ }
  }

  function isRead(item) {
    return read.value.has(hashLink(item.link || item.guid));
  }

  function markRead(item) {
    if (!item || (!item.guid && (!item.link || item.link === '#'))) return;
    const id = hashLink(item.link || item.guid);
    read.value.delete(id);
    read.value.add(id);
    if (read.value.size > 2000) read.value.delete(read.value.values().next().value);
    save();
  }

  function notify(message, undo) {
    // Sačuvaj mogućnost poništavanja brisanja.
    if (!message && notice.value?.message) return;
    clearTimeout(timer);
    notice.value = { message, undo };
    timer = setTimeout(() => { notice.value = null; }, 5000);
  }

  async function undoLast() {
    const action = notice.value?.undo;
    if (!action) return;
    clearTimeout(timer);
    notice.value = null;
    if (await action() === false) notify('Radnju nije moguće poništiti.');
  }

  load();
  return { interests, daily, gestures, canSwipe, unreadOnly, size, serif, read, positions, notice, quickFeed,
    save, load, markRead, isRead, notify, undoLast };
});
