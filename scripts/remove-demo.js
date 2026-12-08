'use strict';

if (process.env.CONFIRM_REMOVE_DEMO !== 'YES') {
  console.error('Nothing was removed. Set CONFIRM_REMOVE_DEMO=YES only after checking the target database.');
  process.exit(1);
}

const db = require('../lib/db');

(async()=>{
  process.env.DEMO_SEED='false';
  await db.ensureReady();
  await db.transaction(async client=>{
    const all=await db.readAll(client);
    const exact=new Set(['staff/demo-owner','staff/demo-coordinator','staff/demo-lecturer','students/demo-student','students/demo-other-campus','activities/demo-activity-1','partners/demo-partner-1','logs/demo-log-pending']);
    const ops=Object.entries(all).filter(([p,v])=>exact.has(p)||p.startsWith('students/demo-')||p.startsWith('evals/demo-')||(p.startsWith('logs/')&&String(v.studentId||'').startsWith('demo-'))).map(([p])=>({path:p,data:null}));
    await db.put(ops,client);
    await client.query("DELETE FROM wil_accounts WHERE email LIKE '%@example.test'");
    console.log(`Removed ${ops.length} fictional records and the example.test accounts.`);
  });
  await db.getPool().end();
})().catch(error=>{console.error(error);process.exitCode=1;});

