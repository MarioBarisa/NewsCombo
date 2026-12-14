import express from 'express';
import bcrypt from 'bcryptjs';
import { ObjectId } from 'mongodb';
import { authMiddleware, publicUser, sessionToken } from '../middleware/auth.js';
import { recoveryCodes, setupFactor, verifyFactor } from '../services/twoFactor.js';

export default function createAuthRoutes(db) {
  const router = express.Router();
  const users = db.collection('users');

  // Register
  router.post('/auth/register', async (req, res) => {
    try {
      const { email, password, name, acceptedTerms, acceptedPrivacy } = req.body;
      if (acceptedTerms !== true || acceptedPrivacy !== true) {
        return res.status(400).json({ error: 'Prihvati Uvjete korištenja i Pravila privatnosti.' });
      }
      if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string') {
        return res.status(400).json({ error: 'Neispravni podaci' });
      }
      const existing = await users.findOne({ email });
      if (existing) return res.status(400).json({ error: 'Email već postoji' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = {
        email, password: hashedPassword, name, createdAt: new Date(),
        legalAcceptance: {
          termsVersion: '2026-11-10', privacyVersion: '2026-11-10', acceptedAt: new Date()
        }
      };
      await users.insertOne(user);

      res.json({ token: sessionToken(user), user: publicUser(user) });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Login
  router.post('/auth/login', async (req, res) => {
    try {
      const { email, password, code } = req.body;
      if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Neispravni podaci' });
      const user = await users.findOne({ email });
      if (!user) return res.status(401).json({ error: 'Pogrešni podaci' });

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ error: 'Pogrešni podaci' });

      if (user.factor) {
        if (!code) return res.json({ requiresTwoFactor: true });
        const check = await verifyFactor(users, user, code);
        if (!check || !(await users.updateOne(check.filter, check.update)).matchedCount) {
          return res.status(401).json({ error: 'Kod je nevažeći ili iskorišten. Nakon pet pokušaja pričekaj pet minuta.' });
        }
      }
      res.json({ token: sessionToken(user), user: publicUser(user) });
    } catch {
      res.status(500).json({ error: 'Prijava trenutačno nije dostupna.' });
    }
  });

  router.use('/auth', authMiddleware(db));

  router.get('/auth/me', async (req, res) => {
    const user = await users.findOne({ _id: new ObjectId(req.user.userId) });
    if (!user || (user.sessionVersion || 0) !== (req.user.version || 0)) return res.sendStatus(401);
    res.json({ user: publicUser(user), token: sessionToken(user) });
  });

  router.post('/auth/2fa/:action', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const { action } = req.params;
    const { password, code } = req.body;
    const user = await users.findOne({ _id: new ObjectId(req.user.userId) });
    if (!user || (user.sessionVersion || 0) !== (req.user.version || 0)) return res.sendStatus(401);
    if (typeof password !== 'string' || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ error: 'Netočna lozinka.' });
    }
    try {
      if (action === 'setup' && !user.factor) {
        const { uri, secret, pending } = setupFactor(user);
        const saved = await users.updateOne({ _id: user._id, factor: { $exists: false } }, { $set: { pendingFactor: pending } });
        if (!saved.matchedCount) return res.sendStatus(409);
        return res.json({ uri, secret });
      }
      const enable = action === 'enable';
      if ((!enable && action !== 'disable') || enable === Boolean(user.factor)) return res.sendStatus(409);
      const check = await verifyFactor(users, user, code, enable);
      if (!check) return res.status(400).json({ error: 'Provjeri kod i vrijeme na uređaju. Nakon pet pokušaja pričekaj pet minuta.' });
      const update = { $inc: { sessionVersion: 1 }, $unset: { pendingFactor: '', otpWindow: '', otpAttempts: '' } };
      let codes;
      if (enable) {
        const recovery = recoveryCodes();
        codes = recovery.codes;
        update.$set = { factor: { box: user.pendingFactor.box, step: check.step, recovery: recovery.hashes } };
      } else {
        update.$unset.factor = '';
      }
      const updated = await users.findOneAndUpdate({ ...check.filter, password: user.password }, update, { returnDocument: 'after' });
      if (!updated) return res.status(409).json({ error: 'Upotrijebi novi kod.' });
      res.json({ token: sessionToken(updated), user: publicUser(updated), codes });
    } catch {
      res.status(503).json({ error: 'Provjera u dva koraka trenutačno nije dostupna.' });
    }
  });

  // ažuriranje profila (ime, email, lozinka)
  router.put('/auth/profile', async (req, res) => {
    try {
      const decoded = req.user;
      const { name, email, currentPassword, newPassword } = req.body;
      
      const user = await users.findOne({ _id: new ObjectId(decoded.userId), email: decoded.email });
      if (!user) return res.status(404).json({ error: 'Korisnik nije pronađen' });

      if (email && typeof email !== 'string') return res.sendStatus(400);
      const updates = {};

      if (name && name !== user.name) {
        updates.name = name;
      }

      if (email && email !== user.email) {
        const existing = await users.findOne({ email });
        if (existing) return res.status(400).json({ error: 'Email već postoji' });
        updates.email = email;
      }

      if (newPassword) {
        if (!currentPassword) {
          return res.status(400).json({ error: 'Trenutna lozinka je obavezna' });
        }
        const validPassword = await bcrypt.compare(currentPassword, user.password);
        if (!validPassword) {
          return res.status(400).json({ error: 'Pogrešna trenutna lozinka' });
        }
        updates.password = await bcrypt.hash(newPassword, 10);
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: 'Nema promjena za spremiti' });
      }

      const updatedUser = await users.findOneAndUpdate(
        { _id: user._id, email: decoded.email, sessionVersion: user.sessionVersion ?? null },
        { $set: updates }, { returnDocument: 'after' }
      );
      if (!updatedUser) return res.sendStatus(409);
      res.json({
        user: publicUser(updatedUser),
        token: updates.email ? sessionToken(updatedUser) : null,
        message: 'Profil uspješno ažuriran' 
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  router.post('/auth/profile-picture', async (req, res) => {
    try {
      const decoded = req.user;
      const { image } = req.body;
      
      if (!image) return res.status(400).json({ error: 'Slika nije poslana' });

      const imgbbKey = process.env.IMGBB_API_KEY;
      if (!imgbbKey) {
        return res.status(500).json({ error: 'IMGBB_API_KEY nije postavljen' });
      }

      const base64Image = image.replace(/^data:image\/\w+;base64,/, '');

      const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${imgbbKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `image=${encodeURIComponent(base64Image)}`
      });
      const imgbbData = await imgbbRes.json();

      if (!imgbbData.success) {
        console.error('imgBB error:', imgbbData);
        return res.status(500).json({ error: 'Greška pri uploadu slike', details: imgbbData });
      }

      const imageUrl = imgbbData.data.url;

      await users.updateOne(
        { _id: new ObjectId(decoded.userId) },
        { $set: { profilePicture: imageUrl } }
      );

      res.json({ profilePicture: imageUrl });
    } catch (error) {
      console.error('Profile picture error:', error);
      res.status(500).json({ error: error.message });
    }
  });

    // DELETE /auth/delete-account - trajno brisanje računa
    router.delete('/auth/delete-account', async (req, res) => {
      try {
        const decoded = req.user;
        const userId = decoded.userId; // ID iz tokena
        const userEmail = decoded.email;
  
        // brisannje svih korisnikovih podataka iz ostalih kolekcija
        await db.collection('rss_feedovi').deleteMany({ userId: userId }); //same vijesti
        await db.collection('grupe').deleteMany({ userId: userId });    //custom grupe
        await db.collection('sacuvani_clanci').deleteMany({ userId: userId }); //bookmarks 
        await db.collection('ai_summaries').deleteMany({ userId: userId });  //brisanje generiranih ai sažetaka korisnika
        await db.collection('ai_grupa').deleteMany({ userId: userId }); //brisanje ai grupe korisnika

        await db.collection('taste_profiles').deleteMany({ userId });
        await db.collection('id_counters').deleteMany({ _id: { $in: [`rss_feedovi:${userId}`, `grupe:${userId}`] } });

        // brisanje samog korisnika
        const result = await users.deleteOne({ _id: new ObjectId(userId), email: userEmail });
  
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: 'Korisnik nije pronađen' });
        }
  
        res.json({ message: 'Račun i svi podaci su trajno obrisani.' });
      } catch (error) {
        console.error('Greška pri brisanju računa:', error);
        res.status(500).json({ error: 'Greška pri brisanju računa' });
      }
    });
  

  return router;
}
