/*! eta WIL Tracker: upgrade layer v1
 *  One self-contained script. Add it ABOVE the legacy-app.js tag in index.html:
 *    <script src="/wil-upgrade.js" defer></script>
 *  The tracker passes scoped data and calls its existing authenticated workflow for approvals.
 */
(() => {
'use strict';
if (window.wilUpgrade) return;
let D = null, timer = 0, actions, bulkRunning = false;

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const h = (tag, props, ...kids) => { const e = document.createElement(tag); if (props) for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } for (const c of kids) if (c != null && c !== false) e.append(c); return e; };
const list = kind => D ? Object.keys(D).filter(k => k.startsWith(kind + '/')).map(k => Object.assign({ id: k.slice(kind.length + 1) }, D[k])) : [];
const get = (kind, id) => D && D[kind + '/' + id] ? Object.assign({ id }, D[kind + '/' + id]) : null;
const me = () => (D && D._me) || {};
const staff = () => me().staff || null;
const isCoord = () => { const s = staff(); return !!s && (s.role === 'owner' || s.role === 'coordinator'); };
const fmtH = n => (Math.round((Number(n) || 0) * 10) / 10).toLocaleString('en-ZA');
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const ageDays = iso => { const t = Date.parse(iso); return isNaN(t) ? 0 : Math.floor((Date.now() - t) / 864e5); };
const daysTo = iso => { if (!iso) return null; const t = Date.parse(iso); if (isNaN(t)) return null; const d = new Date(); d.setHours(0, 0, 0, 0); return Math.ceil((t - d.getTime()) / 864e5); };
const ssGet = k => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } };
const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
const ssDel = k => { try { sessionStorage.removeItem(k); } catch (e) {} };

/* same hour rules as the app */
const isElective = c => /optional/i.test((c && c.mandatory) || '');
function electiveMin(p, c) { const pct = Number(p && p.electivePct) || 0; if (!pct || !isElective(c) || !c.credits) return 0; return Math.round(c.credits * (Number(p.hoursPerCredit) || 10) * pct) / 100; }
function reqHours(s) {
  if (s.requiredHours !== '' && s.requiredHours != null && !isNaN(Number(s.requiredHours))) return Number(s.requiredHours);
  const p = get('programmes', s.programmeId); const v = p && p.requiredHours && p.requiredHours[String(s.year || 1)];
  const el = p ? (s.electives || []).reduce((t, code) => { const c = (p.courses || []).find(x => x.code === code); return t + (c && Number(c.year) === Number(s.year || 1) ? electiveMin(p, c) : 0); }, 0) : 0;
  return (v ? Number(v) : 0) + el;
}
function stats(s, ls) {
  const appr = ls.filter(l => l.status === 'approved').reduce((t, l) => t + (Number(l.hours) || 0), 0);
  const pend = ls.filter(l => l.status === 'pending').reduce((t, l) => t + (Number(l.hours) || 0), 0);
  const req = reqHours(s);
  let status = 'Not started';
  if (s.withdrawn === 'yes') status = 'Withdrawn';
  else if (req > 0 && appr >= req) status = 'Complete';
  else if (appr > 0 || pend > 0) status = 'In progress';
  return { appr, pend, req, pct: req > 0 ? Math.min(1, appr / req) : null, status };
}
const logsByStudent = () => { const m = {}; list('logs').forEach(l => (m[l.studentId] = m[l.studentId] || []).push(l)); return m; };

function navigate(label, setters) {
  const b = [...document.querySelectorAll('#nav button')].find(x => x.textContent.trim().startsWith(label));
  if (b) b.click();
  setTimeout(() => {
    Object.entries(setters || {}).forEach(([id, v]) => { const e = $(id); if (!e) return; e.value = v; e.dispatchEvent(new Event(e.tagName === 'INPUT' ? 'input' : 'change', { bubbles: true })); });
    window.scrollTo(0, 0);
  }, 30);
}
function place(card, ref, mode) {
  if (!ref || !ref.parentNode) return;
  if (card.isConnected && (mode === 'before' ? card.nextSibling === ref : card.previousSibling === ref)) return;
  if (mode === 'before') ref.parentNode.insertBefore(card, ref); else ref.after(card);
}
const cardFor = id => $(id) || h('section', { class: 'card up-card', id });
const drop = id => { const c = $(id); if (c) c.remove(); };

/* ---------- 2. look and feel ---------- */
const CSS = `
:root{--up-focus:#FFB84D}
:focus-visible{outline:3px solid var(--up-focus)!important;outline-offset:2px!important;border-radius:6px}
.up-skip{position:absolute;left:-999px;top:8px;background:#fff;color:#000;padding:8px 12px;border-radius:8px;z-index:1000}
.up-skip:focus{left:8px}
#nav{position:sticky;top:0;z-index:30;display:flex;flex-wrap:nowrap;overflow-x:auto;gap:6px;padding:8px 6px;margin-left:-6px;margin-right:-6px;background:var(--bg-solid,#262938);scrollbar-width:thin;-webkit-overflow-scrolling:touch;border-bottom:1px solid var(--line,#3b3f57)}
#nav button{white-space:nowrap;flex:0 0 auto;min-height:44px}
#nav button[aria-current="page"]{box-shadow:0 0 0 2px var(--up-focus) inset}
button,select,input,textarea{min-height:44px}
button.small{min-height:36px}
input[type=checkbox],input[type=radio]{min-height:0}
.likert .opts label{min-height:40px;display:flex;align-items:center}
table{border-collapse:separate;border-spacing:0}
th{position:sticky;top:0;z-index:2;background:var(--panel2,#2f3248)}
th[data-up-sort]{cursor:pointer;user-select:none;white-space:nowrap}
th[data-up-sort]::after{content:" \\2195";opacity:.35;font-size:.85em}
th[aria-sort=ascending]::after{content:" \\25B2";opacity:1}
th[aria-sort=descending]::after{content:" \\25BC";opacity:1}
tbody tr:hover td{background:rgba(255,255,255,.04)}
.up-tfilter{max-width:340px;margin:0 0 8px 0;width:100%}
.up-card{margin-bottom:14px}
.up-card h2,.up-card h3{margin-top:0}
.up-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between;margin-bottom:10px}
.up-head .sub{color:var(--muted,#aab);font-size:13px}
.up-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}
.up-item{border:1px solid var(--line,#3b3f57);border-radius:14px;padding:12px;background:var(--panel2,#2f3248);display:flex;flex-direction:column;gap:6px}
.up-item .n{font-size:30px;font-weight:800;line-height:1}
.up-item .t{font-weight:700}
.up-item .d{font-size:12.5px;color:var(--muted,#aab);min-height:1em}
.up-item.zero{opacity:.55}
.up-item.zero .n::after{content:" \\2713";font-size:18px}
.up-bar{height:12px;border-radius:99px;background:rgba(127,127,160,.25);overflow:hidden;flex:1}
.up-bar>span{display:block;height:100%;border-radius:99px;background:var(--green,#43C98D)}
.up-row{display:flex;align-items:center;gap:10px;margin:6px 0;font-size:13.5px}
.up-row .lb{flex:0 0 38%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.up-row .vl{flex:0 0 auto;font-variant-numeric:tabular-nums;color:var(--muted,#aab)}
.up-stack{display:flex;height:18px;border-radius:99px;overflow:hidden;background:rgba(127,127,160,.25)}
.up-stack>span{display:block;height:100%}
.up-legend{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:13px}
.up-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
.up-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:18px}
.up-ring{display:flex;gap:18px;align-items:center;flex-wrap:wrap}
.up-ring svg{flex:0 0 auto}
.up-steps{margin:0;padding-left:18px;display:grid;gap:6px}
.up-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.up-chips button{min-height:36px;padding:4px 12px}
.up-draft{font-size:12.5px;color:var(--muted,#aab);min-height:1em}
.up-guide{border:1px dashed var(--line,#3b3f57);border-radius:12px;padding:10px 12px;margin:8px 0;font-size:13.5px}
.up-guide ul{margin:6px 0 0;padding-left:18px}
.up-bulk table{width:100%}
.up-bulk td,.up-bulk th{padding:6px 8px}
.up-bulk .scroll{max-height:420px;overflow:auto;border:1px solid var(--line,#3b3f57);border-radius:12px}
.up-bulk details.rf summary{cursor:pointer;color:var(--muted,#aab);font-size:12.5px}
.up-bulk .refl{white-space:pre-wrap;font-size:13px;margin-top:4px;max-width:520px}
#up-theme{position:fixed;right:12px;bottom:12px;z-index:60;min-height:40px;border-radius:99px;padding:6px 14px;box-shadow:0 4px 14px rgba(0,0,0,.3)}
#up-offline{position:fixed;left:0;right:0;bottom:0;z-index:70;background:#B3261E;color:#fff;text-align:center;padding:10px;font-weight:700}
.up-draft-choice{display:flex;flex-direction:row;align-items:center;gap:8px;color:var(--fg)}
.up-draft-choice input{width:auto}
.up-bulk{min-width:0}
.up-bulk .scroll{overscroll-behavior:contain}
@media (max-width:640px){
  input,select,textarea{font-size:16px}
  .up-row .lb{flex-basis:46%}
  .up-grid{grid-template-columns:1fr}
  .filters > label{min-width:0}
  .filters select{max-width:100%}
  header .ttl{min-width:0}
  .wrap{padding-inline:14px}
  #up-theme{bottom:12px}
  body:has(#up-offline) #up-theme{bottom:64px}
}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;animation:none!important;transition:none!important}}
/* light theme */
html[data-theme=light]{--bg:#F4F5FA;--bg-solid:#F4F5FA;--panel:#FFFFFF;--panel2:#EEF0F8;--line:#D3D7E8;--fg:#1D2033;--muted:#555B75;--grid:#E0E3F0}
html[data-theme=light] body{background:#F4F5FA!important;background-image:none!important;color:#1D2033}
html[data-theme=light] header img{background:#262938;border-radius:12px;padding:8px}
html[data-theme=light] h1,html[data-theme=light] h2,html[data-theme=light] h3{color:#1F3A5F;-webkit-text-fill-color:#1F3A5F;background:none}
html[data-theme=light] th{color:#7A4B00;background:#EEF0F8}
html[data-theme=light] .c1{color:#1F5FA8!important}html[data-theme=light] .c2{color:#0E7C86!important}html[data-theme=light] .c3{color:#B85C00!important}
html[data-theme=light] .c4{color:#157A4A!important}html[data-theme=light] .c5{color:#B3261E!important}html[data-theme=light] .c6{color:#6B3FA0!important}
html[data-theme=light] .kind,html[data-theme=light] .muted{color:#555B75!important}
html[data-theme=light] .msg.err{color:#B3261E!important}html[data-theme=light] .msg.good{color:#157A4A!important}
html[data-theme=light] .badge{color:#1D2033!important;border:1px solid rgba(0,0,0,.18)}
html[data-theme=light] .entry,html[data-theme=light] .tile,html[data-theme=light] .card{box-shadow:0 1px 3px rgba(20,24,60,.08)}
html[data-theme=light] .up-item{background:#fff}
html[data-theme=light] .role:not(.staff){background:#e7ebf9}
html[data-theme=light] input::placeholder,html[data-theme=light] textarea::placeholder{color:#686f86}
html[data-theme=light] tbody tr:hover td{background:rgba(31,58,95,.05)}
@media print{
  #nav,#staffbar,#demo-bar,.filters,.up-noprint,#up-theme,#up-offline,button,.tabbtns{display:none!important}
  body{background:#fff!important}
  .up-card,.card,.tile{break-inside:avoid;box-shadow:none!important}
  th{position:static}
}
`;
function injectCss() { if ($('up-style')) return; const s = h('style', { id: 'up-style' }); s.textContent = CSS; document.head.append(s); }

/* theme */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  const button = $('up-theme');
  button.textContent = t === 'light' ? 'Dark mode' : 'Light mode';
  button.setAttribute('aria-label', button.textContent);
}
function initTheme() {
  let t = 'dark'; try { t = localStorage.getItem('wilTheme') || 'dark'; } catch (e) {}
  const b = h('button', { type: 'button', id: 'up-theme', class: 'small', onclick: () => { const n = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; try { localStorage.setItem('wilTheme', n); } catch (e) {} applyTheme(n); } });
  document.body.append(b); applyTheme(t);
  let before = '';
  window.addEventListener('beforeprint', () => { before = document.documentElement.getAttribute('data-theme'); document.documentElement.setAttribute('data-theme', 'light'); });
  window.addEventListener('afterprint', () => { if (before) applyTheme(before); });
}

/* ---------- 3. staff: needs-attention inbox ---------- */
function buildAttention() {
  const stu = list('students').filter(s => !s.archived), logs = list('logs'), by = logsByStudent();
  const lab = s => s.studentNo || 'Missing student number';
  const st = s => stats(s, by[s.id] || []);
  const pending = logs.filter(l => l.status === 'pending');
  const old = pending.filter(l => ageDays(l.createdAt) >= 7);
  const selfReg = stu.filter(s => s.selfRegistered && !s.verified);
  const risk = stu.filter(s => s.risk === 'High' && s.withdrawn !== 'yes');
  const notStarted = stu.filter(s => { const x = st(s); return x.status === 'Not started' && x.req > 0; });
  const reviews = stu.filter(s => s.withdrawn !== 'yes' && ((s.midDate && !s.midFeedback && daysTo(s.midDate) != null && daysTo(s.midDate) <= 14) || (s.endDate && !s.endFeedback && daysTo(s.endDate) != null && daysTo(s.endDate) <= 14)));
  const gaps = stu.filter(s => (by[s.id] || []).some(l => l.location === 'workplace' && l.status !== 'rejected') && (s.contract !== 'Yes' || s.orientation !== 'Yes'));
  const partners = list('partners');
  const expiring = partners.filter(p => p.agreementExpiry && daysTo(p.agreementExpiry) != null && daysTo(p.agreementExpiry) <= 60);
  const sitesPending = partners.filter(p => p.siteStatus === 'In progress');
  const names = (arr, f) => arr.slice(0, 6).map(f).join(', ') + (arr.length > 6 ? ' and ' + (arr.length - 6) + ' more' : '');
  const items = [
    { t: 'Entries waiting for approval', n: pending.length, d: pending.length ? fmtH(pending.reduce((t, l) => t + (Number(l.hours) || 0), 0)) + ' hrs' + (old.length ? ' · ' + old.length + ' waiting a week or more' : '') : '', c: 'c3', go: () => navigate('Entries', { 'r-status': 'pending' }) },
    { t: 'Self-registered students to confirm', n: selfReg.length, d: names(selfReg, lab), c: 'c3', go: () => navigate('Students', { 's-status': '_self' }) },
    { t: 'High-risk students', n: risk.length, d: names(risk, lab), c: 'c5', go: () => navigate('Students', {}) },
    { t: 'Not started (hours required)', n: notStarted.length, d: names(notStarted, lab), c: 'c5', go: () => navigate('Students', { 's-status': 'Not started' }) },
    { t: 'Mid / end reviews due in 14 days', n: reviews.length, d: names(reviews, lab), c: 'c2', go: () => navigate('Students', {}) },
    { t: 'Workplace hours but contract or orientation missing', n: gaps.length, d: names(gaps, lab), c: 'c5', go: () => navigate('Students', {}) },
    { t: 'Agreements expiring within 60 days', n: expiring.length, d: names(expiring, p => p.name), c: 'c3', go: () => navigate('Partners', {}) },
    { t: 'Sites waiting for approval', n: sitesPending.length, d: names(sitesPending, p => p.name), c: 'c3', go: () => navigate('Partners', { 'p-status': 'In progress' }) }
  ];
  return isCoord() ? items : items.filter((item, index) => [0,2,3].includes(index));
}
function renderAttention() {
  const host = $('t-dash');
  if (!host || !staff()) return drop('up-attn');
  const card = cardFor('up-attn');
  const items = buildAttention();
  const total = items.reduce((t, i) => t + i.n, 0);
  card.replaceChildren(
    h('div', { class: 'up-head' }, h('div', null, h('h2', { text: 'Needs attention' }), h('div', { class: 'sub', text: total ? 'Things that need a decision or follow-up, within your access.' : 'Nothing needs attention right now.' })),
      h('button', { type: 'button', class: 'small up-noprint', text: 'Print / save as PDF', onclick: () => window.print() })),
    h('div', { class: 'up-grid' }, ...items.map(i => h('div', { class: 'up-item' + (i.n ? '' : ' zero') },
      h('div', { class: 'n ' + i.c, text: String(i.n) }), h('div', { class: 't', text: i.t }), h('div', { class: 'd', text: i.d }),
      i.n ? h('button', { type: 'button', class: 'small up-noprint', text: 'Open', 'aria-label':'Open ' + i.t.toLowerCase(), onclick: i.go }) : null))));
  const first = host.querySelector('h2');
  place(card, first && first !== card.querySelector('h2') ? first : host.firstElementChild, 'after');
}

/* ---------- 4. staff: charts ---------- */
const STATUS_COL = { 'Not started': '#9AA0B8', 'In progress': '#F5A623', 'Complete': '#43C98D', 'Withdrawn': '#B565A7' };
function renderCharts() {
  const anchor = $('d-prog-rows') && $('d-prog-rows').closest('.card');
  if (!anchor || !staff()) return drop('up-charts');
  const cm = ($('d-campus') || {}).value || '', pg = ($('d-prog') || {}).value || '', yr = ($('d-year') || {}).value || '';
  const by = logsByStudent();
  const ss = list('students').filter(s => !s.archived && (!cm || s.campus === cm) && (!pg || s.programmeId === pg) && (!yr || String(s.year || 1) === yr)).map(s => Object.assign({ s }, stats(s, by[s.id] || [])));
  const card = cardFor('up-charts');
  const counts = {}; ss.forEach(x => counts[x.status] = (counts[x.status] || 0) + 1);
  const order = ['Complete', 'In progress', 'Not started', 'Withdrawn'];
  const tot = ss.length || 1;
  const progs = list('programmes').filter(p => !p.archived && (!pg || p.id === pg)).sort((a, b) => (a.order || 99) - (b.order || 99));
  const bars = progs.map(p => { const sx = ss.filter(x => x.s.programmeId === p.id && x.req > 0); return { p, n: sx.length, avg: sx.length ? mean(sx.map(x => x.pct)) : null }; }).filter(b => b.n);
  card.replaceChildren(
    h('h3', { text: 'At a glance' }),
    h('div', { class: 'up-two' },
      h('div', null, h('h3', { text: 'Student WIL status' }), h('div', { class: 'up-stack', role: 'img', 'aria-label': 'Student WIL status split' }, ...order.map(k => counts[k] ? h('span', { style: `width:${counts[k] * 100 / tot}%;background:${STATUS_COL[k]}`, title: k + ': ' + counts[k] }) : null)),
        h('div', { class: 'up-legend' }, ...order.map(k => h('span', null, h('i', { class: 'up-dot', style: 'background:' + STATUS_COL[k] }), `${k}: ${counts[k] || 0} (${Math.round((counts[k] || 0) * 100 / tot)}%)`)))),
      h('div', null, h('h3', { text: 'Average completion by programme' }),
        ...(bars.length ? bars.map(b => h('div', { class: 'up-row' }, h('div', { class: 'lb', title: b.p.name, text: b.p.code || b.p.name }), h('div', { class: 'up-bar' }, h('span', { style: `width:${Math.round((b.avg || 0) * 100)}%` })), h('div', { class: 'vl', text: Math.round((b.avg || 0) * 100) + '% · ' + b.n }))) : [h('p', { class: 'muted', text: 'Set required hours in Set-up to see completion.' })]))));
  place(card, anchor, 'before');
}
document.addEventListener('change', e => { if (e.target && /^d-(campus|prog|year)$/.test(e.target.id)) setTimeout(renderCharts, 80); });

/* ---------- 5. coordinators: bulk approve ---------- */
let bulkQ = '', bulkProg = '', bulkOpen = false, bulkFeedback = null;
function pendingRows() {
  return list('logs').filter(l => l.status === 'pending').map(l => {
    const s = get('students', l.studentId) || {}, a = l.own ? { title: l.ownTitle } : (get('activities', l.activityId) || {});
    return { l, s, title: (a.title || '(activity)') + (l.own ? ' (own activity)' : ''), own: !!l.own, no: s.studentNo || '' };
  }).filter(r => (!bulkProg || r.s.programmeId === bulkProg) && (!bulkQ || r.no.toLowerCase().includes(bulkQ))).sort((a, b) => String(a.l.createdAt).localeCompare(String(b.l.createdAt)));
}
function renderBulk() {
  const anchor = $('r-count');
  if (!anchor || !isCoord()) return drop('up-bulk');
  if (bulkRunning) return;
  const card = cardFor('up-bulk'); card.classList.add('up-bulk');
  const rows = pendingRows(), shown = rows.slice(0, 150);
  const msg = h('p', { class: bulkFeedback?.className || 'msg', text:bulkFeedback?.text, role:'status', 'aria-live':'polite' });
  const confirmation = h('div', { class:'role hidden', role:'group', 'aria-label':'Confirm bulk approval' });
  const boxes = [];
  const sel = () => boxes.filter(b => b.checked);
  const sumBtn = h('button', { type: 'button', class: 'small ok', text: 'Approve selected', disabled: true });
  const upd = () => { const n = sel().length; const hrs = sel().reduce((t, b) => t + Number(b.dataset.h || 0), 0); sumBtn.textContent = n ? `Approve ${n} selected (${fmtH(hrs)} hrs)` : 'Approve selected'; sumBtn.disabled = !n; };
  const tbody = h('tbody', null, ...(shown.length ? shown.map(r => {
    const cb = h('input', { type: 'checkbox', 'aria-label': 'Select entry of ' + r.no, 'data-id': r.l.id, 'data-h': String(Number(r.l.hours) || 0), onchange: upd });
    if (!r.own) boxes.push(cb);
    return h('tr', null, h('td', null, r.own ? '—' : cb), h('td', { text: r.no || '—' }),
      h('td', null, h('div', { text: r.title }), r.own ? h('div', { class: 'kind', text: 'Review individually to check the mentor details.' }) : null,
        h('details', { class: 'rf' }, h('summary', { text: 'Read reflection' }), h('div', { class: 'refl', text: r.l.reflection || '' }))),
      h('td', { text: fmtH(r.l.hours) }), h('td', { text: r.l.date || '—' }), h('td', { text: ageDays(r.l.createdAt) + ' d' }));
  }) : [h('tr', null, h('td', { colspan: 6, class: 'muted', text: 'No entries are waiting.' }))]));
  const q = h('input', { type: 'search', placeholder: 'Student number', value: bulkQ, 'aria-label': 'Filter by student number', oninput: e => { bulkQ = e.target.value.trim().toLowerCase(); renderBulk(); const n = $('up-bulk') && $('up-bulk').querySelector('input[type=search]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } });
  const pg = h('select', { 'aria-label': 'Filter by programme', onchange: e => { bulkProg = e.target.value; renderBulk(); } }, h('option', { value: '', text: 'All programmes' }), ...list('programmes').filter(p => !p.archived).sort((a, b) => (a.order || 99) - (b.order || 99)).map(p => h('option', { value: p.id, text: p.name, selected: p.id === bulkProg ? true : null })));
  const selStd = h('button', { type: 'button', class: 'small', text: 'Select all shown standard entries', onclick: () => { boxes.forEach(b => { b.checked = true; }); upd(); } });
  const none = h('button', { type: 'button', class: 'small', text: 'Clear', onclick: () => { boxes.forEach(b => { b.checked = false; }); upd(); } });
  sumBtn.addEventListener('click', () => {
    const chosen = sel(); if (!chosen.length) return;
    const hrs = chosen.reduce((t, b) => t + Number(b.dataset.h || 0), 0);
    const controls = [...boxes, q, pg, selStd, none, sumBtn];
    for (const control of controls) control.disabled = true;
    const accept = h('button', { type:'button', class:'small ok', text:'Confirm approval', onclick:() => {
      confirmation.classList.add('hidden');
      approveSelected(chosen);
    } });
    const cancel = h('button', { type:'button', class:'small', text:'Cancel', onclick:() => {
      confirmation.classList.add('hidden');
      for (const control of controls) control.disabled = false;
      upd();
      sumBtn.focus();
    } });
    confirmation.replaceChildren(
      h('p', { text:`Approve ${chosen.length} entr${chosen.length === 1 ? 'y' : 'ies'}? This adds ${fmtH(hrs)} hours to the selected students’ totals.` }),
      h('div', { class:'actions' }, accept, cancel)
    );
    confirmation.classList.remove('hidden');
    cancel.focus();
  });
  async function approveSelected(chosen) {
    bulkRunning = true;
    let approved = 0, failed = 0;
    try {
      for (const b of chosen) {
        msg.className = 'msg';
        msg.textContent = `Approving ${approved + failed + 1} of ${chosen.length}…`;
        try { await actions.approvePending(b.dataset.id); approved++; } catch (e) { failed++; }
      }
      bulkFeedback = { className:'msg ' + (failed ? 'err' : 'good'), text:`${approved} approved.` +
        (failed ? ` ${failed} could not be approved. Check their current status before retrying.` : '') };
      try { await actions.refresh(); } catch (e) { bulkFeedback.text += ' Reload the page to see the latest entries.'; }
    } finally {
      bulkRunning = false;
      renderBulk();
      $('up-bulk')?.querySelector('summary')?.focus();
    }
  }
  const det = h('details', { open: bulkOpen ? true : null, ontoggle: e => { bulkOpen = e.target.open; } },
    h('summary', { text: `Bulk approve (${rows.length} waiting)`, style: 'font-weight:700;cursor:pointer' }),
    h('p', { class: 'muted', text: 'Read the reflections and select the entries you want to approve. Review student-arranged activities and rejections individually.' }),
    h('div', { class: 'actions', style: 'margin:8px 0;flex-wrap:wrap' }, q, pg, selStd, none, sumBtn),
    confirmation,
    h('div', { class: 'scroll' }, h('table', { 'data-up-skip': '1' }, h('thead', null, h('tr', null, h('th', { text: '' }), h('th', { text: 'Student' }), h('th', { text: 'Activity' }), h('th', { text: 'Hours' }), h('th', { text: 'Date' }), h('th', { text: 'Waiting' }))), tbody)),
    rows.length > 150 ? h('p', { class: 'muted', text: 'First 150 shown. Use the filters to narrow the list.' }) : null, msg);
  card.replaceChildren(det);
  place(card, anchor, 'before');
}

/* ---------- 6. students: progress card, quick hours, drafts ---------- */
function curStudent() { const p = $('me-pick'); return get('students', (p && p.value) || (me().students || [])[0]); }
function renderProgress() {
  const wrap = $('me-in');
  if (!wrap || !me().email) return drop('up-prog');
  const s = curStudent(); if (!s) return drop('up-prog');
  const ls = list('logs').filter(l => l.studentId === s.id), x = stats(s, ls);
  const rejected = ls.filter(l => l.status === 'rejected').length, pend = ls.filter(l => l.status === 'pending').length;
  const left = Math.max(0, x.req - x.appr);
  const card = cardFor('up-prog');
  const R = 46, C = 2 * Math.PI * R, ap = x.req ? Math.min(1, x.appr / x.req) : 0, pp = x.req ? Math.min(1, (x.appr + x.pend) / x.req) : 0;
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('width', '120'); svg.setAttribute('height', '120'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', x.req ? Math.round(ap * 100) + ' percent of required hours approved' : 'Required hours not set');
  const arc = (frac, col) => { const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', '60'); c.setAttribute('cy', '60'); c.setAttribute('r', String(R)); c.setAttribute('fill', 'none'); c.setAttribute('stroke', col); c.setAttribute('stroke-width', '12'); c.setAttribute('stroke-linecap', 'round'); c.setAttribute('stroke-dasharray', `${C * frac} ${C}`); c.setAttribute('transform', 'rotate(-90 60 60)'); return c; };
  const track = arc(1, 'rgba(127,127,160,.3)'); svg.append(track); if (pp > ap) svg.append(arc(pp, '#F5A623')); if (ap > 0) svg.append(arc(ap, '#43C98D'));
  const t = document.createElementNS(ns, 'text'); t.setAttribute('x', '60'); t.setAttribute('y', '66'); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '22'); t.setAttribute('font-weight', '800'); t.setAttribute('fill', 'currentColor'); t.textContent = x.req ? Math.round(ap * 100) + '%' : '—'; svg.append(t);
  const steps = [];
  if (!x.req) steps.push('Your required hours are not set yet. Ask your coordinator.');
  if (rejected) steps.push(`${rejected} entr${rejected === 1 ? 'y was' : 'ies were'} sent back. Open ${rejected === 1 ? 'it' : 'them'} under “Your entries”, change and resubmit.`);
  if (pend) steps.push(`${pend} entr${pend === 1 ? 'y is' : 'ies are'} waiting for approval (${fmtH(x.pend)} hrs). Nothing to do but wait.`);
  if (x.req && left > 0) steps.push(`You need ${fmtH(left)} more approved hours this year.`);
  if (x.req && !left) steps.push('You have reached your required hours. Well done!');
  if (!ls.length) steps.push('Log your first WIL activity below to get started.');
  card.replaceChildren(h('h3', { text: 'My progress' }), h('div', { class: 'up-ring' }, svg,
    h('div', null, h('div', { class: 'up-row' }, h('span', { class: 'lb', text: 'Approved' }), h('b', { text: fmtH(x.appr) + ' hrs' })), h('div', { class: 'up-row' }, h('span', { class: 'lb', text: 'Waiting' }), h('b', { text: fmtH(x.pend) + ' hrs' })), h('div', { class: 'up-row' }, h('span', { class: 'lb', text: 'Required' }), h('b', { text: x.req ? fmtH(x.req) + ' hrs' : 'not set' }))),
    h('div', { style: 'flex:1;min-width:230px' }, h('b', { text: 'Next steps' }), h('ul', { class: 'up-steps' }, ...steps.map(z => h('li', { text: z }))), h('div', { class: 'actions up-noprint', style: 'margin-top:10px' }, h('button', { type: 'button', class: 'small', text: 'Log a WIL activity', onclick: () => { const e = $('w-title'); if (e) e.scrollIntoView({ behavior: 'smooth' }); } })))));
  const first = wrap.firstElementChild; if (first !== card) wrap.insertBefore(card, first);
}
function addQuickHours() {
  const f = $('w-each'); if (!f || $('up-chips')) return;
  const box = h('div', { class: 'up-chips', id: 'up-chips', role: 'group', 'aria-label': 'Quick hours' }, ...[0.5, 1, 2, 3, 4, 6, 8].map(n => h('button', { type: 'button', class: 'small', text: n + ' h', onclick: () => { f.value = String(n); f.dispatchEvent(new Event('input', { bubbles: true })); saveDraft(); } })));
  (f.closest('label') || f).after(box);
}
function addReflectionGuide() {
  const r = $('w-refl'); if (!r || $('up-guide')) return;
  const g = h('details', { class: 'up-guide', id: 'up-guide' }, h('summary', { text: 'Need help with your reflection? See prompts', style: 'cursor:pointer;font-weight:700' }),
    h('ul', null, ...['What did I do and what was my role?', 'What did I learn, and how does it link to what I study?', 'What was hard, surprising or different from what I expected?', 'What will I do differently next time, or take into my career?'].map(t => h('li', { text: t }))),
    h('p', { class: 'muted', text: 'Write in your own words. Leave names and contact details out of the reflection.' }));
  (r.closest('label') || r).before(g);
  const enabled = h('input', { type:'checkbox', id:'up-draft-enabled', onchange:() => {
    if (enabled.checked) saveDraft();
    else { ssDel(draftKey()); updateDraftNote('Draft cleared.'); }
  } });
  (r.closest('label') || r).after(h('label', { class:'up-draft-choice' }, enabled, 'Keep a draft in this tab'));
  const note = h('div', { class: 'up-draft', id: 'up-draft', 'aria-live': 'polite' }); (r.closest('label') || r).after(note);
}
const DRAFT = ['w-refl', 'w-each', 'w-sess', 'w-date'];
let restoredKey = '';
function clearDrafts() {
  try { Object.keys(sessionStorage).filter(k => k.startsWith('wilDraft:')).forEach(k => sessionStorage.removeItem(k)); } catch (e) {}
  restoredKey = '';
  if ($('up-draft-enabled')) $('up-draft-enabled').checked = false;
  updateDraftNote('');
}
const sid = () => { const p = $('me-pick'); return (p && p.value) || (me().students || [])[0] || ''; };
const draftKey = () => me().email && sid() ? 'wilDraft:' + sid() : '';
function updateDraftNote(text) { const note = $('up-draft'); if (note) note.textContent = text; }
function saveDraft() {
  const key = draftKey();
  if (!key || !$('up-draft-enabled')?.checked || actions.isEditing()) return;
  const draft = Object.fromEntries(DRAFT.map(id => [id, $(id).value]).filter(([id, value]) => value && !(id === 'w-sess' && value === '1')));
  if (Object.keys(draft).length) {
    ssSet(key, JSON.stringify(draft));
    updateDraftNote(ssGet(key) ? 'Draft kept in this tab. Mentor contact details are excluded.' : 'This browser could not keep your draft.');
  } else { ssDel(key); updateDraftNote('Draft cleared.'); }
}
function restoreDraft() {
  const key = draftKey();
  if (!key || restoredKey === key || !$('up-draft-enabled') || actions.isEditing()) return;
  restoredKey = key;
  let draft = null; try { draft = JSON.parse(ssGet(key) || 'null'); } catch (e) {}
  $('up-draft-enabled').checked = !!draft;
  updateDraftNote('');
  if (!draft || $('w-refl').value || $('w-each').value) return;
  for (const id of DRAFT) {
    if (typeof draft[id] !== 'string') continue;
    $(id).value = draft[id];
    $(id).dispatchEvent(new Event('input', { bubbles:true }));
  }
  updateDraftNote('Unsent draft restored. Pick the activity again before submitting.');
}
function wireDrafts() { DRAFT.forEach(id => { const el = $(id); if (el) el.addEventListener('input', event => { if (event.isTrusted) saveDraft(); }); }); }

/* ---------- 7. tables: sort + quick filter ---------- */
const clean = v => v.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
const numOf = v => { const c = clean(v); return /^-?\d+(\.\d+)?%?$/.test(c) ? parseFloat(c) : NaN; };
function applyTable(t) {
  const st = t._up, tb = t.tBodies[0]; if (!tb) return;
  st.busy = true;
  const rows = [...tb.rows], plain = rows.every(r => ![...r.cells].some(c => c.colSpan > 1));
  if (st.col >= 0 && plain && rows.length > 1) {
    const val = r => (r.cells[st.col] ? r.cells[st.col].textContent.trim() : '');
    rows.sort((a, b) => { const x = val(a), y = val(b), nx = numOf(x), ny = numOf(y); const c = (!isNaN(nx) && !isNaN(ny)) ? nx - ny : x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' }); return st.dir * c; });
    rows.forEach(r => tb.append(r));
  }
  rows.forEach(r => { r.hidden = plain && !!st.q && !r.textContent.toLowerCase().includes(st.q); });
  if (st.obs) st.obs.takeRecords();
  st.busy = false;
}
function enhanceTables() {
  document.querySelectorAll('table').forEach(t => {
    if (t._up || t.dataset.upSkip || !t.tHead || !t.tBodies[0]) return;
    t._up = { col: -1, dir: 1, q: '', busy: false };
    [...t.tHead.rows[t.tHead.rows.length - 1].cells].forEach((th, i) => {
      if (!th.textContent.trim() || th.colSpan > 1) return;
      th.setAttribute('data-up-sort', '1'); th.tabIndex = 0; th.setAttribute('role', 'columnheader');
      const go = () => { const st = t._up; st.dir = st.col === i ? -st.dir : 1; st.col = i; t.querySelectorAll('th').forEach(x => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', st.dir === 1 ? 'ascending' : 'descending'); applyTable(t); };
      th.addEventListener('click', go); th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    const f = h('input', { type: 'search', class: 'up-tfilter up-noprint', placeholder: 'Filter this table…', 'aria-label': 'Filter this table', oninput: e => { t._up.q = e.target.value.trim().toLowerCase(); applyTable(t); } });
    (t.closest('.tablewrap') || t).before(f);
    t._up.obs = new MutationObserver(() => { if (!t._up.busy) applyTable(t); });
    t._up.obs.observe(t.tBodies[0], { childList: true });
  });
}

/* ---------- 8. accessibility + connection ---------- */
function a11y() {
  document.querySelectorAll('.msg').forEach(m => { if (!m.hasAttribute('aria-live')) { m.setAttribute('aria-live', 'polite'); m.setAttribute('role', 'status'); } });
  const nav = $('nav'); if (nav) { nav.setAttribute('aria-label', 'Main sections'); nav.querySelectorAll('button').forEach(b => { if (b.classList.contains('on')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); }
}
function connection() {
  const set = () => { let b = $('up-offline'); if (!navigator.onLine) { if (!b) document.body.append(h('div', { id: 'up-offline', role: 'alert', text: 'You are offline. Changes will not save until you are back online.' })); } else if (b) b.remove(); };
  window.addEventListener('online', set); window.addEventListener('offline', set); set();
}

/* ---------- run ---------- */
function renderAll() {
  [renderAttention, renderCharts, renderBulk, renderProgress, addQuickHours, addReflectionGuide, wireDrafts, restoreDraft, enhanceTables, a11y].forEach(f => { try { f(); } catch (e) { console.warn('wil-upgrade:', f.name, e); } });
}
function schedule() { clearTimeout(timer); timer = setTimeout(renderAll, 60); }
window.wilUpgrade = {
  update(data, controller) {
    if (me().email && me().email !== data._me?.email) clearDrafts();
    D = data;
    actions = controller;
    schedule();
  },
  clearDrafts,
  submitted(studentId) { ssDel('wilDraft:' + studentId); updateDraftNote(''); }
};
function start() {
  try {
    injectCss(); initTheme(); connection();
    document.body.prepend(h('a', { class: 'up-skip', href: '#nav', text: 'Skip to menu' }));
    const nav = $('nav'); if (nav) new MutationObserver(a11y).observe(nav, { childList: true, attributes: true, subtree: true, attributeFilter: ['class'] });
    addQuickHours(); addReflectionGuide(); wireDrafts(); enhanceTables(); a11y();
  } catch (e) { console.warn('wil-upgrade failed to start', e); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
