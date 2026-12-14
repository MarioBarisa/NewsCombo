import { defineStore } from 'pinia';
import { ref } from 'vue';
import { sessionUserId } from '../Services/sessionStorage.js';
import { API_URL } from '../config.js';
import { useTasteStore } from './tasteStore.js';

export const useBookmarkStore = defineStore('bookmarks', () => {
  const loading = ref(false);
  const links = ref(new Set());
  const pending = ref(new Set());
  const taste = useTasteStore();
  let generation = 0;
  let request = null;
  let owner = sessionUserId();

  function isCurrent(current, token = localStorage.getItem('token')) {
    return current === generation && !!token && owner === sessionUserId(token);
  }

  function headers(token) {
    return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  }

  async function loadLinks(token) {
    const current = generation;
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/bookmarks?links=1`, { headers: headers(token) });
      if (!response.ok) throw new Error('Dohvat spremljenih članaka nije uspio');
      const items = await response.json();
      if (!isCurrent(current)) return;
      for (const item of items) links.value.add(item.originalUrl);
    } catch (error) {
      if (current === generation) request = null;
      console.warn(error);
    } finally {
      if (current === generation) loading.value = false;
    }
  }

  function init() {
    if (owner === null) owner = sessionUserId();
    const token = localStorage.getItem('token');
    if (!isCurrent(generation, token)) return;
    if (!request) request = loadLinks(token);
    return request;
  }

  async function toggle(article, body, removeOnly = false) {
    const link = article?.link;
    if (!link || link === '#' || pending.value.has(link)) return false;
    const current = generation;
    // Klik vrijedi za stanje prije dohvata.
    const remove = removeOnly || links.value.has(link);
    pending.value.add(link);
    try {
      await init();
      const token = localStorage.getItem('token');
      if (!isCurrent(current, token)) return false;
      if (!remove && links.value.has(link)) return { removed: null };
      const data = { originalUrl: link };
      if (!remove) {
        data.title = article.title;
        data.source = article.source;
        data.body = body || article.content || article.description;
        data.publishedAt = article.pubDate || article.isoDate;
      }
      const response = await fetch(`${API_URL}/bookmarks`, {
        method: remove ? 'DELETE' : 'POST',
        headers: headers(token),
        body: JSON.stringify(data)
      });
      if (!isCurrent(current)) return false;
      if (!response.ok && !(remove && response.status === 404)) return false;
      const removed = remove && response.ok ? (await response.json()).removed : null;
      if (!isCurrent(current)) return false;
      if (remove) links.value.delete(link);
      else links.value.add(link);
      if (response.status === 201 || (remove && response.ok)) {
        await taste.recordBookmark(article, !remove);
      }
      if (!isCurrent(current)) return false;
      return { removed };
    } catch (error) {
      console.warn(error);
      return false;
    } finally {
      if (current === generation) pending.value.delete(link);
    }
  }

  function reset() {
    generation++;
    owner = null;
    request = null;
    loading.value = false;
    links.value.clear();
    pending.value.clear();
  }

  async function restore(removed) {
    if (!removed?.originalUrl || links.value.has(removed.originalUrl)) return false;
    const article = { ...removed, link: removed.originalUrl, pubDate: removed.publishedAt };
    return toggle(article, removed.body);
  }

  return { restore, loading, links, pending, init, toggle, reset };
});
