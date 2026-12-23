// The steps played (play.js): plain functions of time, and what the page gives them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const here = new URL('.', import.meta.url), page = readFileSync(new URL('index.html', here), 'utf8'), src = readFileSync(new URL('play.js', here), 'utf8');
const PL = (() => { const self = {}; new Function('self', 'module', src)(self, undefined); return self.CSPlay; })();
const layers = [...(/const LAYER = \{([\s\S]*?)\n\s*const|const LAYER = \{([\s\S]*?)\};/.exec(page).slice(1).find(Boolean)).matchAll(/(\w+): \[(?:'(\w+)'|null), [^,]+, (\d), (\d)\]/g)].map(m => ({ name: m[1], from: +m[3], to: +m[4] }));
const uses = ['farm', 'agripark', 'public', 'housing', 'commercial', 'office', 'footway', 'asphalt', 'verge'];
// every mesh the page may show at a step (index.html, show())
const shown = step => layers.filter(l => step >= l.from && step <= l.to).map(l => l.name)
  .concat(step <= 1 ? uses.map(u => 'Zg_' + u) : step === 2 ? uses.map(u => 'Kg_' + u) : [...uses.map(u => 'Cg_' + u), 'Cg_court_housing'])
  .concat(step === 5 ? [0, 1, 2, 3, 4, 5, 6, 7].flatMap(c => [`Ag_c${c}b`, `Ag_c${c}g`]) : []);
const S = { R: 1500, RC: 420, towerH: 178, high: { office: 104, housing: 76, commercial: 42 }, attr: 4, cent: 8, own: Array(8).fill(500), reach: 400,
  ground: { farm: '#2E6B3A', agripark: '#4F9A48', public: '#8FD66A', housing: '#FFB347', commercial: '#FF2D95', office: '#00C8FF' }, glass: { office: '#00C8FF', housing: '#FFB347', commercial: '#FF2D95' } };

test('the page has the layers these checks read', () => { assert.ok(layers.length > 50, 'layers read: ' + layers.length); for (const k of ['shell', 'deck1', 'officeSlab', 'bridgeHousing', 'walk', 'markCent']) assert.ok(layers.some(l => l.name === k), k); });

test('six steps, in the page’s order, each with its words in both languages', () => {
  assert.equal(PL.STEPS.length, 6); assert.equal(PL.TOTAL, PL.STEPS.reduce((a, s) => a + s.d, 0)); assert.ok(PL.TOTAL <= 60, 'under a minute');
  PL.STEPS.forEach((s, i) => { const m = new RegExp(`data-step="${i}"><button type="button"><span class="n">${i}</span><span class="t" data-zh="([^"]+)"`).exec(page); assert.equal(m[1], s.zh);
    assert.equal(s.say[0][0], 0); s.say.forEach((q, k) => { assert.ok(q[1] && q[2]); assert.ok(q[0] < s.d); if (k) assert.ok(q[0] > s.say[k - 1][0]); }); });
});

test('at the end of a step everything is as the page draws that step', () => {
  for (let step = 0; step < 6; step++) for (const name of shown(step)) { const s = PL.look(step, PL.STEPS[step].d, name, S); if (!s) continue;
    assert.ok(s.t === undefined || s.t >= PL.END, `step ${step} ${name}: all of it is there`); assert.ok(s.dim === undefined || Math.abs(s.dim - 1) < 1e-9, `step ${step} ${name}: its own brightness`); assert.ok(s.x === undefined || s.x >= 1, `step ${step} ${name}: its own colour`); }
});

test('what a step makes is not there when it begins', () => {
  const none = (step, names) => names.forEach(n => { const s = PL.look(step, 0, n, S); assert.ok(s && s.t <= 0, `step ${step} ${n}`); });
  none(0, ['asphalt', 'deck1', 'deck3', 'shell', 'tray']); none(1, ['markAttr', 'markCent', 'Zg_public', 'Zg_housing', 'Zg_office', 'Zg_farm']); none(2, ['Kg_agripark']);
  none(3, ['officeSlab', 'housingGlass', 'commercialRoof', 'ridge', 'treeCrown', 'parkLake']); none(4, ['bridgeOffice', 'bridgeHousing', 'walk', 'terrace2']); none(5, ['Ag_c0b', 'Ag_c7g']);
});

test('nothing goes back: what is shown only grows', () => {
  for (let step = 0; step < 6; step++) for (const name of shown(step)) { let t = -1; for (let u = 0; u <= PL.STEPS[step].d; u += 0.05) { const s = PL.look(step, u, name, S); if (!s || s.t === undefined) continue; assert.ok(s.t >= t - 1e-9, `step ${step} ${name} at ${u}`); t = s.t; } }
});

test('step 1 takes the land in the engine’s order: parks, housing, commerce, offices, farmland last', () => {
  const at = u => { for (let t = 0; t <= 9; t += 0.02) if (PL.look(1, t, 'Zg_' + u, S).t > 0) return t; }, o = ['public', 'housing', 'commercial', 'office', 'farm'].map(at);
  for (let i = 1; i < o.length; i++) assert.ok(o[i] > o[i - 1], o.join(' ')); const eng = readFileSync(new URL('engine/cluster.js', here), 'utf8'); assert.ok(/'public', 'housing', 'commercial', 'office'/.test(eng), 'the engine’s order');
});

test('the camera is on the whole site in steps 0–2, comes close in 3 and 4, and is back at the end', () => {
  for (const s of [0, 1, 2]) assert.deepEqual(PL.path(s, 3), { p3: 0, p4: 0, turn: 0 }); assert.equal(PL.path(3, 6).p3, 1); assert.equal(PL.path(4, 2).p4, 1); const e = PL.path(5, PL.STEPS[5].d); assert.equal(e.p3, 0); assert.equal(e.turn, 0);
  for (let s = 3; s < 5; s++) { const a = PL.path(s, PL.STEPS[s].d), b = PL.path(s + 1, 0); for (const k of ['p3', 'p4', 'turn']) assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `no jump from step ${s} to ${s + 1}: ${k}`); }
});

test('the play changes no result: it never runs the engine, and the page stops it before anything is computed', () => {
  assert.ok(!/\bCS\.(zone|parks|massing|account|base)|CSBuild|CSSite/.test(src)); assert.match(page, /async function run\(from\) \{ if \(PLAY\) \{ PLAY\.stop\(true\)/); assert.match(page, /<script src="play\.js\?v=\d+"><\/script>/);
});
