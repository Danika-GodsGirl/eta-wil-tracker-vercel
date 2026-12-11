'use strict';

const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const db = require('./db');

const FIELDS = {
  programmes: ['name','code','courses','requiredHours','electivePct','hoursPerCredit','years','order','archived'],
  activities: ['programmeId','courseCode','title','wilType','description','learningOutcome','campus','period','startDate','endDate','frequency','deliveryMode','staffLead','venue','partnerId','location','mentorName','mentorPhone','mentorEmail','plannedStudents','plannedHours','status','risk','notes','legacyHours','archived'],
  students: ['studentNo','programmeId','year','campus','email','requiredHours','partnerId','orientation','contract','supervisor','midDate','midFeedback','endDate','endFeedback','withdrawn','risk','notes','archived','electives','courses','verified'],
  partners: ['name','type','contact','email','mobile','position','streams','wilTypes','capacity','siteStatus','agreement','agreementExpiry','speakerTopic','deliveryMode','priority','notes','campus','town'],
  settings: ['campuses','wilTypes','frequencies','deliveryModes','statuses','risks','siteStatuses','priorities']
};
const RATE_KEYS = ['relevance','learning','organisation'];
const EVAL_SIZE = { course: [12,5], lecturer: [31,2] };

const clean = (value, max = 200) => String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const normEmail = value => clean(value, 160).toLowerCase();
const id = prefix => prefix + Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ''));
const validPassword = value => typeof value === 'string' && value.length >= 10 && /[A-Za-z]/.test(value) && /\d/.test(value);
const validSetupPassword = value => validPassword(value) && Buffer.byteLength(value) <= 72;
const isCoord = staff => !!staff && (staff.role === 'owner' || staff.role === 'coordinator');
const canCampus = (staff, campus) => !!staff && (staff.role === 'owner' || !campus || staff.campus === campus);

function pick(data, fields) {
  const out = {};
  for (const key of fields) if (Object.prototype.hasOwnProperty.call(data || {}, key)) {
    const value = data[key];
    out[key] = typeof value === 'string' ? clean(value, ['description','notes','midFeedback','endFeedback'].includes(key) ? 3000 : 300) : value;
  }
  return out;
}

function ratings(value) {
  const out = {}; let any = false;
  RATE_KEYS.forEach(key => { const n = Number(value && value[key]); if (n >= 1 && n <= 5) { out[key] = Math.round(n); any = true; } });
  if (!any) return null;
  out.note = clean(value.note, 1000);
  return out;
}

function staffFor(all, account) {
  if (!account || account.kind !== 'staff') return null;
  const entry = Object.entries(all).find(([p, value]) => p.startsWith('staff/') && normEmail(value.email) === account.email);
  return entry ? { id: entry[0].slice(6), ...entry[1] } : null;
}

function identity(all, account) {
  const staff = staffFor(all, account);
  const students = account && account.kind === 'student'
    ? Object.entries(all).filter(([p, value]) => p.startsWith('students/') && normEmail(value.email) === account.email).map(([p]) => p.slice(9))
    : [];
  return { account, staff, students, email: account && account.kind === 'student' ? account.email : '' };
}

function studentView(value, includeEmail) {
  const { first, last, ...student } = value;
  if (!includeEmail) delete student.email;
  return student;
}

function view(all, who) {
  const { staff, students, email } = who;
  const mine = new Set(students);
  const demo = students.some(studentId => all['students/' + studentId]?.demo);
  const out = { _me: { staff: staff ? { name: staff.name, email: staff.email || '', role: staff.role, campus: staff.campus || '' } : null, email: email || '', students, signedIn: !!who.account, kind: who.account ? who.account.kind : '', demo }, _lecturers: [] };
  for (const [recordPath, value] of Object.entries(all)) {
    const [kind, recordId] = recordPath.split('/');
    if (kind === 'users') continue;
    if (kind === 'staff') {
      if (staff && staff.role === 'owner') out[recordPath] = { name: value.name, email: value.email || '', role: value.role, campus: value.campus || '' };
      continue;
    }
    if (kind === 'settings' || kind === 'programmes') { out[recordPath] = value; continue; }
    if (staff) {
      if (kind === 'students' && canCampus(staff, value.campus)) out[recordPath] = studentView(value, isCoord(staff));
      else if (kind === 'logs') { const student = all['students/' + value.studentId]; if (student && canCampus(staff, student.campus)) out[recordPath] = value; }
      else if (['activities','partners'].includes(kind) && canCampus(staff, value.campus)) out[recordPath] = value;
      else if (kind === 'arate') { const activity = all['activities/' + value.activityId]; if (activity && canCampus(staff, activity.campus)) out[recordPath] = value; }
      else if (kind === 'evals' && isCoord(staff) && canCampus(staff, value.campus)) {
        const { studentId, ...evaluation } = value;
        out['evals/' + crypto.randomUUID()] = evaluation;
      }
      continue;
    }
    if (kind === 'students' && mine.has(recordId)) out[recordPath] = studentView(value, true);
    else if (kind === 'partners' && email) out[recordPath] = { name:value.name,type:value.type,wilTypes:value.wilTypes,siteStatus:value.siteStatus,campus:value.campus,streams:value.streams };
    else if (kind === 'logs' && mine.has(value.studentId)) out[recordPath] = value;
    else if (kind === 'activities' && [...mine].some(studentId => all['students/' + studentId]?.programmeId === value.programmeId)) out[recordPath] = value;
    else if (kind === 'evals' && mine.has(value.studentId)) out[recordPath] = value;
  }
  out._lecturers = Object.entries(all).filter(([p,v]) => p.startsWith('staff/') && v.name).map(([,v]) => v.name).sort();
  return out;
}

async function context(rawSession) {
  await db.ensureReady();
  const account = await db.sessionAccount(rawSession);
  const all = await db.readAll();
  return { rawSession, all, who: identity(all, account) };
}

async function freshView(ctx, client) {
  const all = await db.readAll(client);
  return view(all, identity(all, ctx.who.account));
}

// A dummy hash so an unknown email takes as long to reject as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-0', 10);

/** One sign-in for every account. `expectedKind` is only set by the old staff-only endpoint. */
async function login(email, password, { expectedKind = '', remember = false } = {}) {
  email = normEmail(email);
  if (!email || !password) throw new Error('missing_login');
  const pool = db.getPool();
  const { rows } = await pool.query('SELECT * FROM wil_accounts WHERE email=$1', [email]);
  const account = rows[0];
  if (!account) { await bcrypt.compare(String(password), DUMMY_HASH); throw new Error('wrong_password'); }
  if (expectedKind && account.kind !== expectedKind) throw new Error('not_staff');
  if (account.disabled) throw new Error('account_disabled');
  const now = new Date();
  const lockActive = account.locked_until && new Date(account.locked_until) > now;
  if (lockActive) throw new Error('too_many');
  if (!(await bcrypt.compare(String(password), account.password_hash))) {
    // After a lock has run out, the count starts again rather than re-locking on the next slip.
    const previous = account.locked_until ? 0 : Number(account.failed_attempts || 0);
    const attempts = previous + 1;
    await pool.query(`UPDATE wil_accounts SET failed_attempts=$2, locked_until=CASE WHEN $2>=5 THEN NOW()+INTERVAL '15 minutes' ELSE NULL END WHERE id=$1`, [account.id, attempts]);
    throw new Error(attempts >= 5 ? 'too_many' : 'wrong_password');
  }
  // Only reveal "not verified" once the password is proven, so it cannot be used to probe emails.
  if (!account.verified) throw new Error('not_verified');
  await pool.query('UPDATE wil_accounts SET failed_attempts=0,locked_until=NULL,updated_at=NOW() WHERE id=$1', [account.id]);
  const session = await db.createSession(account.id, !!remember);
  return { account, session };
}

function devEmailLinksAllowed() {
  return String(process.env.ALLOW_DEV_LINKS).toLowerCase() === 'true' && process.env.NODE_ENV !== 'production';
}

function requireEmailSender() {
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.APP_URL) return;
  if (!process.env.RESEND_API_KEY && devEmailLinksAllowed()) return;
  throw new Error('email_not_configured');
}

async function emailLink(account, purpose) {
  requireEmailSender();
  const recent = await db.getPool().query(`SELECT 1 FROM wil_email_tokens WHERE account_id=$1 AND purpose=$2 AND created_at > NOW() - INTERVAL '60 seconds'`, [account.id, purpose]);
  if (recent.rows.length) throw new Error('wait');
  const raw = db.randomToken();
  await db.getPool().query('DELETE FROM wil_email_tokens WHERE account_id=$1 AND purpose=$2', [account.id, purpose]);
  await db.getPool().query(`INSERT INTO wil_email_tokens(token_hash,account_id,purpose,expires_at)
    VALUES($1,$2,$3,NOW()+INTERVAL '${purpose === 'verify' ? '24 hours' : '1 hour'}')`, [db.hashToken(raw), account.id, purpose]);
  const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const url = `${base}/?${purpose === 'verify' ? 'verify' : 'reset'}=${encodeURIComponent(raw)}`;
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const subject = purpose === 'verify' ? 'Verify your eta WIL Tracker account' : 'Reset your eta WIL Tracker password';
    const response = await fetch('https://api.resend.com/emails', { method:'POST', headers:{ authorization:'Bearer '+apiKey, 'content-type':'application/json' }, body:JSON.stringify({ from:process.env.EMAIL_FROM, to:[account.email], subject, text:`Open this secure link: ${url}\n\nThis link expires ${purpose === 'verify' ? 'in 24 hours' : 'in 1 hour'}.` }) });
    if (!response.ok) throw new Error('email_failed');
  }
  return devEmailLinksAllowed() ? url : undefined;
}

async function sendInvitation(email, name, description) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !process.env.EMAIL_FROM) return false;
  const base = (process.env.APP_URL || '').replace(/\/$/, '');
  if (!base) throw new Error('email_not_configured');
  const response = await fetch('https://api.resend.com/emails', {
    method:'POST',
    headers:{ authorization:'Bearer '+apiKey, 'content-type':'application/json' },
    body:JSON.stringify({
      from:process.env.EMAIL_FROM,
      to:[email],
      subject:'Your eta WIL Tracker account',
      text:`Hello${name ? ' ' + name : ''},\n\nYou have been added as ${description}. Open ${base} and choose Create account using this email address.\n\nIf you were not expecting this message, contact eta College.`
    })
  });
  if (!response.ok) throw new Error('email_failed');
  return true;
}

async function register(email, password) {
  email = normEmail(email);
  if (!validEmail(email)) throw new Error('bad_email');
  if (!validPassword(password)) throw new Error('bad_password');
  requireEmailSender();
  const all = await db.readAll();
  const staff = Object.values(all).some(v => normEmail(v && v.email) === email && v.role);
  const student = Object.entries(all).some(([p,v]) => p.startsWith('students/') && normEmail(v.email) === email);
  if (!staff && !student) throw new Error('no_invite');
  const kind = staff ? 'staff' : 'student';
  const existing = (await db.getPool().query('SELECT * FROM wil_accounts WHERE email=$1', [email])).rows[0];
  if (existing && existing.verified) throw new Error('account_exists');
  const hash = await bcrypt.hash(password, 12);
  let account;
  if (existing) {
    account = (await db.getPool().query('UPDATE wil_accounts SET password_hash=$2,kind=$3,disabled=FALSE,updated_at=NOW() WHERE id=$1 AND verified=FALSE RETURNING *', [existing.id, hash, kind])).rows[0];
    if (!account) throw new Error('account_exists');
  } else {
    account = (await db.getPool().query('INSERT INTO wil_accounts(id,email,password_hash,kind) VALUES($1,$2,$3,$4) RETURNING *', [id('acct-'),email,hash,kind])).rows[0];
  }
  const devLink = await emailLink(account, 'verify');
  return { email, ...(devLink ? { devLink } : {}) };
}

async function completeStaffSetup(raw, password, all) {
  if (typeof raw !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(raw)) throw new Error('bad_setup_link');
  const tokenHash = db.hashToken(raw);
  const config = JSON.parse(process.env.WIL_STAFF_SETUP_LINKS || '[]');
  const invitation = config.find(entry => entry.hash === tokenHash);
  if (!invitation) throw new Error('bad_setup_link');
  const expiresAt = Date.parse(invitation.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) throw new Error('bad_setup_link');
  const email = normEmail(invitation.email);
  if (staffFor(all, { email, kind: 'staff' })?.role !== 'owner') throw new Error('bad_setup_link');
  if (!validSetupPassword(password)) throw new Error('bad_setup_password');
  const passwordHash = await bcrypt.hash(password, 12);
  await db.transaction(async client => {
    if (expiresAt <= Date.now()) throw new Error('bad_setup_link');
    const consumed = await client.query('SELECT 1 FROM wil_staff_setup_used WHERE token_hash=$1', [tokenHash]);
    if (consumed.rows.length) throw new Error('bad_setup_link');
    const used = await client.query('INSERT INTO wil_staff_setup_used(token_hash,expires_at) VALUES($1,$2) ON CONFLICT (token_hash) DO NOTHING RETURNING token_hash', [tokenHash, invitation.expiresAt]);
    if (used.rows.length !== 1) throw new Error('bad_setup_link');
    const { rows } = await client.query(`INSERT INTO wil_accounts(id,email,password_hash,kind,verified)
      VALUES($1,$2,$3,'staff',TRUE) ON CONFLICT (email) DO UPDATE SET
      password_hash=EXCLUDED.password_hash,verified=TRUE,failed_attempts=0,locked_until=NULL,updated_at=NOW()
      WHERE wil_accounts.kind='staff' AND wil_accounts.disabled=FALSE
      RETURNING id`, [id('acct-'), email, passwordHash]);
    if (!rows.length) throw new Error('bad_setup_link');
    await client.query('DELETE FROM wil_sessions WHERE account_id=$1', [rows[0].id]);
    await client.query('DELETE FROM wil_email_tokens WHERE account_id=$1', [rows[0].id]);
  });
  return { email };
}

async function consumeToken(raw, purpose) {
  const pool = db.getPool();
  const { rows } = await pool.query(`SELECT t.*,a.email FROM wil_email_tokens t JOIN wil_accounts a ON a.id=t.account_id
    WHERE t.token_hash=$1 AND t.purpose=$2`, [db.hashToken(raw), purpose]);
  const token = rows[0];
  if (!token) throw new Error('bad_link');
  if (new Date(token.expires_at) <= new Date()) throw new Error('expired_link');
  await pool.query('DELETE FROM wil_email_tokens WHERE token_hash=$1', [db.hashToken(raw)]);
  return token;
}

function assertStaff(ctx) { if (!ctx.who.staff) throw new Error('not_allowed'); return ctx.who.staff; }
function assertCoord(ctx) { const staff = assertStaff(ctx); if (!isCoord(staff)) throw new Error('not_allowed'); return staff; }

async function dispatch(method, args, ctx) {
  args = Array.isArray(args) ? args : [];
  if (method === 'getData') return view(ctx.all, ctx.who);
  if (method === 'clientError') { console.error('Browser error:', clean(args[0],500)); return true; }
  if (method === 'registerAccount' || method === 'registerStudent' || method === 'claimStudent') {
    const email = method === 'registerAccount' ? args[0] : (method === 'claimStudent' ? args[2] : args[0]?.email);
    const password = method === 'registerAccount' ? args[1] : (method === 'claimStudent' ? args[3] : args[0]?.password);
    return register(email, password);
  }
  if (method === 'verifyEmail') {
    const token = await consumeToken(args[0], 'verify');
    await db.getPool().query('UPDATE wil_accounts SET verified=TRUE,updated_at=NOW() WHERE id=$1', [token.account_id]);
    return { email:token.email };
  }
  if (method === 'requestPasswordReset' || method === 'resendVerification') {
    requireEmailSender();
    const email = normEmail(args[0]);
    if (!validEmail(email)) throw new Error('bad_email');
    const account = (await db.getPool().query('SELECT * FROM wil_accounts WHERE email=$1 AND disabled=FALSE', [email])).rows[0];
    const wanted = method === 'resendVerification' ? account && !account.verified : !!account;
    // The answer is the same whether or not the account exists, so emails cannot be probed.
    if (wanted) {
      try { await emailLink(account, method === 'resendVerification' ? 'verify' : 'reset'); }
      catch (error) { if (error.message !== 'wait') throw error; }
    }
    return true;
  }
  if (method === 'confirmPasswordReset') {
    if (!validPassword(args[1])) throw new Error('bad_password');
    const token = await consumeToken(args[0], 'reset');
    // A reset link proves the inbox, so it also verifies the account and signs out every other device.
    await db.getPool().query('UPDATE wil_accounts SET password_hash=$2,verified=TRUE,failed_attempts=0,locked_until=NULL,updated_at=NOW() WHERE id=$1', [token.account_id, await bcrypt.hash(args[1],12)]);
    await db.getPool().query('DELETE FROM wil_sessions WHERE account_id=$1', [token.account_id]);
    return { email:token.email };
  }
  if (method === 'completeStaffSetup') return completeStaffSetup(args[0], args[1], ctx.all);
  if (method === 'signIn' || method === 'staffLogin') {
    const staffOnly = method === 'staffLogin';
    const signed = await login(args[0], args[1], { expectedKind: staffOnly ? 'staff' : '', remember: !!args[2] });
    const all = await db.readAll(); const who = identity(all, signed.account);
    if (signed.account.kind === 'staff' && !who.staff) { await db.deleteSession(signed.session.token); throw new Error('account_disabled'); }
    return { token:'secure-cookie', email:signed.account.email, staff:!!who.staff, role:who.staff?.role || 'student', name:who.staff?.name || '', __session:signed.session.token, __maxAge:signed.session.maxAge };
  }
  if (method === 'signOut') return { ok:true, __signOut:true };

  if (method === 'save') return saveRecord(args, ctx);
  if (method === 'bulkStudents') return bulkStudents(args, ctx);
  if (method === 'setElectives') return setElectives(args, ctx);
  if (method === 'saveLog') return saveLog(args, ctx);
  if (method === 'deleteLog') return deleteLog(args, ctx);
  if (method === 'reviewLog') return reviewLog(args, ctx);
  if (method === 'commentLog') return commentLog(args, ctx);
  if (method === 'rateActivity') return rateActivity(args, ctx);
  if (method === 'addWorkplace') return addWorkplace(args, ctx);
  if (method === 'saveEval') return saveEval(args, ctx);
  if (method === 'saveStaff') return saveStaff(args, ctx);
  if (method === 'removeStaff') return removeStaff(args, ctx);
  if (method === 'resetStudent') return resetStudent(args, ctx);
  if (method === 'startDemo') return startDemo(args, ctx);
  if (method === 'resetDemo') return resetDemo(ctx);
  throw new Error('unknown_method');
}

async function saveRecord(args, ctx) {
  const [,kind,rawId,data] = args;
  const staff = assertCoord(ctx);
  if (!FIELDS[kind]) throw new Error('not_allowed');
  if (staff.role !== 'owner' && ['programmes','settings'].includes(kind)) throw new Error('not_allowed');
  let invitation = null;
  const result = await db.transaction(async client => {
    const all = await db.readAll(client); let recordId = kind === 'settings' ? 'main' : clean(rawId,80);
    if (!recordId) recordId = id(kind === 'activities' ? 'a' : kind === 'students' ? 'st' : kind === 'partners' ? 'p' : 'x');
    const recordPath = kind + '/' + recordId, current = all[recordPath];
    if (current && !canCampus(staff,current.campus)) throw new Error('not_allowed');
    if (data == null) await db.put([{path:recordPath,data:null}],client);
    else {
      const record = { ...(current || {}), ...pick(data,FIELDS[kind]) };
      if (staff.role !== 'owner' && ['activities','students','partners'].includes(kind)) record.campus = staff.campus;
      if (kind === 'students' && (!current || Object.prototype.hasOwnProperty.call(data,'studentNo'))) {
        record.studentNo = clean(record.studentNo, 30);
        if (!record.studentNo) throw new Error('bad_student_number');
      }
      if (kind === 'students' && Object.prototype.hasOwnProperty.call(data,'email')) {
        record.email = normEmail(data.email);
        if (record.email && normEmail(current?.email) !== record.email) invitation = record.email;
      }
      const now = new Date().toISOString(); if (!current) { record.createdBy=staff.name; record.createdAt=now; } record.updatedBy=staff.name; record.updatedAt=now;
      await db.put([{path:recordPath,data:record}],client);
    }
    return freshView(ctx,client);
  });
  if (invitation) {
    // An email that was unlinked earlier (account disabled) can sign in again once it is linked back.
    await db.getPool().query("UPDATE wil_accounts SET disabled=FALSE WHERE email=$1 AND kind='student'", [invitation]);
    await sendInvitation(invitation, '', 'a student');
  }
  return result;
}

async function bulkStudents(args,ctx) {
  const [,programmeId,rows,defaults={}] = args, staff=assertCoord(ctx);
  const invitations=[];
  const result = await db.transaction(async client => {
    const all=await db.readAll(client); if(!all['programmes/'+programmeId]) throw new Error('no_programme');
    const byNumber = new Map(Object.entries(all)
      .filter(([p,v]) => p.startsWith('students/') && v.programmeId === programmeId && v.studentNo)
      .map(([p,v]) => [String(v.studentNo).toUpperCase(), p]));
    const processed = new Set();
    const ops = [];
    let added=0,updated=0,skipped=0;
    for (const row of (Array.isArray(rows) ? rows : []).slice(0,3000)) {
      const studentNo = clean(row?.studentNo,30);
      const key = studentNo.toUpperCase();
      const found = byNumber.get(key);
      const current = all[found];
      if (!studentNo || processed.has(key) || (current && staff.role !== 'owner' && current.campus !== staff.campus)) {
        skipped++;
        continue;
      }
      processed.add(key);
      const incoming = normEmail(row.email);
      const campus = staff.role === 'owner' ? clean(row.campus || defaults.campus || current?.campus,60) : staff.campus;
      const data = {
        ...current,
        studentNo,
        programmeId,
        year: Number(row.year || defaults.year || current?.year || 1),
        campus,
        email: incoming || normEmail(current?.email),
        courses: Array.isArray(row.courses) ? row.courses : current?.courses || []
      };
      const timestamp = new Date().toISOString();
      if (current) {
        Object.assign(data, { updatedBy:staff.name, updatedAt:timestamp });
        updated++;
      } else {
        Object.assign(data, { createdBy:staff.name, createdAt:timestamp });
        added++;
      }
      if (incoming && incoming !== normEmail(current?.email)) invitations.push(incoming);
      ops.push({path:found || 'students/'+id('st'),data});
    }
    await db.put(ops,client); const result=await freshView(ctx,client); result._result={added,updated,skipped}; return result;
  });
  let sent=0;
  for(const email of invitations.slice(0,50)) if(await sendInvitation(email,'','a student')) sent++;
  result._result.invitationsQueued=invitations.length;
  result._result.invitationsSent=sent;
  result._result.invitationsDeferred=Math.max(0,invitations.length-sent);
  return result;
}

async function setElectives(args,ctx){const [,studentId,codes]=args;return db.transaction(async client=>{const all=await db.readAll(client),st=all['students/'+studentId];if(!st)throw new Error('no_student');const own=ctx.who.email&&normEmail(st.email)===ctx.who.email;if(!own&&!isCoord(ctx.who.staff))throw new Error('not_allowed');if(ctx.who.staff&&!canCampus(ctx.who.staff,st.campus))throw new Error('not_allowed');const p=all['programmes/'+st.programmeId]||{},ok=(p.courses||[]).filter(c=>/optional/i.test(c.mandatory||'')).map(c=>c.code);await db.put([{path:'students/'+studentId,data:{...st,electives:[...new Set((codes||[]).filter(c=>ok.includes(c)))].slice(0,20),electivesAt:new Date().toISOString()}}],client);return freshView(ctx,client);});}

async function saveLog(args,ctx){const [,rawId,data={}] = args;if(!ctx.who.email)throw new Error('not_signed_in');return db.transaction(async client=>{const all=await db.readAll(client),st=all['students/'+data.studentId];if(!st||normEmail(st.email)!==ctx.who.email)throw new Error('not_allowed');const own=data.activityId==='_own',act=own?null:all['activities/'+data.activityId];if(!own&&!act)throw new Error('no_activity');const programme=all['programmes/'+st.programmeId]||{},ownCourse=own&&(programme.courses||[]).find(c=>c.code===data.courseCode);if(own&&!ownCourse)throw new Error('eval_course');if(own&&!clean(data.ownTitle,160))throw new Error('own_title');const workplace=data.location==='workplace';if(own&&!workplace)throw new Error('own_place');if(workplace&&(!clean(data.partnerId,80)||!clean(data.mentorName,80)||!(clean(data.mentorPhone,30)||clean(data.mentorEmail,120))))throw new Error('contact_needed');const sessions=Math.max(1,Math.min(500,Number(data.sessions)||1)),each=Number(data.hoursEach),hours=Math.round(sessions*each*100)/100;if(!(each>0)||hours>2000)throw new Error('bad_hours');if(!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date||''))||isNaN(Date.parse(data.date)))throw new Error('bad_date');const reflection=clean(data.reflection,6000);if(reflection.length<20)throw new Error('short_reflection');const logId=clean(rawId,100)||id('l'),current=all['logs/'+logId];if(current&&(current.studentId!==data.studentId||current.status==='approved'))throw new Error(current?.status==='approved'?'locked':'not_allowed');const now=new Date().toISOString(),record={...(current||{}),studentId:data.studentId,activityId:own?'':data.activityId,programmeId:st.programmeId,courseCode:own?ownCourse.code:(act.courseCode||''),own,ownTitle:own?clean(data.ownTitle,160):'',ownType:own?clean(data.ownType,60):'',date:clean(data.date,20),sessions,hoursEach:each,hours,location:workplace?'workplace':'campus',partnerId:workplace?clean(data.partnerId,80):'',workplace:clean(data.workplace,120),mentorName:workplace?clean(data.mentorName,80):'',mentorPhone:workplace?clean(data.mentorPhone,30):'',mentorEmail:workplace?clean(data.mentorEmail,120):'',reflection,studentRating:ratings(data.studentRating),status:'pending',updatedAt:now,createdAt:current?.createdAt||now,comments:current?.comments||[]};await db.put([{path:'logs/'+logId,data:record}],client);return freshView(ctx,client);});}

async function deleteLog(args,ctx){const [,logId]=args;return db.transaction(async client=>{const all=await db.readAll(client),log=all['logs/'+logId];if(!log)return freshView(ctx,client);const st=all['students/'+log.studentId],own=ctx.who.email&&st&&normEmail(st.email)===ctx.who.email&&log.status!=='approved';if(!own&&!isCoord(ctx.who.staff))throw new Error('not_allowed');if(ctx.who.staff&&st&&!canCampus(ctx.who.staff,st.campus))throw new Error('not_allowed');await db.put([{path:'logs/'+logId,data:null}],client);return freshView(ctx,client);});}

async function reviewLog(args,ctx){const [,logId,status,note]=args,staff=assertCoord(ctx);if(!['approved','rejected','pending'].includes(status))throw new Error('bad_status');return db.transaction(async client=>{const all=await db.readAll(client),log=all['logs/'+logId],st=log&&all['students/'+log.studentId];if(!log)throw new Error('no_log');if(!st||!canCampus(staff,st.campus))throw new Error('not_allowed');const text=clean(note,2000),record={...log,status,reviewedBy:staff.name,reviewedAt:new Date().toISOString(),comments:text?[...(log.comments||[]),{by:staff.name,role:staff.role==='owner'?'coordinator':staff.role,text,at:new Date().toISOString(),kind:status}]:(log.comments||[])};await db.put([{path:'logs/'+logId,data:record}],client);return freshView(ctx,client);});}

async function commentLog(args,ctx){const [,logId,textRaw]=args,staff=assertStaff(ctx),text=clean(textRaw,3000);if(!text)throw new Error('empty');return db.transaction(async client=>{const all=await db.readAll(client),log=all['logs/'+logId],st=log&&all['students/'+log.studentId];if(!log)throw new Error('no_log');if(!st||!canCampus(staff,st.campus))throw new Error('not_allowed');await db.put([{path:'logs/'+logId,data:{...log,comments:[...(log.comments||[]),{by:staff.name,role:staff.role==='owner'?'coordinator':staff.role,text,at:new Date().toISOString()}]}}],client);return freshView(ctx,client);});}

async function rateActivity(args,ctx){const [,activityId,value]=args,staff=assertStaff(ctx),rating=ratings(value);if(!rating)throw new Error('no_rating');return db.transaction(async client=>{const all=await db.readAll(client),activity=all['activities/'+activityId];if(!activity)throw new Error('no_activity');if(!canCampus(staff,activity.campus))throw new Error('not_allowed');await db.put([{path:`arate/${activityId}~${staff.id}`,data:{...rating,activityId,by:staff.name,role:staff.role==='owner'?'coordinator':staff.role,at:new Date().toISOString()}}],client);return freshView(ctx,client);});}

async function addWorkplace(args,ctx){const [,data={}] = args;if(!ctx.who.email&&!ctx.who.staff)throw new Error('not_signed_in');const rec=pick(data,['name','type','contact','email','mobile','position','wilTypes','notes','campus','town']);if(!rec.name)throw new Error('bad_name');return db.transaction(async client=>{const all=await db.readAll(client),existing=Object.entries(all).find(([p,v])=>p.startsWith('partners/')&&String(v.name||'').toLowerCase()===rec.name.toLowerCase());if(existing){const result=await freshView(ctx,client);result._result={id:existing[0].slice(9),existing:true};return result;}const partnerId=id('p');await db.put([{path:'partners/'+partnerId,data:{...rec,type:rec.type||'Organisation',siteStatus:'In progress',addedBy:ctx.who.email?'Student':'Staff: '+ctx.who.staff.name,createdAt:new Date().toISOString()}}],client);const result=await freshView(ctx,client);result._result={id:partnerId};return result;});}

async function saveEval(args,ctx){const [,kind,data={}] = args,size=EVAL_SIZE[kind];if(!ctx.who.email)throw new Error('not_signed_in');if(!size)throw new Error('bad_kind');const answers=(data.r||[]).slice(0,size[0]).map(Number);if(answers.length!==size[0]||answers.some(n=>!Number.isInteger(n)||n<1||n>4))throw new Error('eval_incomplete');const lecturer=kind==='lecturer'?clean(data.lecturer,80):'';if(kind==='lecturer'&&!lecturer)throw new Error('eval_lecturer');return db.transaction(async client=>{const all=await db.readAll(client),st=all['students/'+data.studentId];if(!st||normEmail(st.email)!==ctx.who.email)throw new Error('not_allowed');const course=(all['programmes/'+st.programmeId]?.courses||[]).find(c=>c.code===data.courseCode);if(!course)throw new Error('eval_course');const key=crypto.createHash('sha256').update(`${kind}:${course.code}:${lecturer.toLowerCase()}`).digest('hex').slice(0,12),recordPath=`evals/${data.studentId}~${key}`,current=all[recordPath],now=new Date().toISOString();await db.put([{path:recordPath,data:{kind,studentId:data.studentId,programmeId:st.programmeId,year:st.year||1,campus:(all['settings/main']?.campuses||[]).includes(data.campus)?data.campus:st.campus,courseCode:course.code,lecturer,r:answers,o:Array.from({length:size[1]},(_,i)=>clean((data.o||[])[i],3000)),v:1,at:now,firstAt:current?.firstAt||current?.at||now}}],client);return freshView(ctx,client);});}

async function saveStaff(args,ctx){const [,rawId,name,role,campus,emailRaw]=args,owner=assertCoord(ctx);if(owner.role!=='owner')throw new Error('not_allowed');const email=normEmail(emailRaw),domain=normEmail(process.env.STAFF_EMAIL_DOMAIN||'');if(!clean(name,80))throw new Error('bad_name');if(!['coordinator','lecturer'].includes(role))throw new Error('not_allowed');if(!validEmail(email)||(domain&&!email.endsWith('@'+domain)))throw new Error('staff_email');let invite=false;const result=await db.transaction(async client=>{const all=await db.readAll(client),staffId=clean(rawId,80)||id('staff-'),recordPath='staff/'+staffId,current=all[recordPath];if(current?.role==='owner')throw new Error('manager_locked');const taken=Object.entries(all).some(([p,v])=>p.startsWith('staff/')&&p!==recordPath&&normEmail(v.email)===email);if(taken)throw new Error('email_taken');invite=!current||normEmail(current.email)!==email;await db.put([{path:recordPath,data:{name:clean(name,80),role,campus:clean(campus,80),email}}],client);await client.query("UPDATE wil_accounts SET disabled=FALSE WHERE email=$1 AND kind='staff'",[email]);return freshView(ctx,client);});if(invite)result._result={emailSent:await sendInvitation(email,clean(name,80),role==='coordinator'?'a campus WIL coordinator':'a WIL lecturer/reviewer')};return result;}

async function removeStaff(args,ctx){const [,staffId]=args,owner=assertCoord(ctx);if(owner.role!=='owner')throw new Error('not_allowed');return db.transaction(async client=>{const all=await db.readAll(client),target=all['staff/'+staffId];if(target?.role==='owner')throw new Error('manager_locked');await db.put([{path:'staff/'+staffId,data:null}],client);if(target?.email)await client.query('UPDATE wil_accounts SET disabled=TRUE WHERE email=$1',[normEmail(target.email)]);return freshView(ctx,client);});}

async function resetStudent(args, ctx) {
  const [, studentId, unlink] = args;
  const staff = assertCoord(ctx);
  return db.transaction(async client => {
    const all = await db.readAll(client), student = all['students/' + studentId];
    if (!student) throw new Error('no_student');
    if (!canCampus(staff, student.campus)) throw new Error('not_allowed');
    const email = normEmail(student.email);
    if (unlink) {
      await db.put([{path:'students/'+studentId,data:{...student,email:'',verified:false,updatedAt:new Date().toISOString()}}],client);
      if (email) await client.query("UPDATE wil_accounts SET disabled=TRUE WHERE email=$1 AND kind='student'",[email]);
    } else {
      requireEmailSender();
      const { rows } = await client.query("SELECT * FROM wil_accounts WHERE email=$1 AND kind='student' AND disabled=FALSE",[email]);
      if (!rows.length) throw new Error('no_account');
      await emailLink(rows[0], 'reset');
    }
    return freshView(ctx, client);
  });
}

async function startDemo(args,ctx){const [,programmeId,year,campus]=args,staff=assertStaff(ctx),all=await db.readAll();if(!all['programmes/'+programmeId])throw new Error('no_programme');const studentId='demo-'+staff.id.replace(/[^A-Za-z0-9]/g,'').slice(0,30),email=studentId.toLowerCase()+'@example.test';await db.put([{path:'students/'+studentId,data:{studentNo:'DEMO-'+studentId.slice(5).toUpperCase(),programmeId,year:Number(year)||1,campus:staff.role==='owner'?clean(campus,80):staff.campus,email,demo:true,courses:[],electives:[],createdAt:new Date().toISOString()}}]);let account=(await db.getPool().query('SELECT * FROM wil_accounts WHERE email=$1',[email])).rows[0];if(!account)account=(await db.getPool().query('INSERT INTO wil_accounts(id,email,password_hash,kind,verified) VALUES($1,$2,$3,\'student\',TRUE) RETURNING *',[id('demo-acct-'),email,await bcrypt.hash(db.randomToken(),10)])).rows[0];const session=await db.createSession(account.id);return {token:'secure-cookie',email,studentId,__session:session.token,__maxAge:session.maxAge,__backupStaff:true};}

async function resetDemo(ctx){assertStaff(ctx);return db.transaction(async client=>{const all=await db.readAll(client),ops=Object.entries(all).filter(([p,v])=>p.startsWith('students/demo-')||p.startsWith('evals/demo-')||(p.startsWith('logs/')&&String(v.studentId).startsWith('demo-'))).map(([p])=>({path:p,data:null}));await db.put(ops,client);const result=await freshView(ctx,client);result._result={removed:ops.length};return result;});}

module.exports = { context, dispatch, view, identity, staffFor, clean, normEmail };
