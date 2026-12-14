import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'node:crypto';
import { Secret, TOTP } from 'otpauth';

function encryptionKey() {
  const key = process.env.TOTP_KEY || '';
  if (!/^[\da-f]{64}$/i.test(key)) throw new Error('Postavi TOTP_KEY.');
  return Buffer.from(key, 'hex');
}

function seal(secret, id) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  cipher.setAAD(Buffer.from(String(id)));
  const data = Buffer.concat([cipher.update(secret, 'ascii'), cipher.final()]);
  return { iv: iv.toString('hex'), data: data.toString('hex'), tag: cipher.getAuthTag().toString('hex') };
}

function open(box, id) {
  const cipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(box.iv, 'hex'));
  cipher.setAAD(Buffer.from(String(id)));
  cipher.setAuthTag(Buffer.from(box.tag, 'hex'));
  return cipher.update(box.data, 'hex', 'ascii') + cipher.final('ascii');
}

export function setupFactor(user) {
  const otp = new TOTP({ issuer: 'NewsCombo', label: user.email, secret: new Secret({ size: 20 }) });
  return {
    uri: otp.toString(), secret: otp.secret.base32,
    pending: { box: seal(otp.secret.base32, user._id), expires: new Date(Date.now() + 600000) }
  };
}

function digest(code) {
  return createHash('sha256').update(code).digest('hex');
}

export function recoveryCodes() {
  const codes = [];
  for (let i = 0; i < 8; i++) codes.push(randomBytes(10).toString('hex'));
  return { codes, hashes: codes.map(digest) };
}

// Najviše pet pokušaja u pet minuta.
export async function verifyFactor(users, user, code, setup = false) {
  const field = setup ? 'pendingFactor' : 'factor';
  const factor = user[field];
  const now = Date.now();
  if (!factor || (setup && factor.expires <= new Date(now))) return null;
  const filter = { _id: user._id, [field + '.box.iv']: factor.box.iv };
  const windowId = Math.floor(now / 300000);
  const result = await users.updateOne({
    ...filter, $or: [{ otpWindow: { $ne: windowId } }, { otpAttempts: { $lt: 5 } }]
  }, [{ $set: { otpWindow: windowId, otpAttempts: {
    $cond: [{ $eq: ['$otpWindow', windowId] }, { $add: ['$otpAttempts', 1] }, 1]
  } } }]);
  if (!result.matchedCount) return null;
  const token = String(code || '').trim().toLowerCase();
  if (!setup && /^[a-f0-9]{20}$/.test(token)) {
    const hash = digest(token);
    if (!factor.recovery.includes(hash)) return null;
    filter['factor.recovery'] = hash;
    return { filter, update: { $pull: { 'factor.recovery': hash } } };
  }
  if (!/^\d{6}$/.test(token)) return null;
  const otp = new TOTP({ secret: open(factor.box, user._id) });
  const delta = otp.validate({ token, timestamp: now, window: 1 });
  if (delta === null) return null;
  const step = Math.floor(now / 30000) + delta;
  if (!setup) filter['factor.step'] = { $lt: step };
  else filter['pendingFactor.expires'] = { $gt: new Date() };
  return { step, filter, update: { $set: { 'factor.step': step } } };
}
