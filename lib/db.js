'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');

let pool;
let readyPromise;

const SEEDED_DEMO_ACCOUNTS = [
  ['demo-owner-account', 'owner@example.test', 'staff'],
  ['demo-coordinator-account', 'coordinator@example.test', 'staff'],
  ['demo-lecturer-account', 'lecturer@example.test', 'staff'],
  ['demo-student-account', 'student@example.test', 'student'],
  ['demo-other-account', 'other.student@example.test', 'student']
];

function allowsSeededDemoAccounts() {
  return !process.env.DATABASE_URL && process.env.VERCEL_ENV !== 'production';
}

function blocksSeededDemoEmail(email) {
  return !allowsSeededDemoAccounts() && SEEDED_DEMO_ACCOUNTS.some(([, address]) => address === email);
}

function demoEnabled() {
  return String(process.env.DEMO_SEED || '').toLowerCase() === 'true' || process.env.NODE_ENV === 'test';
}

function getPool() {
  if (pool) return pool;
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false },
      max: 4
    });
    return pool;
  }
  const allowMemory = process.env.NODE_ENV === 'test' || String(process.env.ALLOW_EPHEMERAL_DEMO).toLowerCase() === 'true';
  if (!allowMemory) throw new Error('database_not_configured');
  const { newDb } = require('pg-mem');
  const memory = newDb({ autoCreateForeignKeyIndices: true });
  const adapter = memory.adapters.createPg();
  pool = new adapter.Pool();
  return pool;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS wil_records (
  path TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS wil_accounts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('student','staff')),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  disabled BOOLEAN NOT NULL DEFAULT FALSE,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS wil_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES wil_accounts(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS wil_email_tokens (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES wil_accounts(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify','reset')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS wil_staff_setup_used (
  token_hash TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS wil_temporary_passwords (
  email TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('student','staff')),
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS wil_files (
  id TEXT PRIMARY KEY,
  record_path TEXT NOT NULL REFERENCES wil_records(path) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes BETWEEN 1 AND 3145728),
  content_hash TEXT NOT NULL,
  content BYTEA NOT NULL,
  uploaded_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (record_path, file_name, content_hash)
);
CREATE INDEX IF NOT EXISTS wil_sessions_expiry_idx ON wil_sessions(expires_at);
CREATE INDEX IF NOT EXISTS wil_email_tokens_expiry_idx ON wil_email_tokens(expires_at);
`;

async function ensureReady() {
  if (!readyPromise) readyPromise = (async () => {
    const db = getPool();
    if (process.env.DATABASE_URL) {
      await transaction(async client => {
        await client.query('SELECT pg_advisory_xact_lock(130672, 2)');
        await client.query(SCHEMA);
      });
    } else {
      await db.query(SCHEMA);
    }
    await db.query('DELETE FROM wil_sessions WHERE expires_at < NOW()');
    await db.query('DELETE FROM wil_email_tokens WHERE expires_at < NOW()');
    await db.query('DELETE FROM wil_staff_setup_used WHERE expires_at < NOW()');
    await db.query('DELETE FROM wil_temporary_passwords WHERE expires_at < NOW()');
    if (demoEnabled()) await seedDemo(db);
  })().catch(error => {
    readyPromise = undefined;
    throw error;
  });
  return readyPromise;
}

async function seedDemo(db = getPool()) {
  const seedPath = path.join(__dirname, '..', 'data', 'seed.json');
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const ops = [['settings/main', seed.settings]];
  seed.programmes.forEach((p, i) => ops.push(['programmes/' + p.id, { ...p, code: p.id, order: i + 1 }]));
  const seedExamples = allowsSeededDemoAccounts();
  if (seedExamples) {
    seed.activities.forEach(x => { const { id, ...data } = x; ops.push(['activities/' + id, data]); });
    seed.partners.forEach(x => { const { id, ...data } = x; ops.push(['partners/' + id, data]); });
    ops.push(
      ['staff/demo-owner', { name: 'Demo WIL Manager', email: 'owner@example.test', role: 'owner', campus: '' }],
      ['staff/demo-coordinator', { name: 'Demo Cape Town Coordinator', email: 'coordinator@example.test', role: 'coordinator', campus: 'eta CPT' }],
      ['staff/demo-lecturer', { name: 'Demo Cape Town Lecturer', email: 'lecturer@example.test', role: 'lecturer', campus: 'eta CPT', classes:[{ programmeId:'BESL', courseCode:'SESC 3 03' }] }],
      ['students/demo-student', { studentNo: 'DEMO001', programmeId: 'BESL', year: 3, campus: 'eta CPT', email: 'student@example.test', courses: [], electives: [], verified: true, createdAt: new Date().toISOString() }],
      ['students/demo-other-campus', { studentNo: 'DEMO002', programmeId: 'BESL', year: 3, campus: 'eta JHB', email: 'other.student@example.test', courses: [], electives: [], verified: true, createdAt: new Date().toISOString() }],
      ['logs/demo-log-pending', { studentId: 'demo-student', activityId: 'demo-activity-1', programmeId: 'BESL', courseCode: 'SESC 3 03', date: '2027-03-15', sessions: 1, hoursEach: 4, hours: 4, location: 'workplace', partnerId: 'demo-partner-1', mentorName: 'Demo Mentor', mentorPhone: '000 000 0000', reflection: 'I assisted with a fictional supervised screening activity and reflected on professional communication and safe practice.', studentRating: { relevance: 5, learning: 4, organisation: 4, note: 'Fictional test entry.' }, status: 'pending', comments: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }]
    );
  }
  for (const [recordPath, data] of ops) {
    await db.query('INSERT INTO wil_records(path,data) VALUES($1,$2::jsonb) ON CONFLICT(path) DO NOTHING', [recordPath, JSON.stringify(data)]);
  }
  if (!seedExamples) return;
  const passwordHash = await bcrypt.hash('DemoPass123!', 10);
  for (const [id, email, kind] of SEEDED_DEMO_ACCOUNTS) {
    await db.query(`INSERT INTO wil_accounts(id,email,password_hash,kind,verified)
      VALUES($1,$2,$3,$4,TRUE) ON CONFLICT(email) DO NOTHING`, [id, email, passwordHash, kind]);
  }
}

async function readAll(client = getPool()) {
  const { rows } = await client.query('SELECT path,data FROM wil_records ORDER BY path');
  return Object.fromEntries(rows.map(r => [r.path, r.data]));
}

async function put(ops, client = getPool()) {
  for (const op of ops) {
    if (op.data == null) await client.query('DELETE FROM wil_records WHERE path=$1', [op.path]);
    else await client.query(`INSERT INTO wil_records(path,data,updated_at) VALUES($1,$2::jsonb,NOW())
      ON CONFLICT(path) DO UPDATE SET data=EXCLUDED.data, updated_at=NOW()`, [op.path, JSON.stringify(op.data)]);
  }
}

async function transaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const value = await fn(client);
    await client.query('COMMIT');
    return value;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const hashToken = token => crypto.createHash('sha256').update(String(token || '')).digest('hex');
const randomToken = () => crypto.randomBytes(32).toString('base64url');

const SESSION_HOURS = { short: 12, remember: 24 * 30 };

async function createSession(accountId, remember = false, client = getPool()) {
  const token = randomToken();
  const hours = remember ? SESSION_HOURS.remember : SESSION_HOURS.short;
  await client.query(`INSERT INTO wil_sessions(token_hash,account_id,expires_at) VALUES($1,$2,NOW() + INTERVAL '${hours} hours')`, [hashToken(token), accountId]);
  return { token, maxAge: hours * 3600 };
}

async function sessionAccount(token, client = getPool()) {
  if (!token) return null;
  const { rows } = await client.query(`SELECT a.*, s.expires_at AS session_expires_at FROM wil_sessions s JOIN wil_accounts a ON a.id=s.account_id
    WHERE s.token_hash=$1 AND s.expires_at>NOW() AND a.disabled=FALSE`, [hashToken(token)]);
  return rows[0] && !blocksSeededDemoEmail(rows[0].email) ? rows[0] : null;
}

async function deleteSession(token) {
  if (token) await getPool().query('DELETE FROM wil_sessions WHERE token_hash=$1', [hashToken(token)]);
}

function resetForTests() {
  pool = undefined;
  readyPromise = undefined;
}

module.exports = { SESSION_HOURS, blocksSeededDemoEmail, getPool, ensureReady, seedDemo, readAll, put, transaction, hashToken, randomToken, createSession, sessionAccount, deleteSession, resetForTests };
