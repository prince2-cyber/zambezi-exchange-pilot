'use strict';

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let db = null;
let writeTimer = null;

function init(seedFactory) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } else {
    db = seedFactory();
    flush();
  }
  // forward-compatible defaults
  db.businesses = db.businesses || [];
  db.users = db.users || [];
  db.opportunities = db.opportunities || [];
  db.responses = db.responses || [];
  db.capacity = db.capacity || [];
  db.requests = db.requests || [];
  db.invites = db.invites || [];
  db.sessions = db.sessions || {};
  db.audit = db.audit || [];
  return db;
}

function data() {
  if (!db) throw new Error('store not initialised');
  return db;
}

function flush() {
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = null;
  fs.writeFileSync(DB_FILE + '.tmp', JSON.stringify(db, null, 2));
  fs.renameSync(DB_FILE + '.tmp', DB_FILE);
}

// Coalesce writes so a burst of requests still ends up on disk.
function save() {
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    writeTimer = null;
    flush();
  }, 40);
}

function id(prefix) {
  return prefix + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
}

function audit(actorUserId, businessId, action, detail) {
  db.audit.unshift({
    id: id('a'),
    actorUserId: actorUserId || null,
    businessId: businessId || null,
    action,
    detail: detail || '',
    at: new Date().toISOString(),
  });
  if (db.audit.length > 2000) db.audit.length = 2000;
}

function reset(seedFactory) {
  db = seedFactory();
  flush();
}

module.exports = { init, data, save, flush, id, audit, reset, DB_FILE };
