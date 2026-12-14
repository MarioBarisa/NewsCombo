import assert from 'node:assert/strict';
import { createContentLimiter, serializeNews } from '../src/Services/newsCache.js';

const limitContent = createContentLimiter();
const items = [];
for (let i = 0; i < 330; i++) {
  items.push(limitContent({
    feedId: Math.floor(i / 30),
    guid: String(i),
    description: 'Kratki opis',
    content: 'a'.repeat(5000),
    hasFullContent: true
  }));
}
assert.ok(items[0].hasFullContent);
assert.equal(items.at(-1).hasFullContent, false);
assert.equal(items.at(-1).content, '');
const small = { items: items.slice(0, 3) };
assert.deepEqual(JSON.parse(serializeNews(small)), small);
const cached = JSON.parse(serializeNews({ items }));
assert.equal(cached.items.length, 330);
assert.equal(cached.items.filter(item => item.feedId === 10).length, 30);
assert.equal(cached.items[0].content, '');
assert.equal(cached.items[0].hasFullContent, false);
assert.equal(items[0].content.length, 5000);
assert.equal(serializeNews({ items: [{ description: 'x'.repeat(600000) }] }), null);
console.log('PASS: ograničena predmemorija čuva sve izvore.');
