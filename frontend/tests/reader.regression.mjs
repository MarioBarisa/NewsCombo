import assert from 'node:assert/strict';
import { createPinia, setActivePinia } from 'pinia';
import { useReaderStore } from '../src/stores/readerStore.js';

const storage = new Map([['newsComboUserId', 'prvi']]);
globalThis.localStorage = {
  getItem(key) { return storage.get(key) ?? null; },
  setItem(key, value) { storage.set(key, value); }
};
setActivePinia(createPinia());
const reader = useReaderStore();
const article = { link: 'https://example.invalid/test' };
reader.daily = false;
reader.markRead(article);
reader.load();
assert.equal(reader.daily, false);
assert.equal(reader.isRead(article), true);
let restored = false;
reader.notify('Članak uklonjen.', () => { restored = true; });
reader.notify('', () => assert.fail());
await reader.undoLast();
assert.equal(restored, true);
reader.notify('', () => assert.fail());
storage.set('newsComboUserId', 'drugi');
reader.load();
assert.equal(reader.daily, true);
assert.equal(reader.isRead(article), false);
assert.equal(reader.notice, null);
