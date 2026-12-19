// Cluster Studio · step 3: the library of buildings and the annealing (engine/cluster.js, 15 Dec 2026), on the built-in site
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const INC = fileURLToPath(new URL('../', import.meta.url)), read = f => readFileSync(INC + f, 'utf8');
const load = (f, name) => { const self = {}; new Function('self', 'module', read(f))(self, undefined); return self[name]; };
const SS = load('structure-studio/engine/structure.js', 'SS'), CS = load('cluster-studio/engine/cluster.js', 'CS'), CSBuild = load('cluster-studio/engine/build.js', 'CSBuild');
const page = read('cluster-studio/index.html'), P0 = Function('return ' + /const P = (\{[^}]*\});/.exec(read('structure-studio/index.html'))[1])();
const snap = JSON.parse(read('structure-studio/assets/station-p2.snapshot.json'));
const F = SS.buildStructure(SS.prepareSite(snap), P0, new Set()), B = CS.base(snap, F), Z = CS.zone(B), K = CS.parks(B, Z), U = B.parcels;
const RULE = CS.massing(B, K, { anneal: { steps: 0 } }), M = CS.massing(B, K), a = M.anneal;

test('the library: five kinds of each use, all in use by default; a kind without its own form names the one it is drawn with', () => {
  for (const u of ['office', 'housing', 'commercial']) { const ks = Object.keys(CS.KINDS[u]); assert.equal(ks.length, u === 'commercial' ? 4 : 5, u + ' (16 Dec 2026, night: commerce F, the folded shell, taken out)'); assert.deepEqual(CS.DEFAULTS.mass.kinds[u].slice().sort(), ks.slice().sort());
    for (const k of ks) { const d = CS.KINDS[u][k]; if (u !== 'commercial') assert.ok(d.fl[0] < d.fl[1], u + k + ' has a range of floors'); if (d.as) assert.ok(CS.KINDS[u][d.as] && !CS.KINDS[u][d.as].as && CSBuild.KINDS[u].includes(d.as), u + k + ' is drawn as a form that exists'); else assert.ok(CSBuild.KINDS[u].includes(k), u + k + ' has its form'); } }
  assert.deepEqual(CS.kindsOn({ kinds: { office: [], housing: ['H', 'H', 'Z'], commercial: ['C'] } }), { office: ['A', 'B', 'D', 'E', 'F'], housing: ['H'], commercial: ['C'] }, 'one of each use stays; an unknown kind is left out');
});

test('with no steps the rule\'s towers stand as they were and the kinds go in turn', () => {
  assert.equal(RULE.kinds, null); assert.equal(RULE.anneal, null); assert.ok(RULE.stats.office > 10 && RULE.stats.housing > 20);
  const st = CSBuild.build(CS, B, K, RULE, { cell: 3, every: 4 }).stats; assert.deepEqual(Object.keys(st.officeKinds).sort(), ['A', 'B', 'D', 'E'].filter(k => st.officeKinds[k]));
});

test('Station P2: the annealing lowers the energy and what it weighs: shadow, gaps, like beside like; the floor area stays', () => {
  const b = a.before, f = a.after; assert.equal(a.steps, 100000); assert.ok(a.kept > 1000 && a.kept < a.steps);
  assert.ok(a.drift < 1e-9, 'the energy kept step by step is the energy counted whole: ' + a.drift);
  assert.ok(f.E < b.E * 0.6, 'energy ' + b.E + ' → ' + f.E); assert.ok(a.curve.length > 100 && a.curve[0][1] === b.E);
  assert.ok(f.shadeHours / f.housing < 0.6 * b.shadeHours / b.housing, 'hours in shadow a tower ' + b.shadeHours / b.housing + ' → ' + f.shadeHours / f.housing); assert.ok(f.shaded <= b.shaded);
  assert.ok(f.funnels < b.funnels, 'gaps open to the wind ' + b.funnels + ' → ' + f.funnels); assert.ok(f.broadside <= b.broadside, 'slabs broadside ' + b.broadside + ' → ' + f.broadside); assert.ok(f.facing / f.slabs > b.facing / b.slabs - 0.12, 'slabs facing south ' + f.facing + '/' + f.slabs);
  assert.ok(f.lack < b.lack * 0.7, 'metres short between towers ' + b.lack + ' → ' + f.lack);
  assert.ok(f.same < b.same * 0.55, 'neighbours of one kind ' + b.same + ' → ' + f.same + ' (17 Dec 2026: half -> 0.55 of it, at the shares 25 / 16 / 7 / 7: 52 -> 27)');
  assert.equal(f.kindsUsed, 14, 'all fourteen kinds in use (16 Dec 2026, night: commerce F taken out)'); assert.ok(f.office <= b.office && f.office >= 0.65 * b.office, 'office towers ' + b.office + ' → ' + f.office + ' (17 Dec 2026: 0.7 -> 0.65 of them: at 25 / 16 / 7 / 7, 32 -> 22, the floor area held)'); assert.equal(M.stats.office, f.office);
  for (const k of ['gfaOffice', 'gfaHousing']) assert.ok(Math.abs(f[k] / b[k] - 1) < 0.05, k + ' ' + (f[k] / b[k] - 1));
  assert.equal(M.stats.office, f.office); assert.equal(M.stats.housing, f.housing + M.stats.slabs); assert.equal(M.housing.length, f.housing + M.stats.slabs);   // (16 Dec 2026) the low blocks are not annealed
});

test('every tower stays on its parcel with room round it; every parcel that had a tower keeps one; heights are whole floors', () => {
  for (const t of M.office) { assert.ok(CS._samp(CS._sd(B, U[t.parcel]), t.x, t.y) >= t.r * 0.8 + 3.5, 'office room'); const k = t.h / M.params.floorOffice; assert.ok(Math.abs(k - Math.round(k)) < 1e-6 && k >= 8 && k <= 28); }
  for (const t of M.housing) { const k = t.h / M.params.floorHousing; assert.ok(Math.abs(k - Math.round(k)) < 1e-6 && k >= 3 && k <= 22, 'housing floors ' + k); assert.ok(CS._samp(CS._sd(B, U[t.parcel]), t.x, t.y) >= (t.low ? 3.5 : 12), 'housing room'); }
  for (const u of ['housing', 'office']) { const had = new Set(RULE[u].map(t => t.parcel)), has = new Set(M[u].map(t => t.parcel)); assert.deepEqual([...has].sort(), [...had].sort(), u + ': every parcel that had a tower keeps one'); } assert.deepEqual(M.court, RULE.court, 'the courts are the rule\'s');
  for (let i = 0; i < M.housing.length; i++) for (let j = i + 1; j < M.housing.length; j++) { const p = M.housing[i], q = M.housing[j]; if (p.parcel === q.parcel) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 8, 'two towers of a parcel apart'); }
});

test('the same seed gives the same city; another seed another; the kinds given are the kinds in use', () => {
  const again = CS.massing(B, K); assert.deepEqual(again.kinds, M.kinds); assert.deepEqual(again.stats, M.stats); assert.deepEqual(again.anneal.after, a.after);
  const other = CS.massing(B, K, { seed: 8 }); assert.notDeepEqual(other.housing.map(t => [t.x, t.y, t.h]), M.housing.map(t => [t.x, t.y, t.h])); assert.ok(other.anneal.after.E < other.anneal.before.E * 0.6);
  const few = CS.massing(B, K, { kinds: { office: ['B'], housing: ['A', 'H'], commercial: ['C', 'H'] } });
  assert.deepEqual([...new Set(Object.values(few.kinds.office))], ['B']); for (const k of Object.values(few.kinds.housing)) assert.ok(k === 'A' || k === 'H'); for (const k of Object.values(few.kinds.commercial)) assert.ok(k === 'C' || k === 'H');
  assert.equal(few.anneal.after.kindsUsed, 5); assert.ok(few.anneal.after.shaded <= few.anneal.before.shaded);
  assert.equal(Object.keys(M.kinds.office).length, new Set(M.office.map(t => t.cluster)).size); assert.equal(Object.keys(M.kinds.housing).length, new Set(M.housing.filter(t => !t.low).map(t => t.parcel)).size);
});

test('housing towers are taken away only where that is allowed; more freedom at the end leaves a higher energy', () => {
  const keep = CS.massing(B, K, { anneal: { count: false } }); assert.equal(keep.stats.housing, RULE.stats.housing); assert.ok(M.stats.housing <= RULE.stats.housing);
  const loose = CS.massing(B, K, { anneal: { rand: 0.9 } }); assert.ok(loose.anneal.after.E > a.after.E, 'rand 0.9: ' + loose.anneal.after.E + ' against ' + a.after.E);
});

test('engine/build.js draws each kind with its own form or the one it stands in for; the page has the library and the controls', () => {
  const st = CSBuild.build(CS, B, K, M, { cell: 3, every: 4 }).stats; for (const u of ['office', 'housing', 'commercial']) for (const k of Object.keys(st[u + 'Kinds'])) assert.ok(CSBuild.KINDS[u].includes(k), u + ' ' + k);
  assert.deepEqual(M.drawnAs || {}, {}, 'since 16 Dec 2026 (night) every kind has its own form: none drawn as another');
  for (const id of ['libBar', 'libTabs', 'libRow', 'libSum', 'anCurve', 'anSteps', 'seedDice']) assert.ok(page.includes(`id="${id}"`), id);
  for (const id of ['wSky', 'wSun', 'wWind', 'wGap', 'wGfa', 'wMix', 'wRelief', 'anRand', 'anCount', 'seed']) assert.ok(page.includes(`id="${id}"`) && page.includes(`'${id}'`), 'the page has the control ' + id);
  assert.ok(existsSync(INC + 'cluster-studio/assets/kinds.jpg') && page.includes('assets/kinds.jpg'));
  const v = /engine\/cluster\.js\?v=(\d+)/.exec(page)[1]; for (const f of ['cluster-studio/loop.html', 'cluster-studio/loop-worker.js']) assert.ok(read(f).includes('cluster.js?v=' + v), f + ' loads the same engine');
});

test('sun and wind in the annealing: slabs turn, more weight on one gives more of it; the planting towers cast shadows too (15 Dec 2026)', () => {
  const rot = t => t.rot, r0 = RULE.housing.map(rot), r1 = M.housing.map(rot); assert.ok(r1.some(v => !r0.includes(v)), 'a slab was turned');
  const off = CS.massing(B, K, { anneal: { w: { sun: 0, wind: 0 } } }).anneal.after, sun3 = CS.massing(B, K, { anneal: { w: { sun: 3 } } }).anneal.after, wind3 = CS.massing(B, K, { anneal: { w: { wind: 3 } } }).anneal.after;
  assert.ok(a.after.shadeHours / a.after.housing < off.shadeHours / off.housing, 'with the sun weighed a tower is in shadow less than without');
  assert.ok(sun3.facing / sun3.slabs >= a.after.facing / a.after.slabs - 0.05 && sun3.facing / sun3.slabs > off.facing / off.slabs, 'more weight on the sun: more slabs face south');
  assert.ok(wind3.funnels <= a.after.funnels + 1 && wind3.funnels < off.funnels, 'more weight on the wind: fewer gaps open to it');
  assert.equal(CS.DEFAULTS.mass.anneal.bearing, 225); assert.equal(CS.DEFAULTS.mass.anneal.w.wind, 1);
  const src = read('cluster-studio/engine/cluster.js'); assert.match(src, /PT = T\.map\(function \(t\) \{ return t\.use !== 'housing' \? \[\] : PTW\.filter/, 'the planting towers are among what casts a shadow (15 Dec 2026, late: as Structure Studio has them, B.ptowers)');
});

test('no sky bridge spans more than spanMax between the towers\' faces; a longer limit joins more; a bridge\'s depth follows its span', () => {
  assert.equal(M.params.spanMax, 60); assert.ok(M.bridges.length > 20); for (const b of M.bridges) assert.ok(b.span <= 60 + 1e-6, b.use + ' bridge of ' + b.span + ' m');
  assert.ok(M.stats.bridgeLongest <= 60 && M.stats.bridgeLongest > 30);
  const far = CS.massing(B, K, { spanMax: 200 }), near = CS.massing(B, K, { spanMax: 30 }); assert.ok(far.bridges.length > M.bridges.length && near.bridges.length < M.bridges.length, near.bridges.length + ' < ' + M.bridges.length + ' < ' + far.bridges.length);
  assert.ok(Math.max(...far.bridges.map(b => b.span)) > 60); assert.equal(far.stats.walkLinks, M.stats.walkLinks, 'the towers of a parcel stay joined on the ground');
  assert.ok(page.includes('id="spanMax"') && page.includes("bind('spanMax'")); assert.match(read('cluster-studio/engine/build.js'), /b\.span == null \? 60 : b\.span\) \/ 15/);
});

test('every building takes part: offices turn and may go, shops\' masses move, turn and change floors; the planting towers stand fixed (15 Dec 2026, night)', () => {
  const b = a.before, f = a.after; assert.ok(M.shops.length > 20 && f.commercial === b.commercial && f.commercial === M.shops.length, 'a parcel keeps its number of shop masses');
  const R0 = new Map(RULE.shops.map(t => [t.parcel + ':' + t.x.toFixed(1), t])); let moved = 0, refl = 0;
  M.shops.forEach((t, i) => { const r = RULE.shops[i]; assert.equal(t.parcel, r.parcel); if (Math.hypot(t.x - r.x, t.y - r.y) > 0.5) moved++; if (t.n !== r.n) refl++; const kd = M.kinds.commercial[t.parcel], fl = CS.KINDS.commercial[kd].fl; assert.ok(t.n >= 1 && t.n <= 9, 'shop floors ' + t.n);
    assert.ok(CS._samp(CS._sd(B, U[t.parcel]), t.x, t.y) >= Math.max(9, 0.7 * t.a / 1.25) - 0.5, 'a shop mass keeps most of its room in the parcel (the drawing clips it to the parcel)'); });
  assert.ok(moved > 5 && refl > 5, 'shops moved ' + moved + ', floors changed ' + refl);
  assert.ok(f.shopsSouth > b.shopsSouth + 5, 'shops facing south ' + b.shopsSouth + ' → ' + f.shopsSouth); assert.ok(f.cornerOn / f.square > b.cornerOn / b.square, 'offices meeting the wind with a corner');
  assert.ok(M.office.some((t, i) => RULE.office.every(r => Math.abs((r.rot || 0) - t.rot) > 1e-6)), 'an office tower was turned');
  const keep = CS.massing(B, K, { anneal: { count: false } }); assert.equal(keep.stats.office, RULE.stats.office); assert.equal(keep.stats.housing, RULE.stats.housing);
  const src = read('cluster-studio/engine/build.js'); assert.match(src, /if \(M\.shops\) pb = M\.shops\.filter/); assert.match(src, /rot: M\.anneal \? t\.rot : hash/);
  const st = CSBuild.build(CS, B, K, M, { cell: 3, every: 4 }).stats; assert.ok(st.commercialA > 0.85 * CSBuild.build(CS, B, K, RULE, { cell: 3, every: 4 }).stats.commercialA, 'the shops drawn keep most of their floors');
  assert.match(read('cluster-studio/engine/cluster.js'), /PF = T\.map/, 'the planting towers count in the gaps and the wind');
});

// 15 Dec 2026, late (engine 0.6.2): the logic check of step 3
test('Step 3 after its logic check: one office height, real planting towers, shadows as long as they are, the wind’s angle, ranks, six floors, shops kept in', () => {
  const s = read('cluster-studio/engine/cluster.js'), b = read('cluster-studio/engine/build.js');
  assert.ok(/base: 0, ref: t, rot: t\.rot \|\| 0, el: 0\.18/.test(s) && /var top = t\.h;/.test(b), 'an office’s h is its top above the ground, in the annealing and the drawing');
  assert.ok(/var FO = 4\.32, FH = 3\.6, FC = 4\.6/.test(b) && CS.DEFAULTS.mass.floorOffice === 4.32 && CS.DEFAULTS.mass.floorShop === 4.6, 'one storey height each');
  assert.ok(B.ptowers.length === 2 && B.ptowers.every((p, i) => Math.abs(p.top - F.towers[i][3]) < 1e-6 && Math.abs(p.r - F.towers[i][2] * (F.towers[i][5] || 1)) < 1e-6 && p.top > 170), 'the planting towers as Structure Studio has them: ' + JSON.stringify(B.ptowers.map(p => [Math.round(p.r * 10) / 10, p.top])));
  assert.ok(/Math\.atan2\(WY, WX\)/.test(s) && !/Math\.atan2\(WX, WY\)/.test(s), 'the wind’s direction as an angle from east');
  assert.ok(/FMIN = \{ office: 8, housing: 6, commercial: 1 \}/.test(s), 'housing six floors at least');
  const M = CS.massing(B, K), a = M.anneal.after, b0 = M.anneal.before;
  assert.ok(M.housing.every(t => t.low ? t.h >= 4 * 3.6 - 1e-6 && t.h <= 6 * 3.6 + 1e-6 : t.h >= 6 * 3.6 - 1e-6), 'no housing tower under six floors; a low block 4–6');
  assert.ok(a.shopsOutSum < 0.85 * b0.shopsOutSum, 'less of the shops cut by their parcels (16 Dec 2026: 0.85, with the sun weighing 2 they turn south more): ' + (b0.shopsOutSum / M.stats.shops).toFixed(3) + ' -> ' + (a.shopsOutSum / M.stats.shops).toFixed(3));
  assert.ok(M.stats.shops === M.shops.length && M.stats.hShopTop === Math.max(...M.shops.map(t => t.n)) * 4.6, 'the panel’s shops are the masses drawn');
  const by = {}; M.office.forEach(t => (by[t.parcel] = by[t.parcel] || []).push(t.rank)); assert.ok(Object.values(by).every(r => r.slice().sort((x, y) => y - x).every((v, i) => Math.abs(v - [1, 0.74, 0.58][i]) < 1e-9)), 'an office parcel’s towers rank 1, 0.74, 0.58 among those standing');
  assert.ok(M.anneal.drift < 1e-9, 'the energy kept step by step is the energy read again: ' + M.anneal.drift);
});

// 16 Dec 2026 (engine 0.7.0): housing denser; a low block where no tower fits; sun weighs 2
test('Housing: candidates every 34 m, 15 m in, ten a parcel; a narrow parcel takes a low block of 4–6 floors; the sun weighs 2 so no more shadow', () => {
  const D = CS.DEFAULTS.mass; assert.ok(D.housingGrid === 34 && D.housingEdge === 15 && D.housingMax === 10 && D.slabs === true && D.anneal.w.sun === 2);
  const low = M.housing.filter(t => t.low), hp = U.map((u, i) => i).filter(i => K.z[i] === 'housing'), has = new Set(M.housing.map(t => t.parcel));
  assert.ok(low.length >= 10 && low.every(t => t.ra >= t.rb && t.rb >= 3.5 && t.rb <= 7 && t.ra <= 46), 'low blocks: ' + low.length);
  assert.ok(hp.filter(i => !has.has(i)).length <= 3, 'housing parcels with no building: ' + hp.filter(i => !has.has(i)).length);
  for (const t of low) assert.ok(!M.housing.some(q => !q.low && q.parcel === t.parcel), 'a low block only where no tower fits');
  const old = CS.massing(B, K, { housingGrid: 40, housingEdge: 17, housingMax: 7, slabs: false, anneal: { w: { sun: 1 } } });
  assert.ok(M.stats.housing > old.stats.housing + 15, 'more housing buildings: ' + old.stats.housing + ' -> ' + M.stats.housing);
  const g = m => m.gfa.reduce((s, c) => s + c.housing, 0); assert.ok(g(M) > 1.12 * g(old), 'housing floor area ' + Math.round(g(old)) + ' -> ' + Math.round(g(M)) + ' (17 Dec 2026: 20% -> 12% more: at 25 / 16 / 7 / 7 the old placing already had more housing land, 363,784 -> 420,074 m²)');
  const per = m => m.anneal.after.shadeHours / m.anneal.after.housing;
  assert.ok(per(M) < 1.8 * per(old), 'a housing tower in shadow (this zoning; on the page it is no more than before): ' + per(old).toFixed(3) + ' -> ' + per(M).toFixed(3));
  for (const id of ['hGrid', 'hEdge', 'hMax', 'hSlabs']) assert.ok(page.includes(`id="${id}"`) && page.includes(`'${id}'`), 'the page has the control ' + id);
  assert.ok(/id="wSun" min="0" max="3" step="0.5" value="2"/.test(page));
  const bs = CSBuild.build(CS, B, K, M, { cell: 3, every: 4 }).stats; assert.equal(bs.housingKinds.R, new Set(low.map(t => t.parcel)).size, 'one low block a parcel, drawn as R');
});

// 16 Dec 2026 (engine 0.7.1): the accounts by the forms drawn; the annealing's floor area by the forms; step 4 keeps the annealing; why a zoning rule is used
test('The accounts count the floors drawn; the annealing weighs floor area by the form; step 4 keeps the annealing; the zoning says why a rule is used', () => {
  const BU = CSBuild.build(CS, B, K, M, { cell: 3, every: 4 }), g = BU.stats.gfa, A = CS.account(B, K, M, undefined, g), A0 = CS.account(B, K, M);
  assert.equal(g.length, K.cent.length); const sum = u => g.reduce((s, c) => s + c[u], 0), fs = u => BU.stats.forms.filter(r => r.use === u).reduce((s, r) => s + r.floor, 0);
  for (const u of ['office', 'housing', 'commercial']) assert.ok(sum(u) > 0 && Math.abs(sum(u) - fs(u)) < 1e-6, u + ': the settlements add up to the forms');
  assert.equal(A.total.by, 'drawn'); assert.equal(A0.total.by, 'massing'); assert.ok(Math.abs(A.total.housing - sum('housing')) < 1e-6 && A.total.residents === A.clusters.reduce((s, c) => s + c.residents, 0));
  assert.ok(A.total.massing.housing > 0 && Math.abs(A.total.massing.housing - A0.total.housing) < 1e-6, 'the massing’s estimate is kept beside it');
  const fa = CS.DEFAULTS.mass.formArea; assert.ok(fa.housing.F > 2 && fa.housing.A > 0.8 && fa.office.A > 1.5 && fa.commercial.I < 1, 'the forms’ shares of the estimate');
  assert.ok(/function gfaOf\(t\) \{ return \(t\.use === 'office'[^\n]*\* kfOf\(t\); \}/.test(read('cluster-studio/engine/cluster.js')), 'the annealing’s floor area by the form');
  assert.ok(M.anneal.drift < 1e-9, 'kept step by step, a change of form included: ' + M.anneal.drift);
  const M4 = CS.massing(B, K, { spanMax: 40, clear: 24 }, M.annealState); assert.ok(M4.reused, 'step 4 keeps the annealing');
  assert.deepEqual(M4.housing.map(t => [t.x, t.y, t.h]), M.housing.map(t => [t.x, t.y, t.h])); assert.deepEqual(M4.kinds, M.kinds); assert.ok(M4.bridges.length <= M.bridges.length);
  const M3 = CS.massing(B, K, { housingMax: 8 }, M.annealState); assert.ok(!M3.reused, 'a step-3 setting anneals again');
  const Z = CS.zone(B); for (const k of ['mainPark', 'quarter', 'local']) assert.ok(Z.why[k] && typeof Z.why[k].used === 'boolean' || k === 'quarter' && Z.why.quarter, 'why ' + k);
  assert.equal(Z.why.mainPark.used, Z.used.mainPark); assert.ok(Z.why.mainPark.after >= Z.why.mainPark.before || !Z.used.mainPark);
  assert.ok(page.includes('const ruleRows = ') && page.includes("L('这次用到的规则'") && page.includes("CS.account(B, K, M, undefined, BUILD && BUILD.stats.gfa, ") && page.includes("M && M.annealState"));
  for (const id of ['bridges', 'clear', 'spanMax']) assert.ok(new RegExp(`bind\\('${id}', P\\.mass, '${id}', (Boolean|Number), 4\\)`).test(page), id + ' runs from step 4');
});

// 16 Dec 2026, evening (engine 0.7.2): the low blocks' sun, read only; step 2's goals for comparing
test('The low blocks’ shadow is read for the panel, not annealed (the result as before); step 2’s goals are labelled for comparing', () => {
  const lows = M.housing.filter(t => t.low); assert.ok(lows.length > 10 && a.after.lows === lows.length && a.before.lows === lows.length, 'the low blocks are read: ' + lows.length);
  assert.ok(a.before.lowShadeHours > 0 && a.after.lowShadeHours > 0 && a.after.lowShadeHours <= 6 * lows.length, 'hours in shadow (9 to 15): ' + (a.before.lowShadeHours / lows.length).toFixed(2) + ' -> ' + (a.after.lowShadeHours / lows.length).toFixed(2));
  assert.ok(lows.every((t, i) => { const r = RULE.housing.filter(q => q.low)[i]; return r && t.x === r.x && t.y === r.y && t.h === r.h; }), 'the low blocks are not moved');
  const cs = read('cluster-studio/engine/cluster.js'); assert.ok(!/sunLow|nbL|PT\[a\]\.push/.test(cs), 'not in the energy, no shadow cast on the towers: the annealing goes as before');
  assert.equal(CS.DEFAULTS.mass.anneal.w.sunLow, undefined);
  assert.ok(page.includes("L('参考目标', 'Goals to compare')") && page.includes('const GAP = g =>') && page.includes("L('住宅小楼平均被挡（只读，不进退火）'"), 'the panel');
});

// 16 Dec 2026, night (engine 0.7.3): the six forms that were drawn as others
test('The five forms of their own: office F, housing E and H, commerce E and H (commerce F taken out); floor areas measured; nothing outside its parcel', () => {
  for (const [u, k] of [['office', 'F'], ['housing', 'E'], ['housing', 'H'], ['commercial', 'E'], ['commercial', 'H']]) { assert.ok(!CS.KINDS[u][k].as && CSBuild.KINDS[u].includes(k), u + k + ' has its own form'); assert.ok(CS.DEFAULTS.mass.formArea[u][k] > 0.5 && CS.DEFAULTS.mass.formArea[u][k] < 2, u + k + ' floor area factor'); }
  const only = CS.massing(B, K, { kinds: { office: ['F'], housing: ['E', 'H'], commercial: ['E', 'H'] }, anneal: { steps: 20000 } }), R = CSBuild.build(CS, B, K, only, { cell: 3, every: 2 }), st = R.stats;
  assert.ok(st.officeKinds.F > 2 && st.housingKinds.E > 2 && st.housingKinds.H > 2 && st.commercialKinds.E > 0 && st.commercialKinds.H > 0 && !st.commercialKinds.F, JSON.stringify([st.officeKinds, st.housingKinds, st.commercialKinds]));
  for (const L of Object.keys(R.layers)) { const a = R.layers[L]; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) assert.fail(L + ' not finite'); }
  const SP = U.map((u, i) => K.z[i] === 'commercial' ? CS._sd(B, u) : null), L = R.layers.commercialSlab; let out = 0, n = 0;
  for (let i = 0; i < L.length; i += 3 * 29) { const x = L[i], y = L[i + 1]; let best = -1e9; SP.forEach(S => { if (S && x >= S.x0 - 3 && y >= S.y0 - 3 && x <= S.x0 + S.w * B.G + 3 && y <= S.y0 + S.h * B.G + 3) best = Math.max(best, CS._samp(S, x, y)); }); n++; if (best < 2) out++; }
  assert.ok(n > 200 && out / n < 0.01, 'the shops stay inside their parcels: ' + out + ' of ' + n);
  assert.ok(!CS.KINDS.commercial.F && !CSBuild.KINDS.commercial.includes('F') && !/LIB_NAME[^;]*褶皱的壳/.test(page) && page.includes('LIB_COL = {'), 'commerce F (the folded shell) is out of the library; the cards keep their pictures');
  const src = read('cluster-studio/engine/build.js'); assert.ok(/F: function \(t, k, u, v\)/.test(src) && /kind === 'H'\) \{ var axH/.test(src) && /kind === 'E'\) \{ var lean/.test(src));
  assert.ok(CS.VERSION >= '0.7.3');
});

// 17 Dec 2026 (0.7.5): the gaps the annealing leaves are closed where the parcel has room; the point blocks face south as the slabs do
test('After the annealing, a tower still too near another moves within its parcel where it can; point blocks face south within 25°', () => {
  assert.ok(Number.isInteger(a.spread) && a.spread >= 0, 'the moves are counted: ' + a.spread);
  const T = [...M.office.map(t => ({ ...t, use: 'office' })), ...M.housing.filter(t => !t.off && !t.low).map(t => ({ ...t, use: 'housing', r: Math.sqrt(t.ra * t.rb) }))].filter(t => !t.off);
  let close = 0; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const p = T[i], q = T[j]; if (Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r + Math.max(12, 0.25 * Math.min(p.h, q.h)) - 1e-6) close++; }
  assert.ok(close <= 2 && a.after.close <= 2, 'Station P2: at most two pairs still too near (were 6 on 20,000 steps, 7 before 16 Dec): ' + close + ' / ' + a.after.close);
  const short = CS.massing(B, K, { anneal: { steps: 20000 } }); assert.ok(short.anneal.spread + short.anneal.lowered + short.anneal.dropped >= 0 && short.anneal.after.close < 6, 'on 20,000 steps (moved, lowered or dropped; 18 Dec 2026: with 2.0 m footways nothing may be left to move): ' + short.anneal.spread + ', ' + short.anneal.after.close + ' left');
  const off = r => { let x = Math.abs(Math.atan2(Math.sin(r), Math.cos(r))); if (x > Math.PI / 2) x = Math.PI - x; return x * 180 / Math.PI; };
  const pts = M.housing.filter(t => !t.low && M.kinds.housing[t.parcel] === 'A'); assert.ok(pts.length >= 4, 'point blocks ' + pts.length);
  assert.ok(pts.every(t => off(t.rot) <= 25), 'every point block within 25° of facing south: ' + pts.map(t => Math.round(off(t.rot))).join(' '));
});

// 18 Dec 2026 (0.7.6): step 4 anneals the bridges (which, and at which floor) by the wind and the sun; the windy ones are glazed
test('Step 4 anneals the bridges: no more wind or lost sun than the rule, every group still joined, none through a third tower', () => {
  const R = M.annealState, M1 = CS.massing(B, K, { bridgeHigh: false }, R), ba = M1.stats.bridgeAnneal, sum = (w, k) => ba.office[w][k] + ba.housing[w][k];   // the rule's bridges against the annealed ones, without the second level
  assert.ok(ba && ba.office && ba.housing && ba.office.pieces === 0 && ba.housing.pieces === 0, 'every group joined as its candidates allow: ' + JSON.stringify([ba.office.pieces, ba.housing.pieces]));
  assert.ok(sum('after', 'wind') <= sum('before', 'wind') + 1e-9 && sum('after', 'sun') <= sum('before', 'sun') + 1e-9, 'wind ' + sum('before', 'wind').toFixed(1) + ' -> ' + sum('after', 'wind').toFixed(1) + ', sun ' + sum('before', 'sun').toFixed(2) + ' -> ' + sum('after', 'sun').toFixed(2));
  const T = M.office.map(t => [t.x, t.y, t.r, t.h]).concat(M.housing.map(t => [t.x, t.y, Math.sqrt(t.ra * t.rb), t.h]));
  for (const b of M.bridges) { assert.ok(b.span <= M.params.spanMax + 1e-6, JSON.stringify(b)); const ends = T.filter(t => Math.hypot(t[0] - b.a[0], t[1] - b.a[1]) < 1 || Math.hypot(t[0] - b.b[0], t[1] - b.b[1]) < 1);
    for (let k = 1; k <= 5; k++) { const px = b.a[0] + (b.b[0] - b.a[0]) * k / 6, py = b.a[1] + (b.b[1] - b.a[1]) * k / 6; for (const t of T) if (!ends.includes(t) && t[3] > b.z - 2 && Math.hypot(t[0] - px, t[1] - py) < t[2] + 2) assert.fail('a bridge through a third tower: ' + JSON.stringify(b)); } }
  assert.ok(M.stats.lowBridge >= M.params.clear - 1e-6, 'no underside below the clear height: ' + M.stats.lowBridge);
  const off = CS.massing(B, K, { bridgeAnneal: false }, R); assert.ok(off.reused && !off.stats.bridgeAnneal && off.stats.bridgeGlass > 0, 'off: the rule, and the windy ones still glazed (' + off.stats.bridgeGlass + ')');
  const mean = m => m.bridges.reduce((a, b) => a + b.z, 0) / m.bridges.length, low = CS.massing(B, K, { bridgeW: { wind: 1, sun: 1, level: 0 } }, R), lob = CS.massing(B, K, { bridgeW: { wind: 1, sun: 1, level: 3 } }, R);
  assert.ok(low.reused && lob.reused && mean(low) < mean(M) - 1 && mean(lob) > mean(M) + 1, 'how high: ' + [mean(low), mean(M), mean(lob)].map(v => v.toFixed(1)).join(' / ') + ' m');
  const hard = CS.massing(B, K, { bridgeW: { wind: 3, sun: 1, level: 1 } }, R); assert.ok(hard.bridges.length < M.bridges.length && hard.stats.bridgeAnneal.office.after.wind + hard.stats.bridgeAnneal.housing.after.wind < sum('after', 'wind'), 'the windiest left out: ' + M.bridges.length + ' -> ' + hard.bridges.length);
});

test('Glazed bridges: those in the wind; none at 1.5; more the lower the threshold; the form only', () => {
  const R = M.annealState, g = v => CS.massing(B, K, { glaze: v }, R);
  const none = g(1.5), most = g(0.4), d = M.stats.bridgeGlass; assert.ok(d > 0 && none.stats.bridgeGlass === 0 && most.stats.bridgeGlass > d, 'glazed 0 / ' + d + ' / ' + most.stats.bridgeGlass);
  assert.ok(!none.layers.bridgeGlazing && M.layers.bridgeGlazing.length && M.layers.bridgeRoof.length, 'the glass gallery and its roof are drawn');
  assert.deepEqual(most.bridges.map(b => [b.a, b.b, b.z]), M.bridges.map(b => [b.a, b.b, b.z]), 'which bridges, and how high, do not change');
  for (const b of M.bridges) assert.equal(b.glass, b.expo > CS.DEFAULTS.mass.glaze, 'glazed by its wind: ' + JSON.stringify(b));
  assert.equal(CS.DEFAULTS.mass.glaze, 0.8); assert.deepEqual(CS.DEFAULTS.mass.bridgeW, { wind: 1, sun: 1, level: 1 }); assert.equal(CS.DEFAULTS.mass.bridgeAnneal, true);
});

test('The page: step 4\'s controls, and every bridge layer drawn', () => {
  for (const id of ['bridgeAnneal', 'bsLevel', 'bsGlaze', 'bridgeHigh', 'spanMax', 'clear', 'bridges']) assert.match(page, new RegExp(`id="${id}"`), id);
  for (const id of ['bsWindHard', 'meet', 'bsSunOn']) assert.doesNotMatch(page, new RegExp(`id="${id}"`), id + ': taken off the panel (18 Dec 2026); the terraces always meet the structure, the windiest bridges are glazed');
  assert.match(page, /BSV = \{ wind: \[0, 0\.5, 1, 2, 3\], sun: \[0, 0\.5, 1, 2, 3\], level: \[0, 0\.5, 1, 1\.5, 3\], glaze: \[1\.5, 1\.0, 0\.8, 0\.6, 0\.4\] \}/);
  for (const k of ['bridgeOffice', 'bridgeHousing', 'bridgeGlazing', 'bridgeRoof', 'bridgeFrame']) assert.match(page, new RegExp(`\\b${k}: \\['bridge'`), 'the page draws ' + k);
  for (const k of ['bridgeAnneal', 'bridgeW', 'glaze', 'bridgeHigh', 'rideW']) assert.match(read('cluster-studio/engine/cluster.js'), new RegExp(`'${k}'`), k + ' is a step-4 key: it does not anneal the towers again');
});

test('A second, higher bridge between two tall towers: only above its own low one, 18 m clear of it, when it saves lift ride; shade on parks and farms counted; glass galleries framed (18 Dec 2026)', () => {
  const R = M.annealState, off = CS.massing(B, K, { bridgeHigh: false }, R), key = b => [b.a, b.b].map(p => p.map(Math.round).join(',')).sort().join(' ');
  assert.ok(off.reused, 'step 4 only'); assert.equal(CS.DEFAULTS.mass.bridgeHigh, true); assert.ok(M.stats.bridgeHigh > 0 && !off.stats.bridgeHigh, 'second bridges: ' + M.stats.bridgeHigh + ' / ' + off.stats.bridgeHigh);
  const hi = M.bridges.filter(b => b.high);
  for (const h of hi) { const lo = M.bridges.filter(b => !b.high && b.use === h.use && key(b) === key(h)); assert.equal(lo.length, 1, 'over a low bridge of the same pair: ' + JSON.stringify(h)); assert.ok(h.z >= lo[0].z + 18 - 1e-6, 'at least 18 m above it: ' + h.z + ' / ' + lo[0].z); }
  assert.equal(M.bridges.length - hi.length, off.bridges.length, 'the low bridges are as many as without');
  assert.ok(M.stats.rideOffice < off.stats.rideOffice - 1, 'the office floors are nearer a bridge: ' + off.stats.rideOffice.toFixed(1) + ' -> ' + M.stats.rideOffice.toFixed(1) + ' m');
  const none = CS.massing(B, K, { rideW: 0 }, R); assert.equal(none.stats.bridgeHigh, 0, 'none when the lift ride is not weighed');
  const ba = M.stats.bridgeAnneal; assert.ok(ba.office.after.gsun > 0 || ba.housing.after.gsun > 0, 'the shade on parks and farmland is measured');
  const g = off.stats.bridgeAnneal, nsun = CS.massing(B, K, { bridgeHigh: false, bridgeW: { wind: 1, sun: 0, level: 1 } }, R).stats.bridgeAnneal, gs = a => a.office.after.gsun + a.housing.after.gsun;
  assert.ok(gs(g) <= gs(nsun) + 1e-6, 'weighing the sun leaves no more shade on them: ' + gs(nsun).toFixed(0) + ' -> ' + gs(g).toFixed(0) + ' m²');
  const frame = M.layers.bridgeFrame; assert.ok(frame && frame.length && frame.length % 9 === 0, 'the glass galleries have posts'); assert.equal(CS.massing(B, K, { glaze: 1.5 }, R).layers.bridgeFrame, undefined, 'no glass, no posts');
});

test('Step 5: people counted on 80% of the floors drawn; floor space, FAR, density gross and on the parcels, green space a resident; the clusters coloured and picked (18 Dec 2026)', () => {
  const BU = CSBuild.build(CS, B, K, M, { cell: 3, every: 4 }), g = BU.stats.gfa, A = CS.account(B, K, M, undefined, g), T = A.total, D = CS.DEFAULTS.account;
  assert.equal(D.net, 0.8); assert.ok(Math.abs(T.residents - T.housing * 0.8 / D.m2Resident) < A.clusters.length, 'residents on the usable floor area: ' + T.residents);
  assert.ok(Math.abs(T.jobs - (T.office * 0.8 / D.m2JobOffice + T.commercial * 0.8 / D.m2JobShop)) < A.clusters.length, 'jobs too');
  const full = CS.account(B, K, M, { net: 1 }, g).total; assert.ok(full.residents > T.residents * 1.2, 'net 1 is the old count');
  assert.ok(Math.abs(T.gfa - (T.housing + T.office + T.commercial)) < 1e-6 && Math.abs(T.far - T.gfa / B.siteA) < 1e-9 && Math.abs(T.farLand - T.gfa / B.landA) < 1e-9, 'floor space and FAR');
  assert.ok(T.densityLand > T.density && Math.abs(T.density - T.residents / (B.siteA / 1e6)) < 1e-6, 'gross density over the site, net over the parcels');
  assert.ok(T.greenPer >= T.parkPer && A.clusters.every(c => c.greenPer >= c.parkPer), 'green space counts the parks and the productive landscape');
  for (const k of ["L('总建筑面积'", "L('人口密度 · 毛'", "L('人均绿地'", "L('建议 ≥ 8 m²'", "L('种植塔', 'tower')", "L('公园/人'", 'id="cl5"', 'function pick5(']) assert.ok(page.includes(k), 'the page: ' + k);
  assert.ok(!page.includes("L('规划体量估'"), 'the massing estimate is off the panel');
  assert.match(page, /Ag_c\(\\d\+\)\(\[bg\]\)/, 'the ground by cluster');
});

test('The open items closed (18 Dec 2026): no towers too near after the last pass; no housing ringed by parks; the parks evened between settlements, the shares kept; what the land grows', () => {
  const T = [...M.office.map(t => ({ ...t, use: 'office' })), ...M.housing.filter(t => !t.off && !t.low).map(t => ({ ...t, use: 'housing', r: Math.sqrt(t.ra * t.rb) }))].filter(t => !t.off);
  let close = 0; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const p = T[i], q = T[j]; if (Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r + Math.max(12, 0.25 * Math.min(p.h, q.h)) - 1e-6) close++; }
  assert.equal(close, 0, 'Station P2: no pair too near'); assert.ok(Number.isInteger(M.anneal.lowered) && Number.isInteger(M.anneal.dropped), 'the last pass is counted');
  for (let k = 0; k < K.z.length; k++) if (K.z[k] === 'housing' && B.nb[k].length > 1) assert.ok(!B.nb[k].every(j => K.z[j] === 'public'), 'housing ringed by parks: ' + k);
  const K0 = CS.parks(B, Z, { parkEven: 0 }), sh = (k, u) => k.shares[u] + (u === 'farm' ? k.shares.agripark : 0);
  for (const u of ['housing', 'public', 'office', 'commercial', 'farm']) assert.ok(Math.abs(sh(K, u) - sh(K0, u)) < 0.005, u + ' share kept: ' + sh(K0, u).toFixed(4) + ' -> ' + sh(K, u).toFixed(4));
  const ratio = k => { const p = {}, h = {}; k.z.forEach((z, i) => { const c = k.own[i]; if (z === 'public') p[c] = (p[c] || 0) + B.parcels[i].a; if (z === 'housing') h[c] = (h[c] || 0) + B.parcels[i].a; }); return Object.keys(h).filter(c => h[c] >= 1500).map(c => (p[c] || 0) / h[c]); };
  assert.ok(Math.min(...ratio(K)) >= Math.min(...ratio(K0)) - 1e-9 && K.park.evened > 0, 'the settlement with least park has more: ' + Math.min(...ratio(K0)).toFixed(2) + ' -> ' + Math.min(...ratio(K)).toFixed(2));
  const BU = CSBuild.build(CS, B, K, M, { cell: 3, every: 4 }), A = CS.account(B, K, M, undefined, BU.stats.gfa, { glassA: BU.stats.land.glassA, glassLand: BU.stats.land.glassLand, trayA: 1000, floorA: 1000 }), F = A.total.food, Y = CS.DEFAULTS.account.yield;
  assert.ok(BU.stats.land.glassA > 0 && BU.stats.land.glassA < BU.stats.land.glassLand, 'the glass is part of its field');
  assert.ok(Math.abs(F.by.glass - BU.stats.land.glassA * Y.glass / 1000) < 1e-6 && Math.abs(F.by.tray - 3) < 1e-9 && Math.abs(F.leaf - 60) < 1e-9, 'the yields: ' + JSON.stringify(F.by));
  assert.ok(Math.abs(F.fed - F.t * 1000 / Y.eat) < 1e-6 && F.share > 0, 'fed: ' + Math.round(F.fed));
  for (const k of ["L('果蔬 · 每年'", "L('够多少人吃'", "L('种植塔叶菜 · 每年'", "outer: ['远离吸引点'", '.cs-tab th small']) assert.ok(page.includes(k), 'the page: ' + k);
});


test('The four left (18 Dec 2026): 2.0 m footways; the residents with 8 m² of park within 710 m; the loop worked out to step 5', () => {
  assert.equal(CS.DEFAULTS.street.footway, 2.0); assert.deepEqual(CS.DEFAULTS.account.reach, { within: 710, per: 8 });
  const BU = CSBuild.build(CS, B, K, M, { cell: 3, every: 4 }), A = CS.account(B, K, M, undefined, BU.stats.gfa, { forms: BU.stats.forms }), R = A.total.reach;
  assert.ok(R && R.share > 0 && R.share <= 1, 'reach: ' + JSON.stringify(R)); assert.equal(CS.account(B, K, M, undefined, BU.stats.gfa).total.reach, null, 'none without the housing parcel by parcel');
  const loose = CS.account(B, K, M, { reach: { within: 710, per: 1 } }, BU.stats.gfa, { forms: BU.stats.forms }).total.reach; assert.ok(loose.share >= R.share, 'a lower bar, more residents over it');
  const W = read('cluster-studio/loop-worker.js'), Lp = read('cluster-studio/loop.html');
  assert.match(W, /engine\/build\.js/); assert.match(W, /CS\.massing\(B, K\)/); assert.match(W, /people: people/);
  assert.ok(!Lp.includes('land only; residents and jobs wait') && !Lp.includes('只算用地') && Lp.includes("L('710 m 内公园够 8 m² 的居民'"), 'the loop page sums the people');
  assert.ok(page.includes("L('710 m 内公园够 8 m² 的居民'") && page.includes('forms: BUILD.stats.forms') && /deckFill: \['structure'/.test(page));
});
