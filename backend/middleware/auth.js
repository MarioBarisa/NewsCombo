import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { randomBytes } from 'node:crypto';

const secret = process.env.JWT_SECRET || randomBytes(32);
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('Postavi JWT_SECRET prije pokretanja.');
}

export function sessionToken(user) {
  return jwt.sign({ userId: user._id, email: user.email, version: user.sessionVersion || 0 }, secret, { expiresIn: '30d' });
}

export function publicUser(user) {
  const { _id, name, email, profilePicture, createdAt } = user;
  return { _id, name, email, profilePicture, createdAt, twoFactorEnabled: Boolean(user.factor) };
}

export function authMiddleware(db) {
  const users = db.collection('users');
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      req.user = jwt.verify(token, secret);
      const account = await users.findOne({ _id: new ObjectId(req.user.userId), email: req.user.email },
        { projection: { sessionVersion: 1 } });
      if (!account || (account.sessionVersion || 0) !== (req.user.version || 0)) {
        return res.status(401).json({ error: 'Sesija je istekla. Prijavi se ponovno.' });
      }
      next();
    } catch {
      res.status(401).json({ error: 'Nevažeća sesija' });
    }
  };
}
