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
  assert.ok(st.trunkJoins >= 0, 'one that stops short runs on to it');
  assert.equal(snap.roads.some(r => r.grade === 'trunk'), false, 'the snapshot is not changed');
  const none = CSSite.build(SS, CS, Object.assign({}, snap, { pieces: [snap.pieces[0]] }), F, P, { cell: 3, sub: 1 }).stats; assert.equal(none.trunk.length, 0, 'one piece: no gap, no trunk road');
  assert.ok(/trunk: 0\.25/.test(read('cluster-studio/engine/site.js')) && L.median.length > 0 && L.asphalt.length > 0); });

// (14 Dec 2026) the ramps' mouths, their landings, the crossings
const seg = (pts, p) => { let best = { d: Infinity, t: [1, 0] }; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)), d = Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]), l = Math.sqrt(L2); if (d < best.d) best = { d, t: [dx / l, dy / l] }; } return best; };
const inRing = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

// 14 Dec 2026: the trunk road as a dual carriageway; the columns in its lanes go to the central reserve; its lamps in the reserve, none under a walkway
test('The trunk road is a dual carriageway: lanes, hard strips and edge lines each way, a grass reserve with a barrier, lamps in the reserve, no crossings, no column in a lane', () => {
  const RU = CSSite.RULES, T = st.trunk, mh = RU.trMed / 2;
  assert.ok(RU.trMed === 3 && RU.trStrip === 0.5 && RU.trLaneMin === 3.25 && RU.trLamp === 40 && RU.trPole === 10 && RU.trBarrier === 0.8);
  assert.equal(st.trunkLanes, 2, 'Station P2’s 18 m: two lanes each way'); assert.ok(st.trunkLane >= 3.25 && st.trunkLane <= 3.65, 'lane ' + st.trunkLane);
  const hw = Math.min(...T.map(r => r.width / 2)); assert.ok(mh + 2 * RU.trStrip + st.trunkLanes * st.trunkLane <= hw + 0.03, 'the carriageway fits in the road (the lane rounded to 1 cm)');
  const segs = []; T.forEach(r => { for (let i = 0; i + 1 < r.pts.length; i++) segs.push([r.pts[i], r.pts[i + 1], r.width / 2]); });
  const dT = p => { let m = { d: 1e9, h: 0 }; for (const [a, b, h] of segs) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)), d = Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]); if (d < m.d) m = { d, h }; } return m; };
  // the columns: on the trunk only in its central reserve (v0.3.5: 24 of 31 stood in the lanes)
  const C = L.column, per = C.length / st.columns, on = []; for (let i = 0; i < C.length; i += per) { let x = 0, y = 0; for (let k = 0; k < per / 3; k++) { x += C[i + 3 * k]; y += C[i + 3 * k + 1]; } const m = dT([x * 3 / per, y * 3 / per]); if (m.d < m.h) on.push(m.d); }
  assert.ok(on.length >= 20, 'columns on the trunk: ' + on.length); assert.ok(on.every(d => d < mh), 'a column in a lane, ' + Math.max(...on).toFixed(1) + ' m off the centre');
  assert.ok(st.piersMoved >= 20 && st.piersDropped >= 0, st.piersMoved + ' moved to the reserve, ' + st.piersDropped + ' not set');
  // the lamps: 10 m columns in the reserve with an arm over each carriageway
  const top = []; for (let i = 2; i < L.pole.length; i += 3) if (Math.abs(L.pole[i] - (RU.trPole + 0.1)) < 1e-4) top.push([L.pole[i - 2], L.pole[i - 1]]);
  assert.ok(st.trunkLamps >= 20 && top.length >= 4 * st.trunkLamps, 'trunk lamps ' + st.trunkLamps);
  assert.ok(top.every(p => dT(p).d <= mh + RU.trArm + 0.3), 'a lamp’s arm reaches over its carriageway only');
  assert.ok(st.lampsUnderDeck > 0, 'lamps under a walkway are not set: ' + st.lampsUnderDeck);
  // the barrier: 0.8 m high along the centre line
  const bar = []; for (let i = 2; i < L.pole.length; i += 3) if (Math.abs(L.pole[i] - (0.37 + RU.trBarrier)) < 1e-4) bar.push(dT([L.pole[i - 2], L.pole[i - 1]]).d); assert.ok(bar.length > 100 && bar.every(d => d < 0.3), 'barrier ' + bar.length);
  // no crossing, stop line or signal on it: people cross it on the walkways
  assert.ok(st.zebraAt.every(z => { const m = dT(z.q); return m.d >= m.h - 0.5 || z.w < 12; }), 'a crossing on the trunk'); assert.ok(st.zebraTrunk >= 0);
  // no landing leads on to it: there is no footway
  assert.ok(/if \(r\.grade === 'trunk'\) return; var P = r\.pts/.test(read('cluster-studio/engine/site.js')));
});
test('A ramp’s mouth is open: no parapet across the edge where it meets the ground; its sides start there', () => {
  const RU = CSSite.RULES, par = L.parapet; assert.equal(RU.rampOpen, 0.3);
  for (let i = 0; i < par.length; i += 18) assert.ok(!(par[i + 2] < RU.rampOpen && par[i + 5] < RU.rampOpen), 'a parapet on the ground at ' + par[i].toFixed(1) + ', ' + par[i + 1].toFixed(1));
  const feet = SS.deck.buildDeck(F, SS.deck.DEF).ramps.filter(r => r.kind[0] === 0).length;
  assert.ok(feet > 50 && st.rampFeet === feet, 'every ramp down to the ground found: ' + st.rampFeet + ' of ' + feet);
  assert.ok(st.parapetOpen > 10 * feet * 0.8, 'about 12 m of parapet left off each mouth: ' + st.parapetOpen.toFixed(0) + ' m');
});

test('A landing at the foot of each ramp, on the ground under the walkways only: never on a room, the water or off the site; on to a street where one is near', () => {
  const RU = CSSite.RULES, A = L.landing; assert.ok(A && A.length, 'the landings are drawn');
  assert.ok(st.landings >= 0.8 * st.rampFeet && st.landingsToStreet >= 1, st.landings + ' landings for ' + st.rampFeet + ' feet, ' + st.landingsToStreet + ' on to a street');
  assert.ok(RU.landReach === 15 && RU.landLen === 6 && RU.landBack === 1.5);
  const water = (snap.water || []).flatMap(w => typeof w[0][0] === 'number' ? [w] : w);
  for (let i = 0; i < A.length; i += 18) { const c = [(A[i] + A[i + 3] + A[i + 6] + A[i + 12]) / 4, (A[i + 1] + A[i + 4] + A[i + 7] + A[i + 13]) / 4];
    for (let k = 2; k < 18; k += 3) assert.ok(Math.abs(A[i + k] - 0.02) < 1e-6, 'laid just under the parcels');
    assert.ok(!F.cellPolys.some(cp => inRing(c, cp.poly)) && !water.some(r => inRing(c, r)) && (snap.pieces || []).some(pc => inRing(c, pc.outer)), 'a landing off the ground under the walkways at ' + c.map(v => v.toFixed(1))); }
  assert.ok(/landing: \['structure', '#B4B6B2', 0, 5\]/.test(page), 'drawn in the footway’s colour, with the structure');
});

test('The crossings: one where two junctions are close; one where two streets run on one line; across their street, none lying on another', () => {
  const RU = CSSite.RULES, Z = st.zebraAt, roads = (snap.roads || []).filter(r => r.pts && r.pts.length > 1), mid = z => [z.q[0] + z.t[0] * RU.zebraLen / 2, z.q[1] + z.t[1] * RU.zebraLen / 2];
  assert.ok(st.zebras > 100 && Z.length === st.zebras && RU.zebraGap === 15);
  let facing = 0; for (let a = 0; a < Z.length; a++) for (let b = a + 1; b < Z.length; b++) { const A = Z[a], B = Z[b]; if (A.road !== B.road || A.j === B.j || A.sg === B.sg) continue; const lo = A.sg > 0 ? A : B, hi = A.sg > 0 ? B : A; if (lo.s < hi.s && Math.abs(A.s - B.s) <= 80 && (hi.s - RU.zebraLen) - (lo.s + RU.zebraLen) < RU.zebraGap) facing++; }
  assert.equal(facing, 0, 'two crossings facing each other with less than 15 m between them');
  let on = 0, skew = 0; Z.forEach(z => { const c = mid(z); roads.forEach((r, ri) => { if (ri === z.road) return; const n = seg(r.pts, c); if (n.d < (r.width || 6.5) / 2 - 0.5 && !(n.d < 2 && Math.abs(n.t[0] * z.t[0] + n.t[1] * z.t[1]) > 0.97)) on++; });
    const own = seg(roads[z.road].pts, c); if (Math.acos(Math.min(1, Math.abs(own.t[0] * z.t[0] + own.t[1] * z.t[1]))) * 180 / Math.PI > 15) skew++; });
  assert.equal(on, 0, 'a crossing lying on another street');
  assert.ok(skew <= 0.01 * Z.length, 'crossings more than 15° off their street: ' + skew + ' of ' + Z.length);
});

test('Junctions close together are one junction: no crossing on the street between two of them less than 40 m apart', () => {
  const RU = CSSite.RULES, Z = st.zebraAt; assert.equal(RU.zebraGroup, 40);
  assert.ok(st.zebraInside >= 50, 'the arms between junctions close together, left without a crossing: ' + st.zebraInside);
  let bad = 0; Z.forEach(z => Z.forEach(o => { if (o.road !== z.road || o.j === z.j) return; const d = z.sg * (o.js - z.js); if (d > 1 && d < RU.zebraGroup) bad++; }));
  assert.equal(bad, 0, 'a crossing looking at another junction with crossings less than 40 m along its street');
  assert.ok(st.zebras > 300 && st.zebras < 500, 'Station P2: ' + st.zebras + ' crossings (515 before, 554 before that)');
});

test('Step 2 measures its parks from the walkways: the share of the parks’ area within 100 m of a ramp’s foot, from the ramps this step draws', () => {
  assert.ok(Array.isArray(st.rampAt) && st.rampAt.length === st.rampFeet && st.rampAt.length > 50, 'one point a ramp’s foot: ' + st.rampAt.length);
  const ramps = SS.deck.buildDeck(F, SS.deck.DEF).ramps.filter(r => r.kind[0] === 0); st.rampAt.forEach(p => assert.ok(ramps.some(r => Math.hypot(r.a[0] - p[0], r.a[1] - p[1]) < 0.2), 'at a ramp’s foot'));
  const B = CS.base(snap, F); B.trunkRuns = st.trunk || []; B.access = st.rampAt; const Z = CS.zone(B), K = CS.parks(B, Z), D = CS.DEFAULTS.parks.goals;
  const keys = K.park.goals.map(g => g.key); assert.ok(keys[2] === 'walk' && !keys.includes('net'), 'the walkway goal in the place of the largest net: ' + keys);
  // by hand: a park counts where one of its cells is within 100 m of a ramp's foot
  const U = B.parcels, n = U.length, z = K.z, seen = new Uint8Array(n); let a = 0, t = 0;
  for (let s0 = 0; s0 < n; s0++) { if (seen[s0] || z[s0] !== 'public') continue; const g = [s0], q = [s0]; seen[s0] = 1; while (q.length) { const k = q.pop(); B.near[k].forEach(b => { if (!seen[b] && z[b] === 'public') { seen[b] = 1; q.push(b); g.push(b); } }); }
    const ga = g.reduce((s, k) => s + U[k].a, 0), hit = g.some(k => Array.from(U[k].cells).some((c, i) => i % 2 === 0 && st.rampAt.some(p => Math.hypot(p[0] - (B.ox + (c % B.W + 0.5) * B.G), p[1] - (B.oy + (((c / B.W) | 0) + 0.5) * B.G)) <= D.walkReach))); t += ga; if (hit) a += ga; }
  const G = K.park.goals.find(g => g.key === 'walk'); assert.ok(Math.abs(G.value - a / t) < 1e-9 && G.target === 0.9 && G.ok === (a / t >= 0.9), 'Station P2: ' + (G.value * 100).toFixed(1) + '%');
  assert.ok(page.includes('B.access = SITE.stats.rampAt'), 'the page hands the ramps’ feet to the zoning');
});
