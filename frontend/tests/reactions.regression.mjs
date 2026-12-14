import assert from 'node:assert/strict';
import { createPinia, setActivePinia } from 'pinia';
import { useArticleActions } from '../src/Services/articleActions.js';
import { useReaderStore } from '../src/stores/readerStore.js';
import { useTasteStore } from '../src/stores/tasteStore.js';
import { useBookmarkStore } from '../src/stores/bookmarkStore.js';
import { applySignal, createEmptyProfile, decayProfile, scoreArticle, tokenizeTitle } from '../src/Services/recommender.js';

const article = { link: 'https://tech.example/a', title: 'Razvoj weba', category: 'Tech' };
const other = { ...article, link: 'https://tech.example/b', title: 'Razvoj aplikacija' };
const expected = createEmptyProfile(0);
applySignal(expected, 'heart', other, 100);
const profile = createEmptyProfile(0);
applySignal(profile, 'heart', article, 50);
applySignal(profile, 'heart', other, 100);
applySignal(profile, 'unheart', { ...article, title: 'Novi naslov' }, 150);
assert.deepEqual(profile, { ...expected, updatedAt: 150 });
assert.deepEqual(tokenizeTitle('Razvoj razvoj razvoj'), ['razvoj']);
assert.equal(scoreArticle(createEmptyProfile(), { title: 'constructor' }).pct, 50);
console.log('PASS: poništavanje čuva kasnije reakcije na slične članke.');

const storage = new Map([['token', 'test'], ['newsComboUserId', 'demo']]);
globalThis.localStorage = {
  getItem(key) { return storage.get(key) ?? null; },
  setItem(key, value) { storage.set(key, value); }
};
globalThis.document = globalThis.window = { addEventListener() {} };
setActivePinia(createPinia());
const taste = useTasteStore();
const bookmarks = useBookmarkStore();
let loading = Promise.withResolvers();
const writes = [];
let saves = 0;
let deletes = 0;
const linkRequest = Promise.withResolvers();
globalThis.fetch = async (url, options) => {
  if (url.endsWith('/bookmarks?links=1')) return linkRequest.promise;
  if (url.endsWith('/bookmarks')) {
    if (options.method === 'POST') {
      saves++;
      return Response.json({}, { status: 201 });
    }
    deletes++;
    return Response.json({});
  }
  assert.ok(url.endsWith('/api/profile'));
  if (options.method === 'PUT') {
    const write = Promise.withResolvers();
    Object.assign(write, JSON.parse(options.body));
    writes.push(write);
    return write.promise;
  }
  return loading.promise;
};

const first = taste.toggleHeart(article);
loading.resolve(Response.json({ profile: expected }));
await first;
assert.equal(taste.stats.likes, 2);
await taste.toggleDislike(article);
assert.deepEqual(taste.stats, { likes: 1, dislikes: 1, opens: 0 });
assert.equal(taste.isLiked(article.link), false);
await taste.toggleHeart(article);
assert.equal(taste.isDisliked(article.link), false);
assert.deepEqual(taste.stats, { likes: 2, dislikes: 0, opens: 0 });
await taste.toggleHeart(article);
assert.equal(taste.profile.src['tech.example'].n, 1);
await taste.toggleHeart({ ...article, link: null });
await taste.toggleDislike({ ...article, link: '#' });
await taste.recordOpen(article);
await taste.recordOpen(article);
assert.deepEqual(taste.stats, { likes: 1, dislikes: 0, opens: 1 });
console.log('PASS: spor profil, suprotne reakcije, otvaranje i neispravne poveznice.');

const initialLoad = bookmarks.init();
assert.equal(bookmarks.loading, true);
const earlyClick = bookmarks.toggle(other);
linkRequest.resolve(Response.json([{ originalUrl: other.link }]));
await Promise.all([initialLoad, earlyClick]);
assert.equal(bookmarks.loading, false);
assert.equal(deletes, 0);
assert.equal(saves, 0);
assert.ok(bookmarks.links.has(other.link));
console.log('PASS: klik prije učitavanja ne briše oznaku.');

storage.set('newsComboUserId', 'drugi');
assert.equal(await bookmarks.toggle(other), false);
assert.equal(deletes, 0);
assert.equal(saves, 0);
assert.ok(bookmarks.links.has(other.link));
storage.set('newsComboUserId', 'demo');

const before = taste.profile.src['tech.example'].s;
await Promise.all([bookmarks.toggle(article), bookmarks.toggle(article)]);
assert.equal(saves, 1);
assert.ok(bookmarks.links.has(other.link));
assert.ok(bookmarks.links.has(article.link));
assert.ok(taste.profile.src['tech.example'].s > before);
await bookmarks.toggle({ link: article.link }, null, true);
assert.equal(taste.profile.src['tech.example'].s, before);
assert.equal(bookmarks.links.has(article.link), false);
console.log('PASS: dvostruko spremanje i brisanje iz drugog prikaza.');

const saving = taste.syncNow();
await taste.toggleHeart(article);
writes[0].resolve(Response.json({ updatedAt: 1234 }));
await saving;
assert.equal(writes.length, 2);
assert.equal(writes[1].baseVersion, 1234);
assert.equal(writes[1].profile.st.likes, 2);
assert.equal(taste.syncState, 'saving');
writes[1].resolve(Response.json({}));
await new Promise(resolve => setImmediate(resolve));
assert.equal(taste.syncState, 'saved');
taste.resetSession();
bookmarks.reset();
storage.set('newsComboUserId', 'reload');
loading = Promise.withResolvers();
loading.resolve(Response.json({ profile: null }));
await taste.toggleHeart(other);
const initialScore = taste.profile.src['tech.example'].s;
await taste.recordBookmark(article);
const savedScore = taste.profile.src['tech.example'].s;
const sync = taste.syncNow();
const sent = writes.at(-1);
assert.ok(!('bookmarkHistory' in sent.profile));
const updatedAt = new Date(Date.now() + 500).toISOString();
sent.resolve(Response.json({ updatedAt }));
await sync;
taste.resetSession();
loading = Promise.withResolvers();
loading.resolve(Response.json({ profile: { ...sent.profile, updatedAt } }));
await taste.init();
await taste.recordBookmark({ link: article.link }, false);
assert.equal(taste.profile.src['tech.example'].s, initialScore);
await taste.recordBookmark(article);
assert.ok(taste.profile.src['tech.example'].s <= savedScore);
assert.equal(taste.profile.src['tech.example'].n, 2);
console.log('PASS: ponovno učitavanje ne udvostručuje utjecaj spremanja.');

const inFlight = taste.syncNow();
const stale = writes.at(-1);
await taste.toggleHeart(article);
taste.flushSync();
taste.resetSession();
stale.resolve(Response.json({}));
await inFlight;
loading = Promise.withResolvers();
loading.resolve(Response.json({ profile: { ...stale.profile, updatedAt: Date.now() + 1000 } }));
await taste.init();
assert.equal(taste.stats.likes, 2);
assert.equal(taste.syncState, 'dirty');
const retry = taste.syncNow();
assert.equal(writes.at(-1).profile.st.likes, 2);
writes.at(-1).resolve(Response.json({}));
await retry;
assert.equal(taste.syncState, 'saved');
taste.resetSession();
console.log('PASS: zakašnjeli PUT ne briše reakciju nakon zatvaranja.');

storage.set('newsComboUserId', 'drugi');
loading = Promise.withResolvers();
const lateClick = taste.toggleHeart(other);
taste.resetSession();
loading.resolve(Response.json({ profile: expected }));
await lateClick;
assert.equal(taste.totalInteractions, 0);
assert.equal(bookmarks.links.size, 0);
console.log('PASS: reakcija tijekom spremanja i izolacija sesija.');

const time = 1797200000000;
const full = createEmptyProfile(time);
for (let i = 0; i < 150; i++) {
  const suffix = String.fromCharCode(97 + Math.floor(i / 26), 97 + i % 26);
  applySignal(full, 'heart', {
    link: `https://${suffix}.example.net/${i}`,
    title: 'tehnologija' + suffix + ' programiranje' + suffix,
    category: 'cat' + i % 15
  }, time);
}
decayProfile(full, time + 100000);
assert.ok(Buffer.byteLength(JSON.stringify(full)) > 20 * 1024);
loading = Promise.withResolvers();
loading.resolve(Response.json({ profile: full }));
await taste.init();
const upload = taste.syncNow();
const last = writes.at(-1);
assert.ok(Buffer.byteLength(JSON.stringify(last.profile)) < 20 * 1024);
assert.equal(last.profile.hb.length, 150);
assert.equal(Object.keys(last.profile.top).length, 250);
last.resolve(Response.json({}));
await upload;
taste.resetSession();
console.log('PASS: profil s punim mapama stane u 20 KiB.');

storage.set('newsComboUserId', 'sukob');
loading = Promise.withResolvers();
loading.resolve(Response.json({ profile: null }));
await taste.recordOpen(article);
taste.resetSession();
loading = Promise.withResolvers();
loading.resolve(Response.json({ profile: expected }));
await taste.init();
assert.equal(taste.isLiked(other.link), true);
assert.equal(taste.stats.opens, 1);
const attempt = taste.syncNow();
const pending = writes.at(-1);
assert.equal(pending.baseVersion, 100);
const newer = structuredClone(expected);
applySignal(newer, 'heart', article, 200);
pending.resolve(Response.json({ profile: newer }, { status: 409 }));
await attempt;
assert.equal(taste.stats.likes, 2);
assert.equal(taste.stats.opens, 1);
const merged = taste.syncNow();
const uploaded = writes.at(-1);
assert.equal(uploaded.baseVersion, 200);
assert.deepEqual(uploaded.profile.st, { likes: 2, dislikes: 0, opens: 1 });
taste.resetSession();
uploaded.resolve(Response.json({ updatedAt: 300 }));
await merged;
loading = Promise.withResolvers();
loading.resolve(Response.json({ profile: { ...uploaded.profile, updatedAt: 300, writeId: uploaded.writeId } }));
await taste.init();
assert.equal(taste.stats.opens, 1);
assert.equal(taste.stats.likes, 2);

bookmarks.reset();
const original = { originalUrl: article.link, title: 'Puni naslov', source: 'Izvor',
  body: '<p>Cijeli tekst</p>', publishedAt: '2026-01-02' };
let restored;
globalThis.fetch = async (url, options) => {
  if (url.endsWith('links=1')) return Response.json([{ originalUrl: article.link }]);
  if (options.method === 'DELETE') return Response.json({ removed: original });
  assert.equal(options.method, 'POST');
  restored = JSON.parse(options.body);
  return Response.json({}, { status: 201 });
};
await bookmarks.init();
const actions = useArticleActions();
await actions.bookmark({ ...article, description: 'Kratki opis' });
assert.equal(bookmarks.links.has(article.link), false);
await useReaderStore().undoLast();
assert.deepEqual(restored, original);
assert.equal(bookmarks.links.has(article.link), true);
taste.resetSession();

const delayedDelete = Promise.withResolvers();
const started = Promise.withResolvers();
globalThis.fetch = async (url, options) => {
  assert.equal(options.method, 'DELETE');
  started.resolve();
  return delayedDelete.promise;
};
const deleting = bookmarks.toggle(article);
await started.promise;
storage.set('newsComboUserId', 'drugi');
delayedDelete.resolve(Response.json({ removed: original }));
assert.equal(await deleting, false);
assert.equal(bookmarks.links.has(article.link), true);
assert.equal(taste.hydrated, false);
assert.equal(bookmarks.pending.size, 0);
