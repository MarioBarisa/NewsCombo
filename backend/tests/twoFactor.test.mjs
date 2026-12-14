import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { TOTP } from 'otpauth';
import createAuthRoutes from '../routes/authRoutes.js';
import { authMiddleware, sessionToken } from '../middleware/auth.js';

process.env.TOTP_KEY = randomBytes(32).toString('hex');
const password = 'primjer';
const email = 'demo@example.invalid';
const account = { _id: new ObjectId(), email, password: bcrypt.hashSync(password, 4) };
const previous = sessionToken(account);
const users = {
  async findOne() { return account; },
  async updateOne(filter, update) {
    if (Array.isArray(update)) return { matchedCount: 1 };
    if (filter['factor.step']) {
      if (account.factor.step >= filter['factor.step'].$lt) return { matchedCount: 0 };
      account.factor.step = update.$set['factor.step'];
    } else if (update.$pull) {
      const index = account.factor.recovery.indexOf(update.$pull['factor.recovery']);
      if (index < 0) return { matchedCount: 0 };
      account.factor.recovery.splice(index, 1);
    } else Object.assign(account, update.$set);
    return { matchedCount: 1 };
  },
  async findOneAndUpdate(filter, update) {
    account.sessionVersion = (account.sessionVersion || 0) + update.$inc.sessionVersion;
    Object.assign(account, update.$set);
    for (const key in update.$unset) delete account[key];
    return account;
  }
};
const db = { collection() { return users; } };
const router = createAuthRoutes(db);
async function request(action, code) {
  const path = action === 'login' ? '/auth/login' : '/auth/2fa/:action';
  const route = router.stack.find(layer => layer.route?.path === path);
  const res = {
    code: 200, set() {},
    status(code) { this.code = code; return this; },
    json(data) { this.data = data; }
  };
  await route.route.stack[0].handle({
    params: { action }, body: { email, password, code },
    user: { userId: account._id, version: account.sessionVersion }
  }, res);
  return res;
}

const setup = await request('setup');
assert.equal(account.factor, undefined);
assert.ok(setup.data.uri.includes(setup.data.secret));
assert.ok(!JSON.stringify(account).includes(setup.data.secret));
assert.equal((await request('enable', 'neispravno')).code, 400);
const otp = new TOTP({ secret: setup.data.secret });
const first = otp.generate();
const enabled = await request('enable', first);
assert.equal(enabled.data.user.twoFactorEnabled, true);
assert.equal(enabled.data.user.factor, undefined);
assert.equal(enabled.data.codes.length, 8);
assert.ok(!JSON.stringify(account).includes(enabled.data.codes[0]));
const denied = { status(code) { this.code = code; return this; }, json() {} };
await authMiddleware(db)({ headers: { authorization: 'Bearer ' + previous } }, denied, assert.fail);
assert.equal(denied.code, 401);
assert.deepEqual((await request('login')).data, { requiresTwoFactor: true });
assert.equal((await request('login', first)).code, 401);
const next = otp.generate({ timestamp: Date.now() + 30000 });
assert.ok((await request('login', next)).data.token);
assert.equal((await request('login', next)).code, 401);
const [backup, disable] = enabled.data.codes;
assert.ok((await request('login', backup)).data.token);
assert.equal((await request('login', backup)).code, 401);
assert.equal((await request('disable', disable)).data.user.twoFactorEnabled, false);
assert.ok((await request('login')).data.token);
