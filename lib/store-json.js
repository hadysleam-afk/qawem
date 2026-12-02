'use strict';

/** مخزن JSON بسيط (للتطوير المحلي أو نسخة بسيرفر واحد وقرص ثابت). */

const fs = require('fs');
const path = require('path');

function codeErr(code) {
  return Object.assign(new Error(code), { code });
}

function createJsonStore(file) {
  let db = { users: [], sessions: {}, plans: {} };

  function load() {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      db = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
        plans: parsed.plans && typeof parsed.plans === 'object' ? parsed.plans : {},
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
