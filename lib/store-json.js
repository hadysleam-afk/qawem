'use strict';

/** مخزن JSON بسيط (للتطوير المحلي أو نسخة بسيرفر واحد وقرص ثابت). */

const fs = require('fs');
const path = require('path');

function codeErr(code) {
  return Object.assign(new Error(code), { code });
}

function createJsonStore(file) {
  let db = { users: [], sessions: {}, plans: {}, verify: {}, visits: {}, meta: {} };

  function load() {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      db = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
        plans: parsed.plans && typeof parsed.plans === 'object' ? parsed.plans : {},
        verify: parsed.verify && typeof parsed.verify === 'object' ? parsed.verify : {},
        visits: parsed.visits && typeof parsed.visits === 'object' ? parsed.visits : {},
        meta: parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : {},
      };
    } catch (_) {
      /* أول تشغيل */
    }
  }

  function persist() {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, file);
  }

  return {
    kind: 'json',

    async init() {
      load();
    },

    async createUser(user) {
      if (db.users.some((u) => u.email === user.email)) throw codeErr('email_taken');
      db.users.push(user);
      persist();
      return user;
    },

    async findUserByEmail(email) {
      return db.users.find((u) => u.email === email) || null;
    },

    async findUserById(id) {
      return db.users.find((u) => u.id === id) || null;
    },

    async setVerified(userId) {
      const u = db.users.find((x) => x.id === userId);
      if (u) u.verified = true;
      Object.keys(db.verify).forEach((k) => {
        if (db.verify[k].userId === userId) delete db.verify[k];
      });
      persist();
    },

    async createVerifyToken(t) {
      Object.keys(db.verify).forEach((k) => {
        if (db.verify[k].userId === t.userId) delete db.verify[k];
      });
      db.verify[t.tokenHash] = { userId: t.userId, expiresAt: t.expiresAt };
      persist();
    },

    async consumeVerifyToken(tokenHash) {
      const row = db.verify[tokenHash];
      if (!row) return null;
      delete db.verify[tokenHash];
      persist();
      return new Date(row.expiresAt).getTime() < Date.now() ? null : row.userId;
    },

    async getMeta(key) {
      return db.meta[key] || null;
    },

    async setMetaIfAbsent(key, value) {
      if (!db.meta[key]) {
        db.meta[key] = value;
        persist();
      }
      return db.meta[key];
    },

    async recordVisit(day, vid, registered) {
      const key = `${day}|${vid}`;
      db.visits[key] = Boolean(db.visits[key]) || registered;
      persist();
    },

    async visitStats(days) {
      const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
      const out = {};
      Object.entries(db.visits).forEach(([key, reg]) => {
        const day = key.split('|')[0];
        if (day < cutoff) return;
        out[day] = out[day] || { day, visitors: 0, registered: 0 };
        out[day].visitors += 1;
        if (reg) out[day].registered += 1;
      });
      return Object.values(out).sort((a, b) => (a.day < b.day ? 1 : -1));
    },

    async createSession(session) {
      db.sessions[session.tokenHash] = session;
      persist();
    },

    async findSessionWithUser(tokenHash) {
      const session = await this.findSession(tokenHash);
      if (!session) return null;
      const user = await this.findUserById(session.userId);
      return user ? { session, user } : null;
    },

    async findSession(tokenHash) {
      const session = db.sessions[tokenHash];
      if (!session) return null;
      if (Date.parse(session.expiresAt) < Date.now()) {
        delete db.sessions[tokenHash];
        persist();
        return null;
      }
      return session;
    },

    async deleteSession(tokenHash) {
      if (db.sessions[tokenHash]) {
        delete db.sessions[tokenHash];
        persist();
      }
    },

    async deleteSessionsForUser(userId) {
      let changed = false;
      Object.keys(db.sessions).forEach((key) => {
        if (db.sessions[key].userId === userId) {
          delete db.sessions[key];
          changed = true;
        }
      });
      if (changed) persist();
    },

    async deleteUser(userId) {
      db.users = db.users.filter((u) => u.id !== userId);
      Object.keys(db.sessions).forEach((key) => {
        if (db.sessions[key].userId === userId) delete db.sessions[key];
      });
      delete db.plans[userId];
      Object.keys(db.verify).forEach((k) => {
        if (db.verify[k].userId === userId) delete db.verify[k];
      });
      persist();
    },

    async getPlan(userId) {
      return db.plans[userId] || null;
    },

    async savePlan(userId, state) {
      db.plans[userId] = state;
      persist();
    },

    async close() {},
  };
}

module.exports = { createJsonStore };
