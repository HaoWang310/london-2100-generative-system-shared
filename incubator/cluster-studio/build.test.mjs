// Cluster Studio · the buildings drawn floor by floor (engine/build.js) on the built-in site (8 Dec 2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const INC = fileURLToPath(new URL('../', import.meta.url)), read = f => readFileSync(INC + f, 'utf8');
const load = (f, name) => { const self = {}; new Function('self', 'module', read(f))(self, undefined); return self[name]; };
const SS = load('structure-studio/engine/structure.js', 'SS'), CS = load('cluster-studio/engine/cluster.js', 'CS'), CSBuild = load('cluster-studio/engine/build.js', 'CSBuild');
const page = read('cluster-studio/index.html'), P0 = Function('return ' + /const P = (\{[^}]*\});/.exec(read('structure-studio/index.html'))[1])();
const snap = JSON.parse(read('structure-studio/assets/station-p2.snapshot.json'));
const F = SS.buildStructure(SS.prepareSite(snap), P0, new Set()), B = CS.base(snap, F), Z = CS.zone(B), K = CS.parks(B, Z), M = CS.massing(B, K);
const R = CSBuild.build(CS, B, K, M, { cell: 1.6, every: 2 }), L = R.layers, st = R.stats, count = o => Object.values(o).reduce((a, b) => a + b, 0);

test('the page draws the buildings with engine/build.js, after the massing, in white slabs and coloured glass', () => {
  assert.ok(page.indexOf('engine/build.js') > page.indexOf('engine/cluster.js'), 'build.js is loaded after cluster.js');
  assert.match(page, /BUILD = CSBuild\.build\(CS, B, K, M,/);
  for (const u of ['office', 'housing', 'commercial']) { assert.match(page, new RegExp(u + "Slab: \\['" + u + "', WHITE")); assert.match(page, new RegExp(u + "Glass: \\['" + u + "', COL\\." + u)); }
});

test('every layer is whole, finite triangles; each use has slabs, glass and roofs', () => {
  for (const u of ['office', 'housing', 'commercial']) for (const k of ['Slab', 'Glass', 'Roof']) { const a = L[u + k]; assert.ok(a && a.length > 900 && a.length % 9 === 0, u + k); for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) assert.fail(u + k + ' has a value that is not a number'); }
});

test('the massing keeps its counts: one form per settlement of offices, per parcel of housing, per parcel of commerce', () => {
  assert.equal(count(st.officeKinds), new Set(M.office.map(t => t.cluster)).size);
  assert.equal(count(st.housingKinds), new Set(M.housing.map(t => t.parcel)).size);
  assert.ok(count(st.commercialKinds) > 0 && count(st.commercialKinds) <= K.z.filter(z => z === 'commercial').length);
  for (const k of Object.keys(st.officeKinds)) assert.ok(CSBuild.KINDS.office.includes(k)); for (const k of Object.keys(st.housingKinds)) assert.ok(CSBuild.KINDS.housing.includes(k));
});

test('floors stand on their levels: housing every 3.6 m, commerce every 4.6 m; an office as high as its massing', () => {
  const tops = (a, f) => { for (let i = 2; i < a.length; i += 3) { const k = a[i] / f; assert.ok(Math.abs(k - Math.round(k)) < 0.2 || Math.abs(a[i] / f - Math.round(a[i] / f) + 0.05 / f) < 0.2, 'z ' + a[i]); } };
  tops(L.housingRoof.map(v => v - 0.05), 3.6); tops(L.commercialRoof.map(v => v - 0.05), 2.3);   // (16 Dec 2026, night) commerce H climbs in half storeys of 4.6 m   // (15 Dec 2026, late) the storey of CS.DEFAULTS.mass.floorShop (was 4.5 here)
  let top = 0; for (let i = 2; i < L.officeSlab.length; i += 3) if (L.officeSlab[i] > top) top = L.officeSlab[i];
  const hi = Math.max(...M.office.map(t => t.h)); assert.ok(top <= hi + 1 && top > hi - 4.4, 'office top ' + top + ' against ' + hi + ' (15 Dec 2026, late: h is the top above the ground; the deck’s top was added to it, 17 m too high)');
  assert.ok(M.housing.every(t => t.h >= (t.low ? 4 : 6) * 3.6 - 1e-6), 'housing six floors at least, as drawn (a low block four)');
});

test('the lowest office terraces and the commerce come up to the structure and stop at its edge', () => {
  const G = B.G;
  for (const [name, a, zmax] of [['commerce', L.commercialGlass, 1e9], ['office', L.officeGlass, 7.3]]) { let on = 0, n = 0;
    for (let i = 0; i < a.length; i += 9) { if (Math.max(a[i + 2], a[i + 5], a[i + 8]) > zmax) continue; const x = (a[i] + a[i + 3] + a[i + 6]) / 3, y = (a[i + 1] + a[i + 4] + a[i + 7]) / 3, g = Math.floor((y - B.oy) / G) * B.W + Math.floor((x - B.ox) / G); n++; let deep = true; for (const d of [-B.W - 1, -B.W, -B.W + 1, -1, 0, 1, B.W - 1, B.W, B.W + 1]) if (!B.deck[g + d]) deep = false; if (deep) on++; }   // on the deck, not merely at its edge
    assert.ok(n > 100 && on / n < 0.01, name + ': ' + on + ' of ' + n + ' wall pieces stand well inside the deck'); }
});

// 9 Dec 2026: no floor of a building, and no planning mass, over a street; only the sky bridges and the walkway links cross
test('Station P2: buildings and masses keep off the streets', () => { const N = B.W * B.H, off = new Uint8Array(N); for (let i = 0; i < N; i++) off[i] = B.road[i] ? 0 : 1; const dIn = CS._edt(off, B.W, B.H);
  const mid = (a, q) => { const x = (a[q] + a[q + 3] + a[q + 6]) / 3, y = (a[q + 1] + a[q + 4] + a[q + 7]) / 3, i = Math.floor((x - B.ox) / B.G), j = Math.floor((y - B.oy) / B.G), c = j * B.W + i; return i >= 0 && j >= 0 && i < B.W && j < B.H && B.road[c] && dIn[c] >= 3 ? (a[q + 2] + a[q + 5] + a[q + 8]) / 3 : null; };   // 3 m inside the street's edge
  const over = (a, zMax) => { let n = 0; for (let q = 0; q < a.length; q += 9) { const z = mid(a, q); if (z !== null && z < zMax) n++; } return n; };
  for (const k of ['officeSlab', 'officeGlass', 'officeRoof', 'housingSlab', 'housingGlass', 'housingRoof', 'commercialSlab', 'commercialGlass', 'commercialRoof']) if (L[k]) assert.equal(over(L[k], 20), 0, k + ': a floor under 20 m over a street');
  for (const k of ['office', 'officeTop', 'commercial', 'commercialTop', 'housing', 'roof', 'terrace1', 'terrace2', 'terrace3']) if (M.layers[k]) assert.equal(over(M.layers[k], 1e9), 0, 'mass ' + k + ' over a street');
  assert.ok(over(M.layers.bridgeOffice, 1e9) + over(M.layers.bridgeHousing, 1e9) > 0 && over(M.layers.bridgeOffice, 20) === 0, 'the sky bridges do cross, high up');
  assert.ok(B.dRoad && B.dRoad.length === N && /Math\.min\(v, rd\[q\]\)/.test(read('cluster-studio/engine/build.js'))); });

test('Station P2: the offices\' terraces stay on their own ground, meet the structure only where the building is near it, and leave no crumbs (15 Dec 2026)', () => {
  const use = new Array(B.W * B.H).fill(null); B.parcels.forEach((u, i) => { for (const c of u.cells) use[c] = K.z[i]; });
  let low = 0, out = 0, water = 0, other = 0, far = 0; const dO = (() => { const m = new Uint8Array(B.W * B.H); for (let c = 0; c < m.length; c++) m[c] = use[c] === 'office' ? 1 : 0; return CS._edt(m, B.W, B.H); })();
  for (const k of ['officeSlab', 'officeGlass', 'officeRoof']) { const a = L[k]; for (let q = 0; q < a.length; q += 9) { const z = (a[q + 2] + a[q + 5] + a[q + 8]) / 3; if (z >= 7.3) continue; const ar = Math.abs((a[q + 3] - a[q]) * (a[q + 7] - a[q + 1]) - (a[q + 6] - a[q]) * (a[q + 4] - a[q + 1])) / 2; if (ar < 1e-6) continue;
    const x = (a[q] + a[q + 3] + a[q + 6]) / 3, y = (a[q + 1] + a[q + 4] + a[q + 7]) / 3, c = Math.floor((y - B.oy) / B.G) * B.W + Math.floor((x - B.ox) / B.G); low += ar;
    if (B.water[c]) water += ar; else if (!B.site[c]) { if (dO[c] > 4) out += ar; } else if (use[c] && use[c] !== 'office') other += ar; if (dO[c] > 16) far += ar; } }
  assert.ok(low > 20000, 'low office floors ' + low); assert.ok(out < 40, 'outside the site ' + out); assert.ok(water < 40, 'over water ' + water); assert.ok(other < 40, 'on another use ' + other); assert.equal(far, 0, 'further than 16 m from office land');
  const src = read('cluster-studio/engine/build.js'); assert.match(src, /NEAR \+ v - dd\[q\]/); assert.match(src, /NEAR - 3 \* \(k - 1\) \+ v - Math\.max\(dd\[q\], \(k === 2 \? d2 : d3\)\[q\] - 1\)/);   // (17 Dec 2026) the third and fourth terraces meet the upper levels, where the structure has them assert.match(src, /crumbs\(F, Gl, gr, CRUMB\)/); assert.match(src, /bil\(B, E\.deck, x, y\)/);
});

// 17 Dec 2026 (0.7.5): the office terraces meet the structure at all three of its levels; the farmland and the parks take their own forms
test('Station P2: the office terraces meet the structure at 7.2 m, and at 11.8 and 16.4 m where it has those levels; they stop at its edge', () => {
  const self = {}; for (const f of ['structure-studio/engine/structure.js', 'structure-studio/engine/deck.js', 'structure-studio/engine/tower.js', 'cluster-studio/engine/site.js']) new Function('self', 'module', read(f))(self, undefined);
  const S2 = self.SS, CSSite = self.CSSite, SITE = CSSite.build(S2, CS, snap, F, P0, { tower: CSSite.decodeTower(JSON.parse(read('structure-studio/assets/tower-model.json'))), cell: 3, sub: 1 });
  const R2 = CSBuild.build(CS, B, K, M, { cell: 1.6, every: 2, levels: SITE.layers }), L2 = R2.layers;
  const lvl = a => { const m = new Uint8Array(B.W * B.H); for (let t = 0; t + 8 < a.length; t += 9) { const [ax, ay, , bx, by, , cx, cy] = a.slice(t, t + 9), d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue;   // the cells inside the level's triangles
      for (let j = Math.max(0, Math.floor((Math.min(ay, by, cy) - B.oy) / B.G)); j <= Math.min(B.H - 1, Math.floor((Math.max(ay, by, cy) - B.oy) / B.G)); j++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx, cx) - B.ox) / B.G)); i <= Math.min(B.W - 1, Math.floor((Math.max(ax, bx, cx) - B.ox) / B.G)); i++) {
        const x = B.ox + (i + 0.5) * B.G, y = B.oy + (j + 0.5) * B.G, l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (l1 >= -0.05 && l2 >= -0.05 && l1 + l2 <= 1.05) m[j * B.W + i] = 1; } } return CS._edt(m, B.W, B.H); };
  const m = new Uint8Array(B.W * B.H); for (let c = 0; c < m.length; c++) m[c] = B.deck[c] ? 1 : 0; const dk = CS._edt(m, B.W, B.H), D2 = lvl(SITE.layers.deck2), D3 = lvl(SITE.layers.deck3);
  const meet = (Lr, lo, hi, D) => { let at = 0, away = 0, deep = 0; const a = Lr.officeRoof;
    for (let q = 0; q < a.length; q += 9) { const z = (a[q + 2] + a[q + 5] + a[q + 8]) / 3; if (z < lo || z > hi) continue; const x = (a[q] + a[q + 3] + a[q + 6]) / 3, y = (a[q + 1] + a[q + 4] + a[q + 7]) / 3, c = Math.floor((y - B.oy) / B.G) * B.W + Math.floor((x - B.ox) / B.G);
      const ar = Math.abs((a[q + 3] - a[q]) * (a[q + 7] - a[q + 1]) - (a[q + 6] - a[q]) * (a[q + 4] - a[q + 1])) / 2; if (dk[c] <= 6 && !B.deck[c]) { if (!D || D[c] <= 12) at += ar;   /* metres (18 Dec 2026: the engine doubled them, and so did this) */ else away += ar; } if (B.deck[c] && [-B.W, -1, 1, B.W].every(d => B.deck[c + d])) deep += ar; }
    return { at, away, deep }; };
  const w = meet(L2, 7.0, 7.5), a2 = meet(L2, 11.5, 12.1, D2), a3 = meet(L2, 16.1, 16.7, D3), b2 = meet(L, 11.5, 12.1, D2), b3 = meet(L, 16.1, 16.7, D3);
  assert.ok(w.at > 150 && w.deep < 40, '7.2 m: ' + JSON.stringify(w));
  assert.ok(a2.at > b2.at + 200 && a3.at >= b3.at, 'at 11.8 m they reach the structure where it has its second level (on P2 the third, 16.4 m, is only round the towers, away from the offices): ' + Math.round(b2.at) + ' -> ' + Math.round(a2.at) + ', ' + Math.round(b3.at) + ' -> ' + Math.round(a3.at) + ' m²');
  assert.ok(a2.away <= b2.away + 1 && a3.away <= b3.away + 1 && a2.deep < 40 && a3.deep < 40, 'and only there, stopping at its edge: ' + JSON.stringify([a2, a3]));
  const src = read('cluster-studio/engine/build.js'); assert.match(src, /k < 4 \? 7\.2 \+ \(k - 2\) \* 4\.6 : 16\.4 \+ \(k - 4\) \* FO/); assert.match(page, /levels: SITE && SITE\.layers/);
});

test('Station P2: farmland, productive landscape and parks have their forms, on their own parcels, finite', () => {
  const s = st.land; assert.ok(s && s.ridges > 10 && s.glasshouses > 5 && s.terraces > 5 && s.lakes > 0 && s.paths > 5 && s.trees > 30, JSON.stringify(s));
  const zAt = (x, y) => { const c = Math.floor((y - B.oy) / B.G) * B.W + Math.floor((x - B.ox) / B.G); for (let i = 0; i < B.parcels.length; i++) if (B.parcels[i].cells.includes(c)) return K.z[i]; return null; };
  const own = { ridge: ['farm', 'agripark'], glasshouse: ['farm'], fieldStep: ['agripark'], parkLake: ['public'], parkPath: ['public'], treeCrown: ['public'], treeTop: ['public'] };
  for (const [k, uses] of Object.entries(own)) { const a = L[k]; assert.ok(a && a.length % 9 === 0 && a.length > 0, k); let off = 0, n = 0;
    for (let q = 0; q < a.length; q += 9 * 7) { for (let i = 0; i < 9; i++) if (!Number.isFinite(a[q + i])) assert.fail(k + ' not finite'); n++; const u = zAt((a[q] + a[q + 3] + a[q + 6]) / 3, (a[q + 1] + a[q + 4] + a[q + 7]) / 3); if (!uses.includes(u)) off++; }
    assert.ok(off / n < 0.02, k + ': ' + off + ' of ' + n + ' pieces off its own land'); }
  const off = CSBuild.build(CS, B, K, M, { cell: 1.6, every: 2, land: false }); assert.equal(off.stats.land, undefined, 'land: false draws none'); assert.ok(!off.layers.ridge || !off.layers.ridge.length);
  for (const k of Object.keys(own).concat('glasshouseWall', 'fieldStepWall')) assert.match(page, new RegExp('\\b' + k + ": \\['(plant|water)'"), 'the page draws ' + k);
});

// 18 Dec 2026 (0.8.0): where the 7.2 m slab stands back under the wider 11.8 m level, a slab carries the office terraces and the housing walks on to it
test('Station P2: the gap between a 7.2 m surface and the structure’s real 7.2 m slab is filled, inside the structure only, never on a street or the slab itself', () => {
  const self = {}; for (const f of ['structure-studio/engine/structure.js', 'structure-studio/engine/deck.js', 'structure-studio/engine/tower.js', 'cluster-studio/engine/site.js']) new Function('self', 'module', read(f))(self, undefined);
  const SITE = self.CSSite.build(self.SS, CS, snap, F, P0, { tower: self.CSSite.decodeTower(JSON.parse(read('structure-studio/assets/tower-model.json'))), cell: 3, sub: 1 });
  const R = CSBuild.build(CS, B, K, M, { cell: 1.6, every: 2, levels: SITE.layers }), a = R.layers.deckFill || [];
  assert.ok(R.stats.infillA > 1000 && a.length, 'filled: ' + Math.round(R.stats.infillA) + ' m²'); assert.equal(CSBuild.build(CS, B, K, M, { cell: 1.6, every: 2 }).stats.infillA, 0, 'nothing without the structure’s levels');
  let off = 0, n = 0; for (let q = 0; q < a.length; q += 9) { const z = (a[q + 2] + a[q + 5] + a[q + 8]) / 3; assert.ok(Math.abs(z - 7.2) < 0.05, 'at 7.2 m: ' + z); const x = (a[q] + a[q + 3] + a[q + 6]) / 3, y = (a[q + 1] + a[q + 4] + a[q + 7]) / 3, c = Math.floor((y - B.oy) / B.G) * B.W + Math.floor((x - B.ox) / B.G); n++; if (!B.deck[c] && ![-B.W, -1, 1, B.W].some(d => B.deck[c + d]) || B.road[c]) off++; }
  assert.ok(off <= 0.02 * n, 'inside the structure’s band, off the streets: ' + off + ' of ' + n);
  const src = read('cluster-studio/engine/build.js'); assert.doesNotMatch(src, /LV\['2'\]\[gi\] \* G/, 'the distances to the levels are metres (they were doubled)');
});
