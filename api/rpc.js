'use strict';

const db = require('../lib/db');
const service = require('../lib/service');

const SESSION_COOKIE = 'wil_session';
const BACKUP_COOKIE = 'wil_staff_backup';

function cookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(part => {
    const at = part.indexOf('=');
    if (at > 0) out[part.slice(0,at).trim()] = decodeURIComponent(part.slice(at+1).trim());
  });
  return out;
}

function cookie(name, value, maxAge) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${name}=${encodeURIComponent(value || '')}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const expected = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    return new URL(origin).host === expected;
  } catch (_) { return false; }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error:'method_not_allowed' });
  if (!sameOrigin(req)) return res.status(403).json({ error:'not_allowed' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    if (!body.method || !Array.isArray(body.args)) return res.status(400).json({ error:'bad_request' });
    const jar = cookies(req);
    const ctx = await service.context(jar[SESSION_COOKIE]);
    const result = await service.dispatch(body.method, body.args, ctx);
    const setCookies = [];
    const maxAge = Number(result && result.__maxAge) || 12 * 3600;
    if (result && result.__backupStaff && jar[SESSION_COOKIE]) setCookies.push(cookie(BACKUP_COOKIE, jar[SESSION_COOKIE], maxAge));
    if (result && result.__session) {
      // Signing in replaces whoever was signed in before on this browser.
      if (!result.__backupStaff) {
        if (jar[SESSION_COOKIE]) await db.deleteSession(jar[SESSION_COOKIE]);
        if (jar[BACKUP_COOKIE]) { await db.deleteSession(jar[BACKUP_COOKIE]); setCookies.push(cookie(BACKUP_COOKIE, '', 0)); }
      }
      setCookies.push(cookie(SESSION_COOKIE, result.__session, maxAge));
    }
    if (result && result.__signOut) {
      await db.deleteSession(jar[SESSION_COOKIE]);
      const backup = jar[BACKUP_COOKIE];
      // Leaving the student demo returns to the staff session it was started from.
      if (backup && await db.sessionAccount(backup)) setCookies.push(cookie(SESSION_COOKIE, backup, 12 * 3600));
      else setCookies.push(cookie(SESSION_COOKIE, '', 0));
      setCookies.push(cookie(BACKUP_COOKIE, '', 0));
    }
    if (setCookies.length) res.setHeader('Set-Cookie', setCookies);
    if (result && typeof result === 'object') {
      delete result.__session; delete result.__backupStaff; delete result.__signOut; delete result.__maxAge;
    }
    return res.status(200).json({ result });
  } catch (error) {
    const message = String(error && error.message || error);
    const known = /^(bad_|not_|no_|wrong_|too_|account_|email_|expired_|locked$|wait$|empty$|busy$|manager_|database_|unknown_|request_|contact_|own_|eval_|missing_)/.test(message);
    if (!known) console.error(error);
    const status = message === 'database_not_configured' ? 503 : /not_allowed|not_signed_in/.test(message) ? 403 : 400;
    return res.status(status).json({ error: known ? message : 'server_error' });
  }
};

