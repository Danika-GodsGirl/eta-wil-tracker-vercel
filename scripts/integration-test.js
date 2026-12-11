'use strict';

const { spawn } = require('node:child_process');

const port = 3217;
const child = spawn(process.execPath,['scripts/dev.js'],{
  cwd:require('node:path').join(__dirname,'..'),
  env:{...process.env,PORT:String(port),NODE_ENV:'test',ALLOW_EPHEMERAL_DEMO:'true',DEMO_SEED:'true'},
  stdio:['ignore','pipe','pipe']
});

async function waitForServer(){
  for(let i=0;i<40;i++){
    try{const response=await fetch(`http://127.0.0.1:${port}/api/health`);if(response.ok)return response.json();}catch(_){}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw new Error('Local preview did not start.');
}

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
  console.log('HTTP integration verified: page, assets, health endpoint, one sign-in with a 30-day secure cookie, and campus-filtered data.');
})().finally(()=>child.kill()).catch(error=>{console.error(error);process.exitCode=1;});

