const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

function openDatabase(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      display_name TEXT NOT NULL,
      avatar TEXT,
      color TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      last_login_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user_id ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
  const userColumns = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!userColumns.includes('theme')) db.exec('ALTER TABLE users ADD COLUMN theme TEXT');
  return db;
}

function transaction(db, fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function createRoomStore(db) {
  const selectAll = db.prepare('SELECT id, data FROM rooms');
  const upsert = db.prepare(`
    INSERT INTO rooms (id, data, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
  `);

  return {
    loadAll() {
      const rooms = {};
      for (const row of selectAll.all()) {
        try {
          rooms[row.id] = JSON.parse(row.data);
        } catch (err) {
          console.error(`Sala ${row.id} corrupta en la base de datos:`, err.message);
        }
      }
      return rooms;
    },
    saveAll(rooms) {
      const now = Date.now();
      transaction(db, () => {
        for (const [id, room] of Object.entries(rooms)) {
          upsert.run(id, JSON.stringify(room), now);
        }
      });
    }
  };
}

module.exports = { openDatabase, transaction, createRoomStore };
