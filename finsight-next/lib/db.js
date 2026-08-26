// lib/db.js — uses Turso in production and a local SQLite file in development.
import { createClient } from '@libsql/client';
import path from 'path';

const localDatabaseUrl = 'file:' + path.join(process.cwd(), 'finsight.db');
const databaseUrl = process.env.TURSO_DATABASE_URL || localDatabaseUrl;
const authToken = process.env.TURSO_AUTH_TOKEN;

let _client = null;

function getDB() {
  if (_client) return _client;
  _client = createClient({
    url: databaseUrl,
    ...(authToken ? { authToken } : {}),
  });
  return _client;
}

async function initDB() {
  const db = getDB();
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      email      TEXT UNIQUE NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS income (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    TEXT NOT NULL,
      amount     REAL NOT NULL,
      month      TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(user_id, month)
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    TEXT NOT NULL,
      title      TEXT NOT NULL,
      amount     REAL NOT NULL,
      category   TEXT NOT NULL DEFAULT 'Other',
      date       TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
  console.log('✅ Database ready at', databaseUrl);
}

// Call once when server starts
initDB().catch(console.error);

// ── User functions ────────────────────────────
export async function upsertUser({ id, name, email }) {
  const db = getDB();
  await db.execute({
    sql: `INSERT INTO users (id, name, email) VALUES (?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name, email=excluded.email`,
    args: [id, name, email],
  });
  const result = await db.execute({
    sql:  'SELECT * FROM users WHERE id = ?',
    args: [id],
  });
  return result.rows[0] || null;
}

export async function getUserById(id) {
  const db     = getDB();
  const result = await db.execute({
    sql:  'SELECT * FROM users WHERE id = ?',
    args: [id],
  });
  return result.rows[0] || null;
}

// ── Transaction functions ─────────────────────
export async function getTransactions(userId) {
  const db     = getDB();
  const result = await db.execute({
    sql:  'SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC',
    args: [userId],
  });
  return result.rows;
}

export async function addTransaction({ userId, title, amount, category, date }) {
  const db = getDB();
  await db.execute({
    sql:  'INSERT INTO transactions (user_id, title, amount, category, date) VALUES (?, ?, ?, ?, ?)',
    args: [userId, title, amount, category, date],
  });
  const result = await db.execute({
    sql:  'SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
    args: [userId],
  });
  return result.rows[0];
}

export async function deleteTransaction(id, userId) {
  const db = getDB();
  await db.execute({
    sql:  'DELETE FROM transactions WHERE id = ? AND user_id = ?',
    args: [id, userId],
  });
  return { changes: 1 };
}

// ── Income functions ──────────────────────────
export async function getIncome(userId, month) {
  const db     = getDB();
  const result = await db.execute({
    sql:  'SELECT * FROM income WHERE user_id = ? AND month = ?',
    args: [userId, month],
  });
  return result.rows[0] || null;
}

export async function setIncome({ userId, amount, month }) {
  const db = getDB();
  await db.execute({
    sql:  `INSERT INTO income (user_id, amount, month) VALUES (?, ?, ?)
           ON CONFLICT(user_id, month) DO UPDATE SET amount=excluded.amount`,
    args: [userId, amount, month],
  });
  const result = await db.execute({
    sql:  'SELECT * FROM income WHERE user_id = ? AND month = ?',
    args: [userId, month],
  });
  return result.rows[0];
}
