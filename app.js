'use strict';

/* =========================================================
   Leonida Shots — jeu à boire à deux sur GTA 6
   Appli web hors ligne, sans serveur. Les données par défaut
   sont dans data.js ; les réglages et la partie sont gardés
   dans le téléphone (localStorage).
   ========================================================= */

const APP_VERSION = '1.0';
const LS_SETTINGS = 'leonida.settings.v1';
const LS_GAME = 'leonida.game.v1';
const LS_NAMES = 'leonida.names.v1';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clone = (o) => JSON.parse(JSON.stringify(o));
const rand = (n) => Math.floor(Math.random() * n);
const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DRUNK_LABELS = ['Sobre', 'Pompette', 'Bourré'];
const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const plural = (n, word) => `${n} ${word}${Math.abs(n) > 1 ? 's' : ''}`;
const gorgees = (n) => plural(n, 'gorgée');

function fmt(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
function fmtUp(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
function fmtS(sec) {
  if (sec < 60) return `${sec} s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m} min ${s}` : `${m} min`;
}

/* ---------------- Réglages ---------------- */

// Règles officielles : seuls l'activation, les distances et les temps se règlent.
// Les noms, textes et contraintes compatibles restent ceux des règles.
const DEFI_EDITABLE = ['distance', 'time', 'hold', 'enabled'];

// Une case de roue : { value, rarity }. Accepte l'ancien format « !Nom » (rare).
function normItem(raw) {
  if (raw && typeof raw === 'object') {
    const value = String(raw.value ?? '').trim();
    return { value, rarity: RARITY[raw.rarity] ? raw.rarity : 'normal' };
  }
  const s = String(raw ?? '').trim();
  return s.startsWith('!') ? { value: s.slice(1).trim(), rarity: 'rare' } : { value: s, rarity: 'normal' };
}

function defaultSettings() {
  const wheels = clone(DEFAULT_WHEELS);
  for (const w of Object.values(wheels)) w.items = w.items.map(normItem);
  return {
    version: DEFAULTS_VERSION,
    game: clone(DEFAULT_GAME),
    sips: clone(DEFAULT_SIPS),
    wheels,
    defis: DEFAULT_DEFIS.map((d) => ({ ...clone(d), enabled: true })),
  };
}

function mergeSettings(raw) {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object') return d;
  const out = d;
  out.game = { ...d.game, ...(raw.game || {}) };
  out.sips = d.sips.map((s) => {
    const r = (raw.sips || []).find((x) => x.id === s.id);
    return r && Number.isFinite(+r.value) ? { ...s, value: +r.value } : s;
  });
  for (const k of Object.keys(d.wheels)) {
    const r = raw.wheels && raw.wheels[k];
    if (r && Array.isArray(r.items)) {
      const items = r.items.map(normItem).filter((i) => i.value);
      if (items.length) out.wheels[k] = { ...d.wheels[k], items };
    }
  }
  out.defis = d.defis.map((def) => {
    const r = (raw.defis || []).find((x) => x.id === def.id);
    if (!r) return def;
    const merged = { ...def };
    if (typeof r.enabled === 'boolean') merged.enabled = r.enabled;
    // un temps ou une distance ne se règle que si le défi en a un dans les règles
    for (const f of ['time', 'hold']) if (def[f] && +r[f] > 0) merged[f] = Math.round(+r[f]);
    if (def.distance && typeof r.distance === 'string' && r.distance.trim()) merged.distance = r.distance.trim();
    return merged;
  });
  return out;
}

function loadSettings() {
  try { return mergeSettings(JSON.parse(localStorage.getItem(LS_SETTINGS))); } catch (e) { return defaultSettings(); }
}
function saveSettings() {
  try { localStorage.setItem(LS_SETTINGS, JSON.stringify(S)); } catch (e) { /* stockage plein ou indisponible */ }
}

let S = loadSettings();

/* ---------------- Partie ---------------- */

function loadGame() {
  try { return JSON.parse(localStorage.getItem(LS_GAME)) || null; } catch (e) { return null; }
}
function saveGame() {
  try {
    if (G) localStorage.setItem(LS_GAME, JSON.stringify(G));
    else localStorage.removeItem(LS_GAME);
  } catch (e) { /* rien */ }
}

let G = loadGame();
let view = G ? 'game' : 'home';

const defById = (id) => S.defis.find((d) => d.id === id);
const me = () => G.players[G.active];
const op = () => G.players[1 - G.active];

function wheelChances(items) {
  const weights = items.map((i) => (RARITY[i.rarity] || RARITY.normal).weight);
  const total = sum(weights) || 1;
  return weights.map((w) => (w / total) * 100);
}

function spinWheel(key) {
  if (DICE[key]) return { key, label: DICE[key].label, value: String(DICE[key].roll()) };
  const w = S.wheels[key];
  const items = w ? w.items.map(normItem).filter((i) => i.value) : [];
  if (!items.length) return { key, label: w ? w.label : key, value: '?' };
  const weights = items.map((i) => RARITY[i.rarity].weight);
  let r = Math.random() * sum(weights);
  let pick = items[items.length - 1];
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r < 0) { pick = items[i]; break; }
  }
  return { key, label: w.label, value: pick.value, rarity: pick.rarity };
}

function defiText(def) {
  return String(def.text || '').replace(/\{distance\}/g, def.distance || '?');
}

function timerKind(def) {
  if (def.watch) return 'watch';
  if (def.time) return 'limit';
  if (def.hold) return 'hold';
  return null;
}

function effLimit(inst, def) {
  const halve = inst.constraint && inst.constraint.key === 'temps';
  return Math.round((def.time || 0) * (halve ? 0.5 : 1));
}

function newInstance(def) {
  return {
    id: def.id,
    draws: (def.draws || []).map(spinWheel),
    status: 'todo',
    constraint: null,
    points: 0,
    penaltyCount: 0,
    timer: null,
  };
}

function pickDefis(n, exclude = []) {
  const pool = S.defis.filter((d) => d.enabled !== false && !exclude.includes(d.id));
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(rand(pool.length), 1)[0]);
  return out;
}

function newTurn() {
  const n = Math.max(2, +S.game.defisPerTurn || 6);
  const defis = pickDefis(n).map(newInstance);
  return {
    defis,
    debt: Math.floor(defis.length / 2),
    rerolls: 0,
    paidRerolls: 0,
    base: {},
    events: 0,
    drunk: 0,
    timer: { remaining: Math.max(1, +S.game.turnMinutes || 10) * 60000, running: false, endAt: null, started: false },
    timeUp: false,
    committed: false,
  };
}

function newGame(names, randomStart) {
  G = {
    players: names.map((name) => ({ name, totals: { sips: 0, defis: 0, turns: 0, morts: 0, etoiles: 0 } })),
    turn: 1,
    active: randomStart ? rand(2) : 0,
    phase: 'prep',
    current: null,
    history: [],
    startedAt: Date.now(),
  };
  try { localStorage.setItem(LS_NAMES, JSON.stringify(names)); } catch (e) { /* rien */ }
  saveGame();
}

/* ---- Chrono général ---- */
function gRemaining() {
  const t = G.current.timer;
  return t.running ? Math.max(0, t.endAt - Date.now()) : t.remaining;
}
function gStart() {
  const t = G.current.timer;
  if (t.running || G.current.timeUp) return;
  t.endAt = Date.now() + t.remaining;
  t.running = true;
  t.started = true;
  // relance les chronos de défi mis en pause avec le chrono général
  for (const inst of G.current.defis) {
    const dt = inst.timer;
    if (dt && dt.pausedByGeneral) {
      dt.endAt = Date.now() + dt.remaining;
      dt.running = true;
      dt.pausedByGeneral = false;
    }
  }
  wakeLockOn();
}
function gPause() {
  const t = G.current.timer;
  if (!t.running) return;
  t.remaining = gRemaining();
  t.running = false;
  t.endAt = null;
  for (const inst of G.current.defis) {
    const dt = inst.timer;
    if (dt && dt.running && dt.kind !== 'watch') {
      dt.remaining = Math.max(0, dt.endAt - Date.now());
      dt.running = false;
      dt.pausedByGeneral = true;
    }
  }
  wakeLockOff();
}

/* ---- Chrono d'un défi ---- */
function dRemaining(dt) {
  if (dt.kind === 'watch') return dt.running ? Date.now() - dt.startAt : (dt.elapsed || 0);
  if (dt.running) return Math.max(0, dt.endAt - Date.now());
  if (dt.finished) return 0;
  return dt.remaining ?? dt.duration;
}

/* ---- Calcul du tour ---- */
function computeTurn(cur) {
  const done = cur.defis.filter((d) => d.status === 'done');
  const points = sum(done.map((d) => d.points));
  const baseLines = S.sips
    .map((s) => ({ label: s.label, count: cur.base[s.id] || 0, value: s.value }))
    .filter((l) => l.count > 0)
    .map((l) => ({ ...l, total: l.count * l.value }));
  const penLines = cur.defis
    .filter((d) => d.penaltyCount > 0)
    .map((d) => {
      const def = defById(d.id);
      const value = def && def.penalty ? def.penalty.sips : 0;
      return { label: `${def ? def.name : d.id} : ${def && def.penalty ? def.penalty.label.toLowerCase() : 'pénalité'}`, count: d.penaltyCount, value, total: d.penaltyCount * value };
    });
  const base = sum(baseLines.map((l) => l.total));
  const pen = sum(penLines.map((l) => l.total));
  const paid = cur.paidRerolls * (+S.game.paidRerollSips || 0);
  const rest = Math.max(0, cur.debt - points);
  const over = Math.max(0, points - cur.debt);
  const events = cur.events * (+S.game.eventSips || 0);
  return {
    debt: cur.debt, points, successes: done.length, total: cur.defis.length,
    rest, over, baseLines, base, penLines, pen, paid, events,
    me: rest + base + pen + paid,
    op: over + events,
  };
}

function commitTurn() {
  const cur = G.current;
  if (!cur || cur.committed) return;
  const r = computeTurn(cur);
  const p = me();
  const o = op();
  p.totals.sips += r.me;
  o.totals.sips += r.op;
  p.totals.defis += r.successes;
  p.totals.turns += 1;
  p.totals.morts += (cur.base.mort || 0) + (cur.base['mort-gang'] || 0);
  p.totals.etoiles += cur.base.etoile || 0;
  G.history.push({ turn: G.turn, player: G.active, points: r.points, successes: r.successes, total: r.total, me: r.me, op: r.op });
  cur.committed = true;
}

/* ---------------- Son, vibration, écran allumé ---------------- */

let actx = null;
function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) { actx = null; }
}
function tone(freq, start, dur, vol = 0.22, freqEnd = null, type = 'square') {
  if (!actx) return;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (freqEnd) o.frequency.linearRampToValueAtTime(freqEnd, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(actx.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}
function vibrate(pattern) {
  if (S.game.vibrate && navigator.vibrate) {
    try { navigator.vibrate(pattern); } catch (e) { /* rien */ }
  }
}
function alarmShort() {
  if (S.game.sound) {
    unlockAudio();
    if (actx) { const t = actx.currentTime; [0, 0.22, 0.44].forEach((d) => tone(988, t + d, 0.16)); }
  }
  vibrate([200, 100, 200]);
}
// Fin du tour : petit « stinger » synthwave, plus long que le son de fin de défi.
// Deux accords plaqués puis un accord tenu qui s'éteint, posés sur un coup de grosse caisse.
function kick(start) {
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, start);
  o.frequency.exponentialRampToValueAtTime(42, start + 0.28);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(0.55, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
  o.connect(g).connect(actx.destination);
  o.start(start);
  o.stop(start + 0.35);
}
function chord(notes, start, dur, vol, cutoffFrom, cutoffTo) {
  const f = actx.createBiquadFilter();
  const g = actx.createGain();
  f.type = 'lowpass';
  f.Q.value = 4;
  f.frequency.setValueAtTime(cutoffFrom, start);
  f.frequency.exponentialRampToValueAtTime(cutoffTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  f.connect(g).connect(actx.destination);
  for (const n of notes) {
    for (const detune of [-8, 8]) {
      const o = actx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = n;
      o.detune.value = detune;
      o.connect(f);
      o.start(start);
      o.stop(start + dur + 0.05);
    }
  }
}
function alarmLong() {
  if (S.game.sound) {
    unlockAudio();
    if (actx) {
      const t = actx.currentTime + 0.03;
      const am = [220, 261.63, 329.63];   // la mineur
      const f = [174.61, 220, 261.63];    // fa majeur
      const e = [164.81, 207.65, 246.94]; // mi majeur
      kick(t); chord(am, t, 0.28, 0.09, 2400, 700);
      kick(t + 0.36); chord(f, t + 0.36, 0.28, 0.09, 2400, 700);
      kick(t + 0.72); chord(e, t + 0.72, 1.7, 0.1, 3000, 260);
      tone(82.41, t + 0.72, 1.6, 0.22, null, 'triangle');
    }
  }
  vibrate([500, 200, 500, 200, 900]);
}
function tick() { vibrate(15); }

let wakeLock = null;
async function wakeLockOn() {
  if (!S.game.wakeLock || !('wakeLock' in navigator)) return;
  try { if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { wakeLock = null; }
}
function wakeLockOff() {
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && G && G.current && G.current.timer.running) wakeLockOn();
});

function announce(msg) {
  const a = $('#announcer');
  a.textContent = '';
  setTimeout(() => { a.textContent = msg; }, 30);
}

/* ---------------- Fenêtre modale ---------------- */

function modal({ title, html = '', actions }) {
  return new Promise((resolve) => {
    const root = $('#modal-root');
    const prevFocus = document.activeElement;
    root.innerHTML = `
      <div class="modal-back" role="dialog" aria-modal="true" aria-labelledby="m-title">
        <div class="modal">
          <h3 id="m-title">${esc(title)}</h3>
          ${html}
          <div class="actions">${actions.map((a, i) => `<button type="button" class="btn ${a.cls || ''}" data-m="${i}">${esc(a.label)}</button>`).join('')}</div>
        </div>
      </div>`;
    const back = root.firstElementChild;
    const close = (v) => {
      root.innerHTML = '';
      document.removeEventListener('keydown', onKey);
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      resolve(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]');
      if (b) {
        const a = actions[+b.dataset.m];
        const v = typeof a.value === 'function' ? a.value(back) : a.value;
        if (v !== undefined) close(v);
      } else if (e.target === back) close(null);
    });
    const first = back.querySelector('textarea, input, .btn.primary, .btn');
    if (first) first.focus();
  });
}
const confirmBox = (title, text, okLabel = 'Confirmer', cls = 'primary') =>
  modal({ title, html: `<p>${text}</p>`, actions: [{ label: okLabel, value: true, cls }, { label: 'Annuler', value: false, cls: 'ghost' }] });

/* ---------------- Rendu ---------------- */

const app = $('#app');

function mainView() { return G ? 'game' : 'home'; }

function render() {
  $('#btn-back').hidden = view === 'home' || view === 'game';
  if (view === 'home') app.innerHTML = renderHome();
  else if (view === 'game') app.innerHTML = renderGame();
  else if (view === 'defis') app.innerHTML = renderDefis();
  else if (view === 'rules') app.innerHTML = renderRules();
  else if (view === 'settings') app.innerHTML = renderSettings();
  updateTimers();
}

function go(v) {
  view = v;
  render();
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}

/* ---- Accueil ---- */
function renderHome() {
  let names = ['', ''];
  try { names = JSON.parse(localStorage.getItem(LS_NAMES)) || names; } catch (e) { /* rien */ }
  return `
    <section class="hero">
      <div class="sun" aria-hidden="true"></div>
      <h2>Le jeu à boire à deux sur GTA 6</h2>
      <p class="muted small">Défis tirés au sort · chronos · compteur de gorgées</p>
    </section>
    <form class="card" id="new-game-form">
      <h3>Nouvelle partie</h3>
      <label class="field"><span>Joueur 1</span><input type="text" id="name1" maxlength="20" autocomplete="off" value="${esc(names[0])}" placeholder="Joueur 1"></label>
      <label class="field"><span>Joueur 2</span><input type="text" id="name2" maxlength="20" autocomplete="off" value="${esc(names[1])}" placeholder="Joueur 2"></label>
      <label class="check"><input type="checkbox" id="random-start" checked> Tirer au sort qui commence</label>
      <button type="submit" class="btn primary block big">Commencer la partie</button>
    </form>
    <div class="card note small"><strong>Avant de jouer :</strong> faites une sauvegarde manuelle dans GTA 6. Vous la rechargerez à la fin, pour ne pas toucher à la partie principale.</div>
    <div class="menu-list">
      <button class="btn block" data-act="go" data-view="rules">Les règles</button>
      <button class="btn block" data-act="go" data-view="defis">Les ${S.defis.filter((d) => d.enabled !== false).length} défis</button>
      <button class="btn block" data-act="go" data-view="settings">Réglages</button>
    </div>
    <p class="small muted center" style="margin-top:22px">Réservé aux adultes · L'abus d'alcool est dangereux pour la santé, à consommer avec modération.</p>
    <p class="small muted center">Projet de fan non officiel, sans lien avec Rockstar Games ni Take-Two Interactive.</p>`;
}

/* ---- Partie ---- */
function renderGame() {
  if (!G) return renderHome();
  if (G.phase === 'prep') return renderPrep();
  if (G.phase === 'play') return renderPlay();
  if (G.phase === 'summary') return renderSummary();
  if (G.phase === 'end') return renderEnd();
  return '';
}

function totalsLine() {
  return `<p class="small muted center">Gorgées depuis le début : ${G.players.map((p) => `${esc(p.name)} <b>${p.totals.sips}</b>`).join(' · ')}</p>`;
}

function renderPrep() {
  const n = Math.max(2, +S.game.defisPerTurn || 6);
  return `
    <h2>Tour ${G.turn}</h2>
    <div class="card">
      <p class="turn-title">À toi de jouer, <span class="name">${esc(me().name)}</span> !</p>
      <p class="muted">${esc(op().name)} arbitre : il valide les défis, gère les chronos et désigne les cibles.</p>
    </div>
    ${G.turn === 1 ? '<div class="card note small"><strong>Sauvegarde :</strong> faites une sauvegarde manuelle dans le jeu avant ce premier tour.</div>' : ''}
    <button class="btn primary block big" data-act="draw">Tirer les ${n} défis</button>
    ${G.history.length ? totalsLine() : ''}
    ${G.history.length ? '<button class="btn ghost block" data-act="finish-game">Finir la partie</button>' : ''}`;
}

function renderPlay() {
  const cur = G.current;
  const r = computeTurn(cur);
  const t = cur.timer;
  const paused = t.started && !t.running && !cur.timeUp;
  const pre = !t.started && !cur.timeUp;
  const locked = paused || pre;
  let timerBtn;
  if (cur.timeUp) timerBtn = '<span class="chip orange">Temps écoulé</span>';
  else if (!t.started) timerBtn = `<button class="btn primary" data-act="g-start">Lancer le chrono</button>`;
  else if (t.running) timerBtn = `<button class="btn sm" data-act="g-pause">Pause</button>`;
  else timerBtn = `<button class="btn cyan" data-act="g-start">Reprendre</button>`;
  // Barre « qui boit le plus » : part du joueur (rose) contre part de l'arbitre (cyan).
  const total = r.me + r.op;
  const meShare = total ? Math.round((r.me / total) * 100) : 50;

  return `
    <div class="hud">
      <div class="hud-top">
        <div class="big-timer ${paused ? 'paused' : ''}" data-gtimer role="timer" aria-label="Temps restant du tour">${fmt(gRemaining())}</div>
        <div class="grow" style="flex:1;text-align:right">${timerBtn}</div>
      </div>
      <div class="tug ${total ? '' : 'empty'}" aria-hidden="true"><span class="tug-me" style="width:${meShare}%"></span><span class="tug-op" style="width:${100 - meShare}%"></span></div>
      <div class="score-line"><span>${esc(me().name)} boit <span class="who-me">${r.me}</span></span><span>${esc(op().name)} boit <span class="who-op">${r.op}</span></span></div>
    </div>
    <p class="turn-title">Tour ${G.turn} · <span class="name">${esc(me().name)}</span> joue, ${esc(op().name)} arbitre</p>
    ${cur.timeUp ? '<div class="banner" role="alert">Temps écoulé ! Validez les défis réussis juste avant la sonnerie, puis passez au bilan.</div>' : ''}
    ${paused ? '<div class="pause-banner" role="status"><span class="pause-icon" aria-hidden="true">❚❚</span> En pause. Reprenez le chrono pour continuer, ou terminez le tour.</div>' : ''}
    ${pre ? '<div class="pause-banner" role="status"><span class="pause-icon" aria-hidden="true">▶</span> Lisez vos défis, puis lancez le chrono pour commencer.</div>' : ''}
    <div class="${locked ? 'locked' : ''}" ${locked ? 'inert' : ''}>
      <section aria-label="Défis du tour">${cur.defis.map((inst, i) => renderDefiCard(inst, i)).join('')}</section>

      <h3>Ivresse</h3>
      <div class="segmented" role="group" aria-label="Niveau d'ivresse du personnage">
        ${DRUNK_LABELS.map((l, lvl) => `<button type="button" data-act="drunk" data-lvl="${lvl}" aria-pressed="${cur.drunk === lvl}">${l}${lvl ? ` (+${lvl === 1 ? S.game.drunkBonus1 : S.game.drunkBonus2})` : ''}</button>`).join('')}
      </div>
      <p class="small muted">Pompette vers 3 verres dans le jeu, bourré vers 6. Le bonus s'ajoute à chaque défi validé tant que le personnage est ivre.</p>

      <h3>Gorgées de base · ${esc(me().name)}</h3>
      <div class="steppers">
        ${S.sips.map((s) => stepper(`sip:${s.id}`, s.label, `+${s.value}`, cur.base[s.id] || 0)).join('')}
      </div>
      <h3>Bonus</h3>
      <div class="steppers">
        ${stepper('event', 'Événement aléatoire terminé', `+${S.game.eventSips} pour ${esc(op().name)}`, cur.events)}
      </div>
    </div>

    <button class="btn primary block big" style="margin-top:22px" data-act="end-turn">Terminer le tour</button>`;
}

function stepper(key, label, val, count, disabled = false) {
  const dis = disabled ? 'disabled' : '';
  return `
    <div class="stepper">
      <button type="button" data-act="step" data-key="${esc(key)}" data-d="-1" aria-label="Retirer : ${esc(label)}" ${dis}>−</button>
      <span class="lbl">${esc(label)} <span class="val">${esc(val)}</span></span>
      <span class="count" aria-live="polite">${count}</span>
      <button type="button" class="plus" data-act="step" data-key="${esc(key)}" data-d="1" aria-label="Ajouter : ${esc(label)}" ${dis}>+</button>
    </div>`;
}

function drawChip(d) {
  const rarity = d.rarity || (d.rare ? 'rare' : 'normal');
  const tag = rarity === 'rare' ? ' (rare)' : rarity === 'peu' ? ' (peu commune)' : '';
  return `<span class="chip rar-${rarity}">${esc(d.label)} : ${esc(d.value)}${tag}</span>`;
}

function pointsDetail(inst) {
  const b = inst.breakdown;
  if (!b || inst.points <= 1) return '';
  const parts = ['Défi +1'];
  if (b.cons) parts.push(`Contrainte +${b.cons}`);
  if (b.drunk) parts.push(`${DRUNK_LABELS[b.level] || 'Ivresse'} +${b.drunk}`);
  return `<p class="pts-detail">${parts.join(' · ')}</p>`;
}

function renderDefiCard(inst, i) {
  const def = defById(inst.id);
  if (!def) return '';
  const cur = G.current;
  const done = inst.status === 'done';
  const k = timerKind(def);
  const freeLeft = Math.max(0, (+S.game.freeRerolls || 0) - cur.rerolls);
  const rerollLabel = freeLeft > 0 ? `Relancer (gratuit)` : `Relancer (+${S.game.paidRerollSips})`;
  const consAvail = (def.cons || []).length > 0;

  let timerBox = '';
  if (k) {
    const dt = inst.timer;
    let lbl = k === 'limit' ? 'Temps limite' : k === 'hold' ? 'Durée à tenir' : 'Chrono libre : arrêtez-le à l\'arrivée';
    let btns;
    if (!dt) btns = `<button class="btn cyan sm" data-act="d-start" data-i="${i}">Lancer</button>`;
    else if (dt.running) btns = `<button class="btn sm" data-act="d-stop" data-i="${i}">${dt.kind === 'watch' ? 'Arrêter' : 'Pause'}</button>`;
    else if (dt.finished) btns = `<button class="btn sm" data-act="d-reset" data-i="${i}">Remettre à zéro</button>`;
    else btns = `<button class="btn cyan sm" data-act="d-resume" data-i="${i}">Reprendre</button><button class="btn ghost sm" data-act="d-reset" data-i="${i}">Zéro</button>`;
    if (dt && dt.finished) lbl = k === 'hold' ? 'Tenu jusqu\'au bout !' : 'Temps écoulé';
    else if (dt && !dt.running && dt.kind === 'watch') lbl = 'Temps réalisé';
    else if (dt && !dt.running) lbl = 'En pause';
    else if (dt && dt.capped) lbl += ' (limité par le chrono du tour)';
    const initial = dt ? (dt.kind === 'watch' ? fmtUp(dRemaining(dt)) : fmt(dRemaining(dt))) : (k === 'watch' ? '0:00' : fmt((k === 'limit' ? effLimit(inst, def) : def.hold) * 1000));
    timerBox = `<div class="timer-box"><span class="t" data-dtimer="${i}">${initial}</span><span class="lbl">${esc(lbl)}</span>${done ? '' : `<span class="tbtns">${btns}</span>`}</div>`;
  }

  let consBox = '';
  if (inst.constraint) {
    const c = CONSTRAINTS[inst.constraint.key];
    consBox = `<div class="cons-box" data-cons-box="${i}"><b>Contrainte : ${esc(c ? c.label : inst.constraint.key)}</b> — ${esc(inst.constraint.detail)} <span class="muted">(+${S.game.constraintBonus} point)</span></div>`;
  }

  let penalty = '';
  if (def.penalty) {
    penalty = `<div class="steppers" style="margin-top:8px">${stepper(`pen:${i}`, def.penalty.label, `+${def.penalty.sips} chacun`, inst.penaltyCount)}</div>`;
  }

  const chips = [
    ...inst.draws.map(drawChip),
    def.distance && /\{distance\}/.test(def.text || '') ? `<span class="chip">Distance : ${esc(def.distance)}</span>` : '',
  ].join('');

  // Pas de relance tant que le chrono du défi n'a pas été remis à zéro.
  const rerollBlocked = !!inst.timer || cur.timeUp;
  const actions = done
    ? `<button class="btn ghost sm" data-act="undo" data-i="${i}">Annuler la validation</button>`
    : `<button class="btn primary" data-act="success" data-i="${i}">Réussi ✓</button>
       ${!inst.constraint && consAvail && !inst.timer && !cur.timeUp ? `<button class="btn sm" data-act="cons" data-i="${i}">Contrainte (+${S.game.constraintBonus})</button>` : ''}
       <button class="btn ghost sm" data-act="reroll" data-i="${i}" ${rerollBlocked ? 'disabled' : ''}>${rerollLabel}</button>
       ${inst.timer && !cur.timeUp ? '<p class="small muted" style="width:100%;margin:0">Relance bloquée tant que le chrono du défi n\'est pas remis à zéro.</p>' : ''}`;

  return `
    <article class="defi ${done ? 'done' : ''}" data-card="${i}">
      <div class="head">
        <span class="num">${i + 1}</span>
        <span class="title" data-title="${i}">${esc(def.name)}</span>
        ${done ? `<span class="pts">+${inst.points} pt${inst.points > 1 ? 's' : ''}</span>` : ''}
      </div>
      ${done ? pointsDetail(inst) : ''}
      ${chips ? `<div>${chips}</div>` : ''}
      <p class="text">${esc(defiText(def))}</p>
      ${consBox}
      ${timerBox}
      ${penalty}
      <div class="actions">${actions}</div>
    </article>`;
}

function sumRow(label, value, cls = '') {
  return `<tr class="${cls}"><td>${label}</td><td>${value}</td></tr>`;
}

function renderSummary() {
  const cur = G.current;
  const r = computeTurn(cur);
  const meName = esc(me().name);
  const opName = esc(op().name);
  const rowsMe = [
    sumRow(`Défis réussis : ${r.successes}/${r.total}, soit ${plural(r.points, 'point')} sur ${r.debt}`, r.rest ? `+${r.rest}` : '0'),
    ...r.baseLines.map((l) => sumRow(`${esc(l.label)} × ${l.count}`, `+${l.total}`)),
    ...r.penLines.map((l) => sumRow(`${esc(l.label)} × ${l.count}`, `+${l.total}`)),
    r.paid ? sumRow(`Relances payantes × ${cur.paidRerolls}`, `+${r.paid}`) : '',
    sumRow(`Total pour ${meName}`, gorgees(r.me), 'total'),
  ].join('');
  const rowsOp = [
    sumRow(`Points au-delà de ${r.debt}`, r.over ? `+${r.over}` : '0'),
    cur.events ? sumRow(`Événements aléatoires × ${cur.events}`, `+${r.events}`) : '',
    sumRow(`Total pour ${opName}`, gorgees(r.op), 'total'),
  ].join('');
  return `
    <h2>Bilan du tour ${G.turn}</h2>
    <div class="duo">
      <div class="card drink-big"><div class="n me">${r.me}</div><div>${meName} boit</div></div>
      <div class="card drink-big"><div class="n op">${r.op}</div><div>${opName} boit</div></div>
    </div>
    <div class="card"><h3>${meName}</h3><table class="sum">${rowsMe}</table></div>
    <div class="card"><h3>${opName}</h3><table class="sum">${rowsOp}</table></div>
    ${cur.drunk > 0 ? '<div class="card note"><strong>Personnage ivre :</strong> rechargez la sauvegarde avant le tour suivant.</div>' : ''}
    <div class="stack">
      <button class="btn primary block big" data-act="next-turn">Tour suivant : ${opName} joue</button>
      <button class="btn block" data-act="back-to-play">Revenir au tour (corriger)</button>
      <button class="btn ghost block" data-act="finish-game">Finir la partie</button>
    </div>`;
}

function renderEnd() {
  const [a, b] = G.players;
  const winner = a.totals.sips === b.totals.sips ? null : (a.totals.sips > b.totals.sips ? a : b);
  const playerCard = (p) => `
    <div class="card">
      <h3>${esc(p.name)}</h3>
      <div class="drink-big"><div class="n ${p === a ? 'me' : 'op'}">${p.totals.sips}</div><div>gorgées bues</div></div>
      <table class="sum">
        ${sumRow('Tours joués', p.totals.turns)}
        ${sumRow('Défis réussis', p.totals.defis)}
        ${sumRow('Étoiles blanches', p.totals.etoiles)}
        ${sumRow('Morts', p.totals.morts)}
      </table>
    </div>`;
  const hist = G.history.map((h) => `<tr><td>Tour ${h.turn} · ${esc(G.players[h.player].name)} (${h.successes}/${h.total})</td><td>${h.me} / ${h.op}</td></tr>`).join('');
  return `
    <h2>Bilan de la soirée</h2>
    <p class="center">${winner ? `C'est <b>${esc(winner.name)}</b> qui a le plus bu ce soir.` : 'Égalité parfaite !'}</p>
    <div class="duo">${playerCard(a)}${playerCard(b)}</div>
    ${hist ? `<div class="card"><h3>Tour par tour</h3><p class="small muted">Gorgées du joueur actif / de l'arbitre</p><table class="sum">${hist}</table></div>` : ''}
    <div class="card note"><strong>Fin de partie :</strong> rechargez la sauvegarde faite avant de jouer.</div>
    <div class="stack">
      <button class="btn primary block big" data-act="rematch">Revanche (mêmes joueurs)</button>
      <button class="btn ghost block" data-act="close-game">Retour à l'accueil</button>
    </div>`;
}

/* ---- Liste des défis ---- */
function renderDefis() {
  const groups = CATEGORIES.map((cat, ci) => {
    const list = S.defis.filter((d) => d.cat === ci);
    if (!list.length) return '';
    return `<h3>${esc(cat)} (${list.length})</h3>` + list.map((d) => {
      const k = timerKind(d);
      const chips = [
        ...(d.draws || []).map((w) => `<span class="chip">${esc(DICE[w] ? DICE[w].label : (S.wheels[w] ? S.wheels[w].label : w))}</span>`),
        d.distance && /\{distance\}/.test(d.text || '') ? `<span class="chip">Distance : ${esc(d.distance)}</span>` : '',
        k === 'limit' ? `<span class="chip orange">Temps limite : ${fmtS(d.time)}</span>` : '',
        k === 'hold' ? `<span class="chip orange">À tenir : ${fmtS(d.hold)}</span>` : '',
        k === 'watch' ? '<span class="chip orange">Chrono libre</span>' : '',
        d.enabled === false ? '<span class="chip muted">désactivé</span>' : '',
      ].join('');
      const cons = (d.cons || []).map((c) => CONSTRAINTS[c] ? CONSTRAINTS[c].label : c).join(', ') || 'aucune';
      return `<div class="card" style="${d.enabled === false ? 'opacity:.5' : ''}">
        <b>${esc(d.name)}</b><div>${chips}</div>
        <p>${esc(defiText(d))}</p>
        <p class="small muted">Contraintes possibles : ${esc(cons)}</p>
      </div>`;
    }).join('');
  }).join('');
  return `<h2>Les défis</h2><p class="small muted">Activation, distances et temps réglables dans les réglages.</p>${groups}`;
}

/* ---- Règles ---- */
function renderRules() {
  const n = Math.max(2, +S.game.defisPerTurn || 6);
  const debt = Math.floor(n / 2);
  const rows = [];
  for (let p = 0; p <= n; p++) {
    const res = p < debt ? `Le joueur boit ${debt - p}` : p === debt ? 'Personne ne boit' : `L'arbitre boit ${p - debt}`;
    rows.push(sumRow(`${plural(p, 'point')}`, res));
  }
  return `
    <h2>Les règles</h2>
    <div class="card">
      <p>Chacun son tour, le joueur actif a <b>${S.game.turnMinutes} minutes</b> pour réussir un maximum de ses <b>${n} défis</b>, tirés au sort. L'autre arbitre : il valide, gère les chronos et désigne les cibles.</p>
      <p>Les défis se font dans l'ordre qu'on veut. Un défi raté peut être retenté tant que le chrono tourne.</p>
    </div>
    <h3>Le compteur</h3>
    <div class="card">
      <p>Le joueur part avec ${gorgees(debt)} à boire. Chaque défi réussi rapporte 1 point, plus ${S.game.constraintBonus} avec une contrainte, plus le bonus d'ivresse.</p>
      <table class="sum">${rows.join('')}</table>
      <p class="small muted">Au-delà de ${n} points, l'arbitre boit 1 gorgée de plus par point.</p>
    </div>
    <h3>Gorgées de base</h3>
    <div class="card"><table class="sum">${S.sips.map((s) => sumRow(esc(s.label), `+${s.value}`)).join('')}</table>
      <p class="small muted">Seules les étoiles blanches comptent, y compris quand une rouge redevient blanche. À boire à la fin du tour, ou sur le moment si on préfère. Pas de plafond.</p></div>
    <h3>Contraintes</h3>
    <div class="card">
      <p>Avant un défi, le joueur peut tirer une contrainte parmi celles compatibles. Réussi avec, le défi rapporte +${S.game.constraintBonus} point.</p>
      <ul class="def-list">${Object.values(CONSTRAINTS).map((c) => `<li><b>${esc(c.label)}</b> : ${esc(c.desc)}</li>`).join('')}</ul>
    </div>
    <h3>Le reste</h3>
    <div class="card">
      <p><b>Relances :</b> ${S.game.freeRerolls} gratuite par tour, puis +${S.game.paidRerollSips} gorgée par relance si l'autre est d'accord.</p>
      <p><b>Ivresse :</b> pompette vers 3 verres dans le jeu, +${S.game.drunkBonus1} par défi réussi ; bourré vers 6 verres, +${S.game.drunkBonus2}. Changer pour l'autre personnage, sobre, annule le bonus. Personnage encore ivre en fin de tour : on recharge la sauvegarde.</p>
      <p><b>Événement aléatoire :</b> si on tombe dessus par hasard et qu'on va au bout, l'arbitre boit ${S.game.eventSips}.</p>
      <p><b>Pénalités :</b> Circulation normale, +2 à chaque échec. Feux rouges, +1 par feu grillé.</p>
      <p><b>Sauvegarde :</b> sauvegarde manuelle avant de jouer, rechargée à la fin.</p>
    </div>`;
}

/* ---- Réglages ---- */
function fmtPct(p) {
  return `${p < 10 ? p.toFixed(1).replace('.', ',') : Math.round(p)} %`;
}

function wheelUsers(key) {
  return S.defis.filter((d) => (d.draws || []).includes(key)).map((d) => d.name);
}

function wheelEditor(key) {
  const w = S.wheels[key];
  const pct = wheelChances(w.items);
  const users = wheelUsers(key);
  const rows = w.items.map((it, i) => {
    const r = RARITY[it.rarity] || RARITY.normal;
    return `
    <div class="wheel-row">
      <input type="text" class="rar-text-${it.rarity}" data-wi="${key}" data-idx="${i}" value="${esc(it.value)}" aria-label="Case ${i + 1} de la roue ${esc(w.label)}">
      <button type="button" class="rar-pill rar-${it.rarity}" data-act="wheel-rarity" data-key="${key}" data-idx="${i}" aria-label="Rareté de ${esc(it.value)} : ${r.label}. Appuyer pour changer.">${r.label}</button>
      <span class="pct">${fmtPct(pct[i])}</span>
      <button type="button" class="del" data-act="wheel-del" data-key="${key}" data-idx="${i}" aria-label="Supprimer ${esc(it.value)}" ${w.items.length <= 1 ? 'disabled' : ''}>✕</button>
    </div>`;
  }).join('');
  return `
    ${users.length ? `<p class="small muted">Utilisée par : ${esc(users.join(', '))}.${w.hint ? ` ${esc(w.hint)}` : ''}</p>` : ''}
    ${rows}
    <button type="button" class="btn sm" data-act="wheel-add" data-key="${key}" style="margin-top:8px">+ Ajouter une case</button>`;
}

function refreshWheel(key, focusIdx = null) {
  const box = $(`[data-wheel-box="${key}"]`);
  if (box) box.innerHTML = wheelEditor(key);
  const count = $(`[data-wheel-count="${key}"]`);
  if (count) count.textContent = S.wheels[key].items.length;
  if (focusIdx !== null) {
    const inp = $(`[data-wi="${key}"][data-idx="${focusIdx}"]`);
    if (inp) { inp.focus(); inp.select(); }
  }
}

function numField(label, path, value, min = 0, step = 1) {
  return `<label class="field"><span>${esc(label)}</span><input type="number" inputmode="decimal" min="${min}" step="${step}" data-set="${path}" value="${esc(value)}"></label>`;
}

function renderSettings() {
  const g = S.game;
  const wheels = Object.entries(S.wheels).map(([k, w]) => `
    <details class="set"><summary>${esc(w.label)} <span class="chip muted" data-wheel-count="${k}">${w.items.length}</span></summary>
      <div class="inner" data-wheel-box="${k}">${wheelEditor(k)}</div>
    </details>`).join('');

  const defis = CATEGORIES.map((cat, ci) => {
    const list = S.defis.filter((d) => d.cat === ci);
    return `<h3>${esc(cat)}</h3>` + list.map((d) => {
      const fields = [
        d.distance !== undefined && /\{distance\}/.test(d.text || '') ? `<label class="field"><span>Distance</span><input type="text" data-defi="${d.id}" data-field="distance" value="${esc(d.distance)}"></label>` : '',
        d.time ? `<label class="field"><span>Temps limite (s)</span><input type="number" min="1" inputmode="numeric" data-defi="${d.id}" data-field="time" value="${esc(d.time)}"></label>` : '',
        d.hold ? `<label class="field"><span>Durée à tenir (s)</span><input type="number" min="1" inputmode="numeric" data-defi="${d.id}" data-field="hold" value="${esc(d.hold)}"></label>` : '',
      ].join('');
      return `
      <details class="set"><summary>${d.enabled === false ? '<span class="chip muted">off</span>' : ''}${esc(d.name)}</summary>
        <div class="inner">
          <p class="small muted">${esc(defiText(d))}</p>
          <label class="check"><input type="checkbox" data-defi="${d.id}" data-field="enabled" ${d.enabled === false ? '' : 'checked'}> Défi actif (peut être tiré)</label>
          ${fields ? `<div class="grid2">${fields}</div>` : ''}
        </div>
      </details>`;
    }).join('');
  }).join('');

  return `
    <h2>Réglages</h2>

    <details class="set" open><summary>Partie</summary><div class="inner">
      <div class="grid2">
        ${numField('Durée du tour (min)', 'turnMinutes', g.turnMinutes, 1)}
        <label class="field"><span>Défis par tour</span><select data-set="defisPerTurn">${[4, 6, 8].map((v) => `<option value="${v}" ${+g.defisPerTurn === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        ${numField('Relances gratuites', 'freeRerolls', g.freeRerolls)}
        ${numField('Relance payante (gorgées)', 'paidRerollSips', g.paidRerollSips)}
        ${numField('Bonus contrainte', 'constraintBonus', g.constraintBonus)}
        ${numField('Événement aléatoire (gorgées)', 'eventSips', g.eventSips)}
        ${numField('Bonus pompette', 'drunkBonus1', g.drunkBonus1)}
        ${numField('Bonus bourré', 'drunkBonus2', g.drunkBonus2)}
      </div>
      <label class="check"><input type="checkbox" data-set="sound" ${g.sound ? 'checked' : ''}> Son à la fin des chronos</label>
      <label class="check"><input type="checkbox" data-set="vibrate" ${g.vibrate ? 'checked' : ''}> Vibreur</label>
      <label class="check"><input type="checkbox" data-set="wakeLock" ${g.wakeLock ? 'checked' : ''}> Garder l'écran allumé pendant le chrono</label>
    </div></details>

    <details class="set"><summary>Gorgées de base</summary><div class="inner"><div class="grid2">
      ${S.sips.map((s) => `<label class="field"><span>${esc(s.label)}</span><input type="number" min="0" data-sip="${s.id}" value="${s.value}"></label>`).join('')}
    </div></div></details>

    <h3>Roues</h3>
    <p class="small muted">Touchez la rareté d'une case pour la changer : <b>Commune</b>, <b>Peu commune</b> (2 fois moins probable) ou <b>Rare</b> (3 fois moins probable). Le pourcentage indique la chance de tomber sur chaque case.</p>
    ${wheels}

    <h3>Défis</h3>
    <p class="small muted">Ce sont les règles officielles : seuls l'activation, les distances et les temps se règlent.</p>
    ${defis}

    <h3>Sauvegarde des réglages</h3>
    <div class="stack">
      <button class="btn block" data-act="export">Exporter les réglages (fichier)</button>
      <button class="btn block" data-act="import">Importer des réglages (fichier)</button>
      <input type="file" id="import-file" accept=".json,application/json" hidden>
      <button class="btn danger block" data-act="reset-settings">Revenir aux valeurs des règles officielles</button>
      ${G ? '<button class="btn danger block" data-act="clear-game">Effacer la partie en cours</button>' : ''}
    </div>
    <p class="small muted center" style="margin-top:20px">Leonida Shots ${APP_VERSION}</p>`;
}

/* ---------------- Mise à jour des chronos ---------------- */

function updateTimers() {
  if (!G || !G.current || G.phase !== 'play' || view !== 'game') return;
  const cur = G.current;
  const el = $('[data-gtimer]');
  if (el) {
    const rem = gRemaining();
    el.textContent = fmt(rem);
    el.classList.toggle('warn', rem <= 60000 && rem > 0);
    el.classList.toggle('over', cur.timeUp);
  }
  cur.defis.forEach((inst, i) => {
    const dt = inst.timer;
    const e = $(`[data-dtimer="${i}"]`);
    if (!dt || !e) return;
    e.textContent = dt.kind === 'watch' ? fmtUp(dRemaining(dt)) : fmt(dRemaining(dt));
  });
}

setInterval(() => {
  if (!G || !G.current || G.phase !== 'play') return;
  const cur = G.current;
  let changed = false;
  if (cur.timer.running && gRemaining() <= 0) {
    cur.timer.running = false;
    cur.timer.remaining = 0;
    cur.timer.endAt = null;
    cur.timeUp = true;
    for (const inst of cur.defis) {
      if (inst.timer && inst.timer.running && inst.timer.kind !== 'watch') { inst.timer.running = false; inst.timer.finished = true; }
    }
    wakeLockOff();
    alarmLong();
    announce('Temps écoulé ! Fin du tour.');
    changed = true;
  }
  cur.defis.forEach((inst) => {
    const dt = inst.timer;
    if (dt && dt.running && dt.kind !== 'watch' && Date.now() >= dt.endAt) {
      dt.running = false;
      dt.finished = true;
      dt.remaining = 0;
      if (!changed) alarmShort();
      const def = defById(inst.id);
      announce(`${def ? def.name : 'Défi'} : ${dt.kind === 'hold' ? 'durée tenue' : 'temps écoulé'}.`);
      changed = true;
    }
  });
  if (changed) { saveGame(); if (view === 'game') render(); } else updateTimers();
}, 250);

/* ---------------- Animations de tirage ---------------- */

function shuffleText(el, pool, duration, finalText) {
  if (!el || reducedMotion()) { if (el) el.textContent = finalText; return; }
  el.classList.add('shuffling');
  const iv = setInterval(() => { el.textContent = pool[rand(pool.length)]; }, 70);
  setTimeout(() => { clearInterval(iv); el.textContent = finalText; el.classList.remove('shuffling'); }, duration);
}

function animateDraw(indices) {
  const names = S.defis.filter((d) => d.enabled !== false).map((d) => d.name);
  indices.forEach((i, n) => {
    const card = $(`[data-card="${i}"]`);
    const title = $(`[data-title="${i}"]`);
    if (!card || !title) return;
    if (!reducedMotion()) { card.classList.add('reveal'); card.style.animationDelay = `${n * 90}ms`; }
    shuffleText(title, names, 500 + n * 170, title.textContent);
  });
}

/* ---------------- Actions ---------------- */

const actions = {
  go: (el) => go(el.dataset.view),

  async draw() {
    G.current = newTurn();
    G.phase = 'play';
    saveGame();
    render();
    animateDraw(G.current.defis.map((_, i) => i));
    announce(`${G.current.defis.length} défis tirés.`);
  },

  'g-start'() { unlockAudio(); gStart(); saveGame(); render(); },
  'g-pause'() { gPause(); saveGame(); render(); },

  success(el) {
    const inst = G.current.defis[+el.dataset.i];
    const drunkBonus = G.current.drunk === 2 ? +S.game.drunkBonus2 : G.current.drunk === 1 ? +S.game.drunkBonus1 : 0;
    const consBonus = inst.constraint ? +S.game.constraintBonus : 0;
    inst.points = 1 + consBonus + drunkBonus;
    inst.breakdown = { cons: consBonus, drunk: drunkBonus, level: G.current.drunk };
    inst.status = 'done';
    if (inst.timer && inst.timer.running) {
      if (inst.timer.kind === 'watch') inst.timer.elapsed = Date.now() - inst.timer.startAt;
      else inst.timer.remaining = Math.max(0, inst.timer.endAt - Date.now());
      inst.timer.running = false;
    }
    tick();
    saveGame();
    render();
    const def = defById(inst.id);
    announce(`${def.name} réussi, +${inst.points}.`);
  },

  undo(el) {
    const inst = G.current.defis[+el.dataset.i];
    inst.status = 'todo';
    inst.points = 0;
    inst.breakdown = null;
    saveGame();
    render();
  },

  cons(el) {
    const i = +el.dataset.i;
    const inst = G.current.defis[i];
    const def = defById(inst.id);
    const list = def.cons || [];
    if (!list.length || inst.constraint) return;
    const key = list[rand(list.length)];
    const c = CONSTRAINTS[key];
    const detail = c.variants ? `${c.desc} : ${c.variants[rand(c.variants.length)]}` : c.desc;
    inst.constraint = { key, detail };
    // un chrono de défi pas encore lancé suit la contrainte Temps ÷2
    saveGame();
    render();
    const box = $(`[data-cons-box="${i}"] b`);
    if (box) shuffleText(box, list.map((k) => `Contrainte : ${CONSTRAINTS[k].label}`), 650, `Contrainte : ${c.label}`);
    announce(`Contrainte : ${c.label}.`);
  },

  async reroll(el) {
    const i = +el.dataset.i;
    const cur = G.current;
    const free = cur.rerolls < (+S.game.freeRerolls || 0);
    if (!free) {
      const ok = await confirmBox('Relance payante', `La relance gratuite est déjà utilisée. Celle-ci coûte <b>${gorgees(+S.game.paidRerollSips)}</b> à ${esc(me().name)}, et l'autre joueur doit être d'accord.`, 'Relancer quand même');
      if (!ok) return;
      cur.paidRerolls += 1;
    }
    const exclude = cur.defis.map((d) => d.id);
    const [def] = pickDefis(1, exclude);
    if (!def) {
      await modal({ title: 'Plus de défi disponible', html: '<p>Tous les défis actifs sont déjà dans la liste.</p>', actions: [{ label: 'OK', value: true, cls: 'primary' }] });
      if (!free) cur.paidRerolls -= 1;
      return;
    }
    cur.rerolls += 1;
    cur.defis[i] = newInstance(def);
    saveGame();
    render();
    animateDraw([i]);
  },

  'd-start'(el) {
    unlockAudio();
    const i = +el.dataset.i;
    const cur = G.current;
    const inst = cur.defis[i];
    const def = defById(inst.id);
    const k = timerKind(def);
    const now = Date.now();
    if (k === 'watch') { inst.timer = { kind: 'watch', startAt: now, running: true, elapsed: 0 }; }
    else {
      const full = (k === 'limit' ? effLimit(inst, def) : def.hold) * 1000;
      let dur = full;
      let capped = false;
      if (cur.timer.started && !cur.timeUp) {
        const g = gRemaining();
        if (g < dur) { dur = g; capped = true; }
      }
      inst.timer = { kind: k, duration: dur, remaining: dur, endAt: now + dur, running: !!cur.timer.running || !cur.timer.started, finished: false, capped };
      if (!inst.timer.running) { inst.timer.pausedByGeneral = true; inst.timer.endAt = null; }
    }
    saveGame();
    render();
  },

  'd-stop'(el) {
    const inst = G.current.defis[+el.dataset.i];
    const dt = inst.timer;
    if (!dt) return;
    if (dt.kind === 'watch') dt.elapsed = Date.now() - dt.startAt;
    else dt.remaining = Math.max(0, dt.endAt - Date.now());
    dt.running = false;
    saveGame();
    render();
  },

  'd-resume'(el) {
    const dt = G.current.defis[+el.dataset.i].timer;
    if (!dt || dt.running || dt.finished) return;
    const now = Date.now();
    if (dt.kind === 'watch') dt.startAt = now - (dt.elapsed || 0);
    else dt.endAt = now + (dt.remaining ?? dt.duration);
    dt.running = true;
    dt.pausedByGeneral = false;
    saveGame();
    render();
  },

  'd-reset'(el) {
    G.current.defis[+el.dataset.i].timer = null;
    saveGame();
    render();
  },

  step(el) {
    const key = el.dataset.key;
    const d = +el.dataset.d;
    const cur = G.current;
    if (key === 'event') cur.events = Math.max(0, cur.events + d);
    else if (key.startsWith('sip:')) {
      const id = key.slice(4);
      cur.base[id] = Math.max(0, (cur.base[id] || 0) + d);
    } else if (key.startsWith('pen:')) {
      const inst = cur.defis[+key.slice(4)];
      inst.penaltyCount = Math.max(0, inst.penaltyCount + d);
    }
    if (d > 0) tick();
    saveGame();
    render();
  },

  drunk(el) {
    G.current.drunk = +el.dataset.lvl;
    saveGame();
    render();
  },

  async 'end-turn'() {
    const cur = G.current;
    const running = cur.timer.running;
    if (running || !cur.timer.started) {
      const ok = await confirmBox('Terminer le tour ?', running ? 'Le chrono tourne encore. Terminer le tour maintenant ?' : 'Le chrono n\'a pas été lancé. Terminer le tour quand même ?', 'Terminer le tour');
      if (!ok) return;
    }
    if (cur.timer.running) gPause();
    wakeLockOff();
    G.phase = 'summary';
    saveGame();
    go('game');
  },

  'back-to-play'() {
    G.phase = 'play';
    saveGame();
    go('game');
  },

  'next-turn'() {
    commitTurn();
    G.active = 1 - G.active;
    G.turn += 1;
    G.phase = 'prep';
    G.current = null;
    saveGame();
    go('game');
  },

  async 'finish-game'() {
    const ok = await confirmBox('Finir la partie ?', 'On passe au bilan de la soirée. Pensez à recharger la sauvegarde dans le jeu.', 'Voir le bilan');
    if (!ok) return;
    if (G.phase === 'summary') commitTurn();
    G.phase = 'end';
    G.current = null;
    wakeLockOff();
    saveGame();
    go('game');
  },

  rematch() {
    const names = G.players.map((p) => p.name);
    newGame(names, true);
    go('game');
  },

  'close-game'() {
    G = null;
    saveGame();
    go('home');
  },

  'wheel-rarity'(el) {
    const it = S.wheels[el.dataset.key].items[+el.dataset.idx];
    const order = Object.keys(RARITY);
    it.rarity = order[(order.indexOf(it.rarity) + 1) % order.length];
    saveSettings();
    refreshWheel(el.dataset.key);
    const btn = $(`[data-act="wheel-rarity"][data-key="${el.dataset.key}"][data-idx="${el.dataset.idx}"]`);
    if (btn) btn.focus();
  },

  'wheel-add'(el) {
    const w = S.wheels[el.dataset.key];
    w.items.push({ value: 'Nouvelle case', rarity: 'normal' });
    saveSettings();
    refreshWheel(el.dataset.key, w.items.length - 1);
  },

  'wheel-del'(el) {
    const w = S.wheels[el.dataset.key];
    if (w.items.length <= 1) return;
    w.items.splice(+el.dataset.idx, 1);
    saveSettings();
    refreshWheel(el.dataset.key);
  },

  async export() {
    const json = JSON.stringify({ app: 'leonida-shots', version: APP_VERSION, settings: S }, null, 2);
    const name = 'leonida-shots-reglages.json';
    const file = new File([json], name, { type: 'application/json' });
    const canShare = navigator.canShare && navigator.canShare({ files: [file] });
    const choice = await modal({
      title: 'Exporter les réglages',
      html: '<p class="small muted">Le fichier permet de remettre vos réglages sur un autre téléphone, ou après une réinstallation.</p>',
      actions: [
        ...(canShare ? [{ label: 'Envoyer le fichier', value: 'share', cls: 'primary' }] : []),
        { label: 'Télécharger le fichier', value: 'download', cls: canShare ? '' : 'primary' },
        { label: 'Annuler', value: null, cls: 'ghost' },
      ],
    });
    if (choice === 'share') {
      try { await navigator.share({ files: [file], title: 'Réglages Leonida Shots' }); } catch (e) { /* partage annulé */ }
    } else if (choice === 'download') {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
  },

  import() {
    const input = $('#import-file');
    input.value = '';
    input.click();
  },

  async 'reset-settings'() {
    const ok = await confirmBox('Revenir aux valeurs officielles ?', 'Tous vos réglages (roues, défis, distances, gorgées) seront remplacés par les valeurs des règles officielles.', 'Réinitialiser', 'danger');
    if (!ok) return;
    S = defaultSettings();
    saveSettings();
    render();
  },

  async 'clear-game'() {
    const ok = await confirmBox('Effacer la partie ?', 'La partie en cours et son bilan seront perdus.', 'Effacer', 'danger');
    if (!ok) return;
    G = null;
    saveGame();
    render();
  },
};

document.addEventListener('click', (e) => {
  if (e.target.closest('#modal-root')) return;
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) fn(el);
});

document.addEventListener('pointerdown', unlockAudio, { passive: true });

document.addEventListener('submit', (e) => {
  if (e.target.id !== 'new-game-form') return;
  e.preventDefault();
  const n1 = $('#name1').value.trim() || 'Joueur 1';
  const n2 = $('#name2').value.trim() || 'Joueur 2';
  const randomStart = $('#random-start').checked;
  const start = async () => {
    if (G) {
      const ok = await confirmBox('Nouvelle partie ?', 'Une partie est déjà en cours. Elle sera remplacée.', 'Nouvelle partie', 'danger');
      if (!ok) return;
    }
    newGame([n1, n2], randomStart);
    go('game');
    if (randomStart) announce(`${me().name} commence.`);
  };
  start();
});

/* ---- Saisie des réglages ---- */
document.addEventListener('change', (e) => {
  const el = e.target;
  if (view !== 'settings') return;
  if (el.dataset.set) {
    const k = el.dataset.set;
    if (el.type === 'checkbox') S.game[k] = el.checked;
    else {
      const v = +el.value;
      if (!Number.isFinite(v) || v < 0 || (k === 'turnMinutes' && v < 1)) { el.value = S.game[k]; return; }
      S.game[k] = v;
    }
  } else if (el.dataset.sip) {
    const s = S.sips.find((x) => x.id === el.dataset.sip);
    const v = +el.value;
    if (!Number.isFinite(v) || v < 0) { el.value = s.value; return; }
    s.value = v;
  } else if (el.dataset.wi) {
    const it = S.wheels[el.dataset.wi].items[+el.dataset.idx];
    const v = el.value.trim();
    if (!v) { el.value = it.value; return; }
    it.value = v;
  } else if (el.dataset.wr) {
    const key = el.dataset.wr;
    S.wheels[key].items[+el.dataset.idx].rarity = RARITY[el.value] ? el.value : 'normal';
    saveSettings();
    refreshWheel(key);
    return;
  } else if (el.dataset.defi) {
    const d = defById(el.dataset.defi);
    const def0 = DEFAULT_DEFIS.find((x) => x.id === d.id) || {};
    const f = el.dataset.field;
    if (f === 'enabled') {
      d.enabled = el.checked;
      const sum = el.closest('details') && el.closest('details').querySelector('summary');
      if (sum) sum.innerHTML = `${d.enabled === false ? '<span class="chip muted">off</span>' : ''}${esc(d.name)}`;
    } else if (f === 'time' || f === 'hold') {
      const v = Math.round(+el.value);
      if (!el.value.trim() || !Number.isFinite(v) || v <= 0) { d[f] = def0[f]; el.value = d[f]; } else d[f] = v;
    } else if (f === 'distance') {
      if (el.value.trim()) d.distance = el.value.trim(); else { d.distance = def0.distance; el.value = d.distance; }
    } else return;
  } else return;
  saveSettings();
});

document.addEventListener('change', async (e) => {
  if (e.target.id !== 'import-file' || !e.target.files.length) return;
  try {
    const text = await e.target.files[0].text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || (parsed.app && parsed.app !== 'leonida-shots')) throw new Error('format');
    S = mergeSettings(parsed.settings || parsed);
    saveSettings();
    render();
    await modal({ title: 'Réglages importés', html: '<p>Les réglages du fichier sont appliqués.</p>', actions: [{ label: 'OK', value: true, cls: 'primary' }] });
  } catch (err) {
    await modal({ title: 'Fichier illisible', html: '<p>Ce fichier ne contient pas de réglages Leonida Shots.</p>', actions: [{ label: 'OK', value: true, cls: 'primary' }] });
  }
});

/* ---- Barre du haut ---- */
$('#btn-back').addEventListener('click', () => go(mainView()));
$('#logo').addEventListener('click', () => go(mainView()));
$('#btn-menu').addEventListener('click', async () => {
  const items = [
    G ? { label: G.phase === 'end' ? 'Bilan de la soirée' : 'Partie en cours', value: 'game', cls: 'primary' } : { label: 'Accueil', value: 'home', cls: 'primary' },
    { label: 'Les règles', value: 'rules' },
    { label: 'Les défis', value: 'defis' },
    { label: 'Réglages', value: 'settings' },
    { label: 'Fermer', value: null, cls: 'ghost' },
  ];
  const v = await modal({ title: 'Menu', actions: items });
  if (v) go(v);
});

// Si un chrono tournait quand l'appli a été fermée, on reprend là où il en est.
if (G && G.current && G.current.timer && G.current.timer.running) wakeLockOn();

render();
