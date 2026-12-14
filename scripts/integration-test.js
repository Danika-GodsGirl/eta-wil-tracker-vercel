'use strict';

const { spawn } = require('node:child_process');

const port = 3217;
const child = spawn(process.execPath,['scripts/dev.js'],{
  cwd:require('node:path').join(__dirname,'..'),
  env:{...process.env,PORT:String(port),NODE_ENV:'test',DATABASE_URL:'',ALLOW_EPHEMERAL_DEMO:'true',DEMO_SEED:'true',WIL_ACCOUNT_ADMIN_EMAIL:'owner@example.test'},
  stdio:['ignore','pipe','pipe']
});

async function waitForServer(){
  for(let i=0;i<40;i++){
    try{const response=await fetch(`http://127.0.0.1:${port}/api/health`);if(response.ok)return response.json();}catch(_){}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw new Error('Local preview did not start.');
}

const rpc = (method, args, cookie = '') => fetch(`http://127.0.0.1:${port}/api/rpc`, {
  method:'POST', headers:{'content-type':'application/json',cookie}, body:JSON.stringify({method,args})
});

(async()=>{
  const health=await waitForServer();
  const page=await fetch(`http://127.0.0.1:${port}/`);
  const html=await page.text();
  const login=await fetch(`http://127.0.0.1:${port}/api/rpc`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({method:'signIn',args:['coordinator@example.test','DemoPass123!',true]})});
  const cookie=(login.headers.getSetCookie?.()||[login.headers.get('set-cookie')]).filter(Boolean).map(x=>x.split(';')[0]).join('; ');
  const loginJson=await login.json();
  const dataResponse=await fetch(`http://127.0.0.1:${port}/api/rpc`,{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify({method:'getData',args:[{}]})});
  const data=(await dataResponse.json()).result;
  for(const asset of ['/assets/app.css','/assets/brand/logo.png','/assets/brand/logo-white.png','/assets/fonts/plus-jakarta-sans.woff2','/legacy-app.js']){const r=await fetch(`http://127.0.0.1:${port}${asset}`);if(!r.ok)throw new Error('Asset missing: '+asset);}
  if(!/Max-Age=2592000/.test(login.headers.get('set-cookie')||''))throw new Error('Keep-me-signed-in cookie is not 30 days.');
  if(!data._me||!data._me.signedIn||!data._me.staff)throw new Error('Signed-in staff identity missing.');
  if(!health.ok||!page.ok||!html.includes('<title>eta WIL Tracker</title>'))throw new Error('Page or health check failed.');
  if(loginJson.result.name!=='Demo Cape Town Coordinator')throw new Error('Staff login failed.');
  if(!data['students/demo-student']||data['students/demo-other-campus'])throw new Error('Campus access boundary failed.');
  if(health.email!=='disabled')throw new Error('Development email is not disabled.');
  const manager = await rpc('signIn', ['owner@example.test','DemoPass123!']);
  const managerCookie = manager.headers.get('set-cookie')?.split(';')[0];
  const issued = (await (await rpc('issueTemporaryPassword',['student@example.test'],managerCookie)).json()).result;
  const first = await rpc('signIn', [issued.email,issued.password]);
  const firstResult = (await first.json()).result;
  if(!firstResult?.firstSignIn||first.headers.get('set-cookie'))throw new Error('A temporary password must not create a session.');
  const complete = await rpc('chooseFirstPassword', [issued.email,issued.password,'Personal-test-123']);
  if(!complete.ok)throw new Error('The user could not choose a personal password.');
  const final = await rpc('signIn', [issued.email,'Personal-test-123']);
  if(!final.ok||!final.headers.get('set-cookie')||!(await final.json()).result?.role)throw new Error('The personal password could not sign in.');
  const studentCookie = final.headers.get('set-cookie').split(';')[0];
  const bytes = Buffer.alloc(3 * 1024 * 1024, 32);
  bytes.write('%PDF-1.4\n');
  const evidence = { name:'Demo evidence.pdf', data:bytes.toString('base64') };
  const attached = await rpc('uploadAttachment', ['logs','demo-log-pending',evidence],studentCookie);
  const { result:saved } = await attached.json();
  if(!attached.ok||saved?.files[0]?.size!==bytes.length)throw new Error('Student evidence upload failed.');
  const fileId = saved.files[0].id;
  const downloaded = await rpc('downloadAttachment',['logs','demo-log-pending',fileId],cookie);
  const { result:copy } = await downloaded.json();
  if(!downloaded.ok||!downloaded.headers.get('cache-control')?.includes('no-store')||copy?.data!==evidence.data)throw new Error('Campus coordinator evidence download failed.');
  const denied = await rpc('downloadAttachment',['logs','demo-log-pending',fileId]);
  if(denied.status!==403&&denied.status!==400)throw new Error('Private evidence download allowed without a session.');
  console.log('HTTP integration verified: campus scope, manual passwords and private evidence uploads and downloads.');
})().finally(()=>child.kill()).catch(error=>{console.error(error);process.exitCode=1;});

