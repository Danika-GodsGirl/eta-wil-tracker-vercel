'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const js = fs.readFileSync(path.join(root,'legacy-app.js'),'utf8');
const seed = JSON.parse(fs.readFileSync(path.join(root,'data','seed.json'),'utf8'));

if (!html.startsWith('<!DOCTYPE html>')) throw new Error('index.html is incomplete');
if (!html.includes('eta WIL Tracker')) throw new Error('eta branding is missing');
if (!html.includes('<script src="/legacy-app.js" defer></script>')) throw new Error('browser script is not linked');
if (/google\.script\.run/.test(html + js)) throw new Error('Apps Script browser calls remain');
if ((html.match(/id="w-save"/g)||[]).length !== 1) throw new Error('duplicate WIL form detected');
if ((js.match(/const API = async/g)||[]).length !== 1) throw new Error('duplicate API bridge detected');
new vm.Script(js, { filename:'legacy-app.js' });
for (const asset of ['assets/app.css','assets/brand/logo.png','assets/brand/logo-white.png','assets/brand/mark.png','assets/fonts/plus-jakarta-sans.woff2','assets/fonts/jetbrains-mono-600.woff2'])
  if (!fs.existsSync(path.join(root, asset))) throw new Error('missing asset: ' + asset);
if (/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/data:[^"')]+/g, ''))) throw new Error('index.html loads something from another site, which the content security policy blocks');
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
const missing = [...new Set([...js.matchAll(/\$\('([^']+)'\)/g)].map(m => m[1]))].filter(id => !ids.has(id));
if (missing.length) throw new Error('page script uses elements that are not on the page: ' + missing.join(', '));
if (!Array.isArray(seed.programmes) || seed.programmes.length !== 10) throw new Error('programme catalogue is incomplete');
if (JSON.stringify(seed).includes('@etacollege.com')) throw new Error('a real staff email leaked into dummy data');
console.log('Static application verified: one UI, one API bridge, every element the script needs, local fonts and logos, 10 programmes, no Apps Script calls or real staff emails.');

