(() => {
'use strict';
window.addEventListener('error', e => console.error('Page error:', e.message, e.filename, e.lineno, e.colno));
const $ = id => document.getElementById(id);
const h = (tag, props, ...kids) => { const e = document.createElement(tag); if (props) for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } for (const c of kids) if (c != null && c !== false) e.append(c); return e; };
const setMsg = (el, text, kind) => { el.textContent = text || ''; el.className = 'msg' + (kind ? ' ' + kind : ''); };
const ICONS = {"save": "<path d=\"M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z\"/><path d=\"M17 21v-8H7v8M7 3v5h8\"/>", "x": "<path d=\"M18 6 6 18M6 6l12 12\"/>", "trash": "<path d=\"M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6\"/>", "download": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m7 10 5 5 5-5M12 15V3\"/>", "upload": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m17 8-5-5-5 5M12 3v12\"/>", "pencil": "<path d=\"M12 20h9\"/><path d=\"M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z\"/>", "send": "<path d=\"m22 2-7 20-4-9-9-4Z\"/><path d=\"M22 2 11 13\"/>", "clip": "<path d=\"m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48\"/>", "tick": "<path d=\"M20 6 9 17l-5-5\"/>", "xc": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m15 9-6 6M9 9l6 6\"/>", "msg": "<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/>", "left": "<path d=\"M19 12H5M12 19l-7-7 7-7\"/>", "right": "<path d=\"M5 12h14M12 5l7 7-7 7\"/>", "key": "<circle cx=\"7.5\" cy=\"15.5\" r=\"5.5\"/><path d=\"m21 2-9.6 9.6\"/><path d=\"m15.5 7.5 3 3L22 7l-3-3\"/>", "copy": "<rect x=\"9\" y=\"9\" width=\"13\" height=\"13\" rx=\"2\"/><path d=\"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1\"/>", "unlink": "<path d=\"m18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"m5.17 11.75-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71\"/><path d=\"M8 2v3M2 8h3M16 22v-3M22 16h-3\"/>", "list": "<path d=\"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01\"/>", "login": "<path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\"/><path d=\"m10 17 5-5-5-5M15 12H3\"/>", "logout": "<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><path d=\"m16 17 5-5-5-5M21 12H9\"/>", "user": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/>", "userx": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"m17 8 5 5M22 8l-5 5\"/>", "userplus": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M19 8v6M22 11h-6\"/>", "shield": "<path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41\"/>", "moon": "<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\"/>", "monitor": "<rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M8 21h8M12 17v4\"/>", "menu": "<path d=\"M4 6h16M4 12h16M4 18h16\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>", "bell": "<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\"/><path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\"/>", "help": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 6v6l4 2\"/>", "hourglass": "<path d=\"M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2\"/>", "trend": "<path d=\"m22 7-8.5 8.5-5-5L2 17\"/><path d=\"M16 7h6v6\"/>", "target": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>", "flag": "<path d=\"M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z\"/><path d=\"M4 22v-7\"/>", "mic": "<path d=\"M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z\"/><path d=\"M19 10v2a7 7 0 0 1-14 0v-2M12 19v3\"/>", "pin": "<path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>", "layers": "<path d=\"m12 2 10 5-10 5L2 7z\"/><path d=\"m2 17 10 5 10-5M2 12l10 5 10-5\"/>", "filecheck": "<path d=\"M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z\"/><path d=\"M14 2v6h6M9 15l2 2 4-4\"/>", "file": "<path d=\"M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z\"/><path d=\"M14 2v6h6M16 13H8M16 17H8M10 9H8\"/>", "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4M12 8h.01\"/>", "chevl": "<path d=\"m11 17-5-5 5-5M18 17l-5-5 5-5\"/>", "chevr": "<path d=\"m13 17 5-5-5-5M6 17l5-5-5-5\"/>", "chev": "<path d=\"m9 18 6-6-6-6\"/>", "home": "<path d=\"m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/><path d=\"M9 22V12h6v10\"/>", "mail": "<rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/><path d=\"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7\"/>", "lock": "<rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>", "laptop": "<path d=\"M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16\"/>", "filter": "<path d=\"M22 3H2l8 9.46V19l4 2v-8.54z\"/>", "zap": "<path d=\"M13 2 3 14h9l-1 8 10-12h-9l1-8z\"/>", "award": "<circle cx=\"12\" cy=\"8\" r=\"6\"/><path d=\"M15.48 12.89 17 22l-5-3-5 3 1.52-9.11\"/>", "sheet": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M3 9h18M3 15h18M9 3v18\"/>", "cap": "<path d=\"M22 10 12 5 2 10l10 5 10-5z\"/><path d=\"M6 12v5c3 3 9 3 12 0v-5\"/>", "keyboard": "<rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/><path d=\"M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10\"/>", "arrowup": "<path d=\"m5 12 7-7 7 7M12 19V5\"/>", "play": "<polygon points=\"6 3 20 12 6 21 6 3\"/>", "chart": "<path d=\"M3 3v18h18\"/><path d=\"M18 17V9M13 17V5M8 17v-3\"/>", "sparkle": "<path d=\"m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z\"/>", "wave": "<path d=\"M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8\"/><path d=\"M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15\"/>", "book": "<path d=\"M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z\"/><path d=\"M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z\"/>", "star": "<path d=\"m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z\"/>", "grid": "<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/>", "approve": "<rect x=\"8\" y=\"2\" width=\"8\" height=\"4\" rx=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"m9 14 2 2 4-4\"/>", "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>", "calendar": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M16 2v4M8 2v4M3 10h18\"/>", "building": "<rect x=\"4\" y=\"2\" width=\"16\" height=\"20\" rx=\"2\"/><path d=\"M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01\"/>", "flask": "<path d=\"M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3\"/><path d=\"M7 15h10\"/>", "sliders": "<path d=\"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6\"/>", "check": "<path d=\"M22 11.08V12a10 10 0 1 1-5.93-9.14\"/><path d=\"m9 11 3 3L22 4\"/>", "alert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4M12 17h.01\"/>", "plus": "<path d=\"M12 5v14M5 12h14\"/>", "eye": "<path d=\"M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>", "eyeoff": "<path d=\"M9.88 9.88a3 3 0 1 0 4.24 4.24\"/><path d=\"M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68\"/><path d=\"M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61\"/><path d=\"m2 2 20 20\"/>", "inbox": "<path d=\"M22 12h-6l-2 3h-4l-2-3H2\"/><path d=\"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\"/>"};
const icon = name => { const t = document.createElement('template'); t.innerHTML = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'; return t.content.firstChild; };
let toastTimer = 0;
function toast(text, kind) { const t = $('toast'); if (!t) return; t.replaceChildren(icon(kind === 'err' ? 'alert' : 'check'), document.createTextNode(text)); t.className = kind === 'err' ? 'err' : ''; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 4200); }
const fmtDate = iso => { if (!iso) return ''; try { const d = new Date(iso); if (isNaN(d)) return iso; return d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return iso; } };
const r1 = n => Math.round((Number(n) || 0) * 10) / 10;
const fmtH = n => { const v = r1(n); return v.toLocaleString('en-ZA'); };
const mean = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
const f2 = n => n == null ? '—' : (Math.round(n * 100) / 100).toFixed(2);
const API = async (fn, ...a) => {
  const response = await fetch('/api/rpc', {
    cache: 'no-store',
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ method: fn, args: a })
  });
  if (response.status === 413) throw new Error('bad_file_size');
  const payload = await response.json().catch(() => ({ error: response.status >= 500 ? 'server_error' : 'bad_response' }));
  if (!response.ok || payload.error) {
    // A session that ended elsewhere (expired, signed out everywhere) returns everyone to the sign-in page.
    if (payload.error === 'not_signed_in' && fn !== 'getData' && signedIn()) setTimeout(() => refresh().catch(() => {}), 0);
    throw new Error(payload.error || 'request_failed');
  }
  return payload.result;
};
const ERR = {
  not_allowed: 'You are not allowed to do that.', not_signed_in: 'Please sign in again.',
  too_many: 'Too many unsuccessful attempts. Wait 15 minutes or ask your WIL administrator for a temporary password.',
  bad_email: 'Type a valid email address.', no_account: 'Ask your WIL administrator for an account and a temporary password.',
  short_reflection: 'Write a reflection of at least a few sentences.', bad_hours: 'Type the hours (more than 0).',
  locked: 'This entry is already approved and cannot be changed.', wait: 'Please wait a minute before trying again.',
  no_rating: 'Choose a rating for at least one item.', bad_name: 'Type a name.',
  not_concluded: 'Your WIL activities are not all concluded yet.', eval_incomplete: 'Please answer every statement.',
  eval_lecturer: "Type your lecturer's name.", eval_course: 'Choose a course from your programme.',
  busy: 'Too many registrations right now. Try again in a few minutes.', own_title: 'Type the name of your own WIL activity.',
  own_place: 'For your own WIL activity, give the workplace and contact person so your coordinator can verify the hours.',
  contact_needed: 'Give the mentor or supervisor name and a phone number or email so the hours can be verified.'
};
Object.assign(ERR, {
  wrong_password: 'That email and password do not match. Ask your WIL administrator for a temporary password if you need one.',
  bad_setup_password: 'Choose a new password with at least 10 characters, a letter and a number. Use up to 72 characters, or fewer for some symbols.',
  bad_password: 'Use a password of at least 10 characters containing both letters and a number.',
  no_invite: 'This email has not been added yet. Ask your WIL manager or campus coordinator to add it first.',
  account_exists: 'An account already exists for this email. Sign in or ask your WIL administrator for help.',
  not_verified: 'Ask your WIL administrator for a temporary password to finish setting up this account.',
  account_disabled: 'This account has been disabled. Contact your WIL manager or coordinator.',
  staff_email: 'Use the coordinator’s valid eta College email address.',
  email_taken: 'That email is already assigned to another staff account.',
  not_staff: 'This is not a staff account.',
  bad_link: 'This email link is invalid or has already been used.',
  expired_link: 'This email link has expired. Start registration or password reset again.',
  manager_locked: 'Your administrator account is protected. You can change other staff accounts.',
  bad_campus: 'Choose a campus for the staff member.',
  bad_programme: 'Choose a programme from the list.',
  bad_lecturer_rows: 'Upload between 1 and 500 lecturer rows at a time.',
  add_programme_first: 'Click Add programme before saving the selected programme.',
  bad_file_size: 'Choose a non-empty file up to 3 MB.',
  bad_file_type: 'Choose a PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), JPG or PNG file.',
  file_read_failed: 'The file could not be read. Choose it again.',
  bad_file_content: 'The saved file could not be read. Ask the person who uploaded it to attach a fresh copy.',
  too_many_files: 'This record already has 5 files. Remove one before adding another.',
  no_file: 'This file is no longer available.',
  bad_class: 'Choose a course from the assigned classes and check the programme and campus.',
  add_class_first: 'Click Add class to include the selected course before saving.',
  wait: 'Please wait a minute before trying again.',
  too_large: 'That record is too large to save. Shorten the text and try again.',
  no_student: 'That student could not be found. Refresh the page and try again.',
  bad_student_number_access: 'That student number could not be added to your campus. Ask a WIL manager to check it.',
  bad_student_number: 'Type the student number.',
  bad_setup_link: 'This staff setup link is invalid, expired or already used. Ask for a new link.',
  email_disabled: 'Account emails are turned off. Ask your WIL administrator for a temporary password.',
  bad_temporary_password: 'That temporary password has expired, changed or already been used. Ask your WIL administrator for a new one.',
  no_activity: 'That activity could not be found. Refresh the page and try again.',
  no_log: 'That entry could not be found. Refresh the page and try again.',
  no_programme: 'That programme could not be found.',
  bad_status: 'That status is not valid.',
  empty: 'Please type something first.',
  not_deployed: 'Deploy the project as a web app before creating accounts so email links have an address.',
  missing_login: 'Type your email and password.',
  bad_date: 'Choose the date of the activity.',
  request_failed: 'The tracker could not be reached. Check your connection and try again.',
  bad_response: 'The tracker could not be reached. Check your connection and try again.',
  server_error: 'Something went wrong on the server. Try again in a moment.',
  database_not_configured: 'The tracker database is not connected yet. Contact your WIL manager.',
  wrong_current: 'Your current password is not right. Check it and try again.',
  account_changed: 'Your account changed. Sign in again if needed, then retry.',
  missing_current: 'Type your current password.',
  bad_same_password: 'Choose a new password that is different from your current one.'
});
const errText = e => { const m = String(e && e.message || e); for (const k in ERR) if (m.includes(k)) return ERR[k]; return 'Something went wrong: ' + m.slice(0, 120); };
async function run(btn, msgEl, fn, okText) {
  if (btn) { btn.disabled = true; if (btn.classList.contains('primary')) btn.classList.add('busy'); } if (msgEl) setMsg(msgEl, 'Working…');
  try { const r = await fn(); if (msgEl) setMsg(msgEl, typeof okText === 'function' ? okText(r) : (okText || ''), 'good'); return r; }
  catch (e) { if (msgEl) setMsg(msgEl, errText(e), 'err'); else toast(errText(e), 'err'); if (String(e && e.message || e).includes('not_signed_in')) refresh().catch(() => {}); throw e; }
  finally { if (btn) { btn.disabled = false; btn.classList.remove('busy'); } }
}
// ---------- state ----------
let D = {}, staffToken = '', token = '', myEmail = '', staff = null, curStudent = '', tab = 'me', editLog = '', editAct = '', editStu = '', editPar = '', rateAct = '';
// Who is signed in comes from the server (secure cookie), never from browser storage.
try { ['wilStaffToken', 'wilTok', 'wilEmail', 'wilDemoStaffToken'].forEach(k => sessionStorage.removeItem(k)); } catch (e) {}
const A = () => ({ staffToken, token });
const list = kind => Object.keys(D).filter(k => k.startsWith(kind + '/')).map(k => Object.assign({ id: k.slice(kind.length + 1) }, D[k]));
const get = (kind, id) => D[kind + '/' + id] ? Object.assign({ id }, D[kind + '/' + id]) : null;
const S = () => D['settings/main'] || { campuses: [], wilTypes: [] };
const isStaff = () => !!staff, isCoord = () => !!staff && (staff.role === 'owner' || staff.role === 'coordinator'), isOwner = () => !!staff && staff.role === 'owner';
const isLecturer = () => staff?.role === 'lecturer';
const myClasses = () => staff?.classes || [];
const myProgrammes = () => staff?.programmes || [];
const classKey = scope => JSON.stringify([scope.programmeId, scope.courseCode]);
const classLabel = scope => progCode(scope.programmeId) + ' · ' + courseLabel(scope.programmeId, scope.courseCode);
const canEditActivity = activity => isCoord() || isLecturer() && activity.createdByStaffId === staff.id;
const progs = () => list('programmes').filter(p => !p.archived).sort((a, b) => (a.order || 99) - (b.order || 99));
const progName = id => { const p = get('programmes', id); return p ? p.name : (id || '—'); };
const progCode = id => { const p = get('programmes', id); return p ? (p.code || id) : (id || '—'); };
const courseOf = (pid, code) => { const p = get('programmes', pid); return p && (p.courses || []).find(c => c.code === code); };
const courseLabel = (pid, code) => { if (!code) return '—'; const c = courseOf(pid, code); return c ? code + ' ' + c.title : code; };
const studentLabel = s => s?.studentNo || '—';
const signedIn = () => !!(D && D._me && D._me.signedIn);
async function refresh() { D = await API('getData', A()); afterData(); }
function apply(view) { D = view; afterData(); return view; }
function afterData() {
  const me = D._me || {};
  const wasIn = !document.body.classList.contains('auth');
  if (staff?.id !== me.staff?.id) {
    ['u-paste', 'u-file', 'one-no', 'one-email'].forEach(id => $(id).value = '');
    ['u-msg', 'one-msg'].forEach(id => setMsg($(id), ''));
    resetStaffEditor();
    clearLecturerImport();
    myClassDraft = null;
    $('a-form').classList.add('hidden');
    resetActivityFiles();
  }
  staff = me.staff || null;
  myEmail = me.email || (staff && staff.email) || '';
  if (!me.accountAdmin) clearTemporaryDisplay();
  document.body.classList.remove('booting');
  document.body.classList.toggle('auth', !signedIn());
  if (!signedIn()) {
    closeLogForm(); closeSide(); closeMenu();
    ['account-dialog', 'cmd-dialog', 'keys-dialog'].forEach(id => { if ($(id).open) $(id).close(); });
    if (wasIn) { showView('signin'); setMsg($('l-msg'), 'Your session has ended. Please sign in again.', 'err'); }
  }
  if (!signedIn() && $('attachments-dialog').open) $('attachments-dialog').close();
  const mine = me.students || [];
  if (!mine.includes(curStudent)) curStudent = mine[0] || '';
  renderAll();
}
// ---------- helpers for options ----------
function fill(sel, opts, keep = true) {
  const prev = sel.value;
  sel.replaceChildren(...opts.map(o => typeof o === 'string' ? h('option', { value: o, text: o }) : o.group ? (() => { const g = h('optgroup', { label: o.group }); o.items.forEach(i => g.append(h('option', { value: i.value, text: i.text }))); return g; })() : h('option', { value: o.value, text: o.text })));
  if (keep && [...sel.querySelectorAll('option')].some(o => o.value === prev)) sel.value = prev;
}
const campusOpts = (all) => (all ? [{ value: '', text: all }] : []).concat((S().campuses || []).map(c => ({ value: c, text: c })));
const progOpts = (all) => (all ? [{ value: '', text: all }] : []).concat(progs().map(p => ({ value: p.id, text: p.name })));
const listOpts = (key, blank) => (blank ? [{ value: '', text: blank }] : []).concat((S()[key] || []).map(c => ({ value: c, text: c })));
function courseOpts(pid, all, yearFirst, only) {
  const p = get('programmes', pid); const out = all ? [{ value: '', text: all }] : [];
  if (!p) return out;
  const okc = c => !only || only.includes(c.code);
  const yrs = [...new Set((p.courses || []).filter(okc).map(c => c.year))].sort((a, b) => yearFirst ? (a === yearFirst ? -1 : b === yearFirst ? 1 : a - b) : a - b);
  yrs.forEach(y => out.push({ group: 'Year ' + y + (yearFirst === y ? ' (your year)' : ''), items: p.courses.filter(c => c.year === y && okc(c)).map(c => ({ value: c.code, text: c.code + ' ' + c.title + (electiveMin(p, c) ? ' (elective; min ' + electiveMin(p, c) + ' WIL hrs)' : '') })) }));
  return out;
}
const partnerOpts = (blank) => (blank ? [{ value: '', text: blank }] : []).concat(list('partners').sort((a, b) => String(a.name).localeCompare(String(b.name))).map(p => ({ value: p.id, text: p.name + (p.siteStatus && p.siteStatus !== 'Approved' ? ' (' + p.siteStatus + ')' : '') })));
// ---------- calculations ----------
// a student is linked to all courses of the programme, unless a coordinator chose only some (s.courses)
const stuCourses = s => (s && Array.isArray(s.courses) && s.courses.length) ? s.courses : null;
function courseChecks(box, pid, picked) {
  const p = get('programmes', pid), set = new Set(picked || []);
  box.replaceChildren(...(p ? (p.courses || []) : []).map(c => h('label', { style: 'flex-direction:row;align-items:center;gap:8px;font-size:13px;color:var(--fg)' }, h('input', { type: 'checkbox', value: c.code, checked: set.has(c.code) ? true : null, style: 'width:auto' }), document.createTextNode(`Yr ${c.year} · ${c.code} ${c.title}`))));
}
const pickedCourses = box => [...box.querySelectorAll('input[type=checkbox]')].filter(i => i.checked).map(i => i.value);
const isElective = c => /optional/i.test((c && c.mandatory) || '');
function electiveMin(p, c) { const pct = Number(p && p.electivePct) || 0; if (!pct || !isElective(c) || !c.credits) return 0; return Math.round(c.credits * (Number(p.hoursPerCredit) || 10) * pct) / 100; }
function electiveReq(s) { const p = get('programmes', s.programmeId); if (!p) return 0; return (s.electives || []).reduce((t, code) => { const c = (p.courses || []).find(x => x.code === code); return t + (c && Number(c.year) === Number(s.year || 1) ? electiveMin(p, c) : 0); }, 0); }
function reqHours(s) {
  if (s.requiredHours !== '' && s.requiredHours != null && !isNaN(Number(s.requiredHours))) return Number(s.requiredHours);
  const p = get('programmes', s.programmeId); const v = p && p.requiredHours && p.requiredHours[String(s.year || 1)];
  return (v ? Number(v) : 0) + electiveReq(s);
}
let LOGS_BY_STU = {};
function indexLogs() { LOGS_BY_STU = {}; list('logs').forEach(l => (LOGS_BY_STU[l.studentId] = LOGS_BY_STU[l.studentId] || []).push(l)); }
function stuStats(s) {
  const ls = LOGS_BY_STU[s.id] || [];
  const appr = ls.filter(l => l.status === 'approved').reduce((t, l) => t + (Number(l.hours) || 0), 0);
  const pend = ls.filter(l => l.status === 'pending').reduce((t, l) => t + (Number(l.hours) || 0), 0);
  const req = reqHours(s);
  let status = 'Not started';
  if (s.withdrawn === 'yes') status = 'Withdrawn';
  else if (req > 0 && appr >= req) status = 'Complete';
  else if (appr > 0 || pend > 0) status = 'In progress';
  return { appr, pend, req, pct: req > 0 ? Math.min(1, appr / req) : null, status, n: ls.length };
}
const STB = { 'Not started': 'b-none', 'In progress': 'b-progress', 'Complete': 'b-complete', 'Withdrawn': 'b-withdrawn' };
const LST = { pending: ['Waiting for approval', 'b-pending'], approved: ['Approved', 'b-approved'], rejected: ['Rejected: please change and resubmit', 'b-rejected'] };
function track(pct, pendPct) { const t = h('div', { class: 'track' }); if (pct) t.append(h('div', { class: 'v', style: `width:${Math.round(pct * 100)}%` })); if (pendPct) t.append(h('div', { class: 'c', style: `width:${Math.round(Math.min(1 - (pct || 0), pendPct) * 100)}%` })); return t; }
const RATE_ITEMS = [['relevance', 'Relevance to the course'], ['learning', 'Learning value'], ['organisation', 'Organisation of the activity']];
function rateInputs(box) { box.style.display = 'block'; box.replaceChildren(...RATE_ITEMS.map(([k, t]) => h('div', { class: 'likert' }, h('div', { class: 'q', text: t }), h('div', { class: 'opts' }, ...[1, 2, 3, 4, 5].map(n => h('label', null, h('input', { type: 'radio', name: box.id + '-' + k, 'data-k': k, value: String(n) }), document.createTextNode(n + ' ' + ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'][n]))))))); }
function readRate(box, noteEl) { const o = {}; box.querySelectorAll('input[type=radio]:checked').forEach(r => { o[r.dataset.k] = Number(r.value); }); o.note = noteEl.value.trim(); return o; }
function setRate(box, noteEl, r) { box.querySelectorAll('input[type=radio]').forEach(x => { x.checked = !!(r && Number(r[x.dataset.k]) === Number(x.value)); }); noteEl.value = (r && r.note) || ''; }
const rMean = r => { if (!r) return null; const v = RATE_ITEMS.map(([k]) => r[k]).filter(x => x); return v.length ? mean(v) : null; };
const stars = n => n == null ? '' : '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
// ---------- nav ----------
const isStudentIn = () => !!(D && D._me && D._me.email && (D._me.students || []).length);
const pendingCount = () => list('logs').filter(l => l.status === 'pending').length;
// [key, label, who can see it, icon, menu group, short description, heading colours]
const TABS = [
  ['me', 'My WIL', isStudentIn, 'book', 'learn', 'Log hours, reflect and follow your progress', ['#3557e8', '#4ca4eb']],
  ['myeval', 'My evaluations', isStudentIn, 'star', 'learn', 'Anonymous course and lecturer evaluations', ['#e6a700', '#f48734']],
  ['dash', 'Dashboard', isStaff, 'grid', 'overview', 'Progress across students, activities and hours', ['#3557e8', '#8235bf']],
  ['rev', 'Approvals', isStaff, 'approve', 'overview', 'Approve, return and comment on WIL entries', ['#15803d', '#63bd20']],
  ['classes', 'My classes', isLecturer, 'cap', 'teach', 'Choose the courses you teach', ['#8235bf', '#e63061']],
  ['stu', 'Students', isStaff, 'users', 'teach', 'Hours, status and monitoring per student', ['#1d4ed8', '#4ca4eb']],
  ['acts', 'Activities', isStaff, 'calendar', 'teach', 'WIL activities students log hours against', ['#f48734', '#e63061']],
  ['par', 'Partners', isStaff, 'building', 'network', 'Host organisations, workplaces and speakers', ['#0e9488', '#63bd20']],
  ['res', 'Research', isStaff, 'flask', 'insight', 'Compare ratings and WIL outcomes', ['#6d28d9', '#3557e8']],
  ['eval', 'Evaluations', isCoord, 'award', 'insight', 'Anonymous evaluation results', ['#e6a700', '#e63061']],
  ['set', 'Set-up', isCoord, 'sliders', 'admin', 'Students, programmes, staff access and exports', ['#475569', '#0c1222']]
];
const NAV_GROUPS = { learn: 'My learning', overview: 'Overview', teach: 'Teaching', network: 'Network', insight: 'Insights', admin: 'Administration' };
const homeTab = () => isStaff() ? 'dash' : 'me';
function go(k) {
  if (k !== 'set') clearTemporaryDisplay();
  if (k !== tab) myClassDraft = null;
  tab = k;
  try { history.replaceState(null, '', '#' + k); } catch (e) {}
  renderAll();
  window.scrollTo(0, 0);
}
function navCount(k) {
  if (k === 'myeval') { const st = isStudentIn() && get('students', curStudent); return st ? evTodo(st) : 0; }
  if (k === 'rev') return isCoord() ? pendingCount() : 0;
  if (k === 'me') { const st = get('students', curStudent); return st ? (LOGS_BY_STU[st.id] || []).filter(l => l.status === 'rejected').length : 0; }
  if (k === 'classes') return isLecturer() && !myClasses().length ? 1 : 0;
  return 0;
}
function renderNav() {
  const visible = TABS.filter(t => t[2]());
  if (!visible.find(t => t[0] === tab)) tab = homeTab();
  // A signed-in student without a linked record still gets the My WIL page, which explains what to do.
  const shown = visible.length ? visible : [TABS[0]];
  const items = []; let group = '';
  for (const t of shown) {
    const [k, label, , ic, g, desc] = t;
    if (g !== group) { group = g; items.push(h('div', { class: 'nv-g', role: 'presentation', text: NAV_GROUPS[g] || '' })); }
    const n = navCount(k);
    const tip = n ? (k === 'rev' ? n + ' waiting for approval' : k === 'me' ? n + ' returned for changes' : k === 'classes' ? 'Choose your classes' : n + ' to do') : '';
    items.push(h('button', { type: 'button', class: 'nv' + (tab === k ? ' on' : ''), 'data-tab': k, 'aria-current': tab === k ? 'page' : null, title: label + (tip ? ' · ' + tip : ''), 'aria-label': label + (tip ? ' · ' + tip : ''), onclick: () => { go(k); closeSide(); } },
      icon(ic), h('span', { class: 'nv-t', text: label }), n ? h('span', { class: 'cnt', text: k === 'classes' ? '!' : String(n), title: tip }) : null));
  }
  $('nav').replaceChildren(...items);
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('hidden', s.id !== 't-' + tab));
  const cur = TABS.find(t => t[0] === tab);
  document.title = (cur ? cur[1] + ' · ' : '') + 'eta WIL Tracker';
  if (cur) {
    $('crumb-ic').replaceChildren(icon(cur[3])); $('crumb-group').textContent = NAV_GROUPS[cur[4]] || ''; $('crumb-page').textContent = cur[1];
  }
  // Each page heading carries its section icon.
  for (const [k, , , ic, , , colours] of TABS) {
    const head = document.querySelector('#t-' + k + ' > .phead > div:first-child');
    if (!head || head.querySelector('.ph-ic')) continue;
    const box = h('span', { class: 'ph-ic', style: `--ph1:${colours[0]};--ph2:${colours[1]}` }, icon(ic));
    head.prepend(box);
  }
  renderBell();
}
const ROLE_NAME = { owner: 'WIL manager', coordinator: 'Campus coordinator', lecturer: 'Lecturer / reviewer' };
function renderRole() {
  const me = D._me || {};
  const name = staff ? staff.name : (me.email ? (get('students', curStudent) ? studentLabel(get('students', curStudent)) : me.email) : '');
  const role = staff ? (ROLE_NAME[staff.role] || staff.role) + (staff.role === 'owner' ? ' · all campuses' : staff.campus ? ' · ' + staff.campus : '') : 'Student';
  const initials = staff ? String(staff.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() : String(myEmail || 'S').replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase();
  $('user-av').textContent = initials || '?';
  $('user-name').textContent = name; $('user-role').textContent = staff ? (ROLE_NAME[staff.role] || staff.role) : 'Student';
  $('um-name').textContent = name; $('um-role').textContent = role; $('um-email').textContent = myEmail;
  $('um-av').textContent = initials || '?';
  renderSideCard();
  $('um-password').classList.toggle('hidden', !!me.demo);
  $('demo-bar').classList.toggle('hidden', !me.demo);
  $('sign-out').classList.toggle('hidden', !!me.demo);
}
function renderAll() {
  if (!signedIn()) return;
  indexLogs(); renderRole(); renderNav();
  document.querySelectorAll('.staffcol').forEach(e => e.classList.toggle('hidden', !isStaff()));
  document.querySelectorAll('.coordcol').forEach(e => e.classList.toggle('hidden', !isCoord()));
  try { renderMe(); } catch (e) { console.error(e); }
  try { renderActs(); } catch (e) { console.error(e); }
  if (isStaff()) { [renderRoster, renderDash, renderRev, renderStu, renderPar, renderRes].forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
  if (isLecturer() && tab === 'classes') renderMyClasses();
  if (isCoord()) { [renderSet, renderEvalRes].forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
  try { renderNext(); } catch (e) { console.error(e); }
  if (isCoord()) try { buildJump(); } catch (e) { console.error(e); }
}

// The dialog loads files only for the entry or activity the user has opened.
let fileContext = null;
const fileDialog = $('attachments-dialog');
const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;
function attachmentFileError(file) {
  if (!file.size || file.size > MAX_ATTACHMENT_BYTES) return 'bad_file_size';
  if (!/\.(docx|pptx|pdf|xlsx|jpe?g|png)$/i.test(file.name)) return 'bad_file_type';
  return '';
}

async function uploadFile(context, file, isCurrent) {
  const error = attachmentFileError(file);
  if (error) throw new Error(error);
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reader.onabort = () => reject(new Error('file_read_failed'));
    reader.readAsDataURL(file);
  });
  if (isCurrent()) return API('uploadAttachment', context.kind, context.id, { name:file.name, data });
}

function fileButton(kind, id, caption) {
  return h('button', { type:'button', class:'small', text:kind === 'logs' ? 'Evidence files' : 'Activity files',
    onclick:() => openAttachments(kind, id, caption) });
}

async function openAttachments(kind, id, caption) {
  const context = { kind, id };
  fileContext = context;
  $('attachments-title').textContent = kind === 'logs' ? 'Evidence files' : 'Activity files';
  $('attachments-context').textContent = caption;
  $('attachments-form').reset();
  $('attachments-form').classList.add('hidden');
  $('attachments-list').replaceChildren();
  setMsg($('attachments-msg'), 'Loading files…');
  if (!fileDialog.open) fileDialog.showModal();
  try {
    const result = await API('listAttachments', kind, id);
    if (fileContext === context) {
      renderAttachments(context, result);
      setMsg($('attachments-msg'), '');
    }
  } catch (error) {
    if (fileContext === context) setMsg($('attachments-msg'), errText(error), 'err');
  }
}

function renderAttachments(context, result) {
  $('attachments-form').classList.toggle('hidden', !result.canUpload);
  $('attachments-list').replaceChildren(...(result.files.length ? result.files.map(file => {
    const download = h('button', { type:'button', class:'small', text:'Download', 'aria-label':'Download ' + file.name,
      onclick:event => run(event.currentTarget, $('attachments-msg'), async () => {
        const result = await API('downloadAttachment', context.kind, context.id, file.id);
        if (fileContext !== context) return;
        const bytes = Uint8Array.from(atob(result.data), character => character.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes], { type:'application/octet-stream' }));
        const link = h('a', { href:url, download:result.name });
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }).catch(() => {}) });
    const remove = file.canRemove ? h('button', { type:'button', class:'small bad', text:'Remove',
      onclick:event => {
        const button = event.currentTarget;
        if (!button.dataset.confirm) {
          button.dataset.confirm = 'true';
          button.textContent = 'Confirm remove';
          return;
        }
        run(button, $('attachments-msg'), async () => {
          const result = await API('removeAttachment', context.kind, context.id, file.id);
          if (fileContext === context) renderAttachments(context, result);
        }, 'File removed.').catch(() => {});
      } }) : null;
    return h('li', null, h('span', { text:file.name + ' · ' + Math.ceil(file.size / 1024) + ' KB' }),
      h('div', { class:'actions' }, download, remove));
  }) : [h('li', { class:'muted', text:'No files attached.' })]));
}

$('attachments-close').addEventListener('click', () => fileDialog.close());
fileDialog.addEventListener('close', () => {
  if (fileDialog.open) return;
  fileContext = null;
  $('attachments-form').reset();
  $('attachments-list').replaceChildren();
  $('attachments-context').textContent = '';
  setMsg($('attachments-msg'), '');
});

$('attachments-form').addEventListener('submit', async event => {
  event.preventDefault();
  const context = fileContext, file = $('attachments-input').files[0];
  if (!context || !file) return;
  const message = $('attachments-msg');
  const button = $('attachments-upload');
  button.disabled = true;
  setMsg(message, 'Uploading ' + file.name + '…');
  try {
    const result = await uploadFile(context, file, () => fileContext === context);
    if (fileContext !== context) return;
    renderAttachments(context, result);
    $('attachments-form').reset();
    setMsg(message, 'File uploaded.', 'good');
  } catch (error) {
    if (fileContext === context) setMsg(message, errText(error), 'err');
  } finally {
    button.disabled = false;
  }
});

// ================= STUDENT =================
function renderMe() {
  const signed = !!(D._me || {}).email;
  $('me-in').classList.toggle('hidden', !signed);
  if (!signed) return;
  const mine = (D._me.students || []).map(id => get('students', id)).filter(Boolean);
  $('me-pick-wrap').classList.toggle('hidden', mine.length < 2);
  fill($('me-pick'), mine.map(s => ({ value: s.id, text: progName(s.programmeId) + ' Yr ' + (s.year || 1) })));
  if (curStudent) $('me-pick').value = curStudent;
  const s = get('students', curStudent);
  $('w-open').classList.toggle('hidden', !s || !$('w-card').classList.contains('hidden'));
  if (!s) { $('me-name').textContent = 'No student record yet'; $('me-sub').textContent = 'Your account (' + myEmail + ') is not linked to a student record. Ask your campus WIL coordinator to check the email on your record.'; $('me-tiles').replaceChildren(); $('me-logs').replaceChildren(); $('ma-list').replaceChildren(); $('me-track').replaceChildren(); closeLogForm(); return; }
  const st = stuStats(s);
  $('me-name').textContent = studentLabel(s);
  $('me-sub').textContent = `${progName(s.programmeId)} · Year ${s.year || 1} · ${s.campus || 'campus not set'}`;
  const tiles = [['Approved WIL hours', fmtH(st.appr), 'c4'], ['Waiting for approval', fmtH(st.pend), 'c3'], ['Required this year', st.req ? fmtH(st.req) : 'not set', 'c1'], ['Complete', st.pct == null ? '—' : Math.round(st.pct * 100) + '%', 'c2'], ['WIL status', st.status, 'c6']];
  $('me-tiles').replaceChildren(...tiles.map(tileEl));
  $('me-track').replaceWith(Object.assign(track(st.pct, st.req ? st.pend / st.req : 0), { id: 'me-track' }));
  renderElectives(s, $('el-card'), $('el-list'), $('el-note'));
  renderMyActs(s);
  // log form
  fill($('w-course'), courseOpts(s.programmeId, 'Choose the course', Number(s.year || 1), stuCourses(s)));
  fillActsForStudent(s);
  fill($('w-place'), partnerOpts('Choose the workplace')); syncLoc();
  // entries
  const ls = (LOGS_BY_STU[s.id] || []).slice().sort((a, b) => String(b.date || b.createdAt).localeCompare(String(a.date || a.createdAt)));
  $('me-logs').replaceChildren(...(ls.length ? ls.map(l => logCard(l, 'student')) : [h('div', { class: 'empty' }, h('div', { class: 'empty-ic' }, icon('inbox')), h('b', { text: 'No entries yet' }), h('span', { text: 'Use “Log WIL hours” to record your first activity.' }))]));
  const rs = reflState(s); $('rf-dl').disabled = !rs.ok; $('rf-note').textContent = rs.why;
  renderEvals(s);
  const todoN = evTodo(s); EV_TODO = todoN;
  $('ev-remind').classList.toggle('hidden', !todoN); $('ev-remind-t').textContent = todoN ? `Please also complete your course and lecturer evaluations: ${todoN} course${todoN === 1 ? '' : 's'} still to evaluate this year. Your feedback is anonymous.` : '';
}
function renderElectives(s, card, box, note) {
  const p = get('programmes', s.programmeId);
  const els = p && Number(p.electivePct) ? (p.courses || []).filter(c => isElective(c) && Number(c.year) === Number(s.year || 1)) : [];
  card.classList.toggle('hidden', !els.length);
  if (!els.length) { box.replaceChildren(); return; }
  if (note) note.textContent = `Tick the electives you are taking this year. Each needs at least ${p.electivePct}% of its notional hours as WIL; your required hours add up from your choices.`;
  const ls = (LOGS_BY_STU[s.id] || []).filter(l => l.status === 'approved');
  const chosen = new Set(s.electives || []);
  if (box.dataset.sid === s.id && box.dataset.v === JSON.stringify([...chosen]) && box.children.length === els.length) return;
  box.dataset.sid = s.id; box.dataset.v = JSON.stringify([...chosen]);
  box.replaceChildren(...els.map(c => { const done = ls.filter(l => l.courseCode === c.code).reduce((t, l) => t + (Number(l.hours) || 0), 0); return h('label', { style: 'flex-direction:row;align-items:center;gap:8px;font-size:13.5px;color:var(--fg)' }, h('input', { type: 'checkbox', value: c.code, checked: chosen.has(c.code) ? true : null, style: 'width:auto' }), document.createTextNode(`${c.code} ${c.title} · minimum ${electiveMin(p, c)} WIL hrs` + (chosen.has(c.code) ? ` · ${fmtH(done)} approved` : ''))); }));
}
const pickedElectives = box => [...box.querySelectorAll('input[type=checkbox]')].filter(i => i.checked).map(i => i.value);
$('el-save').addEventListener('click', ev => run(ev.currentTarget, $('el-msg'), async () => { apply(await API('setElectives', A(), curStudent, pickedElectives($('el-list')))); }, 'Electives saved; your required hours are updated.'));
// ---------- reflections as a Word document ----------
/** The download opens once every WIL entry has been reviewed (nothing waiting) and every activity the student logged is marked Complete. */
function reflState(s) {
  const ls = (LOGS_BY_STU[s.id] || []).filter(l => l.status !== 'rejected');
  if (!ls.length) return { ok: false, why: 'Your reflections can be downloaded as a Word document once your WIL activities are concluded.' };
  const pend = ls.filter(l => l.status === 'pending').length;
  const open = [...new Set(ls.map(l => l.activityId))].map(id => get('activities', id)).filter(a => a && a.status !== 'Complete');
  if (!pend && !open.length) return { ok: true, why: 'All your WIL activities are concluded: you can download your reflections.' };
  const bits = [];
  if (pend) bits.push(pend + (pend === 1 ? ' entry is' : ' entries are') + ' waiting for approval');
  if (open.length) bits.push(open.length + (open.length === 1 ? ' activity is' : ' activities are') + ' not yet marked Complete by your coordinator');
  return { ok: false, why: 'The Word download opens when all your WIL activities are concluded: ' + bits.join(' and ') + '.' };
}
const DOCX = (() => {
  const XD = '<' + '?xml version="1.0" encoding="UTF-8" standalone="yes"?' + '>'; // built from parts: Google's page loader breaks on the literal text
  const x = v => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const run = (t, o = {}) => '<w:r><w:rPr>' + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.color ? '<w:color w:val="' + o.color + '"/>' : '') + (o.sz ? '<w:sz w:val="' + o.sz + '"/>' : '') + '</w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
  const p = (content, style, extra = '') => '<w:p><w:pPr>' + (style ? '<w:pStyle w:val="' + style + '"/>' : '') + extra + '</w:pPr>' + content + '</w:p>';
  const para = (t, style, o) => p(run(t, o), style);
  const label = (k, v) => p(run(k + ': ', { b: true }) + run(v));
  const img = (rid, cx, cy) => '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="1" name="eta logo"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  const styles = XD + '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="80"/></w:pPr><w:rPr><w:b/><w:color w:val="1F3A5F"/><w:sz w:val="40"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="E5007E"/></w:pBdr><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="1F3A5F"/><w:sz w:val="30"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="333333"/><w:sz w:val="24"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="360"/><w:pBdr><w:left w:val="single" w:sz="12" w:space="8" w:color="BBBBBB"/></w:pBdr></w:pPr></w:style></w:styles>';
  function build(bodyXml, logo) {
    const doc = XD + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + bodyXml + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const files = [
      ['[Content_Types].xml', XD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
      ['_rels/.rels', XD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/_rels/document.xml.rels', XD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + (logo ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.png"/>' : '') + '</Relationships>'],
      ['word/document.xml', doc], ['word/styles.xml', styles]];
    if (logo) files.push(['word/media/logo.png', logo]);
    return new Blob([XL.zip(files)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  return { build, p, para, run, label, img };
})();
function reflectionsDocx(s) {
  const D_ = DOCX, out = [];
  let logo = null;
  try {
    // the page logo has white lettering (made for the dark header): turn the white into eta navy for a white page
    const im = document.querySelector('img[alt="eta"]'); let src = (im || {}).src || '';
    try { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
      for (let i = 0; i < px.length; i += 4) { const r = px[i], gg = px[i + 1], b = px[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (px[i + 3] > 0 && mn > 200 && mx - mn < 30) { px[i] = 0x1F; px[i + 1] = 0x3A; px[i + 2] = 0x5F; } }
      g.putImageData(d, 0, 0); src = c.toDataURL('image/png'); } catch (e) {}
    const b = atob(src.split(',')[1] || ''); logo = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) logo[i] = b.charCodeAt(i); if (!logo.length) logo = null;
  } catch (e) { logo = null; }
  if (logo) out.push(D_.img('rId2', 1828800, 954000));
  const st = stuStats(s);
  out.push(D_.para('My WIL reflections', 'Title'));
  out.push(D_.label('Student number', studentLabel(s)));
  out.push(D_.label('Programme', progName(s.programmeId) + ', Year ' + (s.year || 1)));
  out.push(D_.label('Campus', s.campus || '—'));
  out.push(D_.label('Approved WIL hours', fmtH(st.appr) + (st.req ? ' of ' + fmtH(st.req) + ' required' : '')));
  out.push(D_.label('Downloaded', new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })));
  const ls = (LOGS_BY_STU[s.id] || []).filter(l => l.status === 'approved').sort((a, b) => String(a.date || a.createdAt).localeCompare(String(b.date || b.createdAt)));
  const byAct = {}; ls.forEach(l => { const k = l.own ? 'own:' + l.ownTitle : l.activityId; (byAct[k] = byAct[k] || []).push(l); });
  Object.keys(byAct).forEach(aid => {
    const group = byAct[aid], a = logAct(group[0]);
    out.push(D_.para(a.title || 'WIL activity', 'Heading1'));
    out.push(D_.label('Course', courseLabel(s.programmeId, a.courseCode)));
    if (a.wilType) out.push(D_.label('WIL type', a.wilType));
    if (a.period) out.push(D_.label('Period', a.period));
    out.push(D_.label('Hours approved for this activity', fmtH(group.reduce((t, l) => t + (Number(l.hours) || 0), 0))));
    group.forEach(l => {
      const wp = l.partnerId && get('partners', l.partnerId);
      out.push(D_.para([l.date || String(l.createdAt || '').slice(0, 10), fmtH(l.hours) + ' hrs', l.location === 'campus' ? 'On campus' : (wp ? wp.name : (l.workplace || ''))].filter(Boolean).join(' · '), 'Heading2'));
      if (l.mentorName) out.push(D_.label('Mentor / supervisor', mentorText(l)));
      String(l.reflection || '').split(/\n+/).filter(t => t.trim()).forEach(t => out.push(D_.para(t, 'Quote')));
      (l.comments || []).forEach(c => out.push(D_.p(D_.run('Feedback from ' + c.by + ' (' + c.role + '): ', { b: true, color: '666666', sz: 20 }) + D_.run(c.text, { i: true, color: '666666', sz: 20 }))));
    });
  });
  return DOCX.build(out.join(''), logo);
}
$('rf-dl').addEventListener('click', ev => run(ev.currentTarget, $('rf-msg'), async () => {
  const s = get('students', curStudent); if (!s) throw new Error('no_student');
  if (!reflState(s).ok) throw new Error('not_concluded');
  const blob = reflectionsDocx(s), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `WIL reflections ${studentLabel(s)}.docx`; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}, 'Your Word document is downloading.'));
function renderMyActs(s) {
  const only = stuCourses(s);
  const acts = list('activities').filter(a => !a.archived && a.programmeId === s.programmeId && (!a.campus || !s.campus || a.campus === s.campus) && (!a.classYear || a.classYear === Number(s.year || 1)) && (!only || only.includes(a.courseCode))).sort((a, b) => String(a.courseCode).localeCompare(String(b.courseCode)) || String(a.title).localeCompare(String(b.title)));
  const mine = LOGS_BY_STU[s.id] || [];
  $('ma-list').replaceChildren(...(acts.length ? acts.map(a => { const ls = mine.filter(l => l.activityId === a.id), ap = ls.filter(l => l.status === 'approved').reduce((t, l) => t + (Number(l.hours) || 0), 0), part = a.partnerId && get('partners', a.partnerId);
    return h('div', { class: 'entry' }, h('div', { class: 'top' }, h('div', null, h('b', { text: a.title }), h('div', { class: 'kind', text: [courseLabel(a.programmeId, a.courseCode), a.wilType, a.period, a.plannedHours ? 'about ' + a.plannedHours + ' hrs' : '', locText(a) + (part ? ': ' + part.name : '')].filter(Boolean).join(' · ') })),
      h('div', { class: 'actions' }, h('span', { class: 'badge ' + (a.status === 'Complete' ? 'b-complete' : 'b-progress'), text: a.status || 'Planned' }), h('span', { class: 'pill', text: ls.length ? fmtH(ap) + ' hrs approved' : 'not logged yet' }), h('button', { type: 'button', class: 'small', onclick: () => openLogForm(a) }, icon('plus'), 'Log hours'),
        !courseOf(a.programmeId, a.courseCode) || Number(courseOf(a.programmeId, a.courseCode).year) === Number(s.year || 1) ? fileButton('activities', a.id, a.title) : null)),
      a.description ? h('div', { class: 'kind', text: a.description }) : null); }) : [h('p', { class: 'muted', text: 'No WIL activities have been set up for your programme yet. You can still log WIL you did yourself: choose your course, then "Other WIL activity".' })]));
}
function fillActsForStudent(s) {
  const code = $('w-course').value, keepAct = $('w-act').value === '_own' ? '_own' : '';
  const acts = list('activities').filter(a => !a.archived && a.programmeId === s.programmeId && (!a.campus || !s.campus || a.campus === s.campus) && (!a.classYear || a.classYear === Number(s.year || 1)) && (!code || a.courseCode === code)).sort((a, b) => String(a.title).localeCompare(String(b.title)));
  const dup = t => acts.filter(x => x.title === t).length > 1;
  fill($('w-act'), [{ value: '', text: !code ? 'Choose a course first' : acts.length ? 'Choose the WIL activity' : 'No WIL activity set up for this course: choose Other' }].concat(acts.map(a => ({ value: a.id, text: a.title + (dup(a.title) && (a.venue || a.partnerId) ? ' – ' + (a.partnerId && get('partners', a.partnerId) ? get('partners', a.partnerId).name : a.venue) : '') + (a.wilType ? ' (' + a.wilType + ')' : '') }))));
  if ($('w-course').value) $('w-act').append(h('option', { value: '_own', text: 'Other WIL activity (not on this list): add your own' }));
  if (keepAct) $('w-act').value = keepAct;
  showActInfo();
}
function showActInfo() {
  const own = $('w-act').value === '_own';
  document.querySelectorAll('.w-own').forEach(e => e.classList.toggle('hidden', !own));
  if (own && !$('w-otype').options.length) fill($('w-otype'), listOpts('wilTypes'), false);
  if (own) $('w-loc').value = 'workplace';
  $('w-loc').querySelector('option[value=campus]').disabled = own;
  $('w-ownnote').classList.toggle('hidden', !own);
  const a = get('activities', $('w-act').value);
  $('w-info').replaceChildren(...(a ? [h('b', { text: a.title }), document.createTextNode(` · ${a.wilType || ''}${a.period ? ' · ' + a.period : ''}${a.plannedHours ? ' · about ' + a.plannedHours + ' hrs expected' : ''}${a.staffLead && a.staffLead !== 'N/A' ? ' · lead: ' + a.staffLead : ''}`), a.description ? h('div', { class: 'refl', style: 'margin-top:6px', text: a.description }) : null] : []));
  if (a && !editLog) {
    const loc = a.location || (a.partnerId ? 'workplace' : '');
    if (loc) $('w-loc').value = loc;
    if (a.partnerId) $('w-place').value = a.partnerId;
    if (a.mentorName && !$('w-mname').value) { $('w-mname').value = a.mentorName; $('w-mphone').value = a.mentorPhone || ''; $('w-memail').value = a.mentorEmail || ''; }
  }
  syncLoc();
}
function syncLoc() { const wp = $('w-loc').value === 'workplace'; document.querySelectorAll('.w-wp').forEach(e => e.classList.toggle('hidden', !wp)); if (!wp) $('np-box').classList.add('hidden'); }
$('w-loc').addEventListener('change', syncLoc);
$('w-place').addEventListener('change', () => { const p = get('partners', $('w-place').value); if (p && !$('w-mname').value.trim()) { $('w-mname').value = p.contact || ''; $('w-mphone').value = p.mobile || ''; $('w-memail').value = p.email || ''; } });
$('w-refl').addEventListener('input', () => { const n = ($('w-refl').value.match(/\S+/g) || []).length; $('w-words').textContent = n + (n === 1 ? ' word' : ' words'); });
function calcTotal() { const t = (Number($('w-sess').value) || 0) * (Number($('w-each').value) || 0); $('w-total').textContent = fmtH(t); }
function openLogForm(act) {
  const s = get('students', curStudent); if (!s) return;
  if (!editLog) resetLogForm();
  $('w-card').classList.remove('hidden'); $('w-open').classList.add('hidden');
  if (act) { $('w-course').value = act.courseCode || ''; fillActsForStudent(s); $('w-act').value = act.id; showActInfo(); }
  if (!$('w-date').value) $('w-date').value = new Date().toISOString().slice(0, 10);
  setMsg($('w-msg'), '');
  $('w-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => (act ? $('w-each') : $('w-course')).focus({ preventScroll: true }), 350);
}
function closeLogForm() { resetLogForm(); const c = $('w-card'); if (c) c.classList.add('hidden'); const o = $('w-open'); if (o && get('students', curStudent)) o.classList.remove('hidden'); }
function resetLogForm() { editLog = ''; $('w-title').textContent = 'Log a WIL activity'; $('w-save').textContent = 'Submit for approval'; $('w-refl').value = ''; $('w-each').value = ''; $('w-sess').value = '1'; $('w-date').value = ''; setRate($('w-rate'), $('w-rnote'), null); calcTotal(); $('w-refl').dispatchEvent(new Event('input')); }
function startEditLog(l) {
  editLog = l.id; tab = 'me';
  const a = get('activities', l.activityId);
  $('w-course').value = l.own ? l.courseCode : (a ? a.courseCode : ''); fillActsForStudent(get('students', curStudent)); $('w-act').value = l.own ? '_own' : l.activityId; showActInfo();
  if (l.own) { $('w-otitle').value = l.ownTitle || ''; $('w-otype').value = l.ownType || ''; }
  $('w-date').value = l.date || ''; $('w-sess').value = l.sessions || 1; $('w-each').value = l.hoursEach || ''; $('w-loc').value = l.location || (l.partnerId ? 'workplace' : 'campus'); $('w-place').value = l.partnerId || ''; $('w-mname').value = l.mentorName || ''; $('w-mphone').value = l.mentorPhone || ''; $('w-memail').value = l.mentorEmail || ''; syncLoc(); $('w-refl').value = l.reflection || '';
  setRate($('w-rate'), $('w-rnote'), l.studentRating); calcTotal(); $('w-refl').dispatchEvent(new Event('input'));
  $('w-title').textContent = 'Change your WIL entry'; $('w-save').textContent = 'Save and resubmit';
  if (tab !== 'me') go('me');
  $('w-card').classList.remove('hidden'); $('w-open').classList.add('hidden'); setMsg($('w-msg'), '');
  $('w-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function logCard(l, mode) {
  const a = logAct(l), s = get('students', l.studentId) || {};
  const st = LST[l.status] || LST.pending;
  const head = h('div', { class: 'top' },
    h('div', null,
      mode === 'student' ? null : h('div', null, h('b', { text: studentLabel(s) }), h('span', { class: 'kind', text: ` · ${progCode(s.programmeId)} Yr ${s.year || 1} · ${s.campus || ''}` })),
      h('div', null, h('b', { text: (a.title || '(activity removed)') + (a.own ? ' (own WIL activity)' : '') }), h('span', { class: 'kind', text: ' · ' + courseLabel(l.programmeId || s.programmeId, l.courseCode || a.courseCode) + (a.wilType ? ' · ' + a.wilType : '') })),
      h('div', { class: 'kind', text: `${l.date ? fmtDate(l.date) + ' · ' : ''}${l.sessions || 1} × ${fmtH(l.hoursEach)} h = ` }, h('b', { class: 'hrs', text: fmtH(l.hours) + ' hours' }), document.createTextNode(l.location === 'campus' ? ' · on campus' : (l.partnerId && get('partners', l.partnerId) ? ' · at ' + get('partners', l.partnerId).name : (l.workplace ? ' · at ' + l.workplace : '')))), l.mentorName ? h('div', { class: 'kind', text: 'Mentor / supervisor: ' + mentorText(l) }) : null),
    h('div', { class: 'actions', style: 'align-items:flex-start' }, h('span', { class: 'badge ' + st[1], text: st[0] })));
  const box = h('div', { class: 'entry' }, head, h('div', { class: 'refl', text: l.reflection || '' }));
  if (l.studentRating) box.append(h('div', { class: 'kind' }, 'Student rating: ', ...RATE_ITEMS.map(([k, t]) => l.studentRating[k] ? h('span', { class: 'pill', text: t.split(' ')[0] + ' ' + l.studentRating[k] + '/5' }) : null), l.studentRating.note ? h('span', { text: ' “' + l.studentRating.note + '”' }) : null));
  (l.comments || []).forEach(c => box.append(h('div', { class: 'comment ' + (c.role || '') }, h('b', { text: c.by }), h('span', { class: 'kind', text: ` (${c.role || 'staff'}${c.kind ? ', ' + c.kind : ''}) · ${fmtDate(c.at)}` }), h('div', { text: c.text }))));
  if (l.reviewedBy && l.status !== 'pending') box.append(h('div', { class: 'kind', text: (l.status === 'approved' ? 'Approved' : 'Rejected') + ' by ' + l.reviewedBy + ' on ' + fmtDate(l.reviewedAt) }));
  const acts = h('div', { class: 'actions' });
  if (mode === 'student' || isCoord()) acts.append(fileButton('logs', l.id, [a.title, fmtDate(l.date)].filter(Boolean).join(' · ')));
  if (mode === 'student' && l.status !== 'approved') {
    acts.append(h('button', { type: 'button', class: 'small', text: 'Change', onclick: () => startEditLog(l) }));
    acts.append(h('button', { type: 'button', class: 'small bad', text: 'Delete', onclick: ev => { const b = ev.currentTarget; if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Confirm delete'; return; } run(b, null, async () => apply(await API('deleteLog', A(), l.id))); } }));
  }
  if (mode === 'staff') {
    const note = h('input', { maxlength: '2000', placeholder: 'Comment for the student (optional when approving)', style: 'flex:1;min-width:220px' });
    const msg = h('p', { class: 'msg' });
    acts.append(note);
    acts.append(h('button', { type: 'button', class: 'small', text: 'Comment', onclick: ev => { if (!note.value.trim()) { note.focus(); return; } run(ev.currentTarget, msg, async () => apply(await API('commentLog', A(), l.id, note.value)), 'Comment saved.'); } }));
    if (isCoord()) {
      if (l.status !== 'approved') acts.append(h('button', { type: 'button', class: 'small ok', text: 'Approve hours', onclick: ev => run(ev.currentTarget, msg, async () => apply(await API('reviewLog', A(), l.id, 'approved', note.value)), 'Approved.') }));
      if (l.status !== 'rejected') acts.append(h('button', { type: 'button', class: 'small bad', text: 'Reject', onclick: ev => { if (!note.value.trim()) { setMsg(msg, 'Add a comment so the student knows what to change.', 'err'); note.focus(); return; } run(ev.currentTarget, msg, async () => apply(await API('reviewLog', A(), l.id, 'rejected', note.value)), 'Rejected; the student can change and resubmit.'); } }));
      if (l.status !== 'pending') acts.append(h('button', { type: 'button', class: 'small', text: 'Back to waiting', onclick: ev => run(ev.currentTarget, msg, async () => apply(await API('reviewLog', A(), l.id, 'pending', '')), '') }));
    }
    box.append(acts, msg); return box;
  }
  if (acts.children.length) box.append(acts);
  return box;
}
// student events
$('me-pick').addEventListener('change', () => { curStudent = $('me-pick').value; renderMe(); });
$('w-course').addEventListener('change', () => fillActsForStudent(get('students', curStudent)));
$('w-act').addEventListener('change', showActInfo);
['w-sess', 'w-each'].forEach(id => $(id).addEventListener('input', calcTotal));
$('w-addplace').addEventListener('click', () => $('np-box').classList.toggle('hidden'));
$('np-save').addEventListener('click', ev => {
  const d = { name: $('np-name').value, type: $('np-type').value, town: $('np-town').value, contact: $('np-contact').value, email: $('np-email').value, mobile: $('np-mobile').value, campus: (get('students', curStudent) || {}).campus || '' };
  if (!d.name.trim()) return setMsg($('np-msg'), 'Type the workplace name.', 'err');
  run(ev.currentTarget, $('np-msg'), async () => { const v = await API('addWorkplace', A(), d); apply(v); if (v._result) $('w-place').value = v._result.id; ['np-name', 'np-town', 'np-contact', 'np-email', 'np-mobile'].forEach(i => $(i).value = ''); setTimeout(() => $('np-box').classList.add('hidden'), 2500); return v._result; }, r => r && r.existing ? 'This workplace was already on the list; it is now selected.' : 'Workplace added and selected. Your coordinator will approve the site.');
});
$('w-cancel').addEventListener('click', closeLogForm);
$('w-close').addEventListener('click', closeLogForm);
$('w-open').addEventListener('click', () => openLogForm());
function submitLog(ev) {
  const s = get('students', curStudent);
  if (!s) return setMsg($('w-msg'), 'No student record is linked to your account.', 'err');
  if (!$('w-course').value) return setMsg($('w-msg'), 'Choose the course.', 'err');
  if (!$('w-act').value) return setMsg($('w-msg'), 'Choose the WIL activity.', 'err');
  if (!$('w-date').value) return setMsg($('w-msg'), 'Choose the date of the activity.', 'err');
  if ($('w-date').value > new Date(Date.now() + 864e5).toISOString().slice(0, 10)) return setMsg($('w-msg'), 'The date cannot be in the future.', 'err');
  if ($('w-act').value === '_own' && !$('w-otitle').value.trim()) return setMsg($('w-msg'), 'Type the name of your own WIL activity.', 'err');
  if (!(Number($('w-each').value) > 0)) return setMsg($('w-msg'), 'Type the hours per session.', 'err');
  if ($('w-refl').value.trim().length < 20) return setMsg($('w-msg'), 'Write a reflection of at least a few sentences.', 'err');
  const wp = $('w-loc').value === 'workplace';
  if (wp && !$('w-place').value) return setMsg($('w-msg'), 'Choose the workplace, or add it with "Add a new workplace".', 'err');
  if (wp && !$('w-mname').value.trim()) return setMsg($('w-msg'), 'Type the name of your mentor / supervisor at the workplace.', 'err');
  if (wp && !$('w-mphone').value.trim() && !$('w-memail').value.trim()) return setMsg($('w-msg'), 'Give a phone number or email for your mentor / supervisor, so your hours can be verified.', 'err');
  if ($('w-act').value === '_own' && !wp) return setMsg($('w-msg'), ERR.own_place, 'err');
  const d = { studentId: s.id, activityId: $('w-act').value, courseCode: $('w-course').value, ownTitle: $('w-otitle').value, ownType: $('w-otype').value, date: $('w-date').value, sessions: $('w-sess').value, hoursEach: $('w-each').value, location: wp ? 'workplace' : 'campus', partnerId: wp ? $('w-place').value : '', mentorName: wp ? $('w-mname').value : '', mentorPhone: wp ? $('w-mphone').value : '', mentorEmail: wp ? $('w-memail').value : '', reflection: $('w-refl').value, studentRating: readRate($('w-rate'), $('w-rnote')) };
  const was = editLog;
  const button = ev.currentTarget, addFiles = button.id === 'w-save-files';
  const otherButton = $(addFiles ? 'w-save' : 'w-save-files');
  otherButton.disabled = true;
  run(button, $('w-msg'), async () => {
    const { _result } = apply(await API('saveLog', A(), was, d));
    closeLogForm();
    toast(was ? 'Entry updated and sent for approval again.' : 'Submitted. Your coordinator will approve the hours.');
    if (addFiles) openAttachments('logs', _result.id, [logAct(get('logs', _result.id)).title, fmtDate(d.date)].filter(Boolean).join(' · '));
    else $('me-logs').scrollIntoView({ behavior:'smooth', block:'start' });
  }).catch(() => {}).finally(() => { otherButton.disabled = false; });
}
['w-save','w-save-files'].forEach(id => $(id).addEventListener('click', submitLog));
// ================= ACTIVITIES =================
function syncAfLoc() { const wp = $('af-loc').value === 'workplace'; document.querySelectorAll('.af-wp').forEach(e => e.classList.toggle('hidden', !wp)); }
$('af-loc').addEventListener('change', syncAfLoc);
$('af-partner').addEventListener('change', () => { const p = get('partners', $('af-partner').value); if (p && !$('af-mname').value.trim()) { $('af-mname').value = p.contact || ''; $('af-mphone').value = p.mobile || ''; $('af-memail').value = p.email || ''; } });
const logAct = l => l.own ? { title: l.ownTitle, wilType: l.ownType, courseCode: l.courseCode, own: true } : (get('activities', l.activityId) || {});
const locText = x => x.location === 'campus' ? 'On campus' : (x.location === 'workplace' || x.partnerId ? 'At a workplace' : '');
const mentorText = x => [x.mentorName, x.mentorPhone, x.mentorEmail].filter(Boolean).join(' · ');
const noActivityClass = 'Your lecturer account has no classes assigned. Ask your WIL administrator to assign your campus, programme and course. After they save it, click New WIL activity again.';
const canCreateActivity = () => isCoord() || isLecturer() && myClasses().length > 0;
function activityProgrammes(placeholder) {
  return progOpts(placeholder).filter(option => !option.value || !isLecturer() ||
    myClasses().some(scope => scope.programmeId === option.value));
}
function activityCourses(programmeId, placeholder) {
  const courses = isLecturer() ? myClasses().filter(scope => scope.programmeId === programmeId).map(scope => scope.courseCode) : undefined;
  return courseOpts(programmeId, placeholder, undefined, courses);
}
function renderActs() {
  const lecturer = isLecturer(), unassigned = lecturer && !myClasses().length;
  fill($('a-prog'), activityProgrammes(lecturer ? 'All assigned programmes' : 'All programmes'));
  fill($('a-course'), activityCourses($('a-prog').value, 'All courses'));
  fill($('a-campus'), lecturer ? [staff.campus || 'Campus not assigned'] : campusOpts('All campuses'));
  $('a-campus').disabled = lecturer;
  fill($('a-type'), listOpts('wilTypes', 'All WIL types'));
  $('a-new').classList.toggle('hidden', !isCoord() && !lecturer);
  $('a-class-note').textContent = unassigned ? lecturerClassPrompt() : '';
  $('a-class-note').classList.toggle('hidden', !unassigned);
  $('a-filters').classList.toggle('hidden', unassigned);
  if (unassigned) $('a-form').classList.add('hidden');
  const P = $('a-prog').value, C = $('a-course').value, Cm = $('a-campus').value, T = $('a-type').value;
  const rates = list('arate');
  let acts = list('activities').filter(a => !a.archived && (!P || a.programmeId === P) && (!C || a.courseCode === C) && (!Cm || !a.campus || a.campus === Cm) && (!T || a.wilType === T));
  acts.sort((a, b) => (progCode(a.programmeId) + a.courseCode + a.title).localeCompare(progCode(b.programmeId) + b.courseCode + b.title));
  const logs = list('logs');
  $('a-rows').replaceChildren(...(acts.length ? acts.map(a => {
    const ls = logs.filter(l => l.activityId === a.id), ap = ls.filter(l => l.status === 'approved').reduce((t, l) => t + (Number(l.hours) || 0), 0) + (Number(a.legacyHours) || 0);
    const sm = mean(ls.map(l => rMean(l.studentRating)).filter(x => x != null)), tm = mean(rates.filter(r => r.activityId === a.id).map(rMean).filter(x => x != null));
    const part = a.partnerId && get('partners', a.partnerId);
    const actions = h('td', { class: 'staffcol' + (isStaff() ? '' : ' hidden') }, h('div', { class: 'actions' },
      canEditActivity(a) ? h('button', { type: 'button', class: 'small', text: 'Edit', onclick: () => openActForm(a) }) : null,
      fileButton('activities', a.id, a.title),
      h('button', { type: 'button', class: 'small', text: 'Rate', onclick: () => openRate(a) }),
      h('button', { type: 'button', class: 'small', text: 'Entries', onclick: () => { tab = 'rev'; $('r-status').value = ''; $('r-prog').value = a.programmeId || ''; renderRev(); $('r-course').value = a.courseCode || ''; renderAll(); } })));
    return h('tr', null,
      h('td', null, h('div', { text: a.courseCode || '—' }), h('div', { class: 'kind', text: progCode(a.programmeId) + (courseOf(a.programmeId, a.courseCode) ? ' · ' + courseOf(a.programmeId, a.courseCode).title : '') })),
      h('td', null, h('div', { text: a.title }), a.description ? h('div', { class: 'kind', text: a.description.slice(0, 160) + (a.description.length > 160 ? '…' : '') }) : null, a.legacy ? h('div', { class: 'kind', text: 'From the old WIL dashboard' + (a.legacyHours ? ' (' + a.legacyHours + ' hrs recorded there)' : '') }) : null),
      h('td', null, h('span', { class: 'badge b-info', text: a.wilType || '—' })),
      h('td', { text: a.campus || 'All campuses' }),
      h('td', null, h('div', { text: a.period || '—' }), h('div', { class: 'kind', text: [a.frequency, a.deliveryMode].filter(Boolean).join(' · ') })),
      h('td', null, h('div', { text: a.staffLead && a.staffLead !== 'N/A' ? a.staffLead : '—' }), h('div', { class: 'kind', text: [locText(a), part ? part.name : (a.venue || '')].filter(Boolean).join(': ') }), a.mentorName ? h('div', { class: 'kind', text: 'Mentor: ' + mentorText(a) }) : null),
      h('td', { class: 'num', text: a.plannedHours || '—' }),
      h('td', { class: 'num staffcol' + (isStaff() ? '' : ' hidden'), text: ls.length }),
      h('td', { class: 'num staffcol' + (isStaff() ? '' : ' hidden'), text: fmtH(ap) }),
      h('td', { class: 'staffcol' + (isStaff() ? '' : ' hidden') }, h('div', { class: 'kind', text: 'Students: ' + (sm == null ? '—' : f2(sm)) }), h('div', { class: 'kind', text: 'Staff: ' + (tm == null ? '—' : f2(tm)) })),
      actions);
  }) : [h('tr', null, h('td', { colspan: 11, class: 'muted', text: 'No WIL activities match.' + (canCreateActivity() ? ' Click “New WIL activity” to add one.' : '') }))]));
  $('a-count').textContent = acts.length + ' activit' + (acts.length === 1 ? 'y' : 'ies') + ' shown.';
}
['a-prog', 'a-course', 'a-campus', 'a-type'].forEach(id => $(id).addEventListener('change', () => { if (id === 'a-prog') $('a-course').value = ''; renderActs(); }));
function fillActivityCourse(preferred = '') {
  const programme = $('af-prog').value;
  fill($('af-course'), activityCourses(programme, 'Choose the course'), false);
  const options = [...$('af-course').options].filter(option => option.value);
  if (options.some(option => option.value === preferred)) $('af-course').value = preferred;
  else if (isLecturer() && options.length === 1) $('af-course').value = options[0].value;
}
let activityDraft = { files:[], saving:false };
function renderActivityFiles() {
  const { files, saving } = activityDraft, list = $('af-files-list');
  list.classList.toggle('hidden', !files.length);
  list.replaceChildren(...files.map(file => h('li', null, file.name, ' ',
    h('button', { type:'button', class:'small', disabled:saving, text:'Remove', 'aria-label':'Remove ' + file.name, onclick:() => {
      activityDraft.files = activityDraft.files.filter(selected => selected !== file);
      renderActivityFiles();
    } })
  )));
  $('af-save').textContent = files.length ? 'Save activity and attach files' : 'Save activity';
}
function resetActivityFiles() {
  activityDraft = { files:[], saving:false };
  $('af-files').value = '';
  $('af-files').disabled = $('af-cancel').disabled = $('af-del').disabled = $('a-new').disabled = false;
  renderActivityFiles();
}
$('af-files').addEventListener('change', event => {
  const files = Array.from(event.currentTarget.files);
  event.currentTarget.value = '';
  const problem = files.map(attachmentFileError).find(Boolean);
  if (problem) return setMsg($('af-msg'), ERR[problem], 'err');
  const byFile = new Map([...activityDraft.files, ...files].map(file => [JSON.stringify([file.name,file.size,file.lastModified]),file]));
  if (byFile.size > MAX_ATTACHMENTS) return setMsg($('af-msg'), ERR.too_many_files, 'err');
  activityDraft.files = [...byFile.values()];
  setMsg($('af-msg'), '');
  renderActivityFiles();
});

function openActForm(a) {
  if (activityDraft.saving) return;
  resetActivityFiles();
  editAct = a ? a.id : '';
  $('a-form').classList.remove('hidden'); $('af-title').textContent = a ? 'Change WIL activity' : 'New WIL activity'; $('af-del').classList.toggle('hidden', !a || !isCoord());
  const options = activityProgrammes();
  fill($('af-prog'), options, false);
  const preferred = a?.programmeId || $('a-prog').value;
  if (options.some(option => option.value === preferred)) $('af-prog').value = preferred;
  fillActivityCourse(a?.courseCode || $('a-course').value);
  $('af-prog').disabled = $('af-course').disabled = !!a?.classYear;
  $('af-campus').disabled = !isOwner() || !!a?.classYear;
  $('af-lead').disabled = isLecturer();
  if (a && a.courseCode && $('af-course').value !== a.courseCode) { $('af-course').append(h('option', { value: a.courseCode, text: a.courseCode + ' (not in programme plan)' })); $('af-course').value = a.courseCode; }
  fill($('af-type'), listOpts('wilTypes'), false); fill($('af-campus'), campusOpts('All campuses'), false); fill($('af-freq'), listOpts('frequencies', '—'), false); fill($('af-mode'), listOpts('deliveryModes', '—'), false);
  fill($('af-status'), listOpts('statuses', '—'), false); fill($('af-risk'), listOpts('risks', '—'), false); fill($('af-partner'), partnerOpts('—'), false);
  const v = a || { campus: staff && staff.campus || '', status: 'Planned', staffLead:isLecturer() ? staff.name : '' };
  const set = (id, val) => { const el = $(id); if (el.tagName === 'SELECT' && val && ![...el.options].some(o => o.value === val)) el.append(h('option', { value: val, text: val })); el.value = val == null ? '' : val; };
  set('af-titlei', v.title); set('af-type', v.wilType || (S().wilTypes || [])[0]); set('af-campus', v.campus || ''); set('af-period', v.period); set('af-freq', v.frequency || ''); set('af-mode', v.deliveryMode || '');
  set('af-lead', v.staffLead); set('af-partner', v.partnerId || ''); set('af-loc', v.location || (v.partnerId ? 'workplace' : '')); set('af-mname', v.mentorName); set('af-mphone', v.mentorPhone); set('af-memail', v.mentorEmail); syncAfLoc(); set('af-venue', v.venue); set('af-hours', v.plannedHours); set('af-n', v.plannedStudents); set('af-status', v.status || ''); set('af-risk', v.risk || '');
  set('af-lo', v.learningOutcome); set('af-desc', v.description); set('af-notes', v.notes);
  setMsg($('af-msg'), ''); $('a-form').scrollIntoView({ behavior: 'smooth' });
}
$('a-new').addEventListener('click', ev => {
  if (isCoord()) return openActForm(null);
  run(ev.currentTarget, null, async () => {
    await refresh();
    if (tab !== 'acts' || !isStaff()) return;
    if (canCreateActivity()) openActForm(null);
    else if (isLecturer() && myProgrammes().length) go('classes');
    else toast('Ask your WIL administrator to assign your class.');
  }).catch(() => {});
});
$('af-prog').addEventListener('change', () => fillActivityCourse());
$('af-cancel').addEventListener('click', () => { resetActivityFiles(); $('a-form').classList.add('hidden'); });
function submitActivity(ev) {
  const d = { programmeId: $('af-prog').value, courseCode: $('af-course').value, title: $('af-titlei').value.trim(), wilType: $('af-type').value, campus: $('af-campus').value, period: $('af-period').value, frequency: $('af-freq').value, deliveryMode: $('af-mode').value, staffLead: $('af-lead').value, location: $('af-loc').value, partnerId: $('af-loc').value === 'campus' ? '' : $('af-partner').value, mentorName: $('af-loc').value === 'workplace' ? $('af-mname').value : '', mentorPhone: $('af-loc').value === 'workplace' ? $('af-mphone').value : '', mentorEmail: $('af-loc').value === 'workplace' ? $('af-memail').value : '', venue: $('af-venue').value, plannedHours: $('af-hours').value === '' ? '' : Number($('af-hours').value), plannedStudents: $('af-n').value === '' ? '' : Number($('af-n').value), status: $('af-status').value, risk: $('af-risk').value, learningOutcome: $('af-lo').value, description: $('af-desc').value, notes: $('af-notes').value };
  if (!d.programmeId || !d.courseCode) return setMsg($('af-msg'), 'Choose the programme and course.', 'err');
  if (!d.title) return setMsg($('af-msg'), 'Type the activity title.', 'err');
  const button = ev.currentTarget, draft = activityDraft, message = $('af-msg');
  draft.saving = true;
  $('af-files').disabled = $('af-cancel').disabled = $('af-del').disabled = $('a-new').disabled = true;
  renderActivityFiles();
  run(button, $('af-msg'), async () => {
    const view = await API('save', A(), 'activities', editAct, d);
    if (activityDraft !== draft) return;
    apply(view);
    editAct = view._result.id;
    const activity = get('activities', editAct);
    $('af-prog').disabled = $('af-course').disabled = !!activity?.classYear;
    $('af-campus').disabled = !isOwner() || !!activity?.classYear;
    const context = { kind:'activities', id:editAct };
    let firstFailed = null;
    const selectedCount = draft.files.length;
    for (const file of [...draft.files]) {
      if (activityDraft !== draft) return;
      setMsg(message, 'Uploading ' + file.name + '…');
      try {
        await uploadFile(context, file, () => activityDraft === draft);
        draft.files = draft.files.filter(selected => selected !== file);
        if (activityDraft === draft) renderActivityFiles();
      } catch (error) {
        firstFailed ??= { file, error };
      }
    }
    if (activityDraft !== draft) return;
    if (firstFailed) {
      $('af-title').textContent = 'Activity saved';
      return firstFailed;
    }
    $('a-form').classList.add('hidden');
    toast(selectedCount ? 'Activity saved with ' + selectedCount + (selectedCount === 1 ? ' file.' : ' files.') : 'Activity saved.');
  }).then(failure => {
    if (!failure || activityDraft !== draft) return;
    setMsg(message, 'Activity saved. Could not attach ' + failure.file.name + '. ' + errText(failure.error) + ' Remove the file or save again to retry.', 'err');
  }).catch(() => {}).finally(() => {
    if (activityDraft !== draft) return;
    draft.saving = false;
    $('af-files').disabled = $('af-cancel').disabled = $('af-del').disabled = $('a-new').disabled = false;
    renderActivityFiles();
  });
}
$('af-save').addEventListener('click', submitActivity);
$('af-del').addEventListener('click', ev => { const b = ev.currentTarget; const n = list('logs').filter(l => l.activityId === editAct).length; if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = n ? `Confirm: hide it (${n} student entries are kept)` : 'Confirm delete'; return; } delete b.dataset.arm; b.textContent = 'Delete activity'; run(b, $('af-msg'), async () => { apply(n ? await API('save', A(), 'activities', editAct, { archived: true }) : await API('save', A(), 'activities', editAct, null)); $('a-form').classList.add('hidden'); }); });
function openRate(a) {
  rateAct = a.id; $('ar-box').classList.remove('hidden'); $('ar-title').textContent = 'Rate: ' + a.title;
  const mineR = list('arate').find(r => r.activityId === a.id && r.by === staff.name);
  setRate($('ar-rate'), $('ar-note'), mineR); setMsg($('ar-msg'), mineR ? 'You rated this on ' + fmtDate(mineR.at) + '; saving replaces it.' : '');
  $('ar-box').scrollIntoView({ behavior: 'smooth' });
}
$('ar-cancel').addEventListener('click', () => $('ar-box').classList.add('hidden'));
$('ar-save').addEventListener('click', ev => run(ev.currentTarget, $('ar-msg'), async () => apply(await API('rateActivity', A(), rateAct, readRate($('ar-rate'), $('ar-note')))), 'Rating saved. Thank you.'));
// ================= DASHBOARD =================
function filtStudents(cm, pg, yr) { return list('students').filter(s => !s.archived && (!cm || s.campus === cm) && (!pg || s.programmeId === pg) && (!yr || String(s.year || 1) === yr)); }
const TILE_ICONS = [[/not started|at risk|high-priority|risk/i, 'alert'], [/withdrawn/i, 'userx'], [/waiting|pending/i, 'hourglass'], [/approved.*hour|wil hours|hours/i, 'clock'], [/complete|approved/i, 'check'], [/in progress/i, 'trend'], [/average|%|complete$/i, 'target'], [/total students|students/i, 'users'], [/required/i, 'flag'], [/speaker/i, 'mic'], [/site visit|shadow/i, 'pin'], [/simulated|service/i, 'layers'], [/agreement/i, 'filecheck'], [/partner/i, 'building'], [/activit/i, 'calendar'], [/status/i, 'info'], [/entr/i, 'file']];
const tileIcon = label => (TILE_ICONS.find(([re]) => re.test(label)) || [0, 'chart'])[1];
const tileEl = ([l, v, c, sub]) => h('div', { class: 'tile' }, h('div', { class: 'lbl' }, h('span', { class: 't-ic' }, icon(tileIcon(l))), h('span', { text: l })), h('div', { class: 'big ' + (c || ''), text: v, style: String(v).length > 9 ? 'font-size:20px' : null }), sub ? h('div', { class: 'sub', text: sub }) : null);
function tiles(el, arr) { el.replaceChildren(...arr.map(tileEl)); }
function renderDash() {
  fill($('d-campus'), campusOpts('All campuses')); fill($('d-prog'), progOpts('All programmes'));
  const cm = $('d-campus').value, pg = $('d-prog').value, yr = $('d-year').value;
  const ss = filtStudents(cm, pg, yr), stats = ss.map(s => Object.assign({ s }, stuStats(s)));
  const cnt = k => stats.filter(x => x.status === k).length;
  const withReq = stats.filter(x => x.req > 0);
  tiles($('d-students'), [['Total students', ss.length, 'c1', ss.filter(s => s.email).length + ' have logged in'], ['WIL in progress', cnt('In progress'), 'c2'], ['WIL complete', cnt('Complete'), 'c4'], ['Not started', cnt('Not started'), 'c5', 'at risk'], ['Withdrawn', cnt('Withdrawn'), 'c6'], ['Average % of required hrs', withReq.length ? Math.round(mean(withReq.map(x => x.pct)) * 100) + '%' : '—', 'c3', withReq.length ? 'of ' + withReq.length + ' students with a target' : 'set required hours in Set-up']]);
  const ids = new Set(ss.map(s => s.id));
  const acts = list('activities').filter(a => !a.archived && (!cm || !a.campus || a.campus === cm) && (!pg || a.programmeId === pg));
  const logs = list('logs').filter(l => ids.has(l.studentId));
  const appr = logs.filter(l => l.status === 'approved').reduce((t, l) => t + (Number(l.hours) || 0), 0), pend = logs.filter(l => l.status === 'pending');
  const legacy = acts.reduce((t, a) => t + (Number(a.legacyHours) || 0), 0);
  const byType = t => acts.filter(a => (Array.isArray(t) ? t : [t]).includes(a.wilType)).length;
  tiles($('d-acts'), [['WIL activities', acts.length, 'c1'], ['Approved WIL hours', fmtH(appr + (yr ? 0 : legacy)), 'c4', !yr && legacy ? 'incl. ' + fmtH(legacy) + ' hrs from the old dashboard' : 'from student entries'], ['Entries waiting', pend.length, 'c3', fmtH(pend.reduce((t, l) => t + (Number(l.hours) || 0), 0)) + ' hrs'], ['Guest speaker sessions', byType('Guest Speaker'), 'c2'], ['Site visits / job shadowing', byType(['Site Visit', 'Job Shadowing']), 'c6'], ['Simulated / service WIL', byType(['Simulated WIL', 'Service Learning']), 'c5'], ['Internships / workplace', byType(['Workplace Integration', 'Internship']), 'c1'], ['Research projects', byType('Research Project'), 'c2']]);
  const ps = list('partners').filter(p => !cm || !p.campus || p.campus === cm);
  tiles($('d-parts'), [['Partners / speakers', ps.length, 'c1'], ['Approved sites', ps.filter(p => p.siteStatus === 'Approved').length, 'c4'], ['Sites pending approval', ps.filter(p => p.siteStatus === 'In progress').length, 'c3'], ['Signed agreements', ps.filter(p => p.agreement === 'Yes').length, 'c2'], ['Guest speakers available', ps.filter(p => p.type === 'Speaker').length, 'c6'], ['High-priority partners', ps.filter(p => p.priority === 'High').length, 'c5']]);
  $('d-prog-rows').replaceChildren(...progs().filter(p => !pg || p.id === pg).map(p => {
    const sx = stats.filter(x => x.s.programmeId === p.id); const lg = logs.filter(l => sx.some(x => x.s.id === l.studentId));
    const ap = sx.reduce((t, x) => t + x.appr, 0), rq = sx.reduce((t, x) => t + x.req, 0), wr = sx.filter(x => x.req > 0);
    const avg = wr.length ? mean(wr.map(x => x.pct)) : null;
    return h('tr', null, h('td', { text: p.name }), h('td', { class: 'num', text: sx.length }), h('td', { class: 'num', text: sx.filter(x => x.s.email).length }), h('td', { class: 'num', text: lg.length }), h('td', { class: 'num', text: lg.filter(l => l.status === 'pending').length }), h('td', { class: 'num', text: fmtH(ap) }), h('td', { class: 'num', text: rq ? fmtH(rq) : '—' }), h('td', { class: 'num', text: avg == null ? '—' : Math.round(avg * 100) + '%' }), h('td', null, track(avg, 0)));
  }));
  $('d-camp-rows').replaceChildren(...(S().campuses || []).filter(c => !cm || c === cm).map(c => {
    const sx = stats.filter(x => x.s.campus === c); const lg = logs.filter(l => sx.some(x => x.s.id === l.studentId));
    return h('tr', null, h('td', { text: c }), h('td', { class: 'num', text: sx.length }), h('td', { class: 'num', text: list('activities').filter(a => !a.archived && a.campus === c && (!pg || a.programmeId === pg)).length }), h('td', { class: 'num', text: lg.length }), h('td', { class: 'num', text: fmtH(lg.filter(l => l.status === 'approved').reduce((t, l) => t + (Number(l.hours) || 0), 0)) }), h('td', { class: 'num', text: sx.filter(x => x.status === 'Not started').length }), h('td', { class: 'num', text: sx.filter(x => x.status === 'In progress').length }), h('td', { class: 'num', text: sx.filter(x => x.status === 'Complete').length }));
  }));
}
['d-campus', 'd-prog', 'd-year'].forEach(id => $(id).addEventListener('change', renderDash));
// ================= ENTRIES / APPROVALS =================
function renderRev() {
  fill($('r-campus'), campusOpts('All campuses')); fill($('r-prog'), progOpts('All programmes')); fill($('r-course'), courseOpts($('r-prog').value, 'All courses'));
  const st = $('r-status').value, cm = $('r-campus').value, pg = $('r-prog').value, co = $('r-course').value, q = $('r-search').value.trim().toLowerCase();
  const ls = list('logs').filter(l => { const s = get('students', l.studentId) || {}; return (!st || l.status === st) && (!cm || s.campus === cm) && (!pg || s.programmeId === pg) && (!co || l.courseCode === co) && (!q || String(s.studentNo || '').toLowerCase().includes(q)); }).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const shown = ls.slice(0, 150);
  $('r-count').textContent = ls.length + ' entr' + (ls.length === 1 ? 'y' : 'ies') + (ls.length > 150 ? ' (first 150 shown; narrow the filters)' : '') + ' · ' + fmtH(ls.reduce((t, l) => t + (Number(l.hours) || 0), 0)) + ' hours';
  $('r-list').replaceChildren(...(shown.length ? shown.map(l => logCard(l, 'staff')) : [h('p', { class: 'muted', text: 'No entries match.' })]));
}
['r-status', 'r-campus', 'r-prog', 'r-course'].forEach(id => $(id).addEventListener('change', () => { if (id === 'r-prog') $('r-course').value = ''; renderRev(); }));
$('r-search').addEventListener('input', renderRev);
// ================= STUDENTS =================
function renderStu() {
  fill($('s-campus'), campusOpts('All campuses')); fill($('s-prog'), progOpts('All programmes'));
  const cm = $('s-campus').value, pg = $('s-prog').value, yr = $('s-year').value, stt = $('s-status').value, q = $('s-search').value.trim().toLowerCase();
  const rows = filtStudents(cm, pg, yr).map(s => Object.assign({ s }, stuStats(s))).filter(x => (!stt || (stt === '_self' ? (x.s.selfRegistered && !x.s.verified) : x.status === stt)) && (!q || String(x.s.studentNo || '').toLowerCase().includes(q))).sort((a, b) => studentLabel(a.s).localeCompare(studentLabel(b.s)));
  const shown = rows.slice(0, 400);
  $('s-rows').replaceChildren(...(shown.length ? shown.map(x => { const s = x.s, part = s.partnerId && get('partners', s.partnerId);
    return h('tr', null, h('td', null, h('div', { text: studentLabel(s) }), s.selfRegistered && !s.verified ? h('div', null, h('span', { class: 'badge b-pending', text: 'Self-registered: to confirm' }), isCoord() ? h('button', { type: 'button', class: 'small ok', text: 'Confirm', style: 'margin-left:4px', onclick: ev => run(ev.currentTarget, $('sm-msg'), async () => apply(await API('save', A(), 'students', s.id, { verified: true })), '') }) : null) : null), h('td', { text: s.campus || '—' }), h('td', null, h('div', { text: progCode(s.programmeId) }), stuCourses(s) ? h('div', { class: 'kind', text: stuCourses(s).length + ' course' + (stuCourses(s).length === 1 ? '' : 's') + ' only' }) : null), h('td', { class: 'num', text: s.year || 1 }),
      h('td', null, h('div', { text: part ? part.name : '—' }), h('div', { class: 'kind', text: [s.orientation === 'Yes' ? 'oriented' : '', s.contract === 'Yes' ? 'contract' : '', part && part.siteStatus === 'Approved' ? 'site approved' : '', s.supervisor ? 'supervisor: ' + s.supervisor : ''].filter(Boolean).join(' · ') })),
      h('td', { class: 'num', text: x.req ? fmtH(x.req) : '—' }), h('td', { class: 'num', text: fmtH(x.appr) }), h('td', { class: 'num', text: fmtH(x.pend) }), h('td', null, track(x.pct, x.req ? x.pend / x.req : 0), h('div', { class: 'kind', text: x.pct == null ? '' : Math.round(x.pct * 100) + '%' })),
      h('td', null, h('span', { class: 'badge ' + STB[x.status], text: x.status }), s.risk === 'High' ? h('span', { class: 'badge b-high', text: 'High risk', style: 'margin-left:4px' }) : null),
      h('td', { class: 'coordcol' + (isCoord() ? '' : ' hidden') }, h('button', { type: 'button', class: 'small', text: 'Monitor / edit', onclick: () => openStu(s) })));
  }) : [h('tr', null, h('td', { colspan: 11, class: 'muted', text: list('students').length ? 'No students match.' : 'No students yet. Upload them in Set-up.' }))]));
  $('s-count').textContent = rows.length + ' student' + (rows.length === 1 ? '' : 's') + (rows.length > 400 ? ' (first 400 shown)' : '') + '.';
}
['s-campus', 's-prog', 's-year', 's-status'].forEach(id => $(id).addEventListener('change', renderStu));
$('s-search').addEventListener('input', renderStu);
function openStu(s) {
  $('sm-reset').classList.toggle('hidden', !D._me?.accountAdmin);
  editStu = s.id; $('sm-box').classList.remove('hidden'); $('sm-title').textContent = 'Monitoring: ' + studentLabel(s);
  fill($('sm-campus'), campusOpts('—'), false); fill($('sm-prog'), progOpts(), false); fill($('sm-partner'), partnerOpts('—'), false);
  const m = { 'sm-no': 'studentNo', 'sm-campus': 'campus', 'sm-prog': 'programmeId', 'sm-year': 'year', 'sm-email': 'email', 'sm-req': 'requiredHours', 'sm-partner': 'partnerId', 'sm-orient': 'orientation', 'sm-contract': 'contract', 'sm-sup': 'supervisor', 'sm-mid': 'midDate', 'sm-end': 'endDate', 'sm-risk': 'risk', 'sm-wd': 'withdrawn', 'sm-midfb': 'midFeedback', 'sm-endfb': 'endFeedback', 'sm-notes': 'notes' };
  Object.entries(m).forEach(([id, k]) => { $(id).value = s[k] == null ? '' : String(s[k]); });
  if (!$('sm-year').value) $('sm-year').value = '1';
  courseChecks($('sm-courses'), s.programmeId, s.courses);
  $('sm-el').dataset.sid = ''; renderElectives(s, $('sm-el-wrap'), $('sm-el'), null);
  setMsg($('sm-msg'), ''); $('sm-box').scrollIntoView({ behavior: 'smooth' });
}
$('sm-cancel').addEventListener('click', () => $('sm-box').classList.add('hidden'));
$('sm-save').addEventListener('click', ev => {
  const d = { studentNo: $('sm-no').value, campus: $('sm-campus').value, programmeId: $('sm-prog').value, year: Number($('sm-year').value), email: $('sm-email').value, requiredHours: $('sm-req').value === '' ? '' : Number($('sm-req').value), partnerId: $('sm-partner').value, orientation: $('sm-orient').value, contract: $('sm-contract').value, supervisor: $('sm-sup').value, midDate: $('sm-mid').value, endDate: $('sm-end').value, risk: $('sm-risk').value, withdrawn: $('sm-wd').value, midFeedback: $('sm-midfb').value, endFeedback: $('sm-endfb').value, notes: $('sm-notes').value };
  d.courses = d.programmeId === (get('students', editStu) || {}).programmeId ? pickedCourses($('sm-courses')) : [];
  if (!$('sm-el-wrap').classList.contains('hidden')) d.electives = pickedElectives($('sm-el'));
  run(ev.currentTarget, $('sm-msg'), async () => apply(await API('save', A(), 'students', editStu, d)), 'Saved.');
});
$('sm-reset').addEventListener('click', () => {
  const email = get('students', editStu)?.email;
  if (!email) return setMsg($('sm-msg'), 'Save the student’s approved email first.', 'err');
  clearTemporaryDisplay();
  $('account-access-email').value = email;
  go('set');
  $('account-access-email').focus();
});
$('sm-unlink').addEventListener('click', ev => run(ev.currentTarget, $('sm-msg'), async () => { apply(await API('resetStudent', A(), editStu, true)); $('sm-email').value = ''; }, 'Email unlinked: the student can link their student record again.'));
$('sm-del').addEventListener('click', ev => { const b = ev.currentTarget; const n = (LOGS_BY_STU[editStu] || []).length; if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = n ? `Confirm: hide (keeps ${n} entries)` : 'Confirm remove'; return; } delete b.dataset.arm; b.textContent = 'Remove student'; run(b, $('sm-msg'), async () => { apply(n ? await API('save', A(), 'students', editStu, { archived: true }) : await API('save', A(), 'students', editStu, null)); $('sm-box').classList.add('hidden'); }); });
// ================= PARTNERS =================
function renderPar() {
  fill($('p-status'), listOpts('siteStatuses', 'All'));
  $('p-new').classList.toggle('hidden', !isCoord());
  const stt = $('p-status').value, ty = $('p-type').value, q = $('p-search').value.trim().toLowerCase();
  const stuCount = {}; list('students').forEach(s => { if (s.partnerId) stuCount[s.partnerId] = (stuCount[s.partnerId] || 0) + 1; }); list('logs').forEach(l => { if (l.partnerId) stuCount[l.partnerId] = stuCount[l.partnerId] || 0; });
  const logStu = {}; list('logs').forEach(l => { if (l.partnerId) (logStu[l.partnerId] = logStu[l.partnerId] || new Set()).add(l.studentId); });
  const ps = list('partners').filter(p => (!stt || p.siteStatus === stt) && (!ty || p.type === ty) && (!q || [p.name, p.contact, p.streams, p.town, p.campus].join(' ').toLowerCase().includes(q))).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  $('p-rows').replaceChildren(...(ps.length ? ps.map(p => h('tr', null,
    h('td', null, h('div', { text: p.name }), p.addedBy && String(p.addedBy).startsWith('Student') ? h('div', { class: 'kind', text: 'Added by a student' }) : null, p.speakerTopic && p.speakerTopic !== 'N/A' ? h('div', { class: 'kind', text: 'Topic: ' + p.speakerTopic }) : null),
    h('td', { text: p.type || '—' }),
    h('td', null, h('div', { text: [p.contact, p.position].filter(Boolean).join(', ') || '—' }), h('div', { class: 'kind', text: [p.email, p.mobile].filter(Boolean).join(' · ') })),
    h('td', { text: [p.campus, p.town].filter(Boolean).join(' · ') || '—' }), h('td', { text: p.streams || '—' }), h('td', { text: p.wilTypes || '—' }), h('td', { class: 'num', text: p.capacity === '' || p.capacity == null ? '—' : p.capacity }),
    h('td', null, h('span', { class: 'badge ' + (p.siteStatus === 'Approved' ? 'b-approved' : p.siteStatus === 'In progress' ? 'b-pending' : 'b-none'), text: p.siteStatus || '—' })),
    h('td', { text: (p.agreement || '—') + (p.agreementExpiry ? ' (to ' + fmtDate(p.agreementExpiry) + ')' : '') }), h('td', { text: p.priority || '—' }),
    h('td', { class: 'num', text: Math.max(stuCount[p.id] || 0, logStu[p.id] ? logStu[p.id].size : 0) }),
    h('td', { class: 'coordcol' + (isCoord() ? '' : ' hidden') }, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'small', text: 'Edit', onclick: () => openPar(p) }), p.siteStatus !== 'Approved' ? h('button', { type: 'button', class: 'small ok', text: 'Approve site', onclick: ev => run(ev.currentTarget, null, async () => apply(await API('save', A(), 'partners', p.id, { siteStatus: 'Approved' }))) }) : null))))
    : [h('tr', null, h('td', { colspan: 12, class: 'muted', text: 'No partners match.' }))]));
  $('p-count').textContent = ps.length + ' shown.';
}
['p-status', 'p-type'].forEach(id => $(id).addEventListener('change', renderPar));
$('p-search').addEventListener('input', renderPar);
const PF = { 'pf-name': 'name', 'pf-type': 'type', 'pf-contact': 'contact', 'pf-email': 'email', 'pf-mobile': 'mobile', 'pf-position': 'position', 'pf-campus': 'campus', 'pf-town': 'town', 'pf-streams': 'streams', 'pf-wil': 'wilTypes', 'pf-cap': 'capacity', 'pf-status': 'siteStatus', 'pf-agree': 'agreement', 'pf-exp': 'agreementExpiry', 'pf-topic': 'speakerTopic', 'pf-mode': 'deliveryMode', 'pf-prio': 'priority', 'pf-notes': 'notes' };
function openPar(p) {
  editPar = p ? p.id : ''; $('pf-box').classList.remove('hidden'); $('pf-title').textContent = p ? 'Change partner' : 'New partner'; $('pf-del').classList.toggle('hidden', !p);
  fill($('pf-campus'), campusOpts('—'), false); fill($('pf-status'), listOpts('siteStatuses', '—'), false); fill($('pf-mode'), listOpts('deliveryModes', '—'), false); fill($('pf-prio'), listOpts('priorities', '—'), false);
  Object.entries(PF).forEach(([id, k]) => { const el = $(id), v = p && p[k] != null ? String(p[k]) : ''; if (el.tagName === 'SELECT' && v && ![...el.options].some(o => o.value === v)) el.append(h('option', { value: v, text: v })); el.value = v; });
  if (!p) { $('pf-type').value = 'Organisation'; $('pf-campus').value = staff && staff.campus || ''; }
  setMsg($('pf-msg'), ''); $('pf-box').scrollIntoView({ behavior: 'smooth' });
}
$('p-new').addEventListener('click', () => openPar(null));
$('pf-cancel').addEventListener('click', () => $('pf-box').classList.add('hidden'));
$('pf-save').addEventListener('click', ev => { const d = {}; Object.entries(PF).forEach(([id, k]) => d[k] = $(id).value); if (!d.name.trim()) return setMsg($('pf-msg'), 'Type the name.', 'err'); run(ev.currentTarget, $('pf-msg'), async () => { apply(await API('save', A(), 'partners', editPar, d)); $('pf-box').classList.add('hidden'); }, 'Saved.'); });
$('pf-del').addEventListener('click', ev => { const b = ev.currentTarget; if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Confirm delete'; return; } delete b.dataset.arm; b.textContent = 'Delete partner'; run(b, $('pf-msg'), async () => { apply(await API('save', A(), 'partners', editPar, null)); $('pf-box').classList.add('hidden'); }); });
// ================= RESEARCH =================
function renderRes() {
  fill($('x-campus'), campusOpts('All campuses')); fill($('x-prog'), progOpts('All programmes'));
  const cm = $('x-campus').value, pg = $('x-prog').value, by = $('x-by').value;
  const acts = list('activities').filter(a => (!pg || a.programmeId === pg) && (!cm || !a.campus || a.campus === cm));
  const aIds = new Set(acts.map(a => a.id));
  const sr = list('logs').filter(l => l.studentRating && aIds.has(l.activityId)).filter(l => { const s = get('students', l.studentId) || {}; return !cm || s.campus === cm; });
  const tr = list('arate').filter(r => aIds.has(r.activityId));
  const keyOf = a => by === 'activity' ? a.id : by === 'wilType' ? (a.wilType || '—') : by === 'programme' ? (a.programmeId || '—') : (a.campus || 'All campuses');
  const label = (k, a) => by === 'activity' ? (a.title + ' · ' + (a.courseCode || '') + ' ' + progCode(a.programmeId)) : by === 'programme' ? progName(k) : k;
  const groups = {};
  acts.forEach(a => { const k = keyOf(a); groups[k] = groups[k] || { label: label(k, a), s: [], t: [] }; });
  sr.forEach(l => { const a = get('activities', l.activityId); if (a) groups[keyOf(a)].s.push(l.studentRating); });
  tr.forEach(r => { const a = get('activities', r.activityId); if (a) groups[keyOf(a)].t.push(r); });
  const rows = Object.values(groups).filter(g => g.s.length || g.t.length).sort((a, b) => (b.s.length + b.t.length) - (a.s.length + a.t.length));
  const item = (arr, k) => mean(arr.map(r => r[k]).filter(Boolean));
  $('x-head').textContent = { activity: 'Activity', wilType: 'WIL type', programme: 'Programme', campus: 'Campus' }[by];
  $('x-rows').replaceChildren(...(rows.length ? rows.map(g => { const sm = mean(g.s.map(rMean).filter(x => x != null)), tm = mean(g.t.map(rMean).filter(x => x != null));
    return h('tr', null, h('td', { text: g.label }), h('td', { class: 'num', text: g.s.length }), h('td', { class: 'num', text: f2(item(g.s, 'relevance')) }), h('td', { class: 'num', text: f2(item(g.s, 'learning')) }), h('td', { class: 'num', text: f2(item(g.s, 'organisation')) }), h('td', { class: 'num' }, h('b', { text: f2(sm) })), h('td', { class: 'num', text: g.t.length }), h('td', { class: 'num' }, h('b', { text: f2(tm) })), h('td', { class: 'num', text: sm != null && tm != null ? (sm - tm >= 0 ? '+' : '') + f2(sm - tm) : '—' })); })
    : [h('tr', null, h('td', { colspan: 9, class: 'muted', text: 'No ratings yet. Students rate when they log an activity; staff use “Rate” on the WIL activities tab.' }))]));
  const sAll = mean(sr.map(l => rMean(l.studentRating)).filter(x => x != null)), tAll = mean(tr.map(rMean).filter(x => x != null));
  tiles($('x-tiles'), [['Student ratings', sr.length, 'c1'], ['Student mean (1–5)', f2(sAll), 'c4', stars(sAll)], ['Staff ratings', tr.length, 'c2'], ['Staff mean (1–5)', f2(tAll), 'c6', stars(tAll)], ['Gap (student − staff)', sAll != null && tAll != null ? (sAll - tAll >= 0 ? '+' : '') + f2(sAll - tAll) : '—', 'c3']]);
  const cmts = sr.filter(l => l.studentRating.note).map(l => ({ who: 'Student', text: l.studentRating.note, a: get('activities', l.activityId), at: l.createdAt })).concat(tr.filter(r => r.note).map(r => ({ who: r.by + ' (' + r.role + ')', text: r.note, a: get('activities', r.activityId), at: r.at }))).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 80);
  $('x-comments').replaceChildren(...(cmts.length ? cmts.map(c => h('div', { class: 'comment' + (c.who === 'Student' ? '' : ' lecturer') }, h('b', { text: c.who }), h('span', { class: 'kind', text: ' · ' + (c.a ? c.a.title : '') + ' · ' + fmtDate(c.at) }), h('div', { text: c.text }))) : [h('p', { class: 'muted', text: 'No comments yet.' })]));
}
['x-campus', 'x-prog', 'x-by'].forEach(id => $(id).addEventListener('change', renderRes));
// ================= SET-UP =================
let PARSED = [];
const programmeRosterHelp = $('roster-help').textContent;
const rosterClass = () => myClasses().find(scope => classKey(scope) === $('class-roster').value);
let staffClasses = [];
let staffProgrammes = [];
let myClassDraft = null;
let staffImportRows = [];

function lecturerClassPrompt() {
  return myProgrammes().length ? 'Open My classes to select the classes you teach from your assigned programmes.' : noActivityClass;
}

function renderMyClasses() {
  const allowed = myProgrammes();
  const assigned = staff.assignedClasses || [];
  if (myClassDraft === null) myClassDraft = (staff.selectedClasses || []).slice();
  $('my-classes-campus').textContent = staff.campus || 'Campus not assigned';
  $('my-classes-note').textContent = allowed.length
    ? 'Choose the courses you teach, then save to open those class lists and activities.'
    : 'Ask your WIL administrator to assign programmes if you need to choose more classes.';
  $('my-class-picker').classList.toggle('hidden', !allowed.length);
  $('my-class-save').classList.toggle('hidden', !allowed.length);
  fill($('my-class-programme'), progOpts('Choose a programme').filter(option => !option.value || allowed.includes(option.value)));
  fill($('my-class-course'), courseOpts($('my-class-programme').value, 'Choose a course'));
  const fixed = new Set(assigned.map(classKey));
  $('my-class-list').replaceChildren(...assigned.map(scope => h('li', null, classLabel(scope), ' ', h('span', { class:'muted', text:'Assigned by administrator' }))),
    ...myClassDraft.filter(scope => !fixed.has(classKey(scope))).map(scope => h('li', null, classLabel(scope), ' ',
      h('button', { type:'button', class:'small', text:'Remove', 'aria-label':'Remove ' + classLabel(scope), onclick:() => {
        myClassDraft = myClassDraft.filter(item => classKey(item) !== classKey(scope));
        renderMyClasses();
      } }))));
}

$('my-class-programme').addEventListener('change', renderMyClasses);
$('my-class-add').addEventListener('click', () => {
  const scope = { programmeId:$('my-class-programme').value, courseCode:$('my-class-course').value };
  if (!scope.programmeId || !scope.courseCode) return setMsg($('my-class-msg'), ERR.bad_class, 'err');
  if (![...(staff.assignedClasses || []), ...myClassDraft].some(item => classKey(item) === classKey(scope))) myClassDraft.push(scope);
  $('my-class-course').value = '';
  setMsg($('my-class-msg'), '');
  renderMyClasses();
});
$('my-class-save').addEventListener('click', event => {
  run(event.currentTarget, $('my-class-msg'), async () => {
    if ($('my-class-course').value) throw new Error('add_class_first');
    const result = await API('saveMyClasses', myClassDraft);
    myClassDraft = null;
    apply(result);
  }, 'Classes saved. You can now open Students or Activities.').catch(() => {});
});

function renderRoster() {
  const lecturer = isLecturer();
  const area = $(lecturer ? 't-stu' : 't-set');
  const card = $('roster-card');
  if (card.parentElement !== area) (area.querySelector(':scope > .jump') || area.querySelector('.phead')).after(card);
  $('roster-title').textContent = lecturer ? 'Add students to your class' : 'Students: bulk upload per programme';
  $('one-box').querySelector('summary').textContent = lecturer ? 'Add one student' : 'Add one student (to a programme, and optionally only some of its courses)';
  $('roster-help').textContent = lecturer
    ? myClasses().length ? 'Choose your class, then upload a list or add one student using their number and email.' : lecturerClassPrompt()
    : programmeRosterHelp;
  for (const element of card.children) {
    if (['roster-title', 'roster-help'].includes(element.id)) continue;
    element.classList.toggle('hidden', lecturer && !myClasses().length);
  }
  $('class-roster-picker').classList.toggle('hidden', !lecturer || !myClasses().length);
  if (lecturer) {
    fill($('class-roster'), myClasses().map(scope => ({ value:classKey(scope), text:classLabel(scope) })));
    syncRosterClass();
  }
  ['u-prog', 'u-year', 'u-campus', 'one-prog', 'one-year', 'one-campus'].forEach(id => $(id).closest('label').classList.toggle('hidden', lecturer));
  $('one-course-fields').classList.toggle('hidden', lecturer);
  $('one-email-label').textContent = lecturer ? 'Student email' : 'Email (optional)';
  $('u-paste').placeholder = lecturer ? '2027001,student@example.test' : '2027001\t1\teta PLZ\tstudent@example.test';
}

function syncRosterClass() {
  const scope = rosterClass();
  if (!scope) return;
  for (const prefix of ['u', 'one']) {
    fill($(prefix + '-prog'), [{ value:scope.programmeId, text:progName(scope.programmeId) }], false);
    $(prefix + '-year').value = String(scope.year);
    fill($(prefix + '-campus'), [{ value:staff.campus, text:staff.campus }], false);
  }
}

$('class-roster').addEventListener('change', () => {
  syncRosterClass();
  ['u-msg', 'one-msg'].forEach(id => setMsg($(id), ''));
  preview();
});

function resetStaffEditor() {
  staffClasses = [];
  staffProgrammes = [];
  delete $('k-save').dataset.id;
  $('k-name').value = '';
  $('k-email').value = '';
  $('k-role').value = 'coordinator';
  $('k-campus').value = '';
  $('k-class-programme').value = '';
  $('k-class-course').value = '';
  $('k-programme').value = '';
  setMsg($('k-msg'), '');
  renderStaffEditor();
}

function renderStaffEditor() {
  const lecturer = $('k-role').value === 'lecturer';
  const editing = !!$('k-save').dataset.id;
  $('k-campus').disabled = $('k-role').value === 'owner';
  $('k-cancel').classList.toggle('hidden', !editing);
  $('k-save').textContent = editing ? 'Save role and classes' : 'Save staff account';
  $('k-class-fields').classList.toggle('hidden', !lecturer);
  $('k-programme-fields').classList.toggle('hidden', !lecturer);
  if (!lecturer) return;
  fill($('k-programme'), progOpts('Choose a programme'));
  $('k-programme-list').replaceChildren(...staffProgrammes.map(programme => h('li', null, progName(programme), ' ',
    h('button', { type:'button', class:'small', text:'Remove', 'aria-label':'Remove ' + progName(programme), onclick:() => {
      staffProgrammes = staffProgrammes.filter(item => item !== programme);
      renderStaffEditor();
    } })
  )));
  fill($('k-class-programme'), progOpts('Choose a programme'));
  fill($('k-class-course'), courseOpts($('k-class-programme').value, 'Choose a course'));
  $('k-class-list').replaceChildren(...staffClasses.map(scope => h('li', null, classLabel(scope), ' ',
    h('button', { type:'button', class:'small', text:'Remove', 'aria-label':'Remove ' + classLabel(scope), onclick:() => {
      staffClasses = staffClasses.filter(item => classKey(item) !== classKey(scope));
      renderStaffEditor();
    } })
  )));
}

$('k-role').addEventListener('change', renderStaffEditor);
$('k-class-programme').addEventListener('change', renderStaffEditor);
$('k-cancel').addEventListener('click', resetStaffEditor);
$('k-programme-add').addEventListener('click', () => {
  const programme = $('k-programme').value;
  if (!programme) return setMsg($('k-msg'), ERR.bad_programme, 'err');
  if (!staffProgrammes.includes(programme)) staffProgrammes.push(programme);
  $('k-programme').value = '';
  setMsg($('k-msg'), '');
  renderStaffEditor();
});
$('k-class-add').addEventListener('click', () => {
  const scope = { programmeId:$('k-class-programme').value, courseCode:$('k-class-course').value };
  if (!scope.programmeId || !scope.courseCode) return setMsg($('k-msg'), ERR.bad_class, 'err');
  if (!staffClasses.some(item => classKey(item) === classKey(scope))) staffClasses.push(scope);
  $('k-class-course').value = '';
  setMsg($('k-msg'), '');
  renderStaffEditor();
});

function editStaff(member) {
  staffClasses = (member.classes || []).slice();
  staffProgrammes = (member.programmes || []).slice();
  $('k-name').value = member.name;
  $('k-role').value = member.role === 'manager' ? 'owner' : member.role;
  $('k-campus').value = member.campus || '';
  $('k-email').value = member.email || '';
  $('k-class-programme').value = '';
  $('k-class-course').value = '';
  $('k-programme').value = '';
  $('k-save').dataset.id = member.id;
  renderStaffEditor();
  setMsg($('k-msg'), 'Editing ' + member.name + '. Choose the role, then save.');
  $('k-role').focus();
  $('accounts-card').scrollIntoView({ behavior:'smooth' });
}

function renderSet() {
  fill($('u-prog'), progOpts()); fill($('u-campus'), campusOpts('— none —')); fill($('one-prog'), progOpts()); fill($('demo-prog'), progOpts()); fill($('demo-campus'), campusOpts('—')); fill($('one-campus'), campusOpts('—')); if ($('one-courses').dataset.p !== $('one-prog').value) { $('one-courses').dataset.p = $('one-prog').value; courseChecks($('one-courses'), $('one-prog').value, []); } fill($('g-prog'), progOpts()); fill($('k-campus'), campusOpts('—'));
  document.querySelectorAll('.manager-only').forEach(el => el.classList.toggle('hidden', !isOwner()));
  ['u-campus', 'one-campus', 'demo-campus'].forEach(id => { const el = $(id); if (staff && staff.role !== 'owner') { el.value = staff.campus || ''; el.disabled = true; } else el.disabled = false; });
  const p = get('programmes', $('g-prog').value);
  if (p) {
    const yrs = p.years || Math.max(...(p.courses || [{ year: 1 }]).map(c => c.year));
    if ($('g-req').dataset.p !== p.id || $('g-req').dataset.v !== JSON.stringify(p.requiredHours || {})) {
      $('g-req').dataset.p = p.id; $('g-req').dataset.v = JSON.stringify(p.requiredHours || {});
      $('g-req').replaceChildren(...Array.from({ length: yrs }, (_, i) => h('label', null, 'Required WIL hours, year ' + (i + 1), h('input', { type: 'number', min: '0', step: '1', 'data-y': String(i + 1), value: (p.requiredHours || {})[String(i + 1)] || '' }))));
    }
    if ($('g-pct').dataset.p !== p.id + JSON.stringify([p.electivePct, p.hoursPerCredit])) { $('g-pct').dataset.p = p.id + JSON.stringify([p.electivePct, p.hoursPerCredit]); $('g-pct').value = p.electivePct || 0; $('g-hpc').value = p.hoursPerCredit || 10; }
    $('g-courses').replaceChildren(...(p.courses || []).map((c, i) => h('tr', null, h('td', { text: c.code }), h('td', null, h('div', { text: c.title }), c.mandatory && c.mandatory !== 'Mandatory' ? h('div', { class: 'kind', text: c.mandatory }) : null), h('td', { class: 'num', text: c.year }), h('td', { class: 'num', text: c.credits == null ? '—' : c.credits }), h('td', { class: 'num', text: electiveMin(p, c) || '—' }), h('td', null, h('button', { type: 'button', class: 'small bad', text: 'Remove', onclick: ev => { const b = ev.currentTarget; if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Confirm'; return; } const courses = p.courses.filter((_, j) => j !== i); run(b, $('g-msg'), async () => apply(await API('save', A(), 'programmes', p.id, { courses })), 'Course removed.'); } })))));
  }
  const st = S();
  ['campuses', 'wilTypes', 'frequencies', 'deliveryModes'].forEach(k => { const el = $('ls-' + k); if (document.activeElement !== el && el.dataset.v !== JSON.stringify(st[k] || [])) { el.value = (st[k] || []).join('\n'); el.dataset.v = JSON.stringify(st[k] || []); } });
  $('accounts-card').classList.toggle('hidden', !D._me?.accountAdmin);
  $('account-access-card').classList.toggle('hidden', !D._me?.accountAdmin);
  if (D._me?.accountAdmin) {
    fill($('k-import-campus'), campusOpts('Choose a default campus'));
    renderStaffEditor();
    const ks = list('staff').sort((a, b) => a.name.localeCompare(b.name));
    $('k-rows').replaceChildren(...ks.map(member => h('tr', null,
      h('td', { text:member.name }), h('td', { text:member.email || '—' }),
      h('td', { text:ROLE_NAME[member.role] || member.role }),
      h('td', { text:member.role === 'owner' ? 'All campuses' : member.campus || '—' }),
      h('td', { text:member.role === 'lecturer' ? [
        ...(member.programmes || []).map(progCode),
        ...[...new Set([...(member.classes || []), ...(member.selectedClasses || [])].map(classLabel))]
      ].join(', ') || 'No classes assigned' : '—' }),
      h('td', null, member.id === staff.id
        ? h('span', { class:'muted', text:'Administrator' })
        : h('div', { class:'actions' },
          h('button', { type:'button', class:'small', text:'Edit', onclick:() => editStaff(member) }),
          h('button', { type:'button', class:'small bad', text:'Remove', onclick:ev => {
            const button = ev.currentTarget;
            if (!button.dataset.arm) { button.dataset.arm = 1; button.textContent = 'Confirm'; return; }
            run(button, $('k-msg'), async () => {
              apply(await API('removeStaff', A(), member.id));
              if ($('k-save').dataset.id === member.id) resetStaffEditor();
            }, 'Removed.');
          } })
        )
      )
    )));
  }
}
function clearTemporaryDisplay() {
  $('account-access-password').value = '';
  $('account-access-result').classList.add('hidden');
  setMsg($('account-access-msg'), '');
}

$('account-access-email').addEventListener('input', clearTemporaryDisplay);
$('account-access-form').addEventListener('submit', ev => {
  ev.preventDefault();
  clearTemporaryDisplay();
  const email = $('account-access-email').value.trim();
  run($('account-access-go'), $('account-access-msg'), async () => {
    const result = await API('issueTemporaryPassword', email);
    if (tab !== 'set' || !D._me?.accountAdmin || $('account-access-email').value.trim().toLowerCase() !== result.email) return;
    $('account-access-password').value = result.password;
    $('account-access-result').classList.remove('hidden');
    return result;
  }, result => result ? 'One-time password for ' + result.email + '. It is valid for 72 hours and is shown only here.' : '').catch(() => {});
});
$('account-access-copy').addEventListener('click', async () => {
  const password = $('account-access-password');
  if (!password.value) return;
  try {
    await navigator.clipboard.writeText(password.value);
    setMsg($('account-access-msg'), 'Copied. Share it privately with the approved user.', 'good');
  } catch (e) {
    password.select();
    setMsg($('account-access-msg'), 'Copy the selected password and share it privately.');
  }
});

$('g-prog').addEventListener('change', renderSet);
$('g-save').addEventListener('click', ev => { const p = get('programmes', $('g-prog').value); const req = {}; $('g-req').querySelectorAll('input').forEach(i => { if (i.value !== '') req[i.dataset.y] = Number(i.value); }); run(ev.currentTarget, $('g-msg'), async () => apply(await API('save', A(), 'programmes', p.id, { requiredHours: req, electivePct: Number($('g-pct').value) || 0, hoursPerCredit: Number($('g-hpc').value) || 10 })), 'Required hours saved.'); });
$('gc-add').addEventListener('click', ev => { const p = get('programmes', $('g-prog').value); const c = { code: $('gc-code').value.trim().toUpperCase().replace(/\s+/g, ' '), title: $('gc-title').value.trim(), year: Number($('gc-year').value), credits: $('gc-cr').value === '' ? null : Number($('gc-cr').value), mandatory: '' }; if (!c.code || !c.title) return setMsg($('g-msg'), 'Type the code and title.', 'err'); if ((p.courses || []).some(x => x.code === c.code)) return setMsg($('g-msg'), 'That code is already in the programme.', 'err'); run(ev.currentTarget, $('g-msg'), async () => { apply(await API('save', A(), 'programmes', p.id, { courses: (p.courses || []).concat([c]), years: Math.max(p.years || 1, c.year) })); $('gc-code').value = ''; $('gc-title').value = ''; }, 'Course added.'); });
$('ls-save').addEventListener('click', ev => { const d = {}; ['campuses', 'wilTypes', 'frequencies', 'deliveryModes'].forEach(k => d[k] = $('ls-' + k).value.split('\n').map(x => x.trim()).filter(Boolean)); run(ev.currentTarget, $('ls-msg'), async () => apply(await API('save', A(), 'settings', 'main', d)), 'Lists saved.'); });
$('k-save').addEventListener('click', ev => {
  const id = ev.currentTarget.dataset.id || '';
  run(ev.currentTarget, $('k-msg'), async () => {
    const role = $('k-role').value;
    if (role === 'lecturer' && $('k-programme').value && !staffProgrammes.includes($('k-programme').value)) throw new Error('add_programme_first');
    if (role === 'lecturer' && $('k-class-course').value && !staffClasses.some(scope =>
      scope.programmeId === $('k-class-programme').value && scope.courseCode === $('k-class-course').value)) {
      throw new Error('add_class_first');
    }
    apply(await API('saveStaff', A(), id, $('k-name').value, role, $('k-campus').value, $('k-email').value, staffClasses, staffProgrammes));
    resetStaffEditor();
  }, 'Staff role and class access saved.').catch(() => {});
});
// bulk upload
function tableRows(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').filter(l => l.trim());
  const first = lines[0] || '', delim = first.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
  const split = l => delim === '\t' ? l.split('\t') : (() => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === delim && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; })();
  return lines.map(l => split(l).map(x => x.trim()));
}
function parseRows(text) {
  const rows = tableRows(text);
  const hasHeader = /^student\s*(no\.?|number|#)$/i.test(rows[0]?.[0] || '');
  const header = hasHeader ? rows.shift() : [];
  const legacyColumns = /^(first\s*name|forename)$/i.test(header[1] || '') && /^(last\s*name|surname)$/i.test(header[2] || '');
  const shortRoster = isLecturer() && (/^(student\s+)?(e-?mail)(\s+address)?$/i.test(header[1] || '') || !hasHeader && rows.every(row => row.length === 2));
  return rows.map(row => {
    if (shortRoster) return { studentNo:row[0], email:row[1] };
    const fields = legacyColumns || (!hasHeader && row.length >= 7) ? [row[0], ...row.slice(3)] : row;
    const [studentNo = '', year = '', campus = '', email = '', courseList = ''] = fields;
    const courses = matchCourses($('u-prog').value, courseList);
    return { studentNo, year, campus: matchCampus(campus), email, courses };
  });
}

function clearLecturerImport() {
  staffImportRows = [];
  $('k-import-campus').value = '';
  $('k-import-file').value = '';
  $('k-import-paste').value = '';
  setMsg($('k-import-msg'), '');
  $('k-import-issues').replaceChildren();
}

function lecturerImportRows(rows) {
  const [header, ...body] = rows;
  if (!header) throw new Error('no_lecturer_file');
  const labels = header.map(value => String(value || '').toLowerCase().replace(/[^a-z]/g, ''));
  const column = names => labels.findIndex(label => names.includes(label));
  const fields = {
    firstName:column(['name','firstname','givenname']),
    surname:column(['surname','lastname','familyname']),
    email:column(['email','emailaddress','etaemail','etaemailaddress','etacollegeemail']),
    programmes:column(['programme','programmes','program','programs','programmenames','programmecodes']),
    campus:column(['campus','region'])
  };
  if (Object.entries(fields).some(([key, index]) => key !== 'campus' && index < 0)) throw new Error('bad_lecturer_header');
  return body.map(row => Object.fromEntries(Object.entries(fields).map(([key, index]) => [key, String(row[index] || '').trim()])));
}

function previewLecturerImport(rows) {
  staffImportRows = lecturerImportRows(rows);
  if (!staffImportRows.length || staffImportRows.length > 500) throw new Error('bad_lecturer_rows');
  setMsg($('k-import-msg'), staffImportRows.length + ' lecturer rows ready to upload.');
}

$('k-import-paste').addEventListener('input', event => {
  $('k-import-file').value = '';
  staffImportRows = [];
  $('k-import-issues').replaceChildren();
  const value = event.currentTarget.value;
  if (!value.trim()) return setMsg($('k-import-msg'), '');
  try {
    previewLecturerImport(tableRows(value));
  } catch (error) {
    staffImportRows = [];
    setMsg($('k-import-msg'), ERR[error.message] || 'Include the header from the lecturer template.', 'err');
  }
});

$('k-import-file').addEventListener('change', async () => {
  const input = $('k-import-file'), file = input.files[0], message = $('k-import-msg');
  $('k-import-paste').value = '';
  staffImportRows = [];
  $('k-import-issues').replaceChildren();
  if (!file) return setMsg(message, '');
  setMsg(message, 'Reading file…');
  try {
    const rows = /\.xlsx$/i.test(file.name) ? await readXlsx(await file.arrayBuffer()) : tableRows(await file.text());
    if (input.files[0] !== file) return;
    previewLecturerImport(rows);
  } catch (error) {
    if (input.files[0] !== file) return;
    staffImportRows = [];
    setMsg(message, ERR[error.message] || 'The file could not be read. Use the lecturer Excel template or a CSV.', 'err');
  }
});

$('k-import-go').addEventListener('click', event => {
  const message = $('k-import-msg');
  if (!staffImportRows.length) return setMsg(message, 'Choose a lecturer Excel or CSV file, or paste the rows.', 'err');
  run(event.currentTarget, message, async () => {
    const result = apply(await API('bulkLecturers', staffImportRows, $('k-import-campus').value))._result;
    const skipped = result.issues.length;
    if (!skipped) clearLecturerImport();
    $('k-import-issues').replaceChildren(...result.issues.map(issue => h('li', { text:'Row ' + issue.row + ' · ' + issue.reason })));
    return result;
  }, result => [result.added + ' added', result.updated + ' updated', result.unchanged + ' already up to date', result.issues.length + ' skipped'].join(', ') + '.').catch(() => {});
});

$('k-import-template').addEventListener('click', () => {
  const rows = [['Code', 'Programme'], ...progs().map(programme => [programme.id, programme.name])];
  const book = XL.workbook([
    { name:'Lecturers', rows:[['Name','Surname','eta email','Programmes','Campus']], widths:[22,22,38,44,18] },
    { name:'Programme codes', rows, widths:[16,64] }
  ]);
  const link = h('a', { href:URL.createObjectURL(book), download:'eta WIL lecturer upload template.xlsx' });
  document.body.append(link);
  link.click();
  setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 3000);
});

function matchCourses(pid, cell) {
  const p = get('programmes', pid); if (!p || !String(cell).trim()) return [];
  const norm = x => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
  return String(cell).split(/[\/;|,]+/).map(t => norm(t)).filter(Boolean).map(t => (p.courses || []).find(c => norm(c.code) === t)).filter(Boolean).map(c => c.code);
}
function matchCampus(c) { if (!c) return ''; const l = c.toLowerCase(); return (S().campuses || []).find(x => x.toLowerCase() === l || x.toLowerCase() === 'eta ' + l || x.toLowerCase().replace('eta ', '') === l) || c; }
function preview() { PARSED = parseRows($('u-paste').value); $('u-preview').textContent = PARSED.length ? `${PARSED.length} student${PARSED.length === 1 ? '' : 's'} ready, e.g. ${PARSED.slice(0, 3).map(r => r.studentNo).join(', ')}` : ''; }
$('u-paste').addEventListener('input', preview);
$('u-file').addEventListener('change', async () => {
  const f = $('u-file').files[0]; if (!f) return;
  try {
    if (/\.xlsx$/i.test(f.name)) { const rows = await readXlsx(await f.arrayBuffer()); $('u-paste').value = rows.map(r => r.map(v => String(v == null ? '' : v).replace(/[\t\n\r]+/g, ' ')).join('\t')).join('\n'); }
    else $('u-paste').value = await f.text();
    preview();
  } catch (e) { setMsg($('u-msg'), 'Could not read that file. Save it as .xlsx (Excel workbook) or CSV and try again.', 'err'); }
});
// Reads the first sheet of an .xlsx file in the browser (an .xlsx file is a zip of XML parts).
async function readXlsx(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
  let eocd = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not_xlsx');
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const ents = {};
  for (let k = 0; k < n; k++) { const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true); ents[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { meth, csz, off }; p += 46 + nl + xl + cl; }
  const read = async name => { const e = ents[name]; if (!e) return null; const h0 = e.off, nl = dv.getUint16(h0 + 26, true), xl = dv.getUint16(h0 + 28, true), data = u8.subarray(h0 + 30 + nl + xl, h0 + 30 + nl + xl + e.csz);
    if (e.meth === 0) return dec.decode(data);
    const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return await new Response(ds).text(); };
  const xml = t => new DOMParser().parseFromString(t, 'application/xml');
  const sst = []; const ss = await read('xl/sharedStrings.xml');
  if (ss) [...xml(ss).getElementsByTagName('si')].forEach(si => sst.push([...si.getElementsByTagName('t')].map(t => t.textContent).join('')));
  let sheet = 'xl/worksheets/sheet1.xml';
  const wb = await read('xl/workbook.xml'), rels = await read('xl/_rels/workbook.xml.rels');
  if (wb && rels) { const first = xml(wb).getElementsByTagName('sheet')[0]; const rid = first && (first.getAttribute('r:id') || first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    const rel = [...xml(rels).getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === rid); if (rel) { const tg = rel.getAttribute('Target').replace(/^\//, ''); sheet = tg.startsWith('xl/') ? tg : 'xl/' + tg; } }
  const sx = await read(sheet); if (!sx) throw new Error('no_sheet');
  const colIx = ref => { const m = /^([A-Z]+)/.exec(ref || ''); let c = 0; if (m) for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };
  return [...xml(sx).getElementsByTagName('row')].map(row => { const out = []; [...row.getElementsByTagName('c')].forEach((c, k) => { const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], ix = c.getAttribute('r') ? colIx(c.getAttribute('r')) : k;
    out[ix] = t === 's' ? (sst[Number(v && v.textContent)] || '') : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map(x => x.textContent).join('') : (v ? v.textContent : ''); }); for (let k = 0; k < out.length; k++) if (out[k] == null) out[k] = ''; return out; }).filter(r => r.some(x => String(x).trim()));
}
$('u-tpl').addEventListener('click', () => {
  const head = isLecturer() ? ['Student number', 'Email'] : ['Student number', 'Year', 'Campus', 'Email', 'Courses (optional)'];
  const how = isLecturer()
    ? [['How to fill in the Students sheet'], ['Use one file per class. Enter a student number and the approved student email in each row. Format student numbers as Text to preserve leading zeroes.'], ['In the tracker, select the class, choose this file and click Upload students.']]
    : [['How to fill in the Students sheet'], ['One file per programme: choose the programme on the upload screen.'], ['Student number is required. Uploading the same number again updates that student within your access.'], ['Year: 1, 2 or 3. Campus: one of the campuses below. Empty Year or Campus = the default chosen on the upload screen.'], ['Email: optional for import. Provide the approved email before a student creates an account.'], ['Courses: leave empty = all courses of the programme; or list course codes separated by / (e.g. SESC 1 30 / SESC 1 51).'], ['Then choose this file on the upload screen (Excel or CSV file) and click Upload students.']];
  const blob = XL.workbook([{ name: 'Students', rows: [head], widths: isLecturer() ? [22, 40] : [18, 7, 14, 32, 34] }, { name: 'How to', rows: how, widths: [110] }]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'eta WIL students upload template.xlsx'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
});
function rosterResult(result) {
  return [
    result.added + ' added',
    result.updated + ' updated',
    result.unchanged ? result.unchanged + ' already in class' : '',
    result.skipped ? result.skipped + ' skipped (missing, duplicate or conflicting details)' : ''
  ].filter(Boolean).join(', ') + '.';
}
$('u-go').addEventListener('click', ev => {
  preview();
  if (!PARSED.length) return setMsg($('u-msg'), 'Paste rows or choose an Excel or CSV file first.', 'err');
  const scope = rosterClass();
  run(ev.currentTarget, $('u-msg'), async () => {
    const result = apply(await API('bulkStudents', A(), $('u-prog').value, PARSED, {
      year:$('u-year').value, campus:$('u-campus').value, courseCode:scope?.courseCode
    }))._result;
    if (!result.skipped) {
      $('u-paste').value = '';
      $('u-file').value = '';
      preview();
    }
    return result;
  }, rosterResult);
});
$('one-prog').addEventListener('change', () => courseChecks($('one-courses'), $('one-prog').value, []));
$('one-go').addEventListener('click', ev => {
  const scope = rosterClass();
  const row = { studentNo:$('one-no').value, year:$('one-year').value, campus:$('one-campus').value,
    email:$('one-email').value.trim(), courses:scope ? [scope.courseCode] : pickedCourses($('one-courses')) };
  if (!$('one-prog').value) return setMsg($('one-msg'), 'Choose the programme.', 'err');
  if (!row.studentNo.trim()) return setMsg($('one-msg'), 'Type the student number.', 'err');
  if (scope && (!$('one-email').checkValidity() || !row.email)) return setMsg($('one-msg'), ERR.bad_email, 'err');
  run(ev.currentTarget, $('one-msg'), async () => {
    const result = apply(await API('bulkStudents', A(), $('one-prog').value, [row], { courseCode:scope?.courseCode }))._result;
    if (result.skipped) throw new Error('bad_student_number_access');
    ['one-no', 'one-email'].forEach(id => $(id).value = '');
    if (!scope) courseChecks($('one-courses'), $('one-prog').value, []);
    return result;
  }, rosterResult);
});
// ================= EXPORT =================
const XL = (() => {
const enc = new TextEncoder();
const XD = '<' + '?xml version="1.0" encoding="UTF-8" standalone="yes"?' + '>'; // built from parts: Google's page loader breaks on the literal text

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
const parts = [], central = []; let off = 0;
for (const [name, text] of files) {
const nb = enc.encode(name), data = text instanceof Uint8Array ? text : enc.encode(text), crc = crc32(data);
const h = new DataView(new ArrayBuffer(30));
h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true);
parts.push(new Uint8Array(h.buffer), nb, data);
const c = new DataView(new ArrayBuffer(46));
c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
central.push(new Uint8Array(c.buffer), nb);
off += 30 + nb.length + data.length;
}
const csize = central.reduce((s, p) => s + p.length, 0);
const e = new DataView(new ArrayBuffer(22));
e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
return new Blob([...parts, ...central, new Uint8Array(e.buffer)]);
}
const esc = v => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
function sheet(rows, widths) {
const cols = rows[0].length, last = col(cols - 1) + rows.length;
const body = rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((v, ci) => {
const ref = col(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : '';
if (typeof v === 'number') return `<c r="${ref}"${st}><v>${v}</v></c>`;
return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(v == null ? '' : v)}</t></is></c>`;
}).join('') + '</row>').join('');
return XD + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
+ '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
+ '<cols>' + widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>'
+ `<sheetData>${body}</sheetData>` + (rows.length > 1 ? `<autoFilter ref="A1:${last}"/>` : '') + '</worksheet>';
}
function workbook(sheets) {
const files = [];
files.push(['[Content_Types].xml', XD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>']);
files.push(['_rels/.rels', XD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
files.push(['xl/workbook.xml', XD + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets>' + sheets.map((s, i) => s.rows.length > 1 ? `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(s.name)}'!$A$1:$${col(s.rows[0].length - 1)}$${s.rows.length}</definedName></definedNames>` : '').join('').replace(/<\/definedNames><definedNames>/g, '') + '</workbook>']);
files.push(['xl/_rels/workbook.xml.rels', XD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`]);
files.push(['xl/styles.xml', XD + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF5A55AE"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
sheets.forEach((s, i) => files.push([`xl/worksheets/sheet${i + 1}.xml`, sheet(s.rows, s.widths)]));
return zip(files);
}
return { workbook, zip };
})();

$('x-xlsx').addEventListener('click', ev => run(ev.currentTarget, $('x-msg'), async () => {
  const d10 = x => x ? String(x).slice(0, 10) : '';
  const s1 = [['Student number', 'Campus', 'Programme', 'Year', 'Host site', 'Orientation', 'Contract', 'Supervisor', 'Required hrs', 'Approved hrs', 'Pending hrs', '% complete', 'WIL status', 'Risk', 'Mid-point review', 'Mid feedback', 'End-point review', 'End feedback', 'Notes']];
  list('students').filter(s => !s.archived).sort((a, b) => studentLabel(a).localeCompare(studentLabel(b))).forEach(s => { const x = stuStats(s), p = s.partnerId && get('partners', s.partnerId); s1.push([s.studentNo || '', s.campus || '', progName(s.programmeId), s.year || 1, p ? p.name : '', s.orientation || '', s.contract || '', s.supervisor || '', x.req || '', r1(x.appr), r1(x.pend), x.pct == null ? '' : Math.round(x.pct * 100) / 100, x.status, s.risk || '', d10(s.midDate), s.midFeedback || '', d10(s.endDate), s.endFeedback || '', s.notes || '']); });
  const s2 = [['Student number', 'Campus', 'Programme', 'Year', 'Course', 'WIL activity', 'WIL type', 'Date', 'Sessions', 'Hours each', 'Hours', 'Where', 'Workplace', 'Mentor / supervisor', 'Mentor phone', 'Mentor email', 'Status', 'Reviewed by', 'Reviewed on', 'Reflection', 'Relevance (1-5)', 'Learning (1-5)', 'Organisation (1-5)', 'Student rating comment', 'Staff comments', 'Logged on']];
  list('logs').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).forEach(l => { const s = get('students', l.studentId) || {}, a = logAct(l), p = l.partnerId && get('partners', l.partnerId), r = l.studentRating || {}; s2.push([s.studentNo || '', s.campus || '', progName(s.programmeId), s.year || 1, courseLabel(s.programmeId, l.courseCode || a.courseCode), (a.title || '') + (a.own ? ' (own)' : ''), a.wilType || '', d10(l.date), l.sessions || 1, l.hoursEach || '', l.hours || 0, locText(l), p ? p.name : (l.workplace || ''), l.mentorName || '', l.mentorPhone || '', l.mentorEmail || '', l.status, l.reviewedBy || '', d10(l.reviewedAt), l.reflection || '', r.relevance || '', r.learning || '', r.organisation || '', r.note || '', (l.comments || []).map(c => c.by + ' (' + c.role + ', ' + d10(c.at) + '): ' + c.text).join(' | '), d10(l.createdAt)]); });
  const logs = list('logs'), rates = list('arate');
  const s3 = [['Programme', 'Course', 'WIL activity', 'WIL type', 'Campus', 'Period', 'Frequency', 'Delivery mode', 'Staff lead', 'Where', 'Partner / venue', 'Mentor / supervisor', 'Mentor phone', 'Mentor email', 'Planned students', 'Expected hrs', 'Status', 'Risk', 'Learning outcome', 'Instructions', 'Notes', 'Entries', 'Approved hrs', 'Old dashboard hrs', 'Student mean rating', 'Staff mean rating', 'Created by']];
  list('activities').forEach(a => { const ls = logs.filter(l => l.activityId === a.id), p = a.partnerId && get('partners', a.partnerId); const sm = mean(ls.map(l => rMean(l.studentRating)).filter(x => x != null)), tm = mean(rates.filter(r => r.activityId === a.id).map(rMean).filter(x => x != null)); s3.push([progName(a.programmeId), courseLabel(a.programmeId, a.courseCode), a.title, a.wilType || '', a.campus || 'All campuses', a.period || '', a.frequency || '', a.deliveryMode || '', a.staffLead || '', locText(a), p ? p.name : (a.venue || ''), a.mentorName || '', a.mentorPhone || '', a.mentorEmail || '', a.plannedStudents == null ? '' : a.plannedStudents, a.plannedHours == null ? '' : a.plannedHours, (a.archived ? 'Removed; ' : '') + (a.status || ''), a.risk || '', a.learningOutcome || '', a.description || '', a.notes || '', ls.length, r1(ls.filter(l => l.status === 'approved').reduce((t, l) => t + (Number(l.hours) || 0), 0)), a.legacyHours || '', sm == null ? '' : Math.round(sm * 100) / 100, tm == null ? '' : Math.round(tm * 100) / 100, a.createdBy || '']); });
  const s4 = [['Organisation / individual', 'Type', 'Contact person', 'Email', 'Mobile', 'Position', 'Campus', 'Town', 'Streams', 'WIL types offered', 'Max capacity', 'Site approval status', 'Signed agreement', 'Agreement expiry', 'Guest speaker topic', 'Delivery mode', 'Priority', 'Notes', 'Added by']];
  list('partners').forEach(p => s4.push([p.name, p.type || '', p.contact || '', p.email || '', p.mobile || '', p.position || '', p.campus || '', p.town || '', p.streams || '', p.wilTypes || '', p.capacity == null ? '' : p.capacity, p.siteStatus || '', p.agreement || '', p.agreementExpiry || '', p.speakerTopic || '', p.deliveryMode || '', p.priority || '', p.notes || '', p.addedBy || '']));
  const s5 = [['Rater group', 'Rater', 'Campus', 'Programme', 'Course', 'WIL activity', 'WIL type', 'Relevance (1-5)', 'Learning (1-5)', 'Organisation (1-5)', 'Mean', 'Comment', 'Date']];
  logs.filter(l => l.studentRating).forEach(l => { const s = get('students', l.studentId) || {}, a = get('activities', l.activityId) || {}, r = l.studentRating; s5.push(['Student', s.studentNo || 'student', s.campus || '', progName(a.programmeId), a.courseCode || '', a.title || '', a.wilType || '', r.relevance || '', r.learning || '', r.organisation || '', Math.round((rMean(r) || 0) * 100) / 100, r.note || '', d10(l.createdAt)]); });
  rates.forEach(r => { const a = get('activities', r.activityId) || {}; s5.push([r.role === 'lecturer' ? 'Lecturer' : 'Coordinator', r.by, a.campus || 'All campuses', progName(a.programmeId), a.courseCode || '', a.title || '', a.wilType || '', r.relevance || '', r.learning || '', r.organisation || '', Math.round((rMean(r) || 0) * 100) / 100, r.note || '', d10(r.at)]); });
  const evRows = k => { const its = evItems(k), ops = evOpens(k); const rows = [['Campus', 'Programme', 'Year', 'Course'].concat(k === 'lecturer' ? ['Lecturer'] : [], ['Submitted'], its.map((it, i) => (i + 1) + '. ' + it.t), ops)];
    list('evals').filter(e => e.kind === k).sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach(e => rows.push([e.campus || '', progName(e.programmeId), e.year || 1, courseLabel(e.programmeId, e.courseCode)].concat(k === 'lecturer' ? [e.lecturer || ''] : [], [d10(e.at)], its.map((it, i) => it.s[(e.r || [])[i] - 1] || ''), ops.map((q, j) => (e.o || [])[j] || '')))); return rows; };
  const blob = XL.workbook([{ name: 'Students', rows: s1, widths: [18, 16, 34, 6, 24, 10, 10, 18, 10, 10, 10, 10, 12, 8, 12, 30, 12, 30, 24] }, { name: 'WIL entries', rows: s2, widths: [18, 14, 30, 6, 34, 34, 18, 11, 8, 9, 8, 24, 24, 18, 18, 26, 12, 20, 12, 60, 9, 9, 9, 30, 50, 11] }, { name: 'WIL activities', rows: s3, widths: [30, 34, 36, 18, 16, 16, 12, 12, 16, 24, 9, 9, 12, 8, 30, 40, 24, 8, 10, 10, 10, 10, 18] }, { name: 'Partners', rows: s4, widths: [28, 12, 22, 28, 16, 18, 14, 14, 16, 18, 9, 14, 10, 12, 20, 12, 9, 24, 20] }, { name: 'Ratings', rows: s5, widths: [12, 18, 14, 30, 12, 34, 18, 9, 9, 9, 7, 40, 11] }, { name: 'Course evaluations', rows: evRows('course'), widths: [14, 30, 6, 34, 11].concat(evItems('course').map(() => 18), evOpens('course').map(() => 40)) }, { name: 'Lecturer evaluations', rows: evRows('lecturer'), widths: [14, 30, 6, 34, 22, 11].concat(evItems('lecturer').map(() => 16), evOpens('lecturer').map(() => 50)) }]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `eta WIL tracker ${new Date().toISOString().slice(0, 10)}.xlsx`; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}, 'Excel file downloaded.'));
// ================= COURSE AND LECTURER EVALUATIONS =================
// Questions as on the eta "Student course evaluation" and "Evaluate your academic lecturer" forms.
const SC_SAT = ['Not satisfied', 'Somewhat satisfied', 'Satisfied', 'Very satisfied'];
const SC_EASE = ['Very difficult', 'Difficult', 'Easy', 'Very easy'];
const SC_AGREE = ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'];
const EVQ = {
  course: [
    { t: 'Content, resources, topics and learning activities', p: 'Please rate your satisfaction regarding the content, resources, topics, and the learning activities.', s: SC_SAT, items: [
      'The expected course content and resources were included.', 'The content was arranged in a clear and logical way.', 'The expected topics were included.', 'A variety of learning activities were included.',
      'The content, resources and learning activities guided me to achieve the learning outcomes.', 'The learning activities were relevant to the assessment tasks.', 'The workload of the learning activities manageable.'],
      open: ['What part of the course did you find useful and interesting? Briefly state why.', 'What part of the course did you NOT find useful and interesting? Briefly state why.'] },
    { t: 'Assessments', p: 'Please rate your satisfaction regarding the assessments.', s: SC_SAT, items: [
      'The assessments were about real-world scenarios.', 'The assessments helped to apply your knowledge and skills learned in this course.', 'The workload of the assessments were manageable.'],
      open: ['Which assessments did you find useful and interesting? Briefly state why.', 'Which assessments did you NOT find useful and interesting? Briefly state why.'] },
    { t: 'Navigation', p: 'Please rate the following regarding the navigation.', s: SC_EASE, items: [
      'The ease of navigation of etaConnect.', 'The ease of navigation to submit learning activities and tasks.'],
      open: ['What aspects of the navigation and technical support was challenging?'] }],
  lecturer: [
    { t: 'Preparation', p: "The following statements relate your academic lecturer's preparation to implement the course.", s: SC_AGREE, items: [
      'Your lecturer explained how the program would be rolled out and also went through the online etaConnect course site with you.', 'Your lecturer provided a timetable for you to follow.'] },
    { t: 'Teaching methods', p: 'The following statements relate to the teaching methods of your academic lecturer.', s: SC_AGREE, items: [
      'Your lecturer is committed to teaching times, and keeps to the timetable.', 'Your lecturer uses the teaching times well, and you are engaged.', 'Your lecturer creates interest and adds value to the subject.',
      'Your lecturer explains the relevance of what you are learning.', 'Your lecturer is creative and organised in providing material and content.', 'Your lecturer demonstrates acceptance of student ideas and comments.',
      'Your lecturer takes into account the individual differences of students.', 'Your lecturer uses various teaching aids and methods of teaching.', 'Your lecturer is comfortable using technology in teaching.',
      'Your lecturer uses different digital technologies to present the content (slide show, webinars, videos etc.)'] },
    { t: 'Practical learning and WIL', p: 'The following statements relate to the practical learning and your work-integrated learning experience provided by your academic lecturer.', s: SC_AGREE, items: [
      'Your lecturer uses real-world examples for practical application activities (examples role plays, simulations etc).', 'Your lecturer regularly implements practical learning activities where you need to apply your knowledge.',
      'Your lecturer organises practical learning opportunities (such as field trips)', 'Your lecturer assists in the management and organisation of your work placement.',
      'Your lecturer includes practical activities (such as presentations) as learning activities to develop your professional skills to enter the job market.', 'Your lecturer uses cases and problem-based activities in the class.',
      'Your lecturer guides you how to implement your WIL hours'] },
    { t: 'Assessments', p: 'The following questions relate to the management and marking of assessments.', s: SC_AGREE, items: [
      'Your lecturer is professional in their approach to assessment and assignment hand-in.', 'Your lecturer marks assessments and gives them back to students within the appropriate time.',
      'Your lecturer keeps to the assessment dates.', 'Your lecturer assesses student performance fairly and subjectively.', 'Your lecturer provides opportunities for feedback about assessments.',
      'Your lecturer prepares you well for upcoming assessments.'] },
    { t: 'Social skills', p: 'The following statements relate to the social skills of your lecturer.', s: SC_AGREE, items: [
      "Your lecturer follows up on students' attendance and absenteeism.", 'Your lecturer deals with students in a respectful manner.', "Your lecturer's behaviour is appropriate for their position.",
      'Your lecturer is committed to class hours.', 'Your lecturer is available for student consultation.', 'Your provides a learning environment that is interesting and motivating.'],
      open: ['What did you like BEST about your Academic Lecturer - provide two examples.', 'What did you like LEAST about your Academic Lecturer - provide two examples.'] }]
};
const evItems = kind => EVQ[kind].flatMap(sec => sec.items.map(t => ({ t, s: sec.s, sec: sec.t })));
const evOpens = kind => EVQ[kind].flatMap(sec => sec.open || []);
const EVNAME = { course: 'Course evaluation', lecturer: 'Lecturer evaluation' };
let evKind = '', evEditing = null;
let EV_TODO = 0;
function evTodo(s) { const p = get('programmes', s.programmeId), only = stuCourses(s), yr = Number(s.year || 1); const cs = p ? (p.courses || []).filter(c => only ? only.includes(c.code) : Number(c.year) === yr) : []; const done = new Set(myEvals(s).filter(e => e.kind === 'course').map(e => e.courseCode)); return cs.filter(c => !done.has(c.code)).length; }
$('ev-remind-go').addEventListener('click', () => go('myeval'));
function myEvals(s) { return list('evals').filter(e => e.studentId === s.id); }
function renderEvals(s) {
  $('ev-lects').replaceChildren(...(D._lecturers || []).map(n => h('option', { value: n })));
  const mine = myEvals(s).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const p = get('programmes', s.programmeId), yr = Number(s.year || 1);
  const only = stuCourses(s);
  const yearCourses = p ? (p.courses || []).filter(c => only ? only.includes(c.code) : Number(c.year) === yr) : [];
  const done = new Set(mine.filter(e => e.kind === 'course').map(e => e.courseCode));
  const todo = yearCourses.filter(c => !done.has(c.code));
  $('ev-todo').textContent = yearCourses.length ? (todo.length ? `Courses this year still to evaluate (${todo.length} of ${yearCourses.length}): ` + todo.map(c => c.code).join(', ') : `You have evaluated all ${yearCourses.length} courses for this year. Thank you!`) : '';
  $('ev-list').replaceChildren(...mine.map(e => h('div', { class: 'entry' }, h('div', { class: 'top' },
    h('div', null, h('b', { text: EVNAME[e.kind] }), h('span', { class: 'kind', text: ' · ' + courseLabel(s.programmeId, e.courseCode) + (e.lecturer ? ' · ' + e.lecturer : '') + ' · ' + fmtDate(e.at) })),
    h('div', { class: 'actions' }, h('span', { class: 'badge b-approved', text: 'Submitted' }), h('button', { type: 'button', class: 'small', text: 'Change', onclick: () => openEval(e.kind, e) }))))));
}
function openEval(kind, e) {
  const s = get('students', curStudent); if (!s) return;
  evKind = kind; evEditing = e || null;
  $('ev-form').classList.remove('hidden');
  $('ev-title').textContent = (e ? 'Change your ' : '') + EVNAME[kind].toLowerCase().replace(/^./, c => e ? c : c.toUpperCase());
  fill($('ev-course'), courseOpts(s.programmeId, 'Choose the course', Number(s.year || 1), stuCourses(s)), false);
  $('ev-course').value = e ? e.courseCode : '';
  fill($('ev-campus'), campusOpts('Choose your campus'), false); $('ev-campus').value = (e && e.campus) || s.campus || '';
  $('ev-lect-wrap').classList.toggle('hidden', kind !== 'lecturer'); $('ev-lect').value = e ? e.lecturer || '' : '';
  let qi = 0, oi = 0;
  $('ev-qs').replaceChildren(...EVQ[kind].map(sec => h('div', { class: 'evsec' }, h('h3', { text: sec.t }), h('p', { class: 'muted', text: sec.p + ' Choose one answer for each statement.' }),
    ...sec.items.map(t => { const i = qi++; return h('div', { class: 'likert' }, h('div', { class: 'q', text: (i + 1) + '. ' + t }), h('div', { class: 'opts' }, ...sec.s.map((lab, k) => h('label', null, h('input', { type: 'radio', name: 'evq' + i, value: String(k + 1), checked: e && e.r && e.r[i] === k + 1 ? true : null }), document.createTextNode(lab))))); }),
    ...(sec.open || []).map(t => { const j = oi++; const ta = h('textarea', { 'data-o': String(j), maxlength: '3000', placeholder: 'Type your answer here' }); ta.value = e && e.o ? e.o[j] || '' : ''; return h('label', null, t, ta); }))));
  setMsg($('ev-msg'), '');
  $('ev-form').scrollIntoView({ behavior: 'smooth' });
}
$('ev-new-c').addEventListener('click', () => openEval('course'));
$('ev-new-l').addEventListener('click', () => openEval('lecturer'));
$('ev-cancel').addEventListener('click', () => { $('ev-form').classList.add('hidden'); evKind = ''; evEditing = null; });
$('ev-save').addEventListener('click', ev => {
  const n = evItems(evKind).length, r = [];
  for (let i = 0; i < n; i++) { const c = document.querySelector(`#ev-qs input[name="evq${i}"]:checked`); r.push(c ? Number(c.value) : 0); }
  if (!$('ev-course').value) return setMsg($('ev-msg'), 'Choose the course.', 'err');
  if (evKind === 'lecturer' && !$('ev-lect').value.trim()) return setMsg($('ev-msg'), "Type your lecturer's name.", 'err');
  const missing = r.map((x, i) => x ? 0 : i + 1).filter(Boolean);
  if (missing.length) return setMsg($('ev-msg'), 'Please answer every statement. Still open: ' + missing.slice(0, 12).join(', ') + (missing.length > 12 ? '…' : '') + '.', 'err');
  const o = [...document.querySelectorAll('#ev-qs textarea')].map(t => t.value);
  if (!$('ev-campus').value) return setMsg($('ev-msg'), 'Choose your campus.', 'err');
  const d = { studentId: curStudent, campus: $('ev-campus').value, courseCode: $('ev-course').value, lecturer: $('ev-lect').value, r, o };
  run(ev.currentTarget, $('ev-msg'), async () => { apply(await API('saveEval', A(), evKind, d)); $('ev-form').classList.add('hidden'); evKind = ''; evEditing = null; }, 'Thank you! Your evaluation is saved.');
});
// ---------- staff: evaluation results ----------
const lectKey = n => String(n || '').trim().toLowerCase().replace(/\s+/g, ' ');
function evFiltered() {
  const k = $('e-kind').value, cm = $('e-campus').value, pg = $('e-prog').value, co = $('e-course').value, le = $('e-lect').value;
  return list('evals').filter(e => e.kind === k && (!cm || e.campus === cm) && (!pg || e.programmeId === pg) && (!co || e.courseCode === co) && (k !== 'lecturer' || !le || lectKey(e.lecturer) === le));
}
function renderEvPreview(k) {
  let qi = 0;
  $('e-prev').replaceChildren(h('h3', { text: EVNAME[k] + ' (preview: nothing is saved)' }), h('div', { class: 'form' }, h('label', null, 'Campus', h('select', { disabled: true }, h('option', { text: 'Student chooses their campus' }))), h('label', null, 'Course', h('select', { disabled: true }, h('option', { text: 'Student chooses the course' }))), k === 'lecturer' ? h('label', null, "Lecturer's name", h('input', { disabled: true, placeholder: 'Student types the name' })) : null),
    ...EVQ[k].map(sec => h('div', { class: 'evsec' }, h('h3', { text: sec.t }), h('p', { class: 'muted', text: sec.p + ' Choose one answer for each statement.' }),
      ...sec.items.map(t => { const i = qi++; return h('div', { class: 'likert' }, h('div', { class: 'q', text: (i + 1) + '. ' + t }), h('div', { class: 'opts' }, ...sec.s.map(lab => h('label', null, h('input', { type: 'radio', name: 'prev-' + k + i }), document.createTextNode(lab))))); }),
      ...(sec.open || []).map(t => h('label', null, t, h('textarea', { placeholder: 'Type your answer here', style: 'min-height:130px' })))))
  );
}
function renderEvalRes() {
  fill($('e-campus'), campusOpts('All campuses')); fill($('e-prog'), progOpts('All programmes')); fill($('e-course'), courseOpts($('e-prog').value, 'All courses'));
  const k = $('e-kind').value;
  const names = {}; list('evals').filter(e => e.kind === 'lecturer').forEach(e => { const key = lectKey(e.lecturer); if (key && !names[key]) names[key] = e.lecturer.trim(); });
  fill($('e-lect'), [{ value: '', text: 'All lecturers' }].concat(Object.keys(names).sort().map(key => ({ value: key, text: names[key] }))));
  $('e-lect-wrap').classList.toggle('hidden', k !== 'lecturer');
  if ($('e-prev').dataset.k !== k) { $('e-prev').dataset.k = k; renderEvPreview(k); }
  const ev = evFiltered(), items = evItems(k), opens = evOpens(k);
  const all = ev.flatMap(e => e.r || []);
  const pos = arr => arr.length ? arr.filter(x => x >= 3).length / arr.length : null;
  const pct = x => x == null ? '—' : Math.round(x * 100) + '%';
  $('e-tiles').replaceChildren(...[['Evaluations', ev.length, 'c1'], ['Overall positive (top two answers)', pct(pos(all)), 'c4'], ['Overall mean (1 to 4)', all.length ? mean(all).toFixed(2) : '—', 'c2'], [k === 'course' ? 'Courses evaluated' : 'Lecturers evaluated', k === 'course' ? new Set(ev.map(e => e.programmeId + e.courseCode)).size : new Set(ev.map(e => lectKey(e.lecturer))).size, 'c6']]
    .map(([l, v, c]) => h('div', { class: 'tile' }, h('div', { class: 'lbl', text: l }), h('div', { class: 'big ' + c, text: v }))));
  let sec = '';
  $('e-rows').replaceChildren(...items.flatMap((it, i) => {
    const v = ev.map(e => (e.r || [])[i]).filter(x => x >= 1), rows = [];
    if (it.sec !== sec) { sec = it.sec; rows.push(h('tr', null, h('td', { colspan: '8', style: 'color:var(--yellow);font-weight:700' , text: it.sec }))); }
    const cnt = [1, 2, 3, 4].map(n => v.filter(x => x === n).length);
    rows.push(h('tr', null, h('td', { text: (i + 1) + '. ' + it.t }), ...cnt.map(n => h('td', { class: 'num', text: v.length ? n + ' (' + Math.round(n * 100 / v.length) + '%)' : '—' })), h('td', { class: 'num', text: v.length ? mean(v).toFixed(2) : '—' }), h('td', { class: 'num', text: pct(pos(v)) }), h('td', { class: 'num', text: v.length })));
    return rows;
  }));
  $('e-scale').textContent = 'Answer columns, low to high: ' + [...new Set(EVQ[k].map(s => s.s.join(' / ')))].join('; and for navigation: ');
  $('e-comments').replaceChildren(...opens.map((q, j) => {
    const ans = ev.filter(e => (e.o || [])[j] && e.o[j].trim().length > 1);
    return h('details', null, h('summary', { text: q + ' (' + ans.length + ')' }), h('div', { class: 'sec', style: 'margin-top:8px' }, ...ans.map(e => h('div', { class: 'comment' }, h('div', { text: e.o[j] }), h('span', { class: 'kind', text: [e.campus, progCode(e.programmeId) + ' Yr ' + (e.year || 1), e.courseCode, e.lecturer, fmtDate(e.at)].filter(Boolean).join(' · ') })))));
  }));
}
const setEK = k => { $('e-kind').value = k; $('e-k-course').classList.toggle('primary', k === 'course'); $('e-k-lect').classList.toggle('primary', k === 'lecturer'); renderEvalRes(); };
$('e-k-course').addEventListener('click', () => setEK('course')); $('e-k-lect').addEventListener('click', () => setEK('lecturer'));
function evSheet(k) { const d10 = x => x ? String(x).slice(0, 10) : ''; const its = evItems(k), ops = evOpens(k); const rows = [['Campus', 'Programme', 'Year', 'Course'].concat(k === 'lecturer' ? ['Lecturer'] : [], ['Submitted'], its.map((it, i) => (i + 1) + '. ' + it.t), its.map((it, i) => 'Q' + (i + 1) + ' score (1-4)'), ops)];
  list('evals').filter(e => e.kind === k).sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach(e => rows.push([e.campus || '', progName(e.programmeId), e.year || 1, courseLabel(e.programmeId, e.courseCode)].concat(k === 'lecturer' ? [e.lecturer || ''] : [], [d10(e.at)], its.map((it, i) => it.s[(e.r || [])[i] - 1] || ''), its.map((it, i) => (e.r || [])[i] || ''), ops.map((q, j) => (e.o || [])[j] || ''))));
  return rows; }
$('e-xlsx').addEventListener('click', () => {
  const w = k => [14, 30, 6, 34].concat(k === 'lecturer' ? [22] : [], [11], evItems(k).map(() => 16), evItems(k).map(() => 8), evOpens(k).map(() => 50));
  const blob = XL.workbook([{ name: 'Course evaluations', rows: evSheet('course'), widths: w('course') }, { name: 'Lecturer evaluations', rows: evSheet('lecturer'), widths: w('lecturer') }]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'eta evaluations ' + new Date().toISOString().slice(0, 10) + '.xlsx'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
});
['e-kind', 'e-campus', 'e-prog', 'e-course', 'e-lect'].forEach(id => $(id).addEventListener('change', () => { if (id === 'e-prog') $('e-course').value = ''; renderEvalRes(); }));
// ================= STAFF ACCOUNT =================
$('demo-go').addEventListener('click', ev => run(ev.currentTarget, $('demo-msg'), async () => {
  const r = await API('startDemo', A(), $('demo-prog').value, $('demo-year').value, $('demo-campus').value);
  curStudent = r.studentId; tab = 'me'; await refresh(); window.scrollTo(0, 0);
}, ''));
$('demo-exit').addEventListener('click', async ev => {
  const btn = ev.currentTarget; btn.disabled = true;
  try { await API('signOut'); } catch (e) {}
  curStudent = ''; tab = 'set'; await refresh().catch(() => {}); btn.disabled = false; window.scrollTo(0, 0);
});
$('demo-clear').addEventListener('click', ev => run(ev.currentTarget, $('demo-msg'), async () => { const v = await API('resetDemo', A()); apply(v); return v._result; }, x => 'Demo data removed (' + (x ? x.removed : 0) + ' records).'));
// ================= sign-in screen =================
function showView(v) {
  document.querySelectorAll('.av-view').forEach(f => f.classList.toggle('hidden', f.dataset.view !== v));
  const first = document.querySelector(`.av-view[data-view="${v}"] input:not([type=hidden]):not([type=checkbox])`);
  if (first && !document.body.classList.contains('booting')) setTimeout(() => { if (!first.value) first.focus(); else if (v === 'signin' && !$('l-password').value) $('l-password').focus(); }, 30);
}
function shake() { const l = document.querySelector('.login'); if (!l) return; l.classList.remove('shake'); void l.offsetWidth; l.classList.add('shake'); }
let firstCredentials = null;
function clearFirstPassword() {
  firstCredentials = null;
  ['first-password','first-password2'].forEach(id => { $(id).value = ''; $(id).dispatchEvent(new Event('input')); });
  $('first-account').textContent = '';
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
  const to = b.dataset.go || 'signin';
  if (to === 'signin') clearFirstPassword();
  document.querySelectorAll('.login .msg').forEach(m => setMsg(m, ''));
  showView(to);
}));
document.querySelectorAll('[data-eye]').forEach(b => b.addEventListener('click', () => {
  const inp = $(b.dataset.eye), show = inp.type === 'password';
  inp.type = show ? 'text' : 'password'; b.replaceChildren(icon(show ? 'eyeoff' : 'eye')); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  inp.focus({ preventScroll: true });
}));
const pwRules = { len: v => v.length >= 10, let: v => /[A-Za-z]/.test(v), num: v => /\d/.test(v) };
const pwOk = v => Object.values(pwRules).every(f => f(v)) && new TextEncoder().encode(v).length <= 72;
// A rough strength guide: length, mixed case, digits and symbols. The server only enforces the three rules.
function pwScore(v) {
  if (!v) return 0;
  let n = 0; if (v.length >= 10) n++; if (v.length >= 14) n++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) n++; if (/\d/.test(v)) n++; if (/[^A-Za-z0-9]/.test(v)) n++;
  if (!pwOk(v)) return 1;
  return Math.max(2, Math.min(4, n - 1));
}
document.querySelectorAll('.pwhint').forEach(p => { const inp = $(p.dataset.for); inp.addEventListener('input', () => p.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('met', pwRules[x.dataset.r](inp.value)))); });
document.querySelectorAll('.meter').forEach(m => { const inp = $(m.dataset.meter); inp.addEventListener('input', () => { const sc = pwScore(inp.value); m.dataset.s = String(sc); m.querySelector('span').textContent = ['', 'Too weak', 'Fair', 'Good', 'Strong'][sc]; }); });
document.querySelectorAll('.match').forEach(m => {
  const a = $(m.dataset.with), b = $(m.dataset.match);
  const sync = () => { if (!b.value) { m.classList.add('hidden'); return; } const same = a.value === b.value; m.classList.remove('hidden'); m.className = 'match ' + (same ? 'ok' : 'no'); m.replaceChildren(icon(same ? 'tick' : 'x'), document.createTextNode(same ? 'Passwords match' : 'Passwords do not match yet')); };
  a.addEventListener('input', sync); b.addEventListener('input', sync);
});
document.querySelectorAll('.caps').forEach(c => { const inp = $(c.dataset.caps); const chk = ev => { if (ev.getModifierState) c.classList.toggle('hidden', !ev.getModifierState('CapsLock')); }; inp.addEventListener('keydown', chk); inp.addEventListener('keyup', chk); inp.addEventListener('blur', () => c.classList.add('hidden')); });
// Remember only the email (never a password) when the person asks to stay signed in on this device.
const LAST_EMAIL = 'wilLastEmail';
try { const last = localStorage.getItem(LAST_EMAIL); if (last) { $('l-email').value = last; $('l-remember').checked = true; } } catch (e) {}
function rememberEmail(email, keep) { try { if (keep && email) localStorage.setItem(LAST_EMAIL, email); else localStorage.removeItem(LAST_EMAIL); } catch (e) {} }

function enterApp(isStaffAccount, name) {
  curStudent = ''; tab = isStaffAccount ? 'dash' : 'me';
  return refresh().then(() => toast(isStaffAccount ? 'Welcome back, ' + (name || 'colleague') + '.' : 'You are signed in.'));
}

$('v-signin').addEventListener('submit', ev => {
  ev.preventDefault();
  const email = $('l-email').value.trim(), password = $('l-password').value;
  if (!email || !password) { shake(); (email ? $('l-password') : $('l-email')).focus(); return setMsg($('l-msg'), ERR.missing_login, 'err'); }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { shake(); $('l-email').focus(); return setMsg($('l-msg'), ERR.bad_email, 'err'); }
  run($('l-go'), $('l-msg'), async () => {
    const remember = $('l-remember').checked;
    const r = await API('signIn', email, password, remember);
    $('l-password').value = '';
    rememberEmail(email, remember);
    if (r.firstSignIn) {
      firstCredentials = { email: r.email, temporary: password, remember };
      $('first-account').textContent = 'Your temporary password worked. Choose a personal password for ' + r.email + '.';
      showView('temporary');
      return;
    }
    await enterApp(r.staff, r.name);
  }, '').catch(e => { shake(); if (/wrong_password|too_many/.test(e.message)) $('l-password').focus(); });
});

$('v-temporary').addEventListener('submit', ev => {
  ev.preventDefault();
  if (!firstCredentials) return showView('signin');
  const password = $('first-password').value;
  if (!pwOk(password) || password === firstCredentials.temporary) { shake(); return setMsg($('first-msg'), ERR.bad_setup_password, 'err'); }
  if (password !== $('first-password2').value) { shake(); return setMsg($('first-msg'), 'The two passwords are not the same.', 'err'); }
  run($('first-go'), $('first-msg'), async () => {
    const result = await API('chooseFirstPassword', firstCredentials.email, firstCredentials.temporary, password, firstCredentials.remember);
    clearFirstPassword();
    $('l-email').value = result.email;
    if (result.signedIn) { await enterApp(result.staff, ''); toast('Your password is saved. Welcome to the WIL Tracker.'); return; }
    showView('signin');
    setMsg($('l-msg'), 'Password saved. Sign in with your new password.', 'good');
  }, '').catch(() => shake());
});

let setupToken = '';
$('v-setup').addEventListener('submit', ev => {
  ev.preventDefault();
  const password = $('staff-setup-password').value;
  if (!pwOk(password)) { shake(); return setMsg($('staff-setup-msg'), ERR.bad_setup_password, 'err'); }
  run($('staff-setup-go'), $('staff-setup-msg'), async () => {
    const result = await API('completeStaffSetup', setupToken, password);
    $('staff-setup-password').value = ''; setupToken = '';
    $('l-email').value = result.email; showView('signin');
    setMsg($('l-msg'), 'Your password is set. Sign in with your eta email to continue.', 'good');
    return result;
  }, '').catch(() => shake());
});

// ================= app shell: side menu, top bar, menus =================
const initialsOf = () => { const me = D._me || {}; return staff ? String(staff.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() : String(myEmail || me.email || 'S').replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase(); };
function renderSideCard() {
  const box = $('side-card');
  const s = isStudentIn() && get('students', curStudent);
  if (s) {
    const st = stuStats(s), pct = st.pct == null ? null : Math.min(100, Math.round(st.pct * 100));
    box.replaceChildren(h('span', { class: 'ring', style: '--p:' + (pct || 0), 'data-v': pct == null ? '—' : pct + '%' }), h('div', null, h('b', { text: fmtH(st.appr) + ' approved hrs' }), document.createTextNode(st.req ? 'of ' + fmtH(st.req) + ' required this year' : 'No hour target set yet')));
    return;
  }
  if (staff) {
    const where = staff.role === 'owner' ? 'All campuses' : staff.campus || 'No campus set';
    box.replaceChildren(h('span', { class: 't-ic tone-info', style: 'width:36px;height:36px;border-radius:10px;display:grid;place-items:center' }, icon(staff.role === 'lecturer' ? 'cap' : staff.role === 'owner' ? 'shield' : 'pin')), h('div', null, h('b', { text: ROLE_NAME[staff.role] || staff.role }), document.createTextNode(where)));
    return;
  }
  box.replaceChildren();
}
const isNarrow = () => matchMedia('(max-width:1024px)').matches;
function openSide() { document.body.classList.add('side-open'); $('menu-btn').setAttribute('aria-expanded', 'true'); setTimeout(() => { const on = $('nav').querySelector('.nv.on') || $('nav').querySelector('.nv'); if (on) on.focus({ preventScroll: true }); }, 60); }
function closeSide() { if (!document.body.classList.contains('side-open')) return; document.body.classList.remove('side-open'); $('menu-btn').setAttribute('aria-expanded', 'false'); }
$('menu-btn').addEventListener('click', openSide);
$('side-close').addEventListener('click', () => { closeSide(); $('menu-btn').focus(); });
$('scrim').addEventListener('click', closeSide);
function toggleMini() {
  if (isNarrow()) return;
  const mini = document.documentElement.classList.toggle('side-mini');
  try { localStorage.setItem('wilSideMini', mini ? '1' : '0'); } catch (e) {}
  $('side-collapse').setAttribute('aria-label', mini ? 'Expand menu' : 'Collapse menu'); $('side-collapse').title = mini ? 'Expand menu' : 'Collapse menu';
}
$('side-collapse').addEventListener('click', toggleMini);
if (document.documentElement.classList.contains('side-mini')) { $('side-collapse').setAttribute('aria-label', 'Expand menu'); $('side-collapse').title = 'Expand menu'; }

// ---- popovers (user menu and to-do bell) ----
const POPS = [['user-btn', 'user-menu'], ['bell-btn', 'bell-menu']];
function closeMenu() { POPS.forEach(([b, m]) => { $(m).classList.add('hidden'); $(b).setAttribute('aria-expanded', 'false'); }); }
POPS.forEach(([b, m]) => $(b).addEventListener('click', ev => {
  ev.stopPropagation();
  const wasOpen = !$(m).classList.contains('hidden');
  closeMenu();
  if (!wasOpen) { $(m).classList.remove('hidden'); $(b).setAttribute('aria-expanded', 'true'); const first = $(m).querySelector('button:not(.hidden)'); if (first && ev.detail === 0) first.focus(); }
}));
document.addEventListener('click', ev => { if (!$('user').contains(ev.target) && !$('bell').contains(ev.target)) closeMenu(); });
// Arrow keys move through an open menu.
POPS.forEach(([, m]) => $(m).addEventListener('keydown', ev => {
  if (!['ArrowDown', 'ArrowUp'].includes(ev.key)) return;
  const items = [...$(m).querySelectorAll('button')].filter(b => !b.closest('.hidden') && !b.disabled);
  const i = items.indexOf(document.activeElement); ev.preventDefault();
  (items[(i + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length] || items[0]).focus();
}));
$('home').addEventListener('click', () => { go(homeTab()); closeSide(); });

// ---- theme ----
const THEME_KEY = 'wilTheme';
const themeNow = () => { try { return localStorage.getItem(THEME_KEY) || 'system'; } catch (e) { return 'system'; } };
const darkNow = () => { const t = themeNow(); return t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches); };
function setTheme(t) {
  try { if (t === 'system') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch (e) {}
  if (t === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  syncTheme();
}
function syncTheme() {
  const t = themeNow();
  document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeSet === t)));
  $('theme-btn').replaceChildren(icon(darkNow() ? 'moon' : 'sun'));
  $('theme-btn').setAttribute('aria-label', darkNow() ? 'Switch to light theme' : 'Switch to dark theme'); $('theme-btn').title = $('theme-btn').getAttribute('aria-label');
}
document.querySelectorAll('[data-theme-set]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); setTheme(b.dataset.themeSet); }));
$('theme-btn').addEventListener('click', () => setTheme(darkNow() ? 'light' : 'dark'));
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme); } catch (e) {}
syncTheme();

// ---- to-do list: one source for the bell, the side counts and the "next steps" cards ----
function todoItems() {
  const out = [];
  if (!signedIn()) return out;
  const s = isStudentIn() && get('students', curStudent);
  if (s) {
    const mine = LOGS_BY_STU[s.id] || [];
    const back = mine.filter(l => l.status === 'rejected').length, waiting = mine.filter(l => l.status === 'pending').length, ev = evTodo(s);
    if (back) out.push({ ic: 'alert', tone: 'bad', title: back + ' entr' + (back === 1 ? 'y needs' : 'ies need') + ' changes', text: 'Read the comment, update the entry and submit it again.', go: () => { go('me'); setTimeout(() => $('me-logs').scrollIntoView({ behavior: 'smooth' }), 80); } });
    if (ev) out.push({ ic: 'star', tone: 'warn', title: ev + ' course evaluation' + (ev === 1 ? '' : 's') + ' to do', text: 'Anonymous: staff never see your name.', go: () => go('myeval') });
    if (waiting) out.push({ ic: 'hourglass', tone: 'info', title: waiting + ' entr' + (waiting === 1 ? 'y' : 'ies') + ' waiting for approval', text: 'Your coordinator will review ' + (waiting === 1 ? 'it' : 'them') + '. You can still edit while waiting.', go: () => go('me') });
  }
  if (staff) {
    if (isCoord()) {
      const p = pendingCount();
      if (p) out.push({ ic: 'approve', tone: 'warn', title: p + ' entr' + (p === 1 ? 'y' : 'ies') + ' waiting for approval', text: 'Approve hours or return them with a comment.', go: () => { $('r-status').value = 'pending'; go('rev'); } });
      const sites = list('partners').filter(x => x.siteStatus === 'In progress').length;
      if (sites) out.push({ ic: 'building', tone: 'purple', title: sites + ' workplace' + (sites === 1 ? '' : 's') + ' to approve', text: 'Students added these sites. Check and approve them.', go: () => { if ($('p-status').querySelector('option[value="In progress"]')) $('p-status').value = 'In progress'; go('par'); } });
    }
    if (isLecturer() && !myClasses().length) out.push({ ic: 'cap', tone: 'bad', title: 'Choose your classes', text: 'Pick the courses you teach to see your students and create activities.', go: () => go('classes') });
  }
  return out;
}
function todoButton(t, cls) {
  return h('button', { type: 'button', class: cls, onclick: () => { closeMenu(); closeSide(); t.go(); } }, h('span', { class: 't-ic tone-' + t.tone }, icon(t.ic)), h('div', null, h('b', { text: t.title }), h('small', { text: t.text })), cls.startsWith('qa-card') ? icon('right') : null);
}
function renderBell() {
  const items = todoItems();
  const n = items.length;
  $('bell-n').textContent = String(n); $('bell-n').classList.toggle('hidden', !n);
  $('bell-btn').setAttribute('aria-label', n ? 'To-do list, ' + n + ' item' + (n === 1 ? '' : 's') : 'To-do list, nothing to do');
  $('bell-list').replaceChildren(...(n ? items.map(t => todoButton(t, 'todo')) : [h('div', { class: 'bell-empty' }, icon('check'), h('b', { text: 'You are all caught up' }), h('span', { text: 'Nothing needs your attention right now.' }))]));
}
function quickActions() {
  const qa = [];
  const s = isStudentIn() && get('students', curStudent);
  if (s) {
    qa.push({ ic: 'plus', tone: 'info', title: 'Log WIL hours', text: 'Record an activity and reflect on it.', go: () => { go('me'); openLogForm(); } });
    qa.push({ ic: 'download', tone: 'ok', title: 'My reflections', text: 'Download all your reflections as a Word file.', go: () => { go('me'); setTimeout(() => $('rf-dl').scrollIntoView({ behavior: 'smooth', block: 'center' }), 80); } });
  }
  if (staff) {
    if (isCoord() || isLecturer() && myClasses().length) qa.push({ ic: 'calendar', tone: 'warn', title: 'New WIL activity', text: 'Set up an activity for a class.', go: () => { go('acts'); setTimeout(() => $('a-new').click(), 60); } });
    qa.push({ ic: 'users', tone: 'info', title: 'Find a student', text: 'Search hours and status by student number.', go: () => { go('stu'); setTimeout(() => $('s-search').focus(), 80); } });
    if (isCoord()) qa.push({ ic: 'userplus', tone: 'purple', title: 'Add students', text: 'Upload a class list or add one student.', go: () => { go('set'); setTimeout(() => $('roster-card').scrollIntoView({ behavior: 'smooth' }), 80); } });
    if (isCoord()) qa.push({ ic: 'sheet', tone: 'ok', title: 'Export to Excel', text: 'Everything in one workbook.', go: () => { go('set'); setTimeout(() => $('x-xlsx').scrollIntoView({ behavior: 'smooth', block: 'center' }), 80); } });
  }
  return qa;
}
function greeting() { const hr = new Date().getHours(); return hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'; }
function renderNext() {
  const box = isStaff() ? $('d-next') : $('me-next');
  const other = isStaff() ? $('me-next') : $('d-next');
  other.classList.add('hidden'); other.replaceChildren();
  if (!signedIn() || (!isStaff() && !get('students', curStudent))) { box.classList.add('hidden'); return; }
  const todos = todoItems(), qa = quickActions();
  const first = staff ? String(staff.name || '').split(/\s+/)[0] : '';
  const sub = todos.length ? 'You have ' + todos.length + ' thing' + (todos.length === 1 ? '' : 's') + ' to look at.' : 'You are all caught up. Nothing needs your attention.';
  box.replaceChildren(
    h('div', { class: 'hello' }, h('div', null, h('h2', null, icon(todos.length ? 'sparkle' : 'check'), document.createTextNode(greeting() + (first ? ', ' + first : '') + '.')), h('p', { text: sub }))),
    h('div', { class: 'qa' }, ...todos.map(t => todoButton(t, 'qa-card urgent tone-line-' + t.tone)), ...qa.map(t => todoButton(t, 'qa-card')))
  );
  box.classList.remove('hidden');
}

// ---- in-page jump bar for the long Set-up page ----
function buildJump() {
  const sec = $('t-set'); if (!sec) return;
  const bar = $('set-jump');
  const cards = [...sec.querySelectorAll('.card')].filter(c => !c.closest('.hidden') && c.querySelector('h3'));
  bar.replaceChildren(...cards.map(c => { const h3 = c.querySelector('h3'); const ic = h3.getAttribute('data-hic'); return h('button', { type: 'button', onclick: () => c.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, ic ? icon(ic) : null, document.createTextNode(h3.textContent.replace(/:.*$/, '').trim())); }));
  bar.classList.toggle('hidden', cards.length < 3);
}

// ---- icons on every button and heading (also those drawn later) ----
const BTN_ICONS = [
  [/^sign in/i, 'login'], [/generate.*password/i, 'key'], [/^copy/i, 'copy'], [/unlink/i, 'unlink'], [/evidence|files?$/i, 'clip'],
  [/^(submit|send)/i, 'send'], [/^(save|set (my )?password)/i, 'save'], [/^(cancel|close)/i, 'x'], [/^(delete|remove)/i, 'trash'],
  [/download/i, 'download'], [/upload/i, 'upload'], [/^approve/i, 'tick'], [/^reject/i, 'xc'], [/^comment/i, 'msg'],
  [/^(edit|change|monitor)/i, 'pencil'], [/^(add|new|log )/i, 'plus'], [/^rate|^evaluate/i, 'star'], [/course evaluations/i, 'book'],
  [/lecturer evaluations/i, 'user'], [/^back/i, 'left'], [/^(go to|open)/i, 'right'], [/^entries/i, 'list'], [/^confirm/i, 'tick'], [/^try/i, 'play']
];
const HEAD_ICONS = [
  [/by campus/i, 'pin'], [/by programme/i, 'layers'], [/comments/i, 'msg'], [/export/i, 'sheet'], [/^lists/i, 'list'], [/log a wil|edit/i, 'pencil'],
  [/monitoring/i, 'target'], [/electives/i, 'layers'], [/network|partner/i, 'building'], [/new wil activity|activities and hours/i, 'calendar'],
  [/programmes, courses/i, 'cap'], [/rate this/i, 'star'], [/staff accounts/i, 'shield'], [/students in wil/i, 'users'], [/students|add students/i, 'userplus'],
  [/temporary passwords/i, 'key'], [/demo/i, 'play'], [/written answers/i, 'file'], [/add one student/i, 'userplus'], [/add a course/i, 'plus'], [/bulk upload/i, 'upload']
];
function decorateButton(b) {
  if (b.closest('#side, #top, .menu, .login, .seg, #cmd-dialog, .jump, .qa, .rate') || b.classList.contains('eye') || b.classList.contains('ib') || b.classList.contains('link')) return;
  if (b.querySelector('svg')) return;
  const text = b.textContent.trim(); if (!text) return;
  const hit = BTN_ICONS.find(([re]) => re.test(text)); if (hit) b.prepend(icon(hit[1]));
}
function decorateHeading(el) {
  const name = el.getAttribute('data-hic'); if (!name || el.querySelector('.hic')) return;
  el.prepend(h('span', { class: 'hic' }, icon(name)));
}
function markHeadings(root) {
  root.querySelectorAll('.sec > h3, .card > h3, .card-h h3, details > summary, #account-access-card h3').forEach(el => {
    if (el.closest('.card-h') && el.closest('.card-h').querySelector('.ct-ic')) return;
    if (el.hasAttribute('data-hic')) return;
    const hit = HEAD_ICONS.find(([re]) => re.test(el.textContent)); if (hit) el.setAttribute('data-hic', hit[1]);
  });
  root.querySelectorAll('[data-hic]').forEach(decorateHeading);
}
function decorate(root) { if (root.matches && root.matches('button')) decorateButton(root); root.querySelectorAll && root.querySelectorAll('button').forEach(decorateButton); }
markHeadings(document); decorate(document.body);
let decoQueue = new Set(), decoFrame = 0;
new MutationObserver(muts => {
  for (const m of muts) {
    const t = m.target;
    if (t.nodeType === 1 && (t.matches('button') || t.hasAttribute('data-hic'))) decoQueue.add(t);
    m.addedNodes.forEach(n => { if (n.nodeType === 1) decoQueue.add(n); });
  }
  if (!decoFrame) decoFrame = requestAnimationFrame(() => {
    decoFrame = 0; const q = decoQueue; decoQueue = new Set();
    q.forEach(n => { if (!n.isConnected) return; if (n.hasAttribute('data-hic')) decorateHeading(n); decorate(n); });
  });
}).observe(document.body, { childList: true, subtree: true });

// ---- my account ----
const accDlg = $('account-dialog');
function fact(ic, label, value) { return h('div', { class: 'fact' }, icon(ic), h('div', null, document.createTextNode(label), h('b', { text: value }))); }
const fmtWhen = iso => { if (!iso) return '—'; const d = new Date(iso); return isNaN(d) ? '—' : d.toLocaleString('en-ZA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
async function openAccount(focusPassword) {
  closeMenu(); closeSide();
  const me = D._me || {};
  $('acc-av').textContent = initialsOf() || '?';
  $('acc-title').textContent = staff ? staff.name : (get('students', curStudent) ? studentLabel(get('students', curStudent)) : 'My account');
  $('acc-sub').textContent = myEmail;
  $('pw-user').value = myEmail;
  const role = staff ? (ROLE_NAME[staff.role] || staff.role) : 'Student';
  const where = staff ? (staff.role === 'owner' ? 'All campuses' : staff.campus || '—') : (get('students', curStudent)?.campus || '—');
  $('acc-facts').replaceChildren(fact('user', 'Role', role), fact('pin', 'Campus', where), fact('clock', 'Signed in until', fmtWhen(me.sessionExpires)));
  ['pw-current', 'pw-new', 'pw-new2'].forEach(id => { $(id).value = ''; $(id).dispatchEvent(new Event('input')); });
  setMsg($('pw-msg'), ''); setMsg($('acc-msg'), '');
  $('pw-form').classList.toggle('hidden', !!me.demo);
  $('acc-dev').textContent = 'Checking…';
  if (!accDlg.open) accDlg.showModal();
  setTimeout(() => (focusPassword && !me.demo ? $('pw-current') : $('acc-close')).focus(), 40);
  try {
    const info = await API('accountInfo');
    $('acc-dev').textContent = info.sessions > 1 ? 'You have ' + info.sessions + ' active sign-ins.' : 'You are only signed in here.';
    $('acc-everywhere').classList.toggle('hidden', !!info.demo);
  } catch (e) { $('acc-dev').textContent = errText(e); }
}
$('um-account').addEventListener('click', () => openAccount(false));
$('um-password').addEventListener('click', () => openAccount(true));
$('acc-close').addEventListener('click', () => accDlg.close());
accDlg.addEventListener('close', () => {
  ['pw-current','pw-new','pw-new2'].forEach(id => { $(id).value = ''; $(id).dispatchEvent(new Event('input')); });
});
accDlg.addEventListener('click', ev => { if (ev.target === accDlg) accDlg.close(); });
$('pw-form').addEventListener('submit', ev => {
  ev.preventDefault();
  const cur = $('pw-current').value, next = $('pw-new').value;
  if (!cur) { $('pw-current').focus(); return setMsg($('pw-msg'), ERR.missing_current, 'err'); }
  if (!pwOk(next)) { $('pw-new').focus(); return setMsg($('pw-msg'), ERR.bad_setup_password, 'err'); }
  if (next === cur) return setMsg($('pw-msg'), ERR.bad_same_password, 'err');
  if (next !== $('pw-new2').value) { $('pw-new2').focus(); return setMsg($('pw-msg'), 'The two new passwords are not the same.', 'err'); }
  run($('pw-go'), $('pw-msg'), async () => {
    const r = await API('changePassword', cur, next, $('pw-others').checked);
    ['pw-current', 'pw-new', 'pw-new2'].forEach(id => { $(id).value = ''; $(id).dispatchEvent(new Event('input')); });
    if (r.signedOut) $('acc-dev').textContent = 'You are only signed in here.';
    return r;
  }, r => 'Password changed.' + (r && r.signedOut ? ' ' + r.signedOut + ' other device' + (r.signedOut === 1 ? ' was' : 's were') + ' signed out.' : '')).catch(() => {});
});
$('acc-everywhere').addEventListener('click', async ev => {
  if (!confirm('Sign out on every device, including this one?')) return;
  const btn = ev.currentTarget; btn.disabled = true;
  try { await API('signOutEverywhere'); } catch (e) { btn.disabled = false; return setMsg($('acc-msg'), errText(e), 'err'); }
  btn.disabled = false; accDlg.close();
  await afterSignOut('You are signed out on every device.');
});

// ---- quick jump (Ctrl K) ----
const cmdDlg = $('cmd-dialog');
let cmdItems = [], cmdSel = 0;
function cmdSource() {
  const pages = TABS.filter(t => t[2]()).map(([k, label, , ic, g, desc]) => ({ group: 'Pages', ic, title: label, text: desc, keys: label + ' ' + desc + ' ' + (NAV_GROUPS[g] || ''), run: () => go(k) }));
  const acts = todoItems().concat(quickActions()).map(t => ({ group: 'Actions', ic: t.ic, title: t.title, text: t.text, keys: t.title + ' ' + t.text, run: t.go }));
  const me = [
    { group: 'Account', ic: 'user', title: 'My account', text: 'Role, campus and devices', run: () => openAccount(false) },
    !(D._me || {}).demo && { group: 'Account', ic: 'key', title: 'Change password', text: 'Choose a new password', run: () => openAccount(true) },
    { group: 'Account', ic: darkNow() ? 'sun' : 'moon', title: darkNow() ? 'Light theme' : 'Dark theme', text: 'Switch how the tracker looks', run: () => setTheme(darkNow() ? 'light' : 'dark') },
    { group: 'Account', ic: 'keyboard', title: 'Keyboard shortcuts', text: 'Faster ways to move around', run: () => $('keys-dialog').showModal() },
    !(D._me || {}).demo && { group: 'Account', ic: 'logout', title: 'Sign out', text: 'End this session', run: () => $('sign-out').click() }
  ].filter(Boolean).map(x => Object.assign({ keys: x.title + ' ' + x.text }, x));
  return pages.concat(acts, me);
}
function renderCmd() {
  const q = $('cmd-q').value.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  cmdItems = cmdSource().filter(x => words.every(w => x.keys.toLowerCase().includes(w)));
  cmdSel = Math.min(cmdSel, Math.max(0, cmdItems.length - 1));
  const out = []; let g = '';
  cmdItems.forEach((x, i) => {
    if (x.group !== g) { g = x.group; out.push(h('li', { class: 'cg', role: 'presentation', text: g })); }
    out.push(h('li', { role: 'option', id: 'cmd-' + i, 'aria-selected': String(i === cmdSel), onclick: () => runCmd(i), onmousemove: () => { if (cmdSel !== i) { cmdSel = i; renderCmd(); } } }, h('span', { class: 't-ic' }, icon(x.ic)), h('div', null, document.createTextNode(x.title), h('small', { text: x.text }))));
  });
  $('cmd-list').replaceChildren(...(out.length ? out : [h('li', { class: 'none', text: 'Nothing matches “' + q + '”.' })]));
  $('cmd-q').setAttribute('aria-activedescendant', cmdItems.length ? 'cmd-' + cmdSel : '');
  const el = $('cmd-' + cmdSel); if (el) el.scrollIntoView({ block: 'nearest' });
}
function runCmd(i) { const x = cmdItems[i]; if (!x) return; cmdDlg.close(); closeSide(); x.run(); }
function openCmd() { if (!signedIn()) return; closeMenu(); $('cmd-q').value = ''; cmdSel = 0; renderCmd(); if (!cmdDlg.open) cmdDlg.showModal(); $('cmd-q').focus(); }
$('cmd-q').addEventListener('input', () => { cmdSel = 0; renderCmd(); });
$('cmd-q').addEventListener('keydown', ev => {
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!cmdItems.length) return; cmdSel = (cmdSel + (ev.key === 'ArrowDown' ? 1 : -1) + cmdItems.length) % cmdItems.length; renderCmd(); }
  else if (ev.key === 'Enter') { ev.preventDefault(); runCmd(cmdSel); }
  else if (ev.key === 'Escape') { ev.preventDefault(); cmdDlg.close(); }
});
cmdDlg.addEventListener('click', ev => { if (ev.target === cmdDlg) cmdDlg.close(); });
['cmd-open', 'cmd-btn'].forEach(id => $(id).addEventListener('click', openCmd));
$('um-keys').addEventListener('click', () => { closeMenu(); $('keys-dialog').showModal(); });
$('keys-close').addEventListener('click', () => $('keys-dialog').close());
$('keys-dialog').addEventListener('click', ev => { if (ev.target === $('keys-dialog')) $('keys-dialog').close(); });

// ---- keyboard ----
if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) { const k = document.querySelector('.side-search kbd'); if (k) k.textContent = '⌘ K'; document.querySelectorAll('#keys-dialog dt kbd').forEach(x => { if (x.textContent === 'Ctrl') x.textContent = '⌘'; }); }
let gPressed = 0;
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { closeMenu(); closeSide(); return; }
  if (!signedIn() || document.body.classList.contains('auth')) return;
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); openCmd(); return; }
  const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || document.querySelector('dialog[open]');
  if (typing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === '/') { ev.preventDefault(); openCmd(); }
  else if (ev.key === '[') toggleMini();
  else if (ev.key.toLowerCase() === 'g') gPressed = Date.now();
  else if (ev.key.toLowerCase() === 'h' && Date.now() - gPressed < 1200) { gPressed = 0; go(homeTab()); }
});

// ---- leaving with unsaved work ----
window.addEventListener('beforeunload', ev => {
  const logOpen = !$('w-card').classList.contains('hidden') && $('w-refl').value.trim().length > 0;
  const actOpen = !$('a-form').classList.contains('hidden') && $('af-titlei').value.trim().length > 0;
  if (signedIn() && (logOpen || actOpen)) { ev.preventDefault(); ev.returnValue = ''; }
});

// ---- signing out ----
async function afterSignOut(message) {
  const was = myEmail;
  clearTemporaryDisplay();
  curStudent = ''; tab = 'me'; D = {}; closeLogForm(); closeSide();
  clearTimeout(toastTimer); $('toast').classList.add('hidden');
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  await refresh().catch(() => afterData());
  if (was && !/^demo-/.test(was)) $('l-email').value = was;
  showView('signin'); setMsg($('l-msg'), message, 'good');
}
$('sign-out').addEventListener('click', async ev => {
  const btn = ev.currentTarget; btn.disabled = true; closeMenu();
  try {
    await API('signOut');
    await afterSignOut('You are signed out.');
  } catch (error) {
    toast(errText(error), 'err');
  } finally {
    btn.disabled = false;
  }
});

// ================= start =================
rateInputs($('w-rate')); rateInputs($('ar-rate'));
(async () => {
  const params = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1));
  const legacyEmailLink = params.has('verify') || params.has('reset');
  setupToken = hash.get('staff-setup') || '';
  const wanted = !setupToken && /^#[a-z]+$/.test(location.hash) ? location.hash.slice(1) : '';
  // Never leave a one-time link in the address bar or browser history.
  if (legacyEmailLink || setupToken) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  const view = setupToken ? 'setup' : 'signin';
  if (legacyEmailLink && !setupToken) setMsg($('l-msg'), ERR.email_disabled, 'err');
  showView(view);
  try {
    // Preserve the private manager setup form if a different account is signed in.
    if (view === 'setup') { D = {}; document.body.classList.remove('booting'); document.body.classList.add('auth'); return; }
    await refresh();
    if (wanted && TABS.find(t => t[0] === wanted && t[2]())) { tab = wanted; renderAll(); }
  } catch (e) {
    document.body.classList.remove('booting'); document.body.classList.add('auth'); showView('signin');
    setMsg($('l-msg'), 'The WIL Tracker could not load. ' + errText(e) + ' Reload the page to try again.', 'err');
    return;
  }
  setInterval(async () => { if (!signedIn()) return; const ae = document.activeElement; if (document.hidden || (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) return; try { D = await API('getData', A()); afterData(); } catch (e) {} }, 90000);
})();
})();
