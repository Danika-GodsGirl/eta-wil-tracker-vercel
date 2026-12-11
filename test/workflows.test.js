'use strict';

process.env.NODE_ENV = 'test';
process.env.DEMO_SEED = 'true';
process.env.ALLOW_EPHEMERAL_DEMO = 'true';
process.env.STAFF_EMAIL_DOMAIN = '';

const test = require('node:test');
const assert = require('node:assert/strict');
const db = require('../lib/db');
const service = require('../lib/service');

async function login(email, kind='student') {
  const anon = await service.context('');
  const result = await service.dispatch(kind === 'staff' ? 'staffLogin' : 'signIn', [email,'DemoPass123!'], anon);
  return { result, ctx:await service.context(result.__session) };
}

test.before(async () => { await db.ensureReady(); });

test('static demo starts with fictional accounts only', async () => {
  const all = await db.readAll();
  assert.equal(all['staff/demo-owner'].email, 'owner@example.test');
  assert.equal(Object.values(all).some(v => JSON.stringify(v).includes('@etacollege.com')), false);
});

test('campus coordinator cannot see a student from another campus', async () => {
  const { ctx } = await login('coordinator@example.test','staff');
  const data = await service.dispatch('getData',[{}],ctx);
  assert.ok(data['students/demo-student']);
  assert.equal(data['students/demo-other-campus'], undefined);
});

test('older campus names remain accessible within the correct campus', async () => {
  const { ctx } = await login('coordinator@example.test', 'staff');
  const records = { ...ctx.all,
    'students/older-cpt': { studentNo:'CPT-OLD', campus:'eta Cape Town' },
    'students/older-jhb': { studentNo:'JHB-OLD', campus:'eta Johannesburg' }
  };
  const projection = service.view(records, ctx.who);
  assert.equal(projection['students/older-cpt'].campus, 'eta CPT');
  assert.equal(projection['students/older-jhb'], undefined);
});

test('student can submit a log and coordinator can approve it', async () => {
  const student = await login('student@example.test');
  let data = await service.dispatch('saveLog',[{},'',{
    studentId:'demo-student', activityId:'demo-activity-1', date:'2027-03-20', sessions:2, hoursEach:2,
    location:'workplace', partnerId:'demo-partner-1', mentorName:'Demo Mentor', mentorPhone:'000',
    reflection:'I completed a fictional supervised WIL activity and connected the experience to safe professional practice.',
    studentRating:{ relevance:5,learning:5,organisation:4,note:'Demo' }
  }],student.ctx);
  const log = Object.entries(data).find(([p,v]) => p.startsWith('logs/') && v.date === '2027-03-20');
  assert.ok(log);
  const coordinator = await login('coordinator@example.test','staff');
  data = await service.dispatch('reviewLog',[{},log[0].slice(5),'approved','Fictional approval for testing.'],coordinator.ctx);
  assert.equal(data[log[0]].status,'approved');
  assert.equal(data[log[0]].comments.length,1);
});

test('coordinator receives anonymous evaluation results', async () => {
  const student = await login('student@example.test');
  await service.dispatch('saveEval',[{},'course',{ studentId:'demo-student',campus:'eta CPT',courseCode:'SESC 3 03',r:Array(12).fill(4),o:Array(5).fill('Fictional answer') }],student.ctx);
  const coordinator = await login('coordinator@example.test','staff');
  const data = await service.dispatch('getData',[{}],coordinator.ctx);
  const evaluation = Object.entries(data).find(([p]) => p.startsWith('evals/'));
  assert.ok(evaluation);
  assert.doesNotMatch(evaluation[0], /demo-student/);
  assert.equal(Object.prototype.hasOwnProperty.call(evaluation[1],'studentId'),false);
});

test('student numbers replace stored names for students and staff, and imports discard name columns', async () => {
  const fixture = (await db.readAll())['students/demo-student'];
  await db.put([{ path:'students/demo-student', data:{ ...fixture, first:'Old', last:'Name' } }]);
  const staff = await login('coordinator@example.test','staff');
  const lecturer = await login('lecturer@example.test','staff');
  const student = await login('student@example.test');
  for (const { ctx } of [staff, lecturer, student]) {
    const record = (await service.dispatch('getData', [], ctx))['students/demo-student'];
    assert.equal(record.studentNo, 'DEMO001');
    assert.equal(record.first, undefined);
    assert.equal(record.last, undefined);
  }
  assert.equal(service.view(lecturer.ctx.all, lecturer.ctx.who)['students/demo-student'].email, undefined);
  assert.equal((await db.readAll())['students/demo-student'].first, 'Old');
  const result = await service.dispatch('bulkStudents', [{}, 'BESL', [
    { studentNo:'90901', first:'Do not', last:'Store' },
    { studentNo:'90901' },
    { studentNo:'DEMO002', email:'wrong-campus@example.test' }
  ]], staff.ctx);
  assert.deepEqual([result._result.added, result._result.skipped], [1, 2]);
  const imported = Object.values(await db.readAll()).find(record => record.studentNo === '90901');
  assert.equal(imported.first, undefined);
  assert.equal(imported.last, undefined);
  assert.equal((await db.readAll())['students/demo-other-campus'].email, 'other.student@example.test');
});

test('the development tracker refuses all account email requests', async () => {
  const ctx = await service.context('');
  delete process.env.ALLOW_DEV_LINKS;
  delete process.env.RESEND_API_KEY;
  await assert.rejects(service.dispatch('registerAccount', ['owner@example.test', 'A-new-pass123'], ctx), /email_disabled/);
  await assert.rejects(service.dispatch('requestPasswordReset', ['unknown@example.test'], ctx), /email_disabled/);
});

test('one-time staff links expire, only apply to their specified owner and cannot be reused', async () => {
  const email = 'manager-setup@example.test';
  await db.put([{ path:'staff/manager-setup', data:{ name:'Test Manager', role:'owner', email } }]);
  const valid = db.randomToken();
  const expired = db.randomToken();
  const wrongRole = db.randomToken();
  const soon = new Date(Date.now() + 60000).toISOString();
  process.env.WIL_STAFF_SETUP_LINKS = JSON.stringify([
    { email, hash:db.hashToken(valid), expiresAt:soon },
    { email, hash:db.hashToken(expired), expiresAt:new Date(Date.now() - 60000).toISOString() },
    { email:'coordinator@example.test', hash:db.hashToken(wrongRole), expiresAt:soon }
  ]);
  try {
    const ctx = await service.context('');
    const setup = (token, password='Dummy-private123') => service.dispatch('completeStaffSetup', [token, password], ctx);
    await assert.rejects(setup(expired), /bad_setup_link/);
    await assert.rejects(setup(wrongRole), /bad_setup_link/);
    await assert.rejects(setup(valid, 'short'), /bad_setup_password/);
    assert.deepEqual(await setup(valid), { email });
    await assert.rejects(setup(valid, 'Another-dummy123'), /bad_setup_link/);
    const loggedIn = await service.dispatch('staffLogin', [email, 'Dummy-private123'], ctx);
    assert.equal((await service.context(loggedIn.__session)).who.staff.role, 'owner');
  } finally {
    delete process.env.WIL_STAFF_SETUP_LINKS;
  }
});

test('one sign-in works for students and staff, with an optional 30-day session', async () => {
  const anon = await service.context('');
  const staff = await service.dispatch('signIn', ['Coordinator@Example.test', 'DemoPass123!'], anon);
  assert.equal(staff.staff, true);
  assert.equal(staff.role, 'coordinator');
  assert.equal(staff.__maxAge, 12 * 3600);
  const student = await service.dispatch('signIn', ['student@example.test', 'DemoPass123!', true], anon);
  assert.equal(student.staff, false);
  assert.equal(student.__maxAge, 30 * 24 * 3600);
  const view = await service.dispatch('getData', [], await service.context(student.__session));
  assert.equal(view._me.signedIn, true);
  assert.equal(view._me.kind, 'student');
  assert.deepEqual(view._me.students, ['demo-student']);
  await assert.rejects(service.dispatch('staffLogin', ['student@example.test', 'DemoPass123!'], anon), /not_staff/);
  await assert.rejects(service.dispatch('signIn', ['', ''], anon), /missing_login/);
  await assert.rejects(service.dispatch('signIn', ['nobody@example.test', 'Whatever123'], anon), /wrong_password/);
});

test('an unverified account only says so once the password is right', async () => {
  const pool = db.getPool();
  const bcrypt = require('bcryptjs');
  await pool.query(`INSERT INTO wil_accounts(id,email,password_hash,kind,verified) VALUES('acct-unverified','unverified@example.test',$1,'student',FALSE)`, [await bcrypt.hash('Right-pass-123', 4)]);
  const anon = await service.context('');
  await assert.rejects(service.dispatch('signIn', ['unverified@example.test', 'Wrong-pass-123'], anon), /wrong_password/);
  await assert.rejects(service.dispatch('signIn', ['unverified@example.test', 'Right-pass-123'], anon), /not_verified/);
});

test('a lock that has run out does not re-lock on the next slip', async () => {
  const pool = db.getPool();
  const anon = await service.context('');
  for (let i = 0; i < 4; i++) await assert.rejects(service.dispatch('signIn', ['lecturer@example.test', 'nope-' + i], anon), /wrong_password/);
  await assert.rejects(service.dispatch('signIn', ['lecturer@example.test', 'nope-5'], anon), /too_many/);
  await assert.rejects(service.dispatch('signIn', ['lecturer@example.test', 'DemoPass123!'], anon), /too_many/);
  await pool.query("UPDATE wil_accounts SET locked_until=NOW()-INTERVAL '1 minute' WHERE email='lecturer@example.test'");
  await assert.rejects(service.dispatch('signIn', ['lecturer@example.test', 'nope-6'], anon), /wrong_password/);
  const ok = await service.dispatch('signIn', ['lecturer@example.test', 'DemoPass123!'], anon);
  assert.equal(ok.role, 'lecturer');
});

test('temporary password administration belongs to the configured manager', async () => {
  const anon = await service.context('');
  const { ctx:owner } = await login('owner@example.test','staff');
  const { ctx:coordinator } = await login('coordinator@example.test','staff');
  await assert.rejects(service.dispatch('issueTemporaryPassword', ['student@example.test'], owner), /not_allowed/);
  await assert.rejects(service.dispatch('removeStaff', [{}, 'demo-lecturer'], owner), /not_allowed/);
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  try {
    assert.equal(service.view(owner.all, owner.who)._me.accountAdmin, true);
    assert.equal(service.view(coordinator.all, coordinator.who)._me.accountAdmin, false);
    assert.equal(service.view(coordinator.all, coordinator.who)['staff/demo-owner'], undefined);
    await assert.rejects(service.dispatch('issueTemporaryPassword', ['student@example.test'], anon), /not_allowed/);
    await assert.rejects(service.dispatch('issueTemporaryPassword', ['student@example.test'], coordinator), /not_allowed/);
    await assert.rejects(service.dispatch('issueTemporaryPassword', ['unknown@example.test'], owner), /no_invite/);
  } finally { delete process.env.WIL_ACCOUNT_ADMIN_EMAIL; }
});

test('temporary credentials are isolated per user and require a personal password before granting access', async () => {
  const student = 'new-student-manual@example.test', lecturer = 'new-lecturer-manual@example.test';
  await db.put([
    { path:'students/manual-account-test', data:{ studentNo:'DEMO-MANUAL', email:student, campus:'eta CPT', programmeId:'BESL' } },
    { path:'staff/manual-lecturer-test', data:{name:'Demo Manual Lecturer', email:lecturer, campus:'eta CPT', role:'lecturer'} }
  ]);
  const anon = await service.context('');
  const { ctx:owner } = await login('owner@example.test','staff');
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  try {
    const issued = await service.dispatch('issueTemporaryPassword', [student], owner);
    const other = await service.dispatch('issueTemporaryPassword', [lecturer], owner);
    assert.notEqual(issued.password, other.password);
    assert.ok(new Date(issued.expiresAt) > new Date());
    const first = await service.dispatch('signIn', [student,issued.password], anon);
    assert.deepEqual(first, { email:student, firstSignIn:true });
    await assert.rejects(service.dispatch('chooseFirstPassword', [lecturer,issued.password,'Private-2468'], anon), /bad_temporary_password/);
    await assert.rejects(service.dispatch('chooseFirstPassword', [student,issued.password,issued.password], anon), /bad_setup_password/);
    await service.dispatch('chooseFirstPassword', [student,issued.password,'Private-2468'], anon);
    await assert.rejects(service.dispatch('chooseFirstPassword', [student,issued.password,'Other-2468'], anon), /bad_temporary_password/);
    const signed = await service.dispatch('signIn', [student,'Private-2468'], anon);
    assert.equal(signed.role,'student');
    await service.dispatch('chooseFirstPassword', [lecturer,other.password,'Unique-7788'], anon);
    const staff = await service.dispatch('signIn', [lecturer,'Unique-7788'], anon);
    assert.equal(staff.role,'lecturer');
  } finally { delete process.env.WIL_ACCOUNT_ADMIN_EMAIL; }
});

test('a replacement invalidates the old temporary password and a completed reset revokes existing sessions', async () => {
  const email = 'other.student@example.test';
  const anon = await service.context('');
  const previouslySigned = await service.dispatch('signIn', [email,'DemoPass123!'], anon);
  const { ctx:owner } = await login('owner@example.test','staff');
  const pool = db.getPool();
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  try {
    const issue = () => service.dispatch('issueTemporaryPassword',[email],owner);
    const expired = await issue();
    await pool.query('UPDATE wil_temporary_passwords SET expires_at=NOW()-INTERVAL \'1 minute\' WHERE email=$1',[email]);
    await assert.rejects(service.dispatch('chooseFirstPassword',[email,expired.password,'New-pass-456'],anon), /bad_temporary_password/);
    const oldPassword = await issue();
    const freshPassword = await issue();
    await assert.rejects(service.dispatch('chooseFirstPassword',[email,oldPassword.password,'New-pass-456'],anon), /bad_temporary_password/);
    assert.ok((await service.context(previouslySigned.__session)).who.account);
    await service.dispatch('chooseFirstPassword',[email,freshPassword.password,'New-pass-456'],anon);
    assert.equal((await service.context(previouslySigned.__session)).who.account,null);
    const current = await service.dispatch('signIn',[email,'New-pass-456'],anon);
    assert.ok(current.__session);
  } finally { delete process.env.WIL_ACCOUNT_ADMIN_EMAIL; }
});

test('staff removed and added back can sign in again', async () => {
  const owner = await login('owner@example.test', 'staff');
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  try {
    await service.dispatch('removeStaff', [{}, 'demo-lecturer'], owner.ctx);
    await assert.rejects(service.dispatch('signIn', ['lecturer@example.test', 'DemoPass123!'], await service.context('')), /account_disabled/);
    await service.dispatch('saveStaff', [{}, 'demo-lecturer', 'Demo Cape Town Lecturer', 'lecturer', 'eta CPT', 'lecturer@example.test'], owner.ctx);
    const back = await service.dispatch('signIn', ['lecturer@example.test', 'DemoPass123!'], await service.context(''));
    assert.equal(back.role, 'lecturer');
  } finally { delete process.env.WIL_ACCOUNT_ADMIN_EMAIL; }
});

test('the student demo is flagged so the page can offer the way back', async () => {
  const coordinator = await login('coordinator@example.test', 'staff');
  const demo = await service.dispatch('startDemo', [{}, 'BESL', 1, ''], coordinator.ctx);
  const view = await service.dispatch('getData', [], await service.context(demo.__session));
  assert.equal(view._me.demo, true);
  assert.equal(view['students/' + demo.studentId].campus, 'eta CPT');
  const normal = await service.dispatch('getData', [], (await login('student@example.test')).ctx);
  assert.equal(normal._me.demo, false);
});

test.after(async () => { await db.getPool().end(); });

