'use strict';

process.env.DEMO_SEED = process.env.DEMO_SEED || 'true';
const db = require('../lib/db');

(async () => {
  await db.ensureReady();
  await db.seedDemo();
  console.log('Fictional eta WIL demonstration data is ready.');
  await db.getPool().end();
})().catch(error => { console.error(error); process.exitCode = 1; });

