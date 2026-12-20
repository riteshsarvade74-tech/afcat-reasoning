'use strict';
const TOPICS = {
  Verbal: {analogy:'Analogy', classification:'Classification / Odd one out', series:'Number & letter series', coding:'Coding-decoding',
    direction:'Direction sense', blood:'Blood relations', venn:'Venn diagrams', syllogism:'Syllogisms', ranking:'Ranking & arrangement',
    'math-ops':'Maths-sign puzzles', 'clock-calendar':'Clock & calendar'},
  'Non-verbal & spatial': {'figure-series':'Figure series', 'figure-analogy':'Figure analogy', 'odd-figure':'Odd figure out',
    mirror:'Mirror images', water:'Water images', embedded:'Embedded figures', pattern:'Pattern completion',
    paper:'Paper folding & cutting', dot:'Dot situation', dice:'Dice', spatial:'Spatial reasoning'}
};
const NAMES = Object.assign({}, ...Object.values(TOPICS));
const KEY = 'afcat-reasoning-v1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L = i => 'ABCD'[i];

let questions = [], byId = {};
let store = load();
let timer = null;

function load() {
  const blank = {history:{}, mistakes:[], size:10, paper:'all', scoring:true, current:null};
  try { return Object.assign(blank, JSON.parse(localStorage.getItem(KEY)) || {}); }
  catch { return blank; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); }
  catch { alert('Could not save progress on this device.'); }
}
const fmt = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

function header(title, back, time) {
  $('bar').innerHTML = `${back ? '<button id="back">‹ Home</button>' : ''}<h1>${esc(title)}</h1>${time != null ? `<span class="time" id="time">${fmt(time)}</span>` : ''}`;
  if (back) $('back').onclick = home;
}
function show(html) { $('view').innerHTML = html; window.scrollTo(0, 0); }
function stopTimer() { clearInterval(timer); timer = null; }

/* ---------- home ---------- */
const paperKey = q => q.source.replace(/ PYQ$/, '');
const pool = () => store.paper === 'all' ? questions : questions.filter(q => paperKey(q) === store.paper);
const mistakeList = () => store.mistakes.filter(id => byId[id]).map(id => byId[id]);

function home() {
  stopTimer();
  header('AFCAT Reasoning');
  const h = Object.entries(store.history).filter(([id]) => byId[id]).map(e => e[1]);
  const tries = h.reduce((n, x) => n + x.right + x.wrong, 0), right = h.reduce((n, x) => n + x.right, 0);
  const papers = [...new Set(questions.map(paperKey))].sort().reverse();
  if (store.paper !== 'all' && !papers.includes(store.paper)) store.paper = 'all';
  const list = pool(), miss = mistakeList(), cur = store.current;
  show(`
    <div class="card stats">
      <div><b>${h.length}/${questions.length}</b><span>seen</span></div>
      <div><b>${tries ? Math.round(100*right/tries) + '%' : '–'}</b><span>accuracy</span></div>
      <div><b>${miss.length}</b><span>to review</span></div>
    </div>
    ${cur ? `<button class="btn primary" id="resume">Resume ${esc(cur.title)} (${cur.i+1} of ${cur.ids.length})</button>` : ''}
    <div class="card">
      <label class="row">PYQ paper <select id="paper"><option value="all">All papers</option>${papers.map(p => `<option ${p===store.paper?'selected':''}>${esc(p)}</option>`).join('')}</select></label>
      <label class="row">Questions per set <select id="size">${[[5,'5'],[10,'10'],[20,'20'],[0,'All']].map(([v,t]) => `<option value="${v}" ${v===store.size?'selected':''}>${t}</option>`).join('')}</select></label>
      <label class="row">AFCAT scoring (+3 / −1 / 0) <input type="checkbox" id="scoring" ${store.scoring?'checked':''}></label>
    </div>
    <button class="btn primary" data-t="mixed">Mixed practice <span class="count">· ${list.length}</span></button>
    <button class="btn" id="review" ${miss.length?'':'disabled'}><span class="row">Review mistakes <span class="count">${miss.length}</span></span></button>
    ${Object.entries(TOPICS).map(([group, topics]) => `<h2>${group}</h2>` + Object.entries(topics).map(([id, name]) => {
      const n = list.filter(q => q.topic === id).length;
      return `<button class="btn" data-t="${id}" ${n?'':'disabled'}><span class="row">${esc(name)} <span class="count">${n || 'none yet'}</span></span></button>`;
    }).join('')).join('')}
    <p class="muted center">AFCAT only · Progress is saved on this device</p>`);
  $('paper').onchange = e => { store.paper = e.target.value; save(); home(); };
  $('size').onchange = e => { store.size = +e.target.value; save(); };
  $('scoring').onchange = e => { store.scoring = e.target.checked; save(); };
  if (cur) $('resume').onclick = question;
  $('review').onclick = () => start(miss, 'Review mistakes');
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const t = b.dataset.t;
    start(t === 'mixed' ? list : list.filter(q => q.topic === t), t === 'mixed' ? 'Mixed' : NAMES[t]);
  });
}

/* ---------- quiz ---------- */
function start(list, title) {
  const seen = q => store.history[q.id] ? 1 : 0;
  // random order, unseen questions first
  const order = list.map(q => [q, seen(q), Math.random()]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0].id);
  const ids = store.size ? order.slice(0, store.size) : order;
  store.current = {title, ids, i:0, picks:[], secs:0};
  save(); question();
}

function tick() {
  stopTimer();
  timer = setInterval(() => {
    if (document.hidden || !store.current) return;
    store.current.secs++; save();
    if ($('time')) $('time').textContent = fmt(store.current.secs);
  }, 1000);
}

function question() {
  const s = store.current;
  s.ids = s.ids.filter(id => byId[id]);
  if (s.i >= s.ids.length) return results();
  const q = byId[s.ids[s.i]], done = s.i < s.picks.length;
  header(s.title, true, s.secs);
  show(`
    <div class="progress"><i style="width:${100*s.i/s.ids.length}%"></i></div>
    <div class="meta"><span class="tag">${s.i+1} / ${s.ids.length}</span><span class="tag">${esc(NAMES[q.topic] || q.topic)}</span><span class="tag">${esc(q.source)}</span>${q.needs_check?'<span class="tag warn">Answer needs checking</span>':''}</div>
    <p class="q">${esc(q.question)}</p>
    ${q.image ? `<img class="fig" id="fig" src="${esc(q.image)}" alt="Question figure">` : ''}
    <div id="opts">${q.options.map((o, i) => `<button class="btn opt" data-i="${i}"><span class="k">${L(i)}</span><span>${esc(o)}</span></button>`).join('')}</div>
    <div id="after"></div>`);
  if (q.image) $('fig').onclick = () => { $('zoom').querySelector('img').src = q.image; $('zoom').hidden = false; };
  document.querySelectorAll('.opt').forEach(b => b.onclick = () => answer(q, +b.dataset.i));
  if (done) reveal(q, s.picks[s.i], false);
  else {
    $('after').innerHTML = '<button class="btn" id="skip"><span class="row">Skip<span class="count">0 marks</span></span></button>';
    $('skip').onclick = () => { s.picks.push(null); s.i++; save(); question(); };
  }
  tick();
}

function answer(q, pick) {
  const s = store.current;
  if (s.picks.length > s.i) return;
  s.picks.push(pick);
  const h = store.history[q.id] || (store.history[q.id] = {right:0, wrong:0});
  if (pick === q.answer) { h.right++; store.mistakes = store.mistakes.filter(id => id !== q.id); }
  else { h.wrong++; if (!store.mistakes.includes(q.id)) store.mistakes.push(q.id); }
  save(); reveal(q, pick, true);
}

function reveal(q, pick, scroll) {
  const s = store.current;
  document.querySelectorAll('.opt').forEach(b => {
    const i = +b.dataset.i;
    b.disabled = true;
    if (i === q.answer) b.classList.add('right');
    else if (i === pick) b.classList.add('wrong');
  });
  $('after').innerHTML = `
    ${pick !== null && pick !== q.answer ? `<div class="why wrong"><strong>✗ Why ${L(pick)} is wrong</strong>${esc(q.why_wrong?.[pick] || 'No explanation yet.')}</div>` : ''}
    <div class="why right"><strong>✓ ${pick === q.answer ? 'Correct' : 'Right answer: ' + L(q.answer)} — why</strong>${esc(q.why_correct || 'No explanation yet.')}</div>
    <button class="btn primary" id="next">${s.i + 1 < s.ids.length ? 'Next' : 'See score'}</button>`;
  $('next').onclick = () => { s.i++; save(); question(); };
  if (scroll) $('after').scrollIntoView({behavior:'smooth', block:'nearest'});
}

/* ---------- results ---------- */
function results() {
  stopTimer();
  const s = store.current;
  const rows = s.ids.map((id, i) => ({q:byId[id], pick:s.picks[i] ?? null}));
  const right = rows.filter(r => r.pick === r.q.answer), wrong = rows.filter(r => r.pick !== null && r.pick !== r.q.answer);
  const skipped = rows.filter(r => r.pick === null);
  const card = r => `<details class="card"><summary>${esc(r.q.question)}</summary>
    ${r.q.image ? `<img class="fig" src="${esc(r.q.image)}" alt="Question figure">` : ''}
    ${r.pick === null ? '' : `<div class="why wrong"><strong>You chose ${L(r.pick)}: ${esc(r.q.options[r.pick])}</strong>${esc(r.q.why_wrong?.[r.pick] || '')}</div>`}
    <div class="why right"><strong>Answer ${L(r.q.answer)}: ${esc(r.q.options[r.q.answer])}</strong>${esc(r.q.why_correct)}</div></details>`;
  store.current = null; save();
  header('Set complete', true);
  show(`
    <div class="card">
      <div class="big">${right.length} / ${rows.length}</div>
      <p class="center muted">Time ${fmt(s.secs)}</p>
      <div class="stats"><div><b>${right.length}</b><span>correct</span></div><div><b>${wrong.length}</b><span>wrong</span></div><div><b>${skipped.length}</b><span>skipped</span></div></div>
      ${store.scoring ? `<p class="center"><b>AFCAT score: ${3*right.length - wrong.length} / ${3*rows.length}</b><br><span class="muted">+3 correct · −1 wrong · 0 skipped</span></p>` : ''}
    </div>
    ${wrong.length ? '<h2>You got these wrong</h2>' + wrong.map(card).join('') : ''}
    ${skipped.length ? '<h2>You skipped these</h2>' + skipped.map(card).join('') : ''}
    <button class="btn primary" id="done">Done</button>`);
  $('done').onclick = home;
}

$('zoom').onclick = () => { $('zoom').hidden = true; };

fetch('questions.json', {cache:'no-cache'})
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(d => { questions = d.questions; byId = Object.fromEntries(questions.map(q => [q.id, q])); home(); })
  .catch(e => show(`<div class="card">Could not load the questions (${esc(e.message)}). Check that questions.json is valid.</div>`));

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();
