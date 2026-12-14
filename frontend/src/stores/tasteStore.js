import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { useReaderStore } from './readerStore.js';
import { API_URL } from '../config.js';
import { userStorageKey } from '../Services/sessionStorage.js';
// Algoritam: čiste funkcije u Services/recommender.js
import {
  createEmptyProfile,
  prepareSignal,
  applyPreparedSignal,
  bookmarkHistory,
  restoreBookmarkHistory,
  rankFeed,
  scoreArticle,
  hasEnoughData as algoHasEnoughData,
  topEntries,
  hashLink,
} from '../Services/recommender.js';

// tasteStore — profil interesa: localStorage ogledalo + debounced sync na /api/profile

const LOCAL_KEY = 'newsCombo_taste_profile';
const SYNC_DEBOUNCE_MS = 12_000;
// ruta je montirana s /api prefiksom na backendu
const PROFILE_API = `${API_URL}/api/profile`;

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token')}`,
});

const toMs = (v) => {
  if (typeof v === 'number') return v;
  const t = Date.parse(v);
  return Number.isNaN(t) ? 0 : t;
};

// Server dok -> klijentski oblik profila (defenzivno)
const normalizeServerDoc = (doc) => {
  if (!doc || typeof doc !== 'object') return null;
  return {
    v: doc.v || 1,
    updatedAt: toMs(doc.updatedAt),
    src: doc.src && typeof doc.src === 'object' ? doc.src : {},
    top: doc.top && typeof doc.top === 'object' ? doc.top : {},
    cat: doc.cat && typeof doc.cat === 'object' ? doc.cat : {},
    st: {
      likes: Number(doc.st?.likes) || 0,
      dislikes: Number(doc.st?.dislikes) || 0,
      opens: Number(doc.st?.opens) || 0,
    },
    hb: Array.isArray(doc.hb) ? doc.hb : [],
  };
};

export const useTasteStore = defineStore('taste', () => {
  const profile = ref(createEmptyProfile());
  const hydrated = ref(false);
  const syncState = ref('idle'); // idle | dirty | saving | saved | error

  // runtime stanje — ne ide na server
  const dislikedRuntime = ref(new Set());   // prikaz ✕ samo za sesiju
  const openedRuntime = ref(new Set());     // open signal jednom po članku

  let syncTimer = null;
  let saving = null;
  let listenersBound = false;
  let generation = 0;
  let ownerKey = null;
  let baseVersion = 0;
  let changes = [];
  let controller = new AbortController();

  function sameAccount() {
    return ownerKey === userStorageKey(LOCAL_KEY) && !!localStorage.getItem('token');
  }

  function acceptServer(doc) {
    const server = normalizeServerDoc(doc);
    baseVersion = server?.updatedAt || 0;
    // Potvrda je možda stigla nakon zatvaranja.
    if (doc?.writeId) {
      const confirmed = changes.findIndex(change => change.writeId === doc.writeId);
      if (confirmed >= 0) changes.splice(0, confirmed + 1);
    }
    profile.value = server || createEmptyProfile();
    for (const change of changes) applyPreparedSignal(profile.value, change);
  }

  // ---------- Getteri ----------
  const likedSet = computed(() => new Set(profile.value.hb));
  const hasEnoughData = computed(() => algoHasEnoughData(profile.value));
  const stats = computed(() => ({ ...profile.value.st }));
  const totalInteractions = computed(
    () => profile.value.st.likes + profile.value.st.dislikes + profile.value.st.opens
  );

  const sortedEntries = (mapName) => topEntries(profile.value, mapName, Infinity);

  // ---------- Lokalno spremište ----------
  const persistLocal = () => {
    if (!sameAccount()) return;
    try {
      const snapshot = {
        ...profile.value,
        baseVersion, changes,
        pending: syncState.value !== 'saved' && syncState.value !== 'idle',
        bookmarkHistory: bookmarkHistory(profile.value),
      };
      localStorage.setItem(ownerKey, JSON.stringify(snapshot));
    } catch (e) {
      console.warn('tasteStore: ne mogu spremiti lokalni profil:', e);
    }
  };

  const afterSignal = () => {
    syncState.value = 'dirty';
    persistLocal();
    scheduleSync();
  };

  // ---------- Sync ----------
  function scheduleSync() {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncTimer = null; void syncNow(); }, SYNC_DEBOUNCE_MS);
  }

  function syncPayload(writeId) {
    // Ograniči preciznost samo pri slanju.
    return JSON.stringify({ profile: profile.value, baseVersion, writeId }, (key, value) => {
      if (key === 's' && typeof value === 'number') return Number(value.toFixed(6));
      return value;
    });
  }

  async function syncNow() {
    if (!hydrated.value || !sameAccount()) return;
    if (saving) return;
    clearTimeout(syncTimer);
    syncTimer = null;
    syncState.value = 'saving';
    const current = generation;
    try {
      const count = changes.length;
      const last = changes.at(-1);
      if (last && !last.writeId) last.writeId = crypto.getRandomValues(new Uint32Array(4)).join('-');
      persistLocal();
      saving = fetch(PROFILE_API, {
        method: 'PUT',
        headers: authHeaders(),
        body: syncPayload(last?.writeId),
        keepalive: true,
        signal: controller.signal,
      }).then(async response => {
        if (!response.ok && response.status !== 409) throw new Error('Spremanje nije uspjelo');
        return { conflict: response.status === 409, data: await response.json() };
      });
      const { conflict, data } = await saving;
      if (current !== generation || !sameAccount()) return;
      if (conflict) {
        acceptServer(data.profile);
        if (changes.length) {
          // Odgodi ponovni pokušaj kod sukoba.
          syncState.value = 'error';
          scheduleSync();
        } else syncState.value = 'saved';
      } else {
        changes.splice(0, count);
        baseVersion = toMs(data.updatedAt);
        if (syncState.value !== 'dirty') {
          syncState.value = 'saved';
          profile.value.updatedAt = baseVersion || profile.value.updatedAt;
        }
      }
      persistLocal();
    } catch {
      if (current === generation && syncState.value !== 'dirty') syncState.value = 'error';
    } finally {
      if (current === generation) {
        saving = null;
        if (syncState.value === 'dirty') void syncNow();
      }
    }
  }

  function flushSync() {
    if (syncState.value !== 'dirty' && syncState.value !== 'error') return;
    if (saving) persistLocal();
    else void syncNow();
  }

  const bindLifecycleListeners = () => {
    if (listenersBound) return;
    listenersBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushSync();
    });
    window.addEventListener('pagehide', flushSync);
  };

  // ---------- Inicijalizacija ----------
  let initPromise = null;

  async function doInit() {
    const current = generation;
    bindLifecycleListeners();
    ownerKey = userStorageKey(LOCAL_KEY);

    // 1) Lokalna kopija (instant UI)
    let local = null;
    let pending = false;
    let history;
    try {
      const raw = localStorage.getItem(ownerKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        pending = parsed?.pending === true;
        history = parsed?.bookmarkHistory;
        baseVersion = parsed?.baseVersion ?? (pending ? 0 : toMs(parsed?.updatedAt));
        changes = Array.isArray(parsed?.changes) ? parsed.changes : [];
        if (parsed && typeof parsed === 'object') local = normalizeServerDoc(parsed);
      }
    } catch { /* pokvaren cache -> ignoriraj */ }

    profile.value = local || createEmptyProfile();
    restoreBookmarkHistory(profile.value, history);
    if (sameAccount()) {
      try {
        const response = await fetch(PROFILE_API, { headers: authHeaders(), signal: controller.signal });
        if (response.ok) {
          const data = await response.json();
          if (current !== generation || !sameAccount()) return;
          const version = toMs(data.profile?.updatedAt);
          if (!local || version !== baseVersion) {
            acceptServer(data.profile);
            pending = changes.length > 0;
          }
        }
      } catch (e) {
        console.warn('tasteStore: server profil nedostupan, koristim lokalni.', e);
      }
    }

    if (current !== generation || !sameAccount()) return;
    hydrated.value = true;
    if (pending) afterSignal();
    else persistLocal();
  }

  // jednom po sesiji; na grešku dopušta retry
  function init() {
    const current = generation;
    if (!initPromise) {
      initPromise = doInit().catch((e) => {
        console.warn('tasteStore init:', e);
        if (current === generation) initPromise = null;
      });
    }
    return initPromise;
  }

  // ---------- Signali ----------
  function track(type, article) {
    const change = prepareSignal(type, article);
    applyPreparedSignal(profile.value, change);
    changes.push({ ...change });
  }

  async function recordSignal(type, article) {
    if (!article?.link || article.link === '#') return;
    const current = generation;
    if (!hydrated.value) await init();
    if (current !== generation || !hydrated.value || !sameAccount()) return;

    const key = hashLink(article.link);
    const liked = likedSet.value.has(key);
    const disliked = dislikedRuntime.value.has(key);
    if (type === 'heart' || type === 'dislike') {
      if (liked) track('unheart', article);
      if (disliked) {
        track('undislike', article);
        dislikedRuntime.value.delete(key);
      }
      if (type === 'heart' && !liked) track('heart', article);
      if (type === 'dislike' && !disliked) {
        track('dislike', article);
        dislikedRuntime.value.add(key);
      }
    } else {
      if (type === 'open') {
        if (openedRuntime.value.has(key)) return;
        openedRuntime.value.add(key);
      }
      track(type, article);
    }
    afterSignal();
  }

  const toggleHeart = article => recordSignal('heart', article);
  const toggleDislike = article => recordSignal('dislike', article);
  const recordOpen = article => recordSignal('open', article);
  const recordBookmark = (article, saved = true) => recordSignal(saved ? 'bookmark' : 'unbookmark', article);

  // ---------- Rangiranje / ocjena ----------
  const reader = useReaderStore();
  const rankingProfile = computed(() => {
    const keys = Object.keys(reader.interests);
    if (!keys.length) return profile.value;
    const top = { ...profile.value.top };
    for (const key of keys) {
      top[key] = { s: reader.interests[key], t: Date.now() };
    }
    return { ...profile.value, top, manual: true };
  });
  const rankArticles = (articles, now = Date.now()) => rankFeed(articles, rankingProfile.value, now);
  const scoreFor = (article, now = Date.now()) => scoreArticle(rankingProfile.value, article, now);

  const isLiked = (link) => likedSet.value.has(hashLink(link));
  const isDisliked = (link) => dislikedRuntime.value.has(hashLink(link));

  const resetSession = () => {
    ownerKey = null;
    baseVersion = 0;
    changes = [];
    generation++;
    controller.abort();
    controller = new AbortController();
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = null;
    initPromise = null;
    saving = null;
    profile.value = createEmptyProfile();
    hydrated.value = false;
    syncState.value = 'idle';
    dislikedRuntime.value = new Set();
    openedRuntime.value = new Set();
  };

  // Reset profila na korisnikov zahtjev.
  async function resetProfile() {
    const current = generation;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = null;
    if (!hydrated.value) await init();
    while (current === generation && saving) await saving.catch(() => {});
    clearTimeout(syncTimer);
    if (current !== generation || !sameAccount()) return;
    const response = await fetch(`${PROFILE_API}`, { method: 'DELETE', headers: authHeaders(), signal: controller.signal });
    if (!response.ok) throw new Error('Brisanje profila nije uspjelo');
    if (current !== generation) return;
    baseVersion = 0;
    changes = [];
    reader.interests = {};
    reader.save();
    profile.value = createEmptyProfile();
    dislikedRuntime.value = new Set();
    openedRuntime.value = new Set();
    syncState.value = 'saved';
    persistLocal();
  }

  return {
    profile,
    hydrated,
    syncState,
    likedSet,
    hasEnoughData,
    stats,
    totalInteractions,
    init,
    syncNow,
    flushSync,
    toggleHeart,
    toggleDislike,
    recordOpen,
    recordBookmark,
    rankArticles,
    scoreFor,
    isLiked,
    isDisliked,
    sortedEntries,
    resetProfile,
    resetSession,
  };
});
