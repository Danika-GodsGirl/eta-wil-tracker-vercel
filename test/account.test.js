'use strict';

process.env.NODE_ENV = 'test';
process.env.DEMO_SEED = 'true';
process.env.ALLOW_EPHEMERAL_DEMO = 'true';
process.env.STAFF_EMAIL_DOMAIN = '';

const test = require('node:test');
const assert = require('node:assert/strict');
const db = require('../lib/db');
const service = require('../lib/service');

const anon = () => service.context('');
const signIn = async (email, password, remember = false) => {
  const result = await service.dispatch('signIn', [email, password, remember], await anon());
  return { result, ctx: await service.context(result.__session) };
};

test.before(async () => { await db.ensureReady(); });

test('the view tells the page when the session ends', async () => {
  const { ctx } = await signIn('student@example.test', 'DemoPass123!');
  const data = await service.dispatch('getData', [{}], ctx);
  assert.ok(Date.parse(data._me.sessionExpires) > Date.now() + 11 * 3600 * 1000);
  const info = await service.dispatch('accountInfo', [], ctx);
  assert.equal(info.email, 'student@example.test');
  assert.ok(info.sessions >= 1);
  await assert.rejects(service.dispatch('accountInfo', [], await anon()), /not_signed_in/);
});

test('a signed-in user can change their password and sign out other devices', async () => {
  const phone = await signIn('lecturer@example.test', 'DemoPass123!', true);
  const laptop = await signIn('lecturer@example.test', 'DemoPass123!');
  await assert.rejects(service.dispatch('changePassword', ['nope', 'Brand-new-2468', true], laptop.ctx), /wrong_current/);
  await assert.rejects(service.dispatch('changePassword', ['DemoPass123!', 'short1', true], laptop.ctx), /bad_setup_password/);
  await assert.rejects(service.dispatch('changePassword', ['DemoPass123!', 'DemoPass123!', true], laptop.ctx), /bad_same_password|bad_setup_password/);
  const changed = await service.dispatch('changePassword', ['DemoPass123!', 'Brand-new-2468', true], laptop.ctx);
  assert.equal(changed.ok, true);
  assert.ok(changed.signedOut >= 1);
  assert.equal(await db.sessionAccount(phone.result.__session), null, 'the other device is signed out');
  assert.ok(await db.sessionAccount(laptop.result.__session), 'this device stays signed in');
  await assert.rejects(service.dispatch('signIn', ['lecturer@example.test', 'DemoPass123!'], await anon()), /wrong_password/);
  const again = await signIn('lecturer@example.test', 'Brand-new-2468');
  assert.ok(again.result.__session);
  await service.dispatch('changePassword', ['Brand-new-2468', 'DemoPass123!', false], again.ctx);
});

test('signing out everywhere ends every session for the account', async () => {
  const one = await signIn('coordinator@example.test', 'DemoPass123!');
  const two = await signIn('coordinator@example.test', 'DemoPass123!');
  const result = await service.dispatch('signOutEverywhere', [], one.ctx);
  assert.equal(result.__signOut, true);
  assert.equal(await db.sessionAccount(one.result.__session), null);
  assert.equal(await db.sessionAccount(two.result.__session), null);
});

test('choosing a first password signs the person straight in', async () => {
  process.env.WIL_ACCOUNT_ADMIN_EMAIL = 'owner@example.test';
  const manager = await signIn('owner@example.test', 'DemoPass123!');
  const issued = await service.dispatch('issueTemporaryPassword', ['student@example.test'], manager.ctx);
  const first = await service.dispatch('signIn', ['student@example.test', issued.password], await anon());
  assert.equal(first.firstSignIn, true);
  const done = await service.dispatch('chooseFirstPassword', ['student@example.test', issued.password, 'Fresh-start-135', true], await anon());
  assert.equal(done.signedIn, true);
  assert.equal(done.staff, false);
  const ctx = await service.context(done.__session);
  assert.equal(ctx.who.account.email, 'student@example.test');
  assert.equal(done.__maxAge, 30 * 24 * 3600);
  await service.dispatch('changePassword', ['Fresh-start-135', 'DemoPass123!', false], ctx);
});

test('production blocks seeded demo accounts and their existing sessions', async () => {
  const manager = await signIn('owner@example.test', 'DemoPass123!');
  const oldEnv = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = 'production';
  try {
    await assert.rejects(signIn('owner@example.test', 'DemoPass123!'), /wrong_password/);
    const anonymousContext = await service.context(manager.result.__session);
    assert.equal(anonymousContext.who.account, null);
    const data = await service.dispatch('getData', [], anonymousContext);
    assert.equal(data._me.signedIn, false);
    assert.ok(Object.keys(data).every(path => /^(?:_|settings\/|programmes\/)/.test(path)));
  } finally {
    if (oldEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = oldEnv;
  }
});
