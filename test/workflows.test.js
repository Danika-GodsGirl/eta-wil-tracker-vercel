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

test('the administrator can change another manager’s role and assign lecturer classes', async () => {
  const owner = await login('owner@example.test', 'staff');
  const member = await login('coordinator@example.test', 'staff');
  const email = 'coordinator@example.test';
  const classScope = { programmeId:'BESL', courseCode:'SESC 3 03' };
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  try {
    const save = (ctx, staffId, role, classes = []) =>
      service.dispatch('saveStaff', [{}, staffId, 'Demo Staff', role, 'eta CPT', email, classes], ctx);
    await save(owner.ctx, 'demo-coordinator', 'owner');
    const managerCtx = await service.context(member.result.__session);
    assert.equal(managerCtx.who.staff.role, 'owner');
    await assert.rejects(save(managerCtx, 'demo-lecturer', 'coordinator'), /not_allowed/);
    await assert.rejects(service.dispatch('issueTemporaryPassword', ['student@example.test'], managerCtx), /not_allowed/);
    await assert.rejects(save(owner.ctx, 'demo-owner', 'coordinator'), /manager_locked/);
    const saved = await save(owner.ctx, 'demo-coordinator', 'lecturer', [classScope]);
    assert.deepEqual(saved['staff/demo-coordinator'].classes, [{ ...classScope, year:3 }]);
    const lecturerCtx = await service.context(member.result.__session);
    assert.equal(lecturerCtx.who.staff.role, 'lecturer');
    assert.equal(lecturerCtx.who.account.email, email);
  } finally {
    await db.put([{ path:'staff/demo-coordinator', data:member.ctx.all['staff/demo-coordinator'] }]);
    delete process.env.WIL_ACCOUNT_ADMIN_EMAIL;
  }
});

test('lecturers can enrol students and publish activities only for an assigned class', async () => {
  const { ctx:owner } = await login('owner@example.test', 'staff');
  const lecturer = await login('lecturer@example.test', 'staff');
  const member = lecturer.ctx.all['staff/demo-lecturer'];
  const scope = { programmeId:'BESL', courseCode:'SESC 3 03' };
  const classStudent = 'new-class-student@example.test';
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  try {
    await service.dispatch('saveStaff', [{}, 'demo-lecturer', member.name, 'lecturer', member.campus, member.email, [scope]], owner);
    const ctx = await service.context(lecturer.result.__session);
    const enrol = (rows, courseCode = scope.courseCode) =>
      service.dispatch('bulkStudents', [{}, scope.programmeId, rows, { courseCode }], ctx);
    await assert.rejects(enrol([{ studentNo:'OUT', email:'out@example.test' }], 'OTHER-COURSE'), /bad_class/);
    const first = await enrol([{ studentNo:'CLASS-0001', email:classStudent }]);
    assert.deepEqual(first._result, { added:1, updated:0, unchanged:0, skipped:0 });
    const batch = await enrol([
      { studentNo:'CLASS-0001', email:classStudent },
      { studentNo:'CLASS-0002', email:'second-in-class@example.test' },
      { studentNo:'DEMO002', email:'other.student@example.test' },
      { studentNo:'DEMO001', email:'changed-contact@example.test' }
    ]);
    assert.deepEqual(batch._result, { added:1, updated:0, unchanged:1, skipped:2 });
    assert.equal(batch['students/demo-other-campus'], undefined);
    const [, student] = Object.entries(batch).find(([path, value]) => path.startsWith('students/') && value.studentNo === 'CLASS-0001');
    assert.deepEqual(student.courses, [scope.courseCode]);
    assert.equal(student.email, undefined);
    const activity = { ...scope, title:'Class placement activity', description:'Shadow the demo supervisor and record what you learnt.', location:'campus' };
    const activityView = await service.dispatch('save', [{}, 'activities', '', activity], ctx);
    const [path, published] = Object.entries(activityView).find(([key, value]) => key.startsWith('activities/') && value.title === activity.title);
    assert.equal(published.campus, 'eta CPT');
    assert.equal(published.classYear, 3);
    await service.dispatch('save', [{}, 'activities', path.slice(11), { title:'Updated class placement activity' }], ctx);
    const other = await service.context((await db.createSession('demo-other-account')).token);
    assert.equal(service.view(other.all, other.who)[path], undefined);
    const younger = { ...other.all, 'students/demo-other-campus':{ ...other.all['students/demo-other-campus'], campus:'eta CPT', year:2 } };
    assert.equal(service.view(younger, other.who)[path], undefined);
    const studentContext = await service.context((await service.dispatch('signIn', ['student@example.test', 'DemoPass123!'], await service.context(''))).__session);
    assert.equal(service.view(studentContext.all, studentContext.who)[path].title, 'Updated class placement activity');
    assert.ok((await service.dispatch('issueTemporaryPassword', [classStudent], owner)).expiresAt);
    await assert.rejects(service.dispatch('issueTemporaryPassword', [classStudent], ctx), /not_allowed/);
    await service.dispatch('saveStaff', [{}, 'demo-lecturer', member.name, 'lecturer', member.campus, member.email, []], owner);
    await assert.rejects(enrol([{ studentNo:'CLASS-0003', email:'third-in-class@example.test' }]), /bad_class/);
    const refreshed = await service.context(lecturer.result.__session);
    assert.equal(service.view(refreshed.all, refreshed.who)[path], undefined);
  } finally {
    await db.put([{ path:'staff/demo-lecturer', data:member }]);
    delete process.env.WIL_ACCOUNT_ADMIN_EMAIL;
  }
});

test('students can attach evidence to their WIL entries and campus coordinators can read it', async () => {
  let own = (await login('student@example.test')).ctx;
  const coord = (await login('coordinator@example.test', 'staff')).ctx;
  const lecturer = (await login('lecturer@example.test', 'staff')).ctx;
  const other = await service.context((await db.createSession('demo-other-account')).token);
  const submitted = await service.dispatch('saveLog', [{}, '', {
    studentId:'demo-student', activityId:'demo-activity-1', date:'2027-04-03', sessions:1, hoursEach:2,
    location:'campus', reflection:'A fictional submission for testing WIL evidence uploads.'
  }], own);
  own = await service.context(own.rawSession);
  const logId = submitted._result.id;
  const args = ['logs',logId];
  const file = { name:'Sample logbook.pdf', data:Buffer.from('%PDF-1.4\nDemo attachment\n%%EOF').toString('base64') };
  const upload = (ctx, value = file) => service.dispatch('uploadAttachment', [...args,value], ctx);
  await assert.rejects(upload(own, { ...file, name:'Locked file.html' }), /bad_file_type/);
  await assert.rejects(upload(own, { ...file, data:Buffer.alloc(3 * 1024 * 1024 + 1).toString('base64') }), /bad_file_size/);
  await assert.rejects(upload(await service.context(other.rawSession)), /not_allowed/);
  const saved = await upload(own);
  const [attachment] = saved.files;
  assert.equal(attachment.name, file.name);
  assert.equal(attachment.canRemove, true);
  assert.equal((await upload(own)).files.length, 1);
  const reviewed = await service.dispatch('listAttachments', args, await service.context(coord.rawSession));
  assert.equal(reviewed.canUpload, false);
  assert.equal(reviewed.files[0].canRemove, false);
  assert.deepEqual(await service.dispatch('downloadAttachment', [...args,attachment.id], await service.context(coord.rawSession)), file);
  await assert.rejects(service.dispatch('listAttachments', args, await service.context(lecturer.rawSession)), /not_allowed/);
  await assert.rejects(service.dispatch('listAttachments', args, await service.context('')), /not_signed_in/);
  await assert.rejects(service.dispatch('downloadAttachment', [...args,attachment.id], await service.context(other.rawSession)), /not_allowed/);
  for (let i=2; i<=5; i++) await upload(own, { ...file, name:'Sample logbook ' + i + '.pdf' });
  await assert.rejects(upload(own, { ...file, name:'Sample logbook 6.pdf' }), /too_many_files/);
  await service.dispatch('reviewLog', [{},logId,'approved',''], coord);
  const locked = await service.dispatch('listAttachments', args, await service.context(own.rawSession));
  assert.equal(locked.canUpload, false);
  await assert.rejects(service.dispatch('removeAttachment', [...args,attachment.id], own), /not_allowed/);
  await service.dispatch('reviewLog', [{},logId,'rejected','Replace the file.'], coord);
  assert.equal((await service.dispatch('removeAttachment', [...args,attachment.id], await service.context(own.rawSession))).files.length, 4);
  await service.dispatch('deleteLog', [{},logId], own);
  assert.equal((await db.getPool().query('SELECT id FROM wil_files WHERE record_path=$1', ['logs/' + logId])).rowCount, 0);
});

test('a lecturer can upload resources for their assigned class and enrolled students can download', async () => {
  const owner = (await login('owner@example.test', 'staff')).ctx;
  const lecturer = (await login('lecturer@example.test', 'staff')).ctx;
  const student = (await login('student@example.test')).ctx;
  const other = await service.context((await db.createSession('demo-other-account')).token);
  const member = lecturer.all['staff/demo-lecturer'];
  const course = { programmeId:'BESL', courseCode:'SESC 3 03' };
  const file = { name:'Activity instructions.pdf', data:Buffer.from('%PDF-1.4\nDemo handout\n%%EOF').toString('base64') };
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  try {
    await service.dispatch('saveStaff', [{},'demo-lecturer',member.name,'lecturer',member.campus,member.email,[course]], owner);
    const saved = await service.dispatch('save', [{},'activities','',{ ...course,title:'Evidence test activity' }], lecturer);
    const args = ['activities',saved._result.id];
    const uploads = await service.dispatch('uploadAttachment', [...args,file], await service.context(lecturer.rawSession));
    const [attachment] = uploads.files;
    const audience = await service.dispatch('listAttachments', args, await service.context(student.rawSession));
    assert.equal(audience.canUpload, false);
    assert.equal(audience.files[0].canRemove, false);
    assert.deepEqual(await service.dispatch('downloadAttachment', [...args,attachment.id], await service.context(student.rawSession)), file);
    const binary = { name:'Demo activity picture.png', data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/BoAAAAASUVORK5CYII=' };
    const uploadedBinary = await service.dispatch('uploadAttachment', [...args,binary], await service.context(lecturer.rawSession));
    const picture = uploadedBinary.files.find(item => item.name === binary.name);
    assert.deepEqual(await service.dispatch('downloadAttachment', [...args,picture.id], await service.context(student.rawSession)), binary);
    const retried = await service.dispatch('uploadAttachment', [...args,binary], await service.context(lecturer.rawSession));
    assert.equal(retried.files.find(item => item.name === binary.name).id, picture.id);
    await assert.rejects(service.dispatch('uploadAttachment', [...args,file], await service.context(student.rawSession)), /not_allowed/);
    await assert.rejects(service.dispatch('listAttachments', args, await service.context(other.rawSession)), /not_allowed/);
    const shared = await service.dispatch('save', [{},'activities','',{ ...course,title:'All campuses',campus:'' }], owner);
    await assert.rejects(service.dispatch('uploadAttachment', ['activities',shared._result.id,file], await service.context(lecturer.rawSession)), /not_allowed/);
    await service.dispatch('saveStaff', [{},'demo-lecturer',member.name,'lecturer',member.campus,member.email,[]], owner);
    await assert.rejects(service.dispatch('listAttachments', args, await service.context(lecturer.rawSession)), /not_allowed/);
  } finally {
    await db.put([{ path:'staff/demo-lecturer', data:member }]);
    delete process.env.WIL_ACCOUNT_ADMIN_EMAIL;
  }
});

test('a lecturer can choose classes across assigned programmes and sees exact-campus records only', async () => {
  const owner = (await login('owner@example.test', 'staff')).ctx;
  const lecturer = (await login('lecturer@example.test', 'staff')).ctx;
  const initial = lecturer.all['staff/demo-lecturer'];
  const hcf = { programmeId:'HCF', courseCode:'SESC 1 30' };
  const diploma = { programmeId:'DSE', courseCode:'SESC 1 16' };
  const unassigned = { programmeId:'BESL', courseCode:'SESC 3 03' };
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  const assign = programmes => service.dispatch('saveStaff', [{},'demo-lecturer',initial.name,'lecturer','eta JHB',initial.email,[],programmes], owner);
  try {
    await assign(['HCF','DSE']);
    const ctx = await service.context(lecturer.rawSession);
    assert.deepEqual(service.view(ctx.all,ctx.who)._me.staff.programmes, ['HCF','DSE']);
    await assert.rejects(service.dispatch('saveMyClasses', [[unassigned]], ctx), /bad_class/);
    await assert.rejects(service.dispatch('save', [{},'activities','',{ ...hcf,title:'Before class selection' }], ctx), /bad_class/);
    const selected = await service.dispatch('saveMyClasses', [[hcf,diploma]], ctx);
    assert.deepEqual(selected._me.staff.classes, [{...hcf,year:1},{...diploma,year:1}]);
    await db.put([
      { path:'students/test-jhb-class', data:{...hcf,studentNo:'JHB-SCOPE',year:1,campus:'eta Johannesburg'} },
      { path:'students/test-cpt-class', data:{...hcf,studentNo:'CPT-SCOPE',year:1,campus:'eta CPT'} },
      { path:'activities/test-jhb-class', data:{ ...hcf,campus:'eta Johannesburg',title:'Johannesburg class' } },
      { path:'activities/test-cpt-class', data:{ ...hcf,campus:'eta CPT',title:'Cape Town class' } },
      { path:'activities/test-shared-class', data:{ ...hcf,campus:'',title:'Campus not specified' } },
      { path:'partners/test-shared', data:{ name:'Campus not specified',campus:'' } },
      { path:'partners/test-jhb', data:{ name:'Johannesburg workplace',campus:'eta JHB' } },
      { path:'logs/test-jhb-class', data:{ ...hcf,studentId:'test-jhb-class',activityId:'test-jhb-class',campus:'eta JHB' } },
      { path:'logs/test-transfer-class', data:{ ...hcf,studentId:'test-jhb-class',activityId:'test-cpt-class' } }
    ]);
    const fresh = await service.context(lecturer.rawSession);
    const data = service.view(fresh.all, fresh.who);
    assert.deepEqual(data['settings/main'].campuses,['eta JHB']);
    for (const name of ['students/test-jhb-class','activities/test-jhb-class','partners/test-jhb','logs/test-jhb-class']) assert.ok(data[name], name);
    for (const name of ['students/test-cpt-class','activities/test-cpt-class','activities/test-shared-class','partners/test-shared','logs/test-transfer-class','programmes/BESL','staff/demo-owner']) assert.equal(data[name],undefined,name);
    assert.equal(data._lecturers.length,0);
    await assert.rejects(service.dispatch('listAttachments',['activities','test-shared-class'],fresh),/not_allowed/);
    await assert.rejects(service.dispatch('rateActivity',[{},'test-cpt-class',{ relevance:4 }],fresh),/not_allowed/);
    await assert.rejects(service.dispatch('commentLog',[{},'test-transfer-class','Outside this campus'],fresh),/not_allowed/);
    const created = await service.dispatch('save',[{},'activities','',{ ...diploma,campus:'eta CPT',title:'Lecturer diploma task' }],fresh);
    assert.equal(created['activities/' + created._result.id].campus,'eta JHB');
    await assign(['HCF']);
    await assert.rejects(service.dispatch('saveMyClasses', [[diploma]], fresh), /bad_class/);
    const current = await service.context(lecturer.rawSession);
    assert.deepEqual(service.view(current.all,current.who)._me.staff.classes,[{...hcf,year:1}]);
  } finally {
    await db.put([{ path:'staff/demo-lecturer',data:initial }]);
    delete process.env.WIL_ACCOUNT_ADMIN_EMAIL;
  }
});

test('the administrator can import lecturer programmes in batches without changing another staff role', async () => {
  const owner = (await login('owner@example.test','staff')).ctx;
  const lecturer = (await login('lecturer@example.test','staff')).ctx;
  const domain = process.env.STAFF_EMAIL_DOMAIN;
  const row = { firstName:'Fictional',surname:'Lecturer',email:'wil-demo-lecturer@etacollege.com',programmes:'Higher Certificate in Fitness | DSE' };
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  process.env.STAFF_EMAIL_DOMAIN = 'etacollege.com';
  try {
    const upload = (rows, campus = 'JHB') => service.dispatch('bulkLecturers', [rows,campus], owner);
    await assert.rejects(service.dispatch('bulkLecturers', [[row],'eta JHB'], lecturer), /not_allowed/);
    const imported = await upload([row, {...row}, {...row,email:'outside@example.test'}, {...row,email:'invalid-programme@etacollege.com',programmes:'Unknown programme'}]);
    assert.equal(imported._result.added,1);
    assert.equal(imported._result.issues.length,3);
    const [path, member] = Object.entries(imported).find(([path,value]) => path.startsWith('staff/') && value.email === row.email);
    assert.equal(member.campus,'eta JHB');
    assert.equal(member.name,'Fictional Lecturer');
    assert.deepEqual(member.programmes,['HCF','DSE']);
    assert.equal((await upload([row]))._result.unchanged,1);
    assert.equal((await upload([row],'eta CPT'))._result.issues.length,1);
    const updated = await upload([{...row,programmes:'ACF'}]);
    assert.equal(updated._result.updated,1);
    assert.deepEqual(updated[path].programmes,['HCF','DSE','ACF']);
    assert.ok((await service.dispatch('issueTemporaryPassword',[row.email],await service.context(owner.rawSession))).expiresAt);
    process.env.STAFF_EMAIL_DOMAIN = '';
    const conflict = await upload([{...row,email:'coordinator@example.test'}],'eta CPT');
    assert.equal(conflict._result.issues.length,1);
    assert.equal(conflict['staff/demo-coordinator'].role,'coordinator');
  } finally {
    process.env.STAFF_EMAIL_DOMAIN = domain;
    delete process.env.WIL_ACCOUNT_ADMIN_EMAIL;
  }
});

test.after(async () => { await db.getPool().end(); });

