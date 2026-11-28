'use strict';

/** يختار المخزن: Postgres لو فيه DATABASE_URL، وإلا ملف JSON محلي. */

const path = require('path');

function createStore(options = {}) {
  if (options.pool) {
    return require('./store-pg').createPgStore(options.pool);
  }
  if (process.env.DATABASE_URL) {
    return require('./store-pg').createPgStore(process.env.DATABASE_URL);
  }
  return require('./store-json').createJsonStore(
    options.file || process.env.QAWEM_DATA_FILE || path.join(__dirname, '..', 'data', 'db.json')
  );
}

module.exports = { createStore };
