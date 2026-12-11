'use strict';

const { spawn } = require('node:child_process');

const port = 3217;
const child = spawn(process.execPath,['scripts/dev.js'],{
  cwd:require('node:path').join(__dirname,'..'),
  env:{...process.env,PORT:String(port),NODE_ENV:'test',DATABASE_URL:'',ALLOW_EPHEMERAL_DEMO:'true',DEMO_SEED:'true'},
  stdio:['ignore','pipe','pipe']
});
let startupError = '';
child.stderr.on('data', chunk => { startupError += chunk.toString(); });

async function waitForServer(){
  for(let i=0;i<100 && child.exitCode===null;i++){
    try{const response=await fetch(`http://127.0.0.1:${port}/api/health`);if(response.ok)return response.json();}catch(_){}
    await new Promise(resolve=>setTimeout(resolve,200));
  }
  throw new Error('Local preview did not start. ' + startupError.trim());
}

(async()=>{
  const health=await waitForServer();
  const page=await fetch(`http://127.0.0.1:${port}/`);
  const html=await page.text();
  const upgrade=await fetch(`http://127.0.0.1:${port}/wil-upgrade.js`);
  const login=await fetch(`http://127.0.0.1:${port}/api/rpc`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({method:'staffLogin',args:['coordinator@example.test','DemoPass123!']})});
  const cookie=(login.headers.getSetCookie?.()||[login.headers.get('set-cookie')]).filter(Boolean).map(x=>x.split(';')[0]).join('; ');
  const loginJson=await login.json();
  const dataResponse=await fetch(`http://127.0.0.1:${port}/api/rpc`,{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify({method:'getData',args:[{}]})});
  const data=(await dataResponse.json()).result;
  if(!health.ok||!page.ok||!html.includes('<title>eta WIL Tracker</title>'))throw new Error('Page or health check failed.');
  if(!upgrade.ok||!(await upgrade.text()).includes('window.wilUpgrade'))throw new Error('The upgrade script is unavailable.');
  if(loginJson.result.name!=='Demo Cape Town Coordinator')throw new Error('Staff login failed.');
  if(!data['students/demo-student']||data['students/demo-other-campus'])throw new Error('Campus access boundary failed.');
  console.log('HTTP integration verified: page, health endpoint, secure-cookie login and campus-filtered data.');
})().finally(()=>child.kill()).catch(error=>{console.error(error);process.exitCode=1;});

