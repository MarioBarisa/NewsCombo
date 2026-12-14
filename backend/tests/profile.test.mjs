import assert from 'node:assert/strict';
import createProfileRoutes from '../routes/profileRoutes.js';

let stored;
const collection = {
  async createIndex() {},
  async insertOne(doc) {
    if (stored) throw Object.assign(new Error('Duplikat'), { code: 11000 });
    stored = doc;
  },
  async updateOne(filter, update) {
    assert.equal(filter.userId, 'demo');
    if (filter.updatedAt.getTime() !== stored.updatedAt.getTime()) return { matchedCount: 0 };
    stored = update.$set;
    return { matchedCount: 1 };
  },
  async findOne(filter) {
    assert.deepEqual(filter, { userId: 'demo' });
    return stored;
  }
};
const router = createProfileRoutes({ collection() { return collection; } });
const put = router.stack.find(layer => layer.route?.methods.put).route.stack[0].handle;
async function save(key, baseVersion) {
  const res = { status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
  await put({ user: { userId: 'demo' }, body: { profile: { hb: [key] }, baseVersion } }, res);
  return res;
}
const created = await save('test', 0);
assert.equal(created.code, 200);
assert.ok(stored.updatedAt instanceof Date);
const version = created.data.updatedAt.getTime();
assert.equal(version, stored.updatedAt.getTime());
const updated = await save('novi', version);
assert.equal(updated.code, 200);
assert.ok(updated.data.updatedAt.getTime() > version);
for (const stale of [0, version, undefined]) {
  const rejected = await save('stari', stale);
  assert.equal(rejected.code, 409);
  assert.deepEqual(rejected.data.profile.hb, ['novi']);
  assert.deepEqual(stored.hb, ['novi']);
}
assert.equal((await save('test', {})).code, 400);
