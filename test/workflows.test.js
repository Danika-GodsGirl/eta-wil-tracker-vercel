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
  assert.equal(data['students/demo-student'].campus, 'eta CPT');
  assert.equal(data._me.staff.campus, 'eta CPT');
  assert.equal(data['students/demo-other-campus'], undefined);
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
  await service.dispatch('saveEval',[{},'course',{ studentId:'demo-student',campus:'eta Cape Town',courseCode:'SESC 3 03',r:Array(12).fill(4),o:Array(5).fill('Fictional answer') }],student.ctx);
  const coordinator = await login('coordinator@example.test','staff');
  const data = await service.dispatch('getData',[{}],coordinator.ctx);
  const evaluation = Object.entries(data).find(([p]) => p.startsWith('evals/'));
  assert.ok(evaluation);
  assert.doesNotMatch(evaluation[0], /demo-student/);
  assert.equal(Object.prototype.hasOwnProperty.call(evaluation[1],'studentId'),false);
});

test('bulk approval only accepts pending campus entries for staff with approval permission', async () => {
  const coordinator = await login('coordinator@example.test','staff');
  const lecturer = await login('lecturer@example.test','staff');
  const otherCampus = (await db.readAll())['students/demo-other-campus'];
  assert.equal(otherCampus.campus,'eta Johannesburg');
  const entry = (await db.readAll())['logs/demo-log-pending'];
  await db.put([
    { path:'logs/bulk-own', data:{ ...entry, own:true } },
    { path:'logs/bulk-other', data:{ ...entry, studentId:'demo-other-campus' } }
  ]);
  await assert.rejects(service.dispatch('approvePendingLog',[{},'demo-log-pending'],lecturer.ctx), /not_allowed/);
  await assert.rejects(service.dispatch('approvePendingLog',[{},'bulk-other'],coordinator.ctx), /not_allowed/);
  await assert.rejects(service.dispatch('approvePendingLog',[{},'bulk-own'],coordinator.ctx), /not_pending/);
  await service.dispatch('approvePendingLog',[{},'demo-log-pending'],coordinator.ctx);
  await assert.rejects(service.dispatch('approvePendingLog',[{},'demo-log-pending'],coordinator.ctx), /not_pending/);
  assert.equal((await db.readAll())['logs/demo-log-pending'].status,'approved');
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

test('when account email is unavailable the tracker reports it and creates no account', async () => {
  const ctx = await service.context('');
  delete process.env.ALLOW_DEV_LINKS;
  delete process.env.RESEND_API_KEY;
  await assert.rejects(service.dispatch('registerAccount', ['owner@example.test', 'A-new-pass123'], ctx), /email_not_configured/);
  await assert.rejects(service.dispatch('requestPasswordReset', ['unknown@example.test'], ctx), /email_not_configured/);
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

test.after(async () => { await db.getPool().end(); });

