import assert from 'node:assert/strict';
import createBookmarkRoutes from '../routes/bookMarkRoutes.js';

const collection = {
  find(filter, options) {
    assert.deepEqual(filter, { userId: 'demo' });
    assert.deepEqual(options.projection, { _id: 0, originalUrl: 1 });
    return { async toArray() { return [{ originalUrl: 'https://example.com' }]; } };
  }
};
const router = createBookmarkRoutes({ collection() { return collection; } });
const route = router.stack.find(layer => layer.route?.methods.get);
const res = { status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
await route.route.stack[0].handle({ query: { links: '1' }, user: { userId: 'demo' } }, res);
assert.equal(res.code, 200);
assert.deepEqual(res.data, [{ originalUrl: 'https://example.com' }]);
console.log('PASS: dohvat samo poveznica prijavljenog korisnika.');

const saved = { originalUrl: 'https://example.com', title: 'Naslov', body: '<p>Cijeli članak</p>' };
collection.findOneAndDelete = async (filter, options) => {
  assert.deepEqual(filter, { userId: 'demo', originalUrl: saved.originalUrl });
  assert.equal(options.projection.body, 1);
  return saved;
};
const remove = router.stack.find(layer => layer.route?.methods.delete).route.stack[0].handle;
const req = { body: { originalUrl: saved.originalUrl }, user: { userId: 'demo' } };
await remove(req, res);
assert.equal(res.code, 200);
assert.deepEqual(res.data.removed, saved);
collection.findOneAndDelete = async () => null;
await remove(req, res);
assert.equal(res.code, 404);
