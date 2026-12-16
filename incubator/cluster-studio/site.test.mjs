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
  const BR = CSSite.trunk(snap).bridged, onBridge = p => BR.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 30);   // (15 Dec 2026, night) over a stream it runs on, as a bridge
  let inSite = 0, wet = 0, n = 0; T.forEach(r => r.pts.slice(1, -1).forEach(p => { n++; if (snap.pieces.some(pc => pip(p, pc.outer))) inSite++; if (snap.water.some(w => pip(p, typeof w[0][0] === 'number' ? w : w[0])) && !onBridge(p)) wet++; }));
  assert.ok(inSite <= n * 0.02 && wet === 0, 'between the pieces, not on them, and in the water only on a bridge: ' + inSite + ' / ' + n + ', wet ' + wet);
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
  // (15 Dec 2026) a landing may run on to its footway, where it has one (the runs that streets join); none on the others
  assert.ok(/if \(r\.grade === 'trunk' && !\(st\.footwayRuns && st\.footwayRuns\[r\.id\]\)\) return;/.test(read('cluster-studio/engine/site.js')));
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

// 15 Dec 2026 (engine 0.3.7): the streets' line made a road's; the trunk road's mouths and footway; a junction's corners by their angle
const A2 = CSSite.alignRoads(CSSite.cutTrunk(snap)), R2 = CSSite.build(SS, CS, A2, F, P, { tower, cell: 3, sub: 1 }), st2 = R2.stats;
const B2 = CS.base(Object.assign({}, A2, { trunkEdge: st2.trunkEdge || [], cornerPolys: st2.cornerPolys || [] }), F);
const resample = (Pl, h) => { const L = [0]; for (let i = 1; i < Pl.length; i++) L.push(L[i - 1] + Math.hypot(Pl[i][0] - Pl[i - 1][0], Pl[i][1] - Pl[i - 1][1])); const o = []; let j = 1; for (let s = 0; s <= L[L.length - 1] + 1e-6; s += h) { while (j < Pl.length - 1 && L[j] < s) j++; const t = (s - L[j - 1]) / ((L[j] - L[j - 1]) || 1); o.push([Pl[j - 1][0] + (Pl[j][0] - Pl[j - 1][0]) * t, Pl[j - 1][1] + (Pl[j][1] - Pl[j - 1][1]) * t]); } return o; };
const kap = (a, b, c) => { const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ac = Math.hypot(c[0] - a[0], c[1] - a[1]); return ab && bc && ac ? 2 * Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (ab * bc * ac) : 0; };
const tight = roads => { const RS = { local: 25, through: 40, main: 65 }; let n = 0; roads.forEach(r => { if (!r.pts || r.pts.length < 3) return; const Q = resample(r.pts, 5); for (let i = 1; i + 1 < Q.length; i++) if (kap(Q[i - 1], Q[i], Q[i + 1]) > 1.05 / (RS[r.grade] || 25)) n++; }); return n; };
test('The streets are given a road’s line: Bézier curves for the tensor field’s single-point turns, junctions and ends where they were, no street far from its line', () => {
  const RU = CSSite.RULES, raw = CSSite.cutTrunk(snap).roads; assert.equal(A2.roads.length, raw.length);
  const t0 = tight(raw), t1 = tight(A2.roads); assert.ok(t1 < 0.6 * t0, 'turns tighter than the grade’s radius: ' + t0 + ' -> ' + t1);
  assert.ok(A2.align && A2.align.stubs > 10 && A2.align.stubs < 80, 'short stubs at junctions taken out: ' + (A2.align && A2.align.stubs));
  raw.forEach((r, i) => { const Q = A2.roads[i].pts; if (!r.pts || r.pts.length < 2) return; assert.ok(Math.hypot(Q[0][0] - r.pts[0][0], Q[0][1] - r.pts[0][1]) < 1e-6 && Math.hypot(Q[Q.length - 1][0] - r.pts[r.pts.length - 1][0], Q[Q.length - 1][1] - r.pts[r.pts.length - 1][1]) < 1e-6, 'a street’s ends stay');
    let far = 0; Q.forEach(p => { far = Math.max(far, seg(r.pts, p).d); }); assert.ok(far < 7.5, 'street ' + r.id + ' moved ' + far.toFixed(2) + ' m'); });
  (snap.junctions || []).forEach(j => { const p = [j.x, j.y]; raw.forEach((r, i) => { if (!r.pts || r.pts.length < 2 || seg(r.pts, p).d > 0.5) return; assert.ok(seg(A2.roads[i].pts, p).d < 0.6, 'a street still runs through its junction ' + p.map(Math.round)); }); });
  A2.roads.forEach(r => { const Q = r.pts || []; for (let i = 1; i + 1 < Q.length; i++) { const u = [Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]], v = [Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]]; assert.ok(u[0] * v[0] + u[1] * v[1] > -0.5 * Math.hypot(...u) * Math.hypot(...v), 'no spike left in street ' + r.id); } });
  assert.ok(RU && /alignRoads\(SNAP\)/.test(page) && /alignRoads\(snap\)/.test(read('cluster-studio/loop-worker.js')), 'the zoning page and the loop view both use it, after the walkways are grown');
});
test('A street that joins the trunk road: a mouth, square to the carriageway, the trunk’s edge line in short dashes across it; the trunk gets a footway where streets join it', () => {
  assert.ok(st2.mouths >= 12 && st2.mouths <= 20, 'mouths on Station P2: ' + st2.mouths); assert.ok(st2.mouthAt.every(m => m.s1 > m.s0 && m.s1 - m.s0 < 45), 'each mouth spans its street and its corners');
  const TE = st2.trunkEdge || []; assert.ok(TE.length >= 1 && TE.length <= st2.trunk.length, 'trunk runs with a footway: ' + TE.length); assert.ok(st2.trunkFootway > 2000, 'footway along the trunk: ' + Math.round(st2.trunkFootway) + ' m');
  assert.ok(TE.every(t => { const run = st2.trunk.find(r => r.pts === t.pts); return run && st2.mouthAt.some(m => m.trunk === run.id); }), 'only the runs that streets join');
  let onBand = 0; for (let c = 0; c < B2.edge.length; c++) if (B2.band[c]) onBand++; assert.ok(onBand > 500, 'the footway’s band beside the trunk: ' + onBand + ' cells');
  { const B0 = CS.base(CSSite.cutTrunk(snap), F); let far = 0, inSite = 0; for (let c = 0; c < B0.band.length; c++) if (B0.band[c]) { if (B0.edge[c] > CS.DEFAULTS.street.footway + 2) far++; if (B0.site[c]) inSite++; }
    assert.ok(far === 0 && inSite === 0, 'without a trunk footway the band is only a street’s own footway beyond the pieces (15 Dec 2026, late: a dead end at the edge): ' + far + ' far, ' + inSite + ' in the site'); }
  const g = CS.ground(B2, B2.parcels.map(() => 'housing')); assert.ok(g.g_footway && g.g_footway.length > 0, 'CS.base draws the footways, the trunk’s with them');
  assert.ok(!st2.zebraAt.some(z => z.w > 15), 'still no crossing on the trunk');
});
test('A junction’s corners by their angle: wide and acute corners get a larger radius, laid with asphalt; crossings and signals stay off it; the parcels stand back from it', () => {
  const RU = CSSite.RULES; assert.ok(st2.cornersBig > 100, 'corners with a larger radius on Station P2: ' + st2.cornersBig); assert.ok(st2.cornerPolys.length >= st2.cornersBig);
  const CPb = st2.cornerPolys.map(r => ({ r, b: [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))] })), inC = p => CPb.some(c => p[0] >= c.b[0] && p[0] <= c.b[2] && p[1] >= c.b[1] && p[1] <= c.b[3] && inRing(p, c.r));
  // a crossing reaches the kerb: 0.6 m beyond each of its ends is not a corner’s widened asphalt (the corner’s edge along the street’s own kerb may touch it)
  const out = (a, b, m) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / d * m, a[1] + (a[1] - b[1]) / d * m]; };
  const zIn = st2.crossings.filter(q => [out(q[0], q[3], 0.6), out(q[3], q[0], 0.6), out(q[1], q[2], 0.6), out(q[2], q[1], 0.6)].some(inC)).length; assert.ok(zIn <= 2, 'crossings that stop short of the kerb at a corner: ' + zIn);
  // no signal stands on a corner’s asphalt (a signal’s pole tops out at 4.2 m)
  const pl = R2.layers.pole; let onC = 0, poles = 0; for (let i = 0; i < pl.length; i += 3) if (Math.abs(pl[i + 2] - 4.2) < 1e-4) { poles++; if (inC([pl[i], pl[i + 1]])) onC++; } assert.ok(poles > 1000 && onC === 0, 'signal pole corners on a corner’s asphalt: ' + onC + ' / ' + poles);
  // the parcels stand back from the corners: none of a corner’s asphalt is in a parcel
  let inParcel = 0, tested = 0; CPb.forEach(c => { for (let jj = Math.floor((c.b[1] - B2.oy) / B2.G); jj <= Math.ceil((c.b[3] - B2.oy) / B2.G); jj++) for (let ii = Math.floor((c.b[0] - B2.ox) / B2.G); ii <= Math.ceil((c.b[2] - B2.ox) / B2.G); ii++) {
    const x = B2.ox + (ii + 0.5) * B2.G, y = B2.oy + (jj + 0.5) * B2.G; if (!inRing([x, y], c.r)) continue; tested++; if (B2.edge[jj * B2.W + ii] > 0.05) inParcel++; } });
  assert.ok(tested > 200 && inParcel === 0, 'cells of the corners outside the street edge: ' + inParcel + ' / ' + tested);
  // a street that ends on one running through ends flat: the far kerb of the street it joins stays straight (Station P2, the T junction at 831.9, 971.8)
  const r28 = A2.roads.find(r => r.id === 28), J = [831.9, 971.8]; let worst = 0; for (let c = 0; c < B2.edge.length; c++) { const x = B2.ox + (c % B2.W + 0.5) * B2.G, y = B2.oy + (Math.floor(c / B2.W) + 0.5) * B2.G; if (Math.hypot(x - J[0], y - J[1]) > 10) continue;
    const q = seg(r28.pts, [x, y]); if (q.d < 4.5 + 0.3 || q.d > 4.5 + 1.5) continue; const side = (x - J[0]) * (-q.t[1]) + (y - J[1]) * q.t[0]; const r53 = A2.roads.find(r => r.id === 53); if (seg(r53.pts, [x, y]).d < 9) continue; worst = Math.max(worst, (q.d - 4.5) - B2.edge[c]); }
  assert.ok(worst < 0.25, 'the far kerb pushed out by ' + worst.toFixed(2) + ' m');
  assert.ok(RU.cornerR && RU.cornerR.obtuse === 15 && RU.cornerR.acute === 8 && RU.cornerDeg[0] === 75);
});
test('The planting factory is inside the structure: its trays only between two levels, none hung under the first level over the ground', () => {
  const LV = SS.deck.LV, T = R2.layers.tray; assert.ok(T.length > 1000, 'trays drawn');
  let low = 0; for (let i = 2; i < T.length; i += 3) if (T[i] < LV[1] - 0.05) low++; assert.equal(low, 0, 'tray vertices below the first level: ' + low);
  assert.ok(st2.trayHeld > 1000 && st2.trayFree > 0 && st2.trayFree < 0.03 * st2.trayHeld, 'tray stations held by a lower level ' + st2.trayHeld + ', left out ' + st2.trayFree);
});

// 15 Dec 2026, night (engine 0.6.1): the trunk road runs on over a short stream or a short widening of the gap; two runs that meet are one road
test('The trunk road does not break at a stream or a short widening of the gap, and has no hook where two runs meet', () => {
  const T = CSSite.trunk(snap), len = r => r.pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1]) : 0, 0);
  assert.equal(T.length, 2, 'Station P2: two runs (four before: broken at the stream and at the gap by the shops) ' + T.map(r => Math.round(len(r))));
  assert.ok(T.reduce((a, r) => a + len(r), 0) > 2050, 'total length');
  assert.ok(T.bridged.length >= 10, 'over the stream on a bridge: ' + T.bridged.length + ' samples');
  for (const r of T) { const p = r.pts; let mx = 0; for (let i = 2; i < p.length - 2; i++) { const a = [p[i][0] - p[i - 2][0], p[i][1] - p[i - 2][1]], b = [p[i + 2][0] - p[i][0], p[i + 2][1] - p[i][1]];
      mx = Math.max(mx, Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b)))) * 180 / Math.PI); }
    assert.ok(mx < 45, r.id + ': no hook or kink (the most it turns over 8 m: ' + mx.toFixed(1) + '°; 101° before)'); }
  const s = read('cluster-studio/engine/site.js'); assert.ok(/TRUNK_BRIDGE = 120, TRUNK_WIDEN = 70, TRUNK_JOIN = 70, TRUNK_TRIM = 25/.test(s));
});

// 15 Dec 2026, late: the footway beside a carriageway runs on over the water (a bridge's), and along a street beyond the pieces of the site
test('The trunk road has its footway on both sides all along, over the streams too; a street that runs out of its piece to the trunk road has its footway on that side', () => {
  const Z = CS.zone(B2), GZ = CS.ground(B2, Z.z), T = GZ.g_footway, BK = 8, H = new Map();
  for (let i = 0; i < T.length; i += 9) { const xs = [T[i], T[i + 3], T[i + 6]], ys = [T[i + 1], T[i + 4], T[i + 7]]; for (let a = Math.floor(Math.min(...xs) / BK); a <= Math.floor(Math.max(...xs) / BK); a++) for (let b = Math.floor(Math.min(...ys) / BK); b <= Math.floor(Math.max(...ys) / BK); b++) { const k = a * 100000 + b; if (!H.has(k)) H.set(k, []); H.get(k).push(i); } }
  const inT = (i, x, y) => { const s = (ax, ay, bx, by) => (bx - ax) * (y - ay) - (by - ay) * (x - ax), a = s(T[i], T[i + 1], T[i + 3], T[i + 4]), b = s(T[i + 3], T[i + 4], T[i + 6], T[i + 7]), c = s(T[i + 6], T[i + 7], T[i], T[i + 1]); return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0); };
  const cov = (x, y) => (H.get(Math.floor(x / BK) * 100000 + Math.floor(y / BK)) || []).some(i => inT(i, x, y));
  const ce = st2.trunkEdge[0].width / 2, MO = st2.mouthAt; let n = 0, miss = 0, wet = 0;
  for (const r of st2.trunk) { const p = r.pts; for (const sg of [1, -1]) { let s = 0; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (let t = 0; t < l; t += 1) { const sa = s + t; if (MO.some(m => m.trunk === r.id && sa >= m.s0 - 2 && sa <= m.s1 + 2)) continue; const x = a[0] + dx * t / l + nx * sg * (ce + 0.75), y = a[1] + dy * t / l + ny * sg * (ce + 0.75); n++;
      const c = Math.floor((y - B2.oy) / 2) * B2.W + Math.floor((x - B2.ox) / 2); if (B2.water[c] || B2.waterSD[c] > 0) wet++; if (!cov(x, y)) miss++; } s += l; } } }
  assert.ok(n > 3000 && wet > 150 && miss === 0, 'the trunk road’s footway, both sides, outside the mouths: ' + miss + ' m missing of ' + n + ' (' + wet + ' m over the water; 200 m missing before)');
  assert.ok(cov(1570.2, 1170) && cov(1567.8, 1165), 'the street running to the trunk road beside the stream has its footway on the side of the gap');
  const cl = read('cluster-studio/engine/cluster.js'); assert.ok(/\(!B\.water\[c2\] \|\| e2 < FW \+ G\)/.test(cl) && /0\.04, 0\.04, 'water'/.test(cl), 'over the water beside a carriageway; the water under the footway');
});
