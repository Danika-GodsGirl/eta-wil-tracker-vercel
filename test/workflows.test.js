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
  assert.equal(Object.prototype.hasOwnProperty.call(evaluation[1],'studentId'),false);
});

test.after(async () => { await db.getPool().end(); });

