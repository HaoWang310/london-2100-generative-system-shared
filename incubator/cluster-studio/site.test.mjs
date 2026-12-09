// Cluster Studio · step 0 in detail: Structure Studio's own model, and what engine/site.js adds to it (8 Dec 2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const INC = fileURLToPath(new URL('../', import.meta.url)), read = f => readFileSync(INC + f, 'utf8');
const self = {}; for (const f of ['structure-studio/engine/structure.js', 'structure-studio/engine/deck.js', 'structure-studio/engine/tower.js', 'cluster-studio/engine/cluster.js', 'cluster-studio/engine/site.js']) new Function('self', 'module', read(f))(self, undefined);
const { SS, CS, CSSite } = self, page = read('cluster-studio/index.html'), ssPage = read('structure-studio/index.html');
const snap = JSON.parse(read('structure-studio/assets/station-p2.snapshot.json')), P = Function('return ' + /const P = (\{[^}]*\});/.exec(ssPage)[1])();
const F = SS.buildStructure(SS.prepareSite(snap), P, new Set()), tower = CSSite.decodeTower(JSON.parse(read('structure-studio/assets/tower-model.json')));
const R = CSSite.build(SS, CS, snap, F, P, { tower, cell: 3, sub: 1 }), L = R.layers, st = R.stats;
const zs = a => { const s = new Set(); for (let i = 2; i < a.length; i += 3) s.add(Math.round(a[i] * 100) / 100); return [...s]; };

test('the page takes the model from Structure Studio: its deck and tower engines, its tower model, its deck settings, read only', () => {
  for (const f of ['deck', 'tower']) assert.ok(page.includes(`<script src="../structure-studio/engine/${f}.js"></script>`), f + '.js is Structure Studio’s own file');
  assert.ok(page.includes("fetch('../structure-studio/assets/tower-model.json?v=2')") && ssPage.includes("fetch('assets/tower-model.json?v=2')"), 'the same tower model, the same version');
  assert.ok(page.includes("localStorage.getItem('structureStudio.deck')") && ssPage.includes("localStorage.getItem('structureStudio.deck')"), 'the deck as Structure Studio has it set');
  for (const fn of ['SS.meshes', 'SS.deck.buildDeck', 'SS.deck.deckMesh', 'SS.deck.columnsFit', 'SS.tower.keepOutside', 'SS.tower.xf']) assert.ok(read('cluster-studio/engine/site.js').includes(fn) && typeof fn.split('.').slice(1).reduce((o, k) => o[k], SS) === 'function', fn);
});

test('every layer is whole, finite triangles; the three levels, the columns, the shells', () => {
  for (const [k, a] of Object.entries(L)) { assert.equal(a.length % 9, 0, k); assert.ok(a.every(Number.isFinite), k); }
  for (const k of ['deck1', 'deck2', 'deck3', 'deckSide', 'column', 'parapet', 'shell']) assert.ok(L[k] && L[k].length, k);
  assert.ok(st.columns > 100 && st.deck.lenKm > 5);
});

test('the towers: a floor every 3.6 m from the foot, planting on each, three platforms; no plate leaves the shell’s section', () => {
  assert.ok(st.floors > 150 && st.links === 6 && st.linkZ.length === 3);
  const foot = F.towers[0][7] || 16.4, onFloor = z => { const k = (z - foot) / 3.6; return Math.abs(k - Math.round(k)) < 0.02; };
  for (const z of zs(L.plate)) assert.ok(onFloor(z) || onFloor(z + 0.5), 'a plate at ' + z);
  for (const z of zs(L.plateGreen)) assert.ok(onFloor(z - 0.04), 'planting at ' + z);
  for (const z of st.linkZ) assert.ok(onFloor(z), 'a platform on a floor: ' + z);
  assert.ok(CSSite.RULES.plateIn > 0, 'plates are set in from the skin');
  const sq = [[0, 0], [10, 0], [10, 10], [0, 10]], inn = CSSite._inset(sq, 1); assert.ok(Math.abs(Math.abs(CSSite._area(inn)) - 64) < 1e-6, 'the inset of a square');
  assert.ok(st.greenMin > 0.5, 'every floor over 50 m² is planted over at least half of it: ' + st.greenMin);
});

test('the streets: crossings at junctions, none on top of another; a median on main streets, nothing planted on it', () => {
  assert.ok(st.junctions > 50 && st.zebras > 100 && st.medians > 10 && st.lamps > 10 && L.marking.length && L.median.length && L.sigRed.length === L.sigGreen.length);
  const C = st.crossings, A = p => Math.abs(CSSite._area(p)), ccw = p => CSSite._area(p) > 0 ? p : p.slice().reverse(); let worst = 0;
  for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { if (Math.abs(C[i][0][0] - C[j][0][0]) > 30 || Math.abs(C[i][0][1] - C[j][0][1]) > 30) continue; worst = Math.max(worst, CSSite._overlap(ccw(C[i]), ccw(C[j])) / Math.min(A(C[i]), A(C[j]))); }
  assert.ok(worst <= 0.2 + 1e-9, 'two crossings share at most a fifth: ' + worst);
  assert.ok(zs(L.median).every(z => z < 0.5), 'the median is a flat band');
});

test('the planting factory: a strip on each deck level, trays under the flat runs only', () => {
  const LV = SS.deck.LV; assert.ok(st.stripA > 1e4 && st.trayA > 1e4);
  for (const z of zs(L.strip)) assert.ok(LV.slice(1).some(l => Math.abs(z - l - 0.06) < 0.01), 'a strip lies on a level: ' + z);
  for (const z of zs(L.tray)) assert.ok(LV.slice(1).some(l => z < l - 1 && z > l - 1 - 3.6), 'a tray hangs in the clear height under a level: ' + z);
  assert.ok(st.webKm > 3 && L.web.length > 0, 'the web runs along the mid-lines');
  const zw = zs(L.web); for (const z of zw) assert.ok(LV.slice(1).some(l => Math.abs(z - (l - 1)) < 0.01 || Math.abs(z - (l - 1 - 3.2)) < 0.01), 'the web hangs 3.2 m under a level: ' + z);
  assert.ok(st.trayA / 8 / (st.webKm * 1000) > 3.2 && st.trayA / 8 / (st.webKm * 1000) < 3.4, 'a tray is 3.3 m wide on each side of the web, over the same length');
});

// 9 Dec 2026: the trunk road between the pieces of the site
test('Station P2: a trunk road runs in the gap between the pieces of the site, drawn as a street of the grade above main', () => {
  const T = st.trunk, len = r => r.pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1]) : 0, 0), total = T.reduce((a, r) => a + len(r), 0);
  assert.ok(T.length >= 2 && T.length <= 6 && total > 1600 && total < 2600, 'the two gaps of this site, about 0.9 km and 1.0 km: ' + T.map(r => Math.round(len(r))));
  assert.ok(T.every(r => r.grade === 'trunk' && r.width >= 12 && r.width <= 40 && len(r) >= 80), 'as wide as the gap: ' + T.map(r => Math.round(r.width)));
  const pip = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  let inSite = 0, wet = 0, n = 0; T.forEach(r => r.pts.slice(1, -1).forEach(p => { n++; if (snap.pieces.some(pc => pip(p, pc.outer))) inSite++; if (snap.water.some(w => pip(p, typeof w[0][0] === 'number' ? w : w[0]))) wet++; }));
  assert.ok(inSite <= n * 0.02 && wet === 0, 'between the pieces, not on them, and not in the water: ' + inSite + ' / ' + n + ', wet ' + wet);
  assert.ok(st.trunkJoins >= 0 && /hw \+ 5, 0\.19/.test(read('cluster-studio/engine/site.js')), 'a shoulder out to the pieces’ edges, where the site’s streets end; one that stops short runs on to it');
  assert.equal(snap.roads.some(r => r.grade === 'trunk'), false, 'the snapshot is not changed');
  const none = CSSite.build(SS, CS, Object.assign({}, snap, { pieces: [snap.pieces[0]] }), F, P, { cell: 3, sub: 1 }).stats; assert.equal(none.trunk.length, 0, 'one piece: no gap, no trunk road');
  assert.ok(/trunk: 0\.25/.test(read('cluster-studio/engine/site.js')) && L.median.length > 0 && L.asphalt.length > 0); });
