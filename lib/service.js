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
const CAMPUS_LABELS = new Map([['eta cape town','eta CPT'], ['eta cpt','eta CPT'], ['eta johannesburg','eta JHB'], ['eta jhb','eta JHB']]);
const campusLabel = value => {
  const campus = clean(value, 80);
  return CAMPUS_LABELS.get(campus.toLowerCase()) || campus;
};
const sameCampus = (left, right) => campusLabel(left).toLowerCase() === campusLabel(right).toLowerCase();
const canCampus = (staff, campus) => !!staff && (staff.role === 'owner' ||
  (campus ? !!staff.campus && sameCampus(staff.campus, campus) : staff.role !== 'lecturer'));
const campusRecord = value => Object.hasOwn(value, 'campus') ? { ...value, campus: campusLabel(value.campus) } : value;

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
  return entry ? { id: entry[0].slice(6), ...campusRecord(entry[1]) } : null;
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
  return campusRecord(student);
}

function isAccountAdmin(who) {
  const admin = normEmail(process.env.WIL_ACCOUNT_ADMIN_EMAIL);
  return !!(admin && who.account?.verified && who.staff?.role === 'owner' && normEmail(who.account.email) === admin);
}

function assertAccountAdmin(ctx) {
  if (!isAccountAdmin(ctx.who)) throw new Error('not_allowed');
}

function findClass(all, programmeId, courseCode) {
  const programme = all['programmes/' + programmeId];
  return programme && !programme.archived && Array.isArray(programme.courses)
    ? programme.courses.find(course => course.code === courseCode && Number(course.year) > 0)
    : null;
}

function readableClasses(all, assignments) {
  if (!Array.isArray(assignments)) return [];
  return assignments.flatMap(({ programmeId, courseCode }) => {
    const course = findClass(all, programmeId, courseCode);
    return course ? [{ programmeId, courseCode, year:Number(course.year) }] : [];
  });
}

function lecturerProgrammes(all, staff) {
  return staff.role === 'lecturer' && Array.isArray(staff.programmes)
    ? staff.programmes.filter(programmeId => all['programmes/' + programmeId] && !all['programmes/' + programmeId].archived)
    : [];
}

function selectedLecturerClasses(all, staff) {
  const allowed = lecturerProgrammes(all, staff);
  return readableClasses(all, staff.selectedClasses).filter(scope => allowed.includes(scope.programmeId));
}

function lecturerClasses(all, staff) {
  if (staff.role !== 'lecturer' || !staff.campus) return [];
  return [...readableClasses(all, staff.classes), ...selectedLecturerClasses(all, staff)]
    .filter((scope, index, scopes) => scopes.findIndex(item => matchesClass(item, scope)) === index);
}

function validatedClasses(all, assignments, allowed) {
  if (!Array.isArray(assignments) || assignments.length > 80) throw new Error('bad_class');
  const classes = [];
  for (const assignment of assignments) {
    const scope = { programmeId:clean(assignment?.programmeId, 80), courseCode:clean(assignment?.courseCode, 40) };
    if ((allowed && !allowed.includes(scope.programmeId)) || !findClass(all, scope.programmeId, scope.courseCode)) throw new Error('bad_class');
    if (!classes.some(item => matchesClass(item, scope))) classes.push(scope);
  }
  return classes;
}

function inClass(student, campus, { programmeId, courseCode, year }) {
  return !!student && !student.archived && sameCampus(student.campus, campus) &&
    student.programmeId === programmeId && Number(student.year || 1) === year &&
    (!student.courses?.length || student.courses.includes(courseCode));
}

const matchesClass = (record, scope) => record.programmeId === scope.programmeId && record.courseCode === scope.courseCode;
const classActivityFor = (activity, student) => !activity.classYear || inClass(student, activity.campus, {
  programmeId:activity.programmeId, courseCode:activity.courseCode, year:Number(activity.classYear)
});

function canReviewLog(all, staff, log, classes) {
  const student = all['students/' + log.studentId];
  if (!student || !canCampus(staff, student.campus)) return false;
  if (staff.role !== 'lecturer') return true;
  const activityCampus = all['activities/' + log.activityId]?.campus;
  return (!log.campus || canCampus(staff, log.campus)) && (!activityCampus || canCampus(staff, activityCampus)) &&
    classes.some(scope => matchesClass(log, scope) && inClass(student, staff.campus, scope));
}

function canSeeActivity(staff, activity, classes) {
  return canCampus(staff, activity.campus) &&
    (staff.role !== 'lecturer' || classes.some(scope => matchesClass(activity, scope) &&
      (!activity.classYear || Number(activity.classYear) === scope.year)));
}

const FILE_LIMIT = 3 * 1024 * 1024;
const FILE_COUNT_LIMIT = 5;
const FILE_STORAGE_PREFIX = 'WIL-B64:';
const OFFICE_FOLDERS = { docx:'word/', xlsx:'xl/', pptx:'ppt/' };

function uploadContents(rawName, encoded) {
  const name = clean(rawName, 140).replace(/[<>:"/\\|?*\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '_');
  const extension = name.split('.').pop().toLowerCase();
  if (typeof encoded !== 'string' || !encoded || encoded.length > Math.ceil(FILE_LIMIT / 3) * 4) throw new Error('bad_file_size');
  const contents = Buffer.from(encoded, 'base64');
  if (!contents.length || contents.length > FILE_LIMIT || contents.toString('base64') !== encoded) throw new Error('bad_file_size');
  const start = contents.subarray(0, 8);
  const valid = extension === 'pdf' && start.subarray(0, 5).toString() === '%PDF-' ||
    extension === 'png' && start.equals(Buffer.from('89504e470d0a1a0a', 'hex')) ||
    ['jpg','jpeg'].includes(extension) && start.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')) ||
    Object.hasOwn(OFFICE_FOLDERS, extension) && start.subarray(0, 4).equals(Buffer.from('504b0304', 'hex')) &&
      contents.includes('[Content_Types].xml') && contents.includes(OFFICE_FOLDERS[extension]);
  if (!name.includes('.') || !valid) throw new Error('bad_file_type');
  return { name, contents, hash:crypto.createHash('sha256').update(contents).digest('hex') };
}

function attachmentAccess(all, account, kind, recordId) {
  if (!account) throw new Error('not_signed_in');
  if (!['logs','activities'].includes(kind) || typeof recordId !== 'string' || !recordId || recordId.length > 100 || recordId.includes('/')) throw new Error('not_allowed');
  const path = kind + '/' + recordId;
  const record = all[path];
  if (!record || record.archived) throw new Error('not_allowed');
  const who = identity(all, account), { staff } = who;
  if (kind === 'logs') {
    const student = all['students/' + record.studentId];
    if (!student) throw new Error('not_allowed');
    if (who.students.includes(record.studentId)) return { path, canUpload:record.status !== 'approved', manageAll:true };
    if (isCoord(staff) && canCampus(staff, student.campus)) return { path, canUpload:false, manageAll:false };
  } else if (staff && canSeeActivity(staff, record, lecturerClasses(all, staff))) {
    const canUpload = staff.role === 'owner' || !!(record.campus && sameCampus(staff.campus, record.campus));
    return { path, canUpload, manageAll:isCoord(staff) };
  } else if (!staff && who.students.some(studentId => {
    const student = all['students/' + studentId];
    const course = findClass(all, record.programmeId, record.courseCode);
    return student.programmeId === record.programmeId && !student.archived &&
      (!record.campus || sameCampus(record.campus, student.campus)) &&
      (!student.courses?.length || student.courses.includes(record.courseCode)) &&
      (!record.classYear && !course || Number(record.classYear || course.year) === Number(student.year || 1));
  })) return { path, canUpload:false, manageAll:false };
  throw new Error('not_allowed');
}

async function listAttachments(client, scope, account) {
  const { rows } = await client.query('SELECT id,file_name,size_bytes,uploaded_by FROM wil_files WHERE record_path=$1 ORDER BY created_at,id', [scope.path]);
  return { canUpload:scope.canUpload, files:rows.map(file => ({
    id:file.id, name:file.file_name, size:file.size_bytes,
    canRemove:scope.canUpload && (scope.manageAll || file.uploaded_by === account.id)
  })) };
}

async function attachments(method, [kind, recordId, detail], ctx) {
  const account = ctx.who.account;
  const initial = attachmentAccess(ctx.all, account, kind, recordId);
  if (method === 'listAttachments') return listAttachments(db.getPool(), initial, account);
  if (method === 'downloadAttachment') {
    const { rows:[file] } = await db.getPool().query('SELECT file_name,size_bytes,content_hash,content FROM wil_files WHERE record_path=$1 AND id=$2', [initial.path, clean(detail, 36)]);
    if (!file) throw new Error('no_file');
    const stored = Buffer.from(file.content);
    const encoded = stored.subarray(0, FILE_STORAGE_PREFIX.length).toString('ascii') === FILE_STORAGE_PREFIX;
    // Older uploads stored the raw bytes. The prefix also works with adapters that treat bytea as UTF-8.
    const data = encoded ? stored.subarray(FILE_STORAGE_PREFIX.length).toString('ascii') : stored.toString('base64');
    const bytes = encoded ? Buffer.from(data, 'base64') : stored;
    if (bytes.length !== file.size_bytes || crypto.createHash('sha256').update(bytes).digest('hex') !== file.content_hash) throw new Error('bad_file_content');
    return { name:file.file_name, data };
  }
  if (!initial.canUpload) throw new Error('not_allowed');
  const upload = method === 'uploadAttachment' ? uploadContents(detail?.name, detail?.data) : null;
  return classTransaction(async (client, all) => {
    const scope = attachmentAccess(all, account, kind, recordId);
    if (!scope.canUpload) throw new Error('not_allowed');
    if (upload) {
      const { name, contents, hash } = upload;
      const stored = Buffer.from(FILE_STORAGE_PREFIX + contents.toString('base64'), 'ascii');
      const { rows } = await client.query('SELECT id,file_name,content_hash FROM wil_files WHERE record_path=$1', [scope.path]);
      const existing = rows.find(file => file.file_name === name && file.content_hash === hash);
      if (existing) {
        await client.query('UPDATE wil_files SET content=$1 WHERE id=$2', [stored, existing.id]);
      } else {
        if (rows.length >= FILE_COUNT_LIMIT) throw new Error('too_many_files');
        await client.query('INSERT INTO wil_files(id,record_path,file_name,size_bytes,content_hash,content,uploaded_by) VALUES($1,$2,$3,$4,$5,$6,$7)',
          [crypto.randomUUID(), scope.path, name, contents.length, hash, stored, account.id]);
      }
    } else {
      const fileId = clean(detail, 36);
      const { rows:[file] } = await client.query('SELECT uploaded_by FROM wil_files WHERE record_path=$1 AND id=$2', [scope.path, fileId]);
      if (file && !scope.manageAll && file.uploaded_by !== account.id) throw new Error('not_allowed');
      if (file) await client.query('DELETE FROM wil_files WHERE record_path=$1 AND id=$2', [scope.path, fileId]);
    }
    return listAttachments(client, scope, account);
  });
}

// Run class writes and role changes in order so a concurrent edit cannot restore stale access.
async function classTransaction(fn) {
  return db.transaction(async client => {
    if (process.env.DATABASE_URL) await client.query('SELECT pg_advisory_xact_lock(130672, 1)');
    return fn(client, await db.readAll(client));
  });
}

function view(all, who) {
  const { staff, students, email } = who;
  const mine = new Set(students);
  const demo = students.some(studentId => all['students/' + studentId]?.demo);
  const accountAdmin = isAccountAdmin(who);
  const classes = staff ? lecturerClasses(all, staff) : [];
  const lecturer = staff?.role === 'lecturer';
  const programmes = lecturer ? lecturerProgrammes(all, staff) : [];
  const visibleProgrammes = lecturer ? new Set([...programmes, ...classes.map(scope => scope.programmeId)]) : null;
  const ownLoggedActivities = new Set();
  const staffView = staff ? { id:staff.id, name:staff.name, email:staff.email || '', role:staff.role, campus:staff.campus || '', classes } : null;
  if (lecturer) Object.assign(staffView, { programmes, assignedClasses:readableClasses(all, staff.classes), selectedClasses:selectedLecturerClasses(all, staff) });
  const sessionExpires = who.account?.session_expires_at ? new Date(who.account.session_expires_at).toISOString() : '';
  const out = { _me: { staff:staffView, email:email || '', students, signedIn:!!who.account, kind:who.account?.kind || '', demo, accountAdmin, sessionExpires }, _lecturers:[] };
  for (const [recordPath, value] of Object.entries(all)) {
    const [kind, recordId] = recordPath.split('/');
    if (kind === 'users') continue;
    if (kind === 'staff') {
      if (accountAdmin) out[recordPath] = { name:value.name, email:value.email || '', role:value.role, campus:campusLabel(value.campus),
        programmes:lecturerProgrammes(all, value), classes:readableClasses(all, value.classes), selectedClasses:selectedLecturerClasses(all, value) };
      continue;
    }
    if (kind === 'settings') {
      const campuses = lecturer ? [staff.campus].filter(Boolean)
        : Array.isArray(value.campuses) ? [...new Set(value.campuses.map(campusLabel).filter(Boolean))] : [];
      out[recordPath] = { ...value, campuses };
      continue;
    }
    if (kind === 'programmes') {
      if (!visibleProgrammes || visibleProgrammes.has(recordId)) out[recordPath] = value;
      continue;
    }
    if (staff) {
      if (kind === 'students' && canCampus(staff, value.campus) &&
          (staff.role !== 'lecturer' || classes.some(scope => inClass(value, staff.campus, scope)))) out[recordPath] = studentView(value, isCoord(staff));
      else if (kind === 'logs' && canReviewLog(all, staff, value, classes)) out[recordPath] = value;
      else if (kind === 'activities' && canSeeActivity(staff, value, classes)) out[recordPath] = campusRecord(value);
      else if (kind === 'partners' && canCampus(staff, value.campus)) out[recordPath] = campusRecord(value);
      else if (kind === 'arate') { const activity = all['activities/' + value.activityId]; if (activity && canSeeActivity(staff, activity, classes)) out[recordPath] = value; }
      else if (kind === 'evals' && isCoord(staff) && canCampus(staff, value.campus)) {
        const { studentId, ...evaluation } = value;
        out['evals/' + crypto.randomUUID()] = campusRecord(evaluation);
      }
      continue;
    }
    if (kind === 'students' && mine.has(recordId)) out[recordPath] = studentView(value, true);
    else if (kind === 'partners' && email) out[recordPath] = { name:value.name,type:value.type,wilTypes:value.wilTypes,siteStatus:value.siteStatus,campus:campusLabel(value.campus),streams:value.streams };
    else if (kind === 'logs' && mine.has(value.studentId)) {
      out[recordPath] = value;
      if (value.activityId) ownLoggedActivities.add(value.activityId);
    }
    else if (kind === 'activities' && [...mine].some(studentId => {
      const student = all['students/' + studentId];
      return student?.programmeId === value.programmeId && (!value.campus || sameCampus(value.campus, student.campus)) &&
        (!value.classYear || classActivityFor(value, student));
    })) out[recordPath] = campusRecord(value);
    else if (kind === 'evals' && mine.has(value.studentId)) out[recordPath] = campusRecord(value);
  }
  for (const activityId of ownLoggedActivities) {
    const path = 'activities/' + activityId;
    if (!out[path] && all[path]) out[path] = campusRecord(all[path]);
  }
  if (email) {
    const studentCampuses = students.map(studentId => all['students/' + studentId]?.campus).filter(Boolean);
    out._lecturers = Object.entries(all).filter(([path, value]) => path.startsWith('staff/') && value.name &&
      value.campus && studentCampuses.some(campus => sameCampus(campus, value.campus))).map(([, value]) => value.name).sort();
  }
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
  if (!account || db.blocksSeededDemoEmail(email)) { await bcrypt.compare(String(password), DUMMY_HASH); throw new Error('wrong_password'); }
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
  return accountTransaction(email, async client => {
    const { rows:[confirmed] } = await client.query(`UPDATE wil_accounts SET failed_attempts=0,locked_until=NULL,updated_at=NOW()
      WHERE id=$1 AND password_hash=$2 AND disabled=FALSE AND verified=TRUE AND (locked_until IS NULL OR locked_until<=NOW()) RETURNING id`,
    [account.id, account.password_hash]);
    if (!confirmed) throw new Error('wrong_password');
    return { account, session:await db.createSession(account.id, !!remember, client) };
  });
}

const TEMP_PASSWORD = /^WIL1-[A-Za-z0-9_-]{24}$/;

function approvedKind(all, email) {
  if (db.blocksSeededDemoEmail(email)) return '';
  if (staffFor(all, { email, kind:'staff' })) return 'staff';
  if (Object.entries(all).some(([path, record]) => path.startsWith('students/') && !record.archived && normEmail(record.email) === email)) return 'student';
  return '';
}

async function issueTemporaryPassword(rawEmail, ctx) {
  assertAccountAdmin(ctx);
  const email = normEmail(rawEmail);
  if (!validEmail(email)) throw new Error('bad_email');
  const password = 'WIL1-' + crypto.randomBytes(18).toString('base64url');
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
  await db.transaction(async client => {
    const kind = approvedKind(await db.readAll(client), email);
    if (!kind) throw new Error('no_invite');
    const { rows } = await client.query('SELECT kind,disabled FROM wil_accounts WHERE email=$1', [email]);
    if (rows[0] && (rows[0].disabled || rows[0].kind !== kind)) throw new Error('account_disabled');
    await client.query(`INSERT INTO wil_temporary_passwords(email,kind,token_hash,expires_at)
      VALUES($1,$2,$3,$4) ON CONFLICT (email) DO UPDATE SET
      kind=EXCLUDED.kind,token_hash=EXCLUDED.token_hash,expires_at=EXCLUDED.expires_at`,
      [email,kind,db.hashToken(password),expiresAt]);
  });
  return { email, password, expiresAt };
}

async function temporaryGrant(email, password) {
  if (typeof password !== 'string' || !TEMP_PASSWORD.test(password)) return false;
  const { rows } = await db.getPool().query('SELECT kind FROM wil_temporary_passwords WHERE email=$1 AND token_hash=$2 AND expires_at>NOW()', [email,db.hashToken(password)]);
  return rows[0]?.kind || false;
}

function accountTransaction(email, fn) {
  return db.transaction(async client => {
    if (process.env.DATABASE_URL) await client.query('SELECT pg_advisory_xact_lock(130673, hashtext($1))', [email]);
    return fn(client);
  });
}

async function chooseFirstPassword(rawEmail, temporary, password, remember = false) {
  const email = normEmail(rawEmail);
  if (!validSetupPassword(password) || password === temporary) throw new Error('bad_setup_password');
  if (!await temporaryGrant(email, temporary)) throw new Error('bad_temporary_password');
  const passwordHash = await bcrypt.hash(password, 12);
  return accountTransaction(email, async client => {
    const { rows:[grant] } = await client.query(
      'DELETE FROM wil_temporary_passwords WHERE email=$1 AND token_hash=$2 AND expires_at>NOW() RETURNING kind',
      [email,db.hashToken(temporary)]);
    if (!grant || approvedKind(await db.readAll(client), email) !== grant.kind) throw new Error('bad_temporary_password');
    const account = await client.query(`INSERT INTO wil_accounts(id,email,password_hash,kind,verified)
      VALUES($1,$2,$3,$4,TRUE) ON CONFLICT (email) DO UPDATE SET
      password_hash=EXCLUDED.password_hash,verified=TRUE,failed_attempts=0,locked_until=NULL,updated_at=NOW()
      WHERE wil_accounts.kind=EXCLUDED.kind AND wil_accounts.disabled=FALSE RETURNING id`, [id('acct-'),email,passwordHash,grant.kind]);
    if (account.rows.length !== 1) throw new Error('account_disabled');
    await client.query('DELETE FROM wil_sessions WHERE account_id=$1', [account.rows[0].id]);
    await client.query('DELETE FROM wil_email_tokens WHERE account_id=$1', [account.rows[0].id]);
    // Commit the first session together with the password and grant redemption.
    const session = await db.createSession(account.rows[0].id, !!remember, client);
    return { email, signedIn:true, staff:grant.kind === 'staff', __session:session.token, __maxAge:session.maxAge };
  });
}

/** Signed-in users change their own password. Other devices can be signed out at the same time. */
async function changePassword([current, next, signOutOthers], ctx) {
  const account = ctx.who.account;
  if (!account) throw new Error('not_signed_in');
  if (/^demo-/.test(account.email)) throw new Error('not_allowed');
  if (typeof current !== 'string' || !current) throw new Error('missing_current');
  if (!validSetupPassword(next)) throw new Error('bad_setup_password');
  if (next === current) throw new Error('bad_same_password');
  const pool = db.getPool();
  const { rows:[fresh] } = await pool.query('SELECT * FROM wil_accounts WHERE id=$1', [account.id]);
  if (!fresh || fresh.disabled) throw new Error('account_disabled');
  if (fresh.locked_until && new Date(fresh.locked_until) > new Date()) throw new Error('too_many');
  if (!(await bcrypt.compare(current, fresh.password_hash))) {
    const attempts = (fresh.locked_until ? 0 : Number(fresh.failed_attempts || 0)) + 1;
    await pool.query(`UPDATE wil_accounts SET failed_attempts=$2, locked_until=CASE WHEN $2>=5 THEN NOW()+INTERVAL '15 minutes' ELSE NULL END
      WHERE id=$1 AND password_hash=$3 AND disabled=FALSE`, [fresh.id, attempts, fresh.password_hash]);
    throw new Error(attempts >= 5 ? 'too_many' : 'wrong_current');
  }
  const passwordHash = await bcrypt.hash(next, 12);
  let signedOut = 0;
  await accountTransaction(fresh.email, async client => {
    if (!(await db.sessionAccount(ctx.rawSession, client))) throw new Error('not_signed_in');
    const { rows:[updated] } = await client.query(`UPDATE wil_accounts SET password_hash=$2,failed_attempts=0,locked_until=NULL,updated_at=NOW()
      WHERE id=$1 AND password_hash=$3 AND disabled=FALSE AND (locked_until IS NULL OR locked_until<=NOW()) RETURNING id`,
    [fresh.id, passwordHash, fresh.password_hash]);
    if (!updated) throw new Error('account_changed');
    await client.query('DELETE FROM wil_temporary_passwords WHERE email=$1', [fresh.email]);
    if (signOutOthers) {
      const removed = await client.query('DELETE FROM wil_sessions WHERE account_id=$1 AND token_hash<>$2 RETURNING token_hash', [fresh.id, db.hashToken(ctx.rawSession)]);
      signedOut = removed.rows.length;
    }
  });
  return { ok:true, signedOut };
}

/** Facts for the "My account" panel: when this session ends and how many devices are signed in. */
async function accountInfo(ctx) {
  const account = ctx.who.account;
  if (!account) throw new Error('not_signed_in');
  const { rows } = await db.getPool().query('SELECT COUNT(*)::int AS n FROM wil_sessions WHERE account_id=$1 AND expires_at>NOW()', [account.id]);
  return { email:account.email, kind:account.kind, sessions:Number(rows[0]?.n) || 1,
    expiresAt:account.session_expires_at ? new Date(account.session_expires_at).toISOString() : '',
    demo:/^demo-/.test(account.email) };
}

async function signOutEverywhere(ctx) {
  const account = ctx.who.account;
  if (!account) throw new Error('not_signed_in');
  if (/^demo-/.test(account.email)) throw new Error('not_allowed');
  await accountTransaction(account.email, async client => {
    if (!(await db.sessionAccount(ctx.rawSession, client))) throw new Error('not_signed_in');
    await client.query('DELETE FROM wil_sessions WHERE account_id=$1', [account.id]);
  });
  return { ok:true, __signOut:true };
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

function assertStaff(ctx) { if (!ctx.who.staff) throw new Error('not_allowed'); return ctx.who.staff; }
function assertCoord(ctx) { const staff = assertStaff(ctx); if (!isCoord(staff)) throw new Error('not_allowed'); return staff; }

async function dispatch(method, args, ctx) {
  args = Array.isArray(args) ? args : [];
  if (method === 'getData') return view(ctx.all, ctx.who);
  if (['listAttachments','uploadAttachment','downloadAttachment','removeAttachment'].includes(method)) return attachments(method, args, ctx);
  if (method === 'clientError') { console.error('Browser error:', clean(args[0],500)); return true; }
  if (method === 'issueTemporaryPassword') return issueTemporaryPassword(args[0], ctx);
  if (method === 'chooseFirstPassword') return chooseFirstPassword(args[0], args[1], args[2], !!args[3]);
  if (method === 'changePassword') return changePassword(args, ctx);
  if (method === 'accountInfo') return accountInfo(ctx);
  if (method === 'signOutEverywhere') return signOutEverywhere(ctx);
  if (['registerAccount','registerStudent','claimStudent','verifyEmail','requestPasswordReset','resendVerification','confirmPasswordReset'].includes(method)) throw new Error('email_disabled');
  if (method === 'completeStaffSetup') return completeStaffSetup(args[0], args[1], ctx.all);
  if (method === 'signIn' || method === 'staffLogin') {
    const staffOnly = method === 'staffLogin';
    const email = normEmail(args[0]);
    const grant = await temporaryGrant(email, args[1]);
    if (grant && (!staffOnly || grant === 'staff') && approvedKind(ctx.all, email) === grant) {
      return { email, firstSignIn:true };
    }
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
  if (method === 'bulkLecturers') return bulkLecturers(args, ctx);
  if (method === 'saveMyClasses') return saveMyClasses(args[0], ctx);
  if (method === 'removeStaff') return removeStaff(args, ctx);
  if (method === 'resetStudent') return resetStudent(args, ctx);
  if (method === 'startDemo') return startDemo(args, ctx);
  if (method === 'resetDemo') return resetDemo(ctx);
  throw new Error('unknown_method');
}

async function saveRecord(args, ctx) {
  const [,kind,rawId,data] = args;
  if (!Object.hasOwn(FIELDS, kind)) throw new Error('not_allowed');
  return classTransaction(async (client, all) => {
    const staff = staffFor(all, ctx.who.account);
    const lecturer = staff?.role === 'lecturer';
    if (!isCoord(staff) && !(lecturer && kind === 'activities' && data)) throw new Error('not_allowed');
    if (staff.role !== 'owner' && ['programmes','settings'].includes(kind)) throw new Error('not_allowed');
    let recordId = kind === 'settings' ? 'main' : clean(rawId,80);
    if (!recordId) recordId = id(kind === 'activities' ? 'a' : kind === 'students' ? 'st' : kind === 'partners' ? 'p' : 'x');
    const recordPath = kind + '/' + recordId, current = all[recordPath];
    if (current && !canCampus(staff,current.campus)) throw new Error('not_allowed');
    if (lecturer && rawId && (!current || current.createdByStaffId !== staff.id || current.archived ||
        !canSeeActivity(staff, current, lecturerClasses(all, staff)))) throw new Error('not_allowed');
    if (data == null) await db.put([{path:recordPath,data:null}],client);
    else {
      const record = { ...(current || {}), ...pick(data,FIELDS[kind]) };
      if (staff.role !== 'owner' && ['activities','students','partners'].includes(kind)) record.campus = staff.campus;
      if (kind === 'activities' && current?.classYear &&
          (!matchesClass(record, current) || !sameCampus(record.campus, current.campus))) throw new Error('bad_class');
      if (lecturer) {
        const scope = lecturerClasses(all, staff).find(item => matchesClass(record, item));
        if (!scope || !clean(record.title) || record.archived || record.partnerId &&
            (!all['partners/' + record.partnerId] || !canCampus(staff, all['partners/' + record.partnerId].campus))) throw new Error('bad_class');
        record.classYear = scope.year;
        record.createdByStaffId = staff.id;
        record.staffLead = staff.name;
      }
      if (kind === 'students' && (!current || Object.prototype.hasOwnProperty.call(data,'studentNo'))) {
        record.studentNo = clean(record.studentNo, 30);
        if (!record.studentNo) throw new Error('bad_student_number');
      }
      if (kind === 'students' && Object.prototype.hasOwnProperty.call(data,'email')) {
        record.email = normEmail(data.email);
        if (record.email && normEmail(current?.email) !== record.email) {
          await client.query("UPDATE wil_accounts SET disabled=FALSE WHERE email=$1 AND kind='student'", [record.email]);
        }
      }
      const now = new Date().toISOString(); if (!current) { record.createdBy=staff.name; record.createdAt=now; } record.updatedBy=staff.name; record.updatedAt=now;
      await db.put([{path:recordPath,data:record}],client);
    }
    const result = await freshView(ctx,client);
    if (data != null && kind === 'activities') result._result = { id:recordId };
    return result;
  });
}

async function bulkStudents(args,ctx) {
  const [,programmeId,rows,defaults={}] = args;
  return classTransaction(async (client, all) => {
    const staff = staffFor(all, ctx.who.account);
    if (staff?.role === 'lecturer') return enrolClassStudents(client, all, ctx, staff, programmeId, defaults?.courseCode, rows);
    if (!isCoord(staff)) throw new Error('not_allowed');
    if (!all['programmes/'+programmeId]) throw new Error('no_programme');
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
      if (!studentNo || processed.has(key) || (current && staff.role !== 'owner' && !sameCampus(current.campus, staff.campus))) {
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
      ops.push({path:found || 'students/'+id('st'),data});
    }
    await db.put(ops,client); const result=await freshView(ctx,client); result._result={added,updated,skipped}; return result;
  });
}

async function enrolClassStudents(client, all, ctx, staff, programmeId, courseCode, rows) {
  const scope = lecturerClasses(all, staff).find(item => matchesClass({ programmeId, courseCode }, item));
  if (!scope) throw new Error('bad_class');
  const students = Object.entries(all).filter(([path]) => path.startsWith('students/'));
  const byNumber = new Map(), emailNumbers = new Map(), staffEmails = new Set();
  for (const [path, student] of students) {
    const number = clean(student.studentNo, 30).toUpperCase(), email = normEmail(student.email);
    if (!byNumber.has(number)) byNumber.set(number, []);
    byNumber.get(number).push([path, student]);
    if (email) {
      if (!emailNumbers.has(email)) emailNumbers.set(email, new Set());
      emailNumbers.get(email).add(number);
    }
  }
  for (const [path, record] of Object.entries(all)) if (path.startsWith('staff/')) staffEmails.add(normEmail(record.email));
  const seen = new Set(), operations = [], result = { added:0, updated:0, unchanged:0, skipped:0 };
  for (const row of (Array.isArray(rows) ? rows : []).slice(0, 3000)) {
    const studentNo = clean(row?.studentNo, 30), key = studentNo.toUpperCase(), email = normEmail(row?.email);
    const records = byNumber.get(key) || [];
    const [path, current] = records.length === 1 ? records[0] : [];
    if (!key || seen.has(key) || !validEmail(email) || staffEmails.has(email) ||
        [...(emailNumbers.get(email) || [])].some(number => number !== key) || records.length > 1 ||
        (row?.year && Number(row.year) !== scope.year) || (row?.campus && !sameCampus(row.campus, staff.campus)) ||
        (Array.isArray(row?.courses) && row.courses.some(code => code !== courseCode)) ||
        (current && (current.archived || current.withdrawn === 'yes' || normEmail(current.email) !== email ||
          !inClass({ ...current, courses:[] }, staff.campus, scope)))) {
      result.skipped++;
      continue;
    }
    seen.add(key);
    if (current && inClass(current, staff.campus, scope)) {
      result.unchanged++;
      continue;
    }
    emailNumbers.set(email, new Set([key]));
    const now = new Date().toISOString();
    if (current) {
      operations.push({ path, data:{ ...current, courses:[...current.courses, courseCode], updatedAt:now, updatedBy:staff.name } });
      result.updated++;
    } else {
      operations.push({ path:'students/' + id('st'), data:{ studentNo, email, programmeId, campus:staff.campus, year:scope.year, courses:[courseCode], createdAt:now, createdBy:staff.name } });
      result.added++;
    }
  }
  await db.put(operations, client);
  const projection = await freshView(ctx, client);
  projection._result = result;
  return projection;
}

async function setElectives(args,ctx){const [,studentId,codes]=args;return db.transaction(async client=>{const all=await db.readAll(client),st=all['students/'+studentId];if(!st)throw new Error('no_student');const own=ctx.who.email&&normEmail(st.email)===ctx.who.email;if(!own&&!isCoord(ctx.who.staff))throw new Error('not_allowed');if(ctx.who.staff&&!canCampus(ctx.who.staff,st.campus))throw new Error('not_allowed');const p=all['programmes/'+st.programmeId]||{},ok=(p.courses||[]).filter(c=>/optional/i.test(c.mandatory||'')).map(c=>c.code);await db.put([{path:'students/'+studentId,data:{...st,electives:[...new Set((codes||[]).filter(c=>ok.includes(c)))].slice(0,20),electivesAt:new Date().toISOString()}}],client);return freshView(ctx,client);});}

async function saveLog(args,ctx){const [,rawId,data={}] = args;if(!ctx.who.email)throw new Error('not_signed_in');return classTransaction(async (client, all)=>{const st=all['students/'+data.studentId];if(!st||normEmail(st.email)!==ctx.who.email)throw new Error('not_allowed');const own=data.activityId==='_own',act=own?null:all['activities/'+data.activityId];if(!own&&(!act||!classActivityFor(act,st)||act.classYear&&act.archived))throw new Error('no_activity');const programme=all['programmes/'+st.programmeId]||{},ownCourse=own&&(programme.courses||[]).find(c=>c.code===data.courseCode);if(own&&!ownCourse)throw new Error('eval_course');if(own&&!clean(data.ownTitle,160))throw new Error('own_title');const workplace=data.location==='workplace';if(own&&!workplace)throw new Error('own_place');if(workplace&&(!clean(data.partnerId,80)||!clean(data.mentorName,80)||!(clean(data.mentorPhone,30)||clean(data.mentorEmail,120))))throw new Error('contact_needed');const sessions=Math.max(1,Math.min(500,Number(data.sessions)||1)),each=Number(data.hoursEach),hours=Math.round(sessions*each*100)/100;if(!(each>0)||hours>2000)throw new Error('bad_hours');if(!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date||''))||isNaN(Date.parse(data.date)))throw new Error('bad_date');const reflection=clean(data.reflection,6000);if(reflection.length<20)throw new Error('short_reflection');const logId=clean(rawId,100)||id('l'),current=all['logs/'+logId];if(current&&(current.studentId!==data.studentId||current.status==='approved'))throw new Error(current?.status==='approved'?'locked':'not_allowed');const now=new Date().toISOString(),record={...(current||{}),studentId:data.studentId,activityId:own?'':data.activityId,programmeId:st.programmeId,campus:current?.campus || campusLabel(st.campus),courseCode:own?ownCourse.code:(act.courseCode||''),own,ownTitle:own?clean(data.ownTitle,160):'',ownType:own?clean(data.ownType,60):'',date:clean(data.date,20),sessions,hoursEach:each,hours,location:workplace?'workplace':'campus',partnerId:workplace?clean(data.partnerId,80):'',workplace:clean(data.workplace,120),mentorName:workplace?clean(data.mentorName,80):'',mentorPhone:workplace?clean(data.mentorPhone,30):'',mentorEmail:workplace?clean(data.mentorEmail,120):'',reflection,studentRating:ratings(data.studentRating),status:'pending',updatedAt:now,createdAt:current?.createdAt||now,comments:current?.comments||[]};await db.put([{path:'logs/'+logId,data:record}],client);const view=await freshView(ctx,client);view._result={id:logId};return view;});}

async function deleteLog(args,ctx){const [,logId]=args;return classTransaction(async (client, all)=>{const log=all['logs/'+logId],staff=staffFor(all,ctx.who.account);if(!log)return freshView(ctx,client);const st=all['students/'+log.studentId],own=ctx.who.email&&st&&normEmail(st.email)===ctx.who.email&&log.status!=='approved';if(!own&&!isCoord(staff))throw new Error('not_allowed');if(staff&&st&&!canCampus(staff,st.campus))throw new Error('not_allowed');await db.put([{path:'logs/'+logId,data:null}],client);return freshView(ctx,client);});}

async function reviewLog(args,ctx){const [,logId,status,note]=args;if(!['approved','rejected','pending'].includes(status))throw new Error('bad_status');return classTransaction(async (client, all)=>{const staff=staffFor(all,ctx.who.account);if(!isCoord(staff))throw new Error('not_allowed');const log=all['logs/'+logId],st=log&&all['students/'+log.studentId];if(!log)throw new Error('no_log');if(!st||!canCampus(staff,st.campus))throw new Error('not_allowed');const text=clean(note,2000),record={...log,status,reviewedBy:staff.name,reviewedAt:new Date().toISOString(),comments:text?[...(log.comments||[]),{by:staff.name,role:staff.role==='owner'?'coordinator':staff.role,text,at:new Date().toISOString(),kind:status}]:(log.comments||[])};await db.put([{path:'logs/'+logId,data:record}],client);return freshView(ctx,client);});}

async function commentLog(args,ctx){const [,logId,textRaw]=args,text=clean(textRaw,3000);if(!text)throw new Error('empty');return classTransaction(async (client, all)=>{const staff=staffFor(all,ctx.who.account),log=all['logs/'+logId];if(!staff||!log||!canReviewLog(all,staff,log,lecturerClasses(all,staff)))throw new Error('not_allowed');await db.put([{path:'logs/'+logId,data:{...log,comments:[...(log.comments||[]),{by:staff.name,role:staff.role==='owner'?'coordinator':staff.role,text,at:new Date().toISOString()}]}}],client);return freshView(ctx,client);});}

async function rateActivity(args,ctx){const [,activityId,value]=args,rating=ratings(value);if(!rating)throw new Error('no_rating');return classTransaction(async (client, all)=>{const staff=staffFor(all,ctx.who.account),activity=all['activities/'+activityId];if(!staff||!activity||!canSeeActivity(staff,activity,lecturerClasses(all,staff)))throw new Error('not_allowed');await db.put([{path:`arate/${activityId}~${staff.id}`,data:{...rating,activityId,by:staff.name,role:staff.role==='owner'?'coordinator':staff.role,at:new Date().toISOString()}}],client);return freshView(ctx,client);});}

async function addWorkplace(args,ctx){const [,data={}] = args;if(!ctx.who.email&&!ctx.who.staff)throw new Error('not_signed_in');if(ctx.who.staff?.role==='lecturer')throw new Error('not_allowed');const rec=pick(data,['name','type','contact','email','mobile','position','wilTypes','notes','campus','town']);if(!rec.name)throw new Error('bad_name');return db.transaction(async client=>{const all=await db.readAll(client),existing=Object.entries(all).find(([p,v])=>p.startsWith('partners/')&&String(v.name||'').toLowerCase()===rec.name.toLowerCase());if(existing){const result=await freshView(ctx,client);result._result={id:existing[0].slice(9),existing:true};return result;}const partnerId=id('p');await db.put([{path:'partners/'+partnerId,data:{...rec,type:rec.type||'Organisation',siteStatus:'In progress',addedBy:ctx.who.email?'Student':'Staff: '+ctx.who.staff.name,createdAt:new Date().toISOString()}}],client);const result=await freshView(ctx,client);result._result={id:partnerId};return result;});}

async function saveEval(args,ctx){const [,kind,data={}] = args,size=EVAL_SIZE[kind];if(!ctx.who.email)throw new Error('not_signed_in');if(!size)throw new Error('bad_kind');const answers=(data.r||[]).slice(0,size[0]).map(Number);if(answers.length!==size[0]||answers.some(n=>!Number.isInteger(n)||n<1||n>4))throw new Error('eval_incomplete');const lecturer=kind==='lecturer'?clean(data.lecturer,80):'';if(kind==='lecturer'&&!lecturer)throw new Error('eval_lecturer');return db.transaction(async client=>{const all=await db.readAll(client),st=all['students/'+data.studentId];if(!st||normEmail(st.email)!==ctx.who.email)throw new Error('not_allowed');const course=(all['programmes/'+st.programmeId]?.courses||[]).find(c=>c.code===data.courseCode);if(!course)throw new Error('eval_course');const key=crypto.createHash('sha256').update(`${kind}:${course.code}:${lecturer.toLowerCase()}`).digest('hex').slice(0,12),recordPath=`evals/${data.studentId}~${key}`,current=all[recordPath],now=new Date().toISOString();await db.put([{path:recordPath,data:{kind,studentId:data.studentId,programmeId:st.programmeId,year:st.year||1,campus:(all['settings/main']?.campuses||[]).includes(data.campus)?data.campus:st.campus,courseCode:course.code,lecturer,r:answers,o:Array.from({length:size[1]},(_,i)=>clean((data.o||[])[i],3000)),v:1,at:now,firstAt:current?.firstAt||current?.at||now}}],client);return freshView(ctx,client);});}

async function saveStaff(args, ctx) {
  const [, rawId, name, role, rawCampus, rawEmail, rawClasses, rawProgrammes] = args;
  assertAccountAdmin(ctx);
  const email = normEmail(rawEmail);
  const domain = normEmail(process.env.STAFF_EMAIL_DOMAIN);
  if (!clean(name, 80)) throw new Error('bad_name');
  if (!['owner','coordinator','lecturer'].includes(role)) throw new Error('not_allowed');
  if (!validEmail(email) || (domain && !email.endsWith('@'+domain))) throw new Error('staff_email');
  return classTransaction(async (client, all) => {
    const path = 'staff/' + (clean(rawId,80) || id('staff-'));
    const current = all[path];
    if (current && normEmail(current.email) === normEmail(process.env.WIL_ACCOUNT_ADMIN_EMAIL)) throw new Error('manager_locked');
    if (Object.entries(all).some(([p,v]) => p.startsWith('staff/') && p !== path && normEmail(v.email) === email)) throw new Error('email_taken');
    const campus = role === 'owner' ? '' : campusLabel(rawCampus);
    if (role !== 'owner' && !(all['settings/main']?.campuses || []).some(value => sameCampus(value, campus))) throw new Error('bad_campus');
    const oldEmail = normEmail(current?.email);
    const classes = role === 'lecturer' ? validatedClasses(all, rawClasses ?? readableClasses(all, current?.classes)) : [];
    const programmeIds = role === 'lecturer' ? rawProgrammes ?? (current ? lecturerProgrammes(all, current) : []) : [];
    if (!Array.isArray(programmeIds) || programmeIds.length > 80 || programmeIds.some(programmeId =>
      typeof programmeId !== 'string' || !all['programmes/' + programmeId] || all['programmes/' + programmeId].archived)) throw new Error('bad_programme');
    const programmes = [...new Set(programmeIds)];
    const selectedClasses = role === 'lecturer' && current?.role === 'lecturer' && oldEmail === email && sameCampus(current.campus, campus)
      ? selectedLecturerClasses(all, current).filter(scope => programmes.includes(scope.programmeId)) : [];
    await db.put([{ path, data:{ name:clean(name,80), role, campus, email, classes, programmes, selectedClasses } }], client);
    if (oldEmail && oldEmail !== email) await closeStaffAccount(client, oldEmail);
    await client.query("UPDATE wil_accounts SET disabled=FALSE WHERE email=$1 AND kind='staff'", [email]);
    return freshView(ctx, client);
  });
}

async function saveMyClasses(choices, ctx) {
  return classTransaction(async (client, all) => {
    const staff = staffFor(all, ctx.who.account);
    if (staff?.role !== 'lecturer' || !staff.campus) throw new Error('not_allowed');
    const selectedClasses = validatedClasses(all, choices, lecturerProgrammes(all, staff));
    const path = 'staff/' + staff.id;
    await db.put([{ path, data:{ ...all[path], selectedClasses } }], client);
    return freshView(ctx, client);
  });
}

async function bulkLecturers([rows, defaultCampus], ctx) {
  assertAccountAdmin(ctx);
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 500) throw new Error('bad_lecturer_rows');
  const domain = normEmail(process.env.STAFF_EMAIL_DOMAIN ?? 'etacollege.com');
  return classTransaction(async (client, all) => {
    const programmes = new Map(), staffRoster = new Map(), takenStudentEmails = new Set();
    const programmeKey = value => clean(value,180).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]/g,'');
    const campusKey = value => campusLabel(value).toLowerCase().replace(/^eta\s+/, '');
    const campuses = new Map((all['settings/main']?.campuses || []).map(value => [campusKey(value), campusLabel(value)]));
    for (const [path, data] of Object.entries(all)) {
      if (path.startsWith('programmes/') && !data.archived) {
        const programmeId = path.slice(11);
        for (const label of [data.name, data.code, programmeId]) if (label) programmes.set(programmeKey(label), programmeId);
      } else if (path.startsWith('staff/')) {
        staffRoster.set(normEmail(data.email), { path, data });
      } else if (path.startsWith('students/') && data.email) {
        takenStudentEmails.add(normEmail(data.email));
      }
    }
    const { rows:studentAccounts } = await client.query("SELECT email FROM wil_accounts WHERE kind='student'");
    for (const account of studentAccounts) takenStudentEmails.add(normEmail(account.email));
    const result = { added:0, updated:0, unchanged:0, issues:[] };
    const ops = [], seen = new Set();
    for (const [index, row] of rows.entries()) {
      const firstName = clean(row?.firstName,80), surname = clean(row?.surname,80), email = normEmail(row?.email);
      const campus = campuses.get(campusKey(row?.campus || defaultCampus));
      const cells = clean(row?.programmes,1200).split(/[|;/]+/).map(value => value.trim()).filter(Boolean);
      const ids = cells.map(value => programmes.get(programmeKey(value)));
      const existing = staffRoster.get(email);
      let reason = '';
      if (!firstName || !surname) reason = 'Enter a name and surname.';
      else if (!validEmail(email) || (domain && !email.endsWith('@' + domain))) reason = 'Enter a valid eta email.';
      else if (!campus) reason = 'Choose a valid campus.';
      else if (!ids.length || ids.some(value => !value)) reason = 'Use recognised programme names or codes. Separate them with |.';
      else if (seen.has(email)) reason = 'This email already appears in the file.';
      else if (takenStudentEmails.has(email)) reason = 'This email is linked to a student.';
      else if (existing && existing.data.role !== 'lecturer') reason = 'This email belongs to a staff account with another role.';
      else if (existing && !sameCampus(existing.data.campus, campus)) reason = 'This lecturer has another campus. Change it in Staff accounts.';
      if (reason) {
        result.issues.push({ row:index + 2, reason });
        continue;
      }
      seen.add(email);
      const name = clean(firstName + ' ' + surname, 80);
      const previous = existing ? lecturerProgrammes(all, existing.data) : [];
      const allowed = [...new Set([...previous, ...ids])];
      if (existing && existing.data.name === name && allowed.length === previous.length) {
        result.unchanged++;
        continue;
      }
      const path = existing?.path || 'staff/' + id('staff-');
      ops.push({ path, data:{ ...existing?.data, name, firstName, surname, email, campus, role:'lecturer', programmes:allowed } });
      if (existing) result.updated++;
      else result.added++;
      await client.query("UPDATE wil_accounts SET disabled=FALSE WHERE email=$1 AND kind='staff'", [email]);
    }
    await db.put(ops, client);
    const projection = await freshView(ctx, client);
    projection._result = result;
    return projection;
  });
}

async function closeStaffAccount(client, email) {
  await client.query("UPDATE wil_accounts SET disabled=TRUE WHERE email=$1 AND kind='staff'", [email]);
  await client.query("DELETE FROM wil_temporary_passwords WHERE email=$1 AND kind='staff'", [email]);
}

async function removeStaff(args, ctx) {
  const [, staffId] = args;
  assertAccountAdmin(ctx);
  return classTransaction(async (client, all) => {
    const path = 'staff/' + staffId;
    const target = all[path];
    if (target && normEmail(target.email) === normEmail(process.env.WIL_ACCOUNT_ADMIN_EMAIL)) throw new Error('manager_locked');
    await db.put([{ path, data:null }], client);
    if (target?.email) await closeStaffAccount(client, normEmail(target.email));
    return freshView(ctx, client);
  });
}

async function resetStudent(args, ctx) {
  const [, studentId, unlink] = args;
  const staff = assertCoord(ctx);
  if (!unlink) throw new Error('email_disabled');
  return db.transaction(async client => {
    const all = await db.readAll(client), student = all['students/' + studentId];
    if (!student) throw new Error('no_student');
    if (!canCampus(staff, student.campus)) throw new Error('not_allowed');
    const email = normEmail(student.email);
    await db.put([{path:'students/'+studentId,data:{...student,email:'',verified:false,updatedAt:new Date().toISOString()}}],client);
    if (email) {
      await client.query("UPDATE wil_accounts SET disabled=TRUE WHERE email=$1 AND kind='student'", [email]);
      await client.query("DELETE FROM wil_temporary_passwords WHERE email=$1 AND kind='student'", [email]);
    }
    return freshView(ctx, client);
  });
}

async function startDemo(args,ctx){const [,programmeId,year,campus]=args,staff=assertCoord(ctx),all=await db.readAll();if(!all['programmes/'+programmeId])throw new Error('no_programme');const studentId='demo-'+staff.id.replace(/[^A-Za-z0-9]/g,'').slice(0,30),email=studentId.toLowerCase()+'@example.test';await db.put([{path:'students/'+studentId,data:{studentNo:'DEMO-'+studentId.slice(5).toUpperCase(),programmeId,year:Number(year)||1,campus:staff.role==='owner'?clean(campus,80):staff.campus,email,demo:true,courses:[],electives:[],createdAt:new Date().toISOString()}}]);let account=(await db.getPool().query('SELECT * FROM wil_accounts WHERE email=$1',[email])).rows[0];if(!account)account=(await db.getPool().query('INSERT INTO wil_accounts(id,email,password_hash,kind,verified) VALUES($1,$2,$3,\'student\',TRUE) RETURNING *',[id('demo-acct-'),email,await bcrypt.hash(db.randomToken(),10)])).rows[0];const session=await db.createSession(account.id);return {token:'secure-cookie',email,studentId,__session:session.token,__maxAge:session.maxAge,__backupStaff:true};}

async function resetDemo(ctx){assertCoord(ctx);return db.transaction(async client=>{const all=await db.readAll(client),ops=Object.entries(all).filter(([p,v])=>p.startsWith('students/demo-')||p.startsWith('evals/demo-')||(p.startsWith('logs/')&&String(v.studentId).startsWith('demo-'))).map(([p])=>({path:p,data:null}));await db.put(ops,client);const result=await freshView(ctx,client);result._result={removed:ops.length};return result;});}

module.exports = { context, dispatch, view, identity, staffFor, clean, normEmail };
