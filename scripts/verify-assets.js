'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const js = fs.readFileSync(path.join(root,'legacy-app.js'),'utf8');
const upgrade = fs.readFileSync(path.join(root,'wil-upgrade.js'),'utf8');
const seed = JSON.parse(fs.readFileSync(path.join(root,'data','seed.json'),'utf8'));

if (!html.startsWith('<!DOCTYPE html>')) throw new Error('index.html is incomplete');
if (!html.includes('eta WIL Tracker')) throw new Error('eta branding is missing');
if (!html.includes('<script src="/legacy-app.js" defer></script>')) throw new Error('browser script is not linked');
if (!html.includes('<script src="/wil-upgrade.js" defer></script><script src="/legacy-app.js" defer></script>')) throw new Error('upgrade must load before the tracker');
if (/\bgoogle\s*\.\s*script\b/.test(html + js)) throw new Error('Apps Script browser calls remain');
if ((html.match(/id="w-save"/g)||[]).length !== 1) throw new Error('duplicate WIL form detected');
if ((js.match(/const API = async/g)||[]).length !== 1) throw new Error('duplicate API bridge detected');
new vm.Script(js, { filename:'legacy-app.js' });
new vm.Script(upgrade, { filename:'wil-upgrade.js' });
if (!Array.isArray(seed.programmes) || seed.programmes.length !== 10) throw new Error('programme catalogue is incomplete');
if (JSON.stringify(seed).includes('@etacollege.com')) throw new Error('a real staff email leaked into dummy data');
console.log('Static application verified: one UI, one API bridge, 10 programmes, no Apps Script calls or real staff emails.');

