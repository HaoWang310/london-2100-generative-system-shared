// 结构工作室 · 车站 P2 回归测试：node --test incubator/structure-studio/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const self = {}; new Function('self', readFileSync(new URL('engine/structure.js', dir), 'utf8'))(self);
const SS = self.SS, snap = JSON.parse(readFileSync(new URL('assets/station-p2.snapshot.json', dir), 'utf8'));
const html = readFileSync(new URL('index.html', dir), 'utf8'), P = Function('return ' + html.match(/const P = (\{[^}]*\});/)[1])();
const site = SS.prepareSite(snap), F = SS.buildStructure(site, P, new Set());

test('P2 snapshot loads with two cores and the tensor field', () => {
  assert.equal(site.cores.length, 2);
  assert.ok(site.landHa > 200 && site.landHa < 220);
  assert.ok(site.field([1500, 1300]));
});
test('two off-road primaries, kept away from main roads', () => {
  assert.equal(F.strands.length, 2);
  for (const S of F.strands) { const ds = S.filter(site.inSite).map(site.roadDist).sort((a, b) => a - b); assert.ok(ds[Math.floor(ds.length * 0.5)] > 20); }
});
test('cells: a sensible number, none thinner than the minimum width', () => {
  assert.ok(F.cells.length >= 40 && F.cells.length <= 140, 'cells ' + F.cells.length);
  const big = F.cells.filter(c => !c.edge); assert.ok(big.length > 10);
});
test('the structure is continuous over water and rail, cut only at the site outline', () => {
  const g = F.grid; let bad = 0; for (let i = 0; i < g.W * g.H; i++) if (g.corr[i] && !site.siteM[i]) bad++;
  assert.equal(bad, 0);
  assert.ok(F.nBridge > 5 && F.bridgeL > 300, 'bridges ' + F.nBridge + ' / ' + F.bridgeL);
  assert.ok(F.columns.length > 0);
  const share = F.stats.corrA / (site.landHa * 1e4); assert.ok(share > 0.1 && share < 0.35, 'share ' + share);
});
test('buildings are off for now; when switched on they keep the setback from water and rail', () => {
  assert.equal(F.grid.bldM.reduce((a, v) => a + v, 0), 0, 'no buildings by default');
  const FB = SS.buildStructure(site, { ...P, buildings: 1 }, new Set()); assert.ok(FB.stats.bld > 50, 'engine can still place buildings');
  const g = FB.grid, ns = new Uint8Array(g.W * g.H); for (let i = 0; i < ns.length; i++) ns[i] = site.landM[i] && !site.waterM[i] ? 0 : 1;
  const d = SS.util.edt(ns, g.W, g.H); let bad = 0; for (let i = 0; i < ns.length; i++) if (g.bldM[i] && d[i] * g.RES < P.setback - 2) bad++;
  assert.equal(bad, 0);
});
test('cell outlines are smooth: no turn sharper than 45° between 2 m steps', () => {
  let worst = 0;
  for (const cp of F.cellPolys) { const Q = SS.util.resample([...cp.poly, cp.poly[0]], 2); Q.pop(); Q.push(Q[0], Q[1]); for (let i = 1; i < Q.length - 1; i++) { if (!site.inSite(Q[i])) continue; const a = [Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]], b = [Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]];
    const t = Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) * 180 / Math.PI; if (t > worst) worst = t; } }
  assert.ok(worst < 45, 'worst turn ' + worst.toFixed(1));
});

// v1 · 局部场格网：同一套检查也要通过
test('v1 field lattice: sensible cells, structure inside the site, smooth outlines, street scale measured', () => {
  const F1 = SS.buildStructure(site, { ...P, mode: 'v1' }, new Set());
  assert.ok(F1.cells.length >= 40 && F1.cells.length <= 160, 'cells ' + F1.cells.length);
  const g = F1.grid; let bad = 0; for (let i = 0; i < g.W * g.H; i++) if (g.corr[i] && !site.siteM[i]) bad++; assert.equal(bad, 0);
  const share = F1.stats.corrA / (site.landHa * 1e4); assert.ok(share > 0.1 && share < 0.4, 'share ' + share);
  let worst = 0;
  for (const cp of F1.cellPolys) { const Q = SS.util.resample([...cp.poly, cp.poly[0]], 2); Q.pop(); Q.push(Q[0], Q[1]); for (let i = 1; i < Q.length - 1; i++) { if (!site.inSite(Q[i])) continue; const a = [Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]], b = [Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]];
    const t = Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) * 180 / Math.PI; if (t > worst) worst = t; } }
  assert.ok(worst < 45, 'worst turn ' + worst.toFixed(1));
  assert.ok(site.d1 > 200 && site.d1 < 600 && site.d2 > 60 && site.d2 < 250, 'd1 ' + site.d1 + ' d2 ' + site.d2);
  assert.ok(F1.stats.onRoad >= 0 && F1.stats.onRoad < 0.35, 'onRoad ' + F1.stats.onRoad);
});

// 三种吸引点：主节点成环形广场（中心塔）、次节点加密 + 小塔、边界节点生成入口主线 + 入口板
test('attractors: roundabout at main nodes, towers at secondary nodes, entry line from an edge node', () => {
  const F0 = SS.buildStructure(site, P, new Set());
  for (const c of site.cores) assert.ok(F0.towers.some(t => Math.hypot(t[0] - c[0], t[1] - c[1]) < 1 && t[2] >= 20), 'big tower at plaza centre');
  assert.equal(site.secs.length, 2); assert.equal(F0.towers.length, site.cores.length, 'only the main attractors carry a tower'); assert.ok(F0.towers.every(t => !t[4]), 'no secondary or junction towers');
  const s2 = JSON.parse(JSON.stringify(snap)); s2.attractors.push({ x: 609, y: 864, kind: 'edge', reach: 340, pull: 2.4 });
  const site2 = SS.prepareSite(s2), F2 = SS.buildStructure(site2, P, new Set());
  assert.equal(F2.entryStrands.length, 1); const E = F2.entryStrands[0], end = E[E.length - 1];
  assert.ok(Math.min(...site2.cores.map(c => Math.hypot(c[0] - end[0], c[1] - end[1]))) < 60, 'entry line reaches a core');
  const g = F2.grid, q = [Math.floor((609 - g.xmin) / g.RES), Math.floor((g.ymax - 864) / g.RES)]; let n = 0; for (let y = q[1] - 6; y <= q[1] + 6; y++) for (let x = q[0] - 6; x <= q[0] + 6; x++) if (g.corr[y * g.W + x]) n++;
  assert.ok(n > 40, 'entry plate is structure');
});

test('roundabout plaza island holds only the tower, no buildings', () => {
  const g = F.grid; let n = 0; for (let i = 0; i < g.W * g.H; i++) if (g.bldM[i]) { const wx = g.xmin + (i % g.W + .5) * g.RES, wy = g.ymax - (((i / g.W) | 0) + .5) * g.RES; if (F.rings.some(r => Math.hypot(wx - r.c[0], wy - r.c[1]) < r.r)) n++; }
  assert.equal(n, 0);
});

// 八种生成模式都能跑通：室数合理、结构只在场地内、走廊占比合理
test('all eight generation modes build a sensible structure', () => {
  for (const mode of ['v0', 'v1', 'v2', 'radial', 'dual', 'frei', 'vein', 'slime']) {
    const Fm = SS.buildStructure(site, { ...P, mode }, new Set());
    assert.equal(Fm.mode, mode);
    assert.ok(Fm.cells.length >= 25 && Fm.cells.length <= 220, mode + ' cells ' + Fm.cells.length);
    const g = Fm.grid; let bad = 0; for (let i = 0; i < g.W * g.H; i++) if (g.corr[i] && !site.siteM[i]) bad++; assert.equal(bad, 0, mode);
    const share = Fm.stats.corrA / (site.landHa * 1e4); assert.ok(share > 0.08 && share < 0.4, mode + ' share ' + share);
  }
});

// 种植塔全部来自张量场：小塔落在重要路口附近、彼此至少隔一个主路间距；主线走廊不比次级窄
test('planting towers come from the tensor field; primaries never narrower than secondaries', () => {
  assert.ok(site.hubs.length > 0, 'important junctions found');
  assert.equal(F.towers.filter(t => t[4]).length, 0, 'junctions no longer carry towers');
  const Fw = SS.buildStructure(site, { ...P, wS: 25, wP: 12 }, new Set()), Fe = SS.buildStructure(site, { ...P, wS: 25, wP: 25 }, new Set());
  assert.equal(Fw.stats.corrA, Fe.stats.corrA, 'wP below wS is lifted to wS');
});

// 算法修正：主线做成主线走廊；场内没有比最小室宽更窄的室；没有主吸引点也能生成
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1); t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const primCover = Fx => { const pf = Fx.fibres.filter(f => f.prim); let n = 0, c = 0;
  for (const S of Fx.strands) for (let i = 0; i < S.length; i += 5) { const p = S[i]; if (!site.inSite(p) || site.bdist(p) < 40 || Fx.rings.some(r => Math.hypot(p[0] - r.c[0], p[1] - r.c[1]) < 2.6 * r.r)) continue; n++;
    let m = 1e9; for (const f of pf) for (let k = 1; k < f.P.length; k++) m = Math.min(m, segD(p, f.P[k - 1], f.P[k])); if (m < 8) c++; } return c / n; };
test('primaries become primary corridors (mode 1, strong pull, radial web)', () => {
  assert.ok(primCover(F) > 0.8, 'mode 1 ' + primCover(F));   // v0.9.51：塔所在的室不拉以后，塔旁边那一段主线少了走廊（0.96 → 0.83），已知的代价
  const Fp = SS.buildStructure(site, { ...P, pull: 2, towerPin: 0 } /* v0.9.51：滑块最多 1.5；拉扯 2 只按原来的拉法测 */, new Set()); assert.ok(primCover(Fp) > 0.8, 'pull 2 ' + primCover(Fp));
  const Fr = SS.buildStructure(site, { ...P, mode: 'radial' }, new Set()); assert.ok(primCover(Fr) > 0.85, 'radial ' + primCover(Fr));
});
test('no cell inside the site is thinner than the minimum width (cells along primaries included)', () => {
  const minW = Pp => { let best = 1e9; for (let i = 0; i < Pp.length; i++) { const a = Pp[i], b = Pp[(i + 1) % Pp.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const nn = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; let m = 0; for (const q of Pp) m = Math.max(m, Math.abs((q[0] - a[0]) * nn[0] + (q[1] - a[1]) * nn[1])); best = Math.min(best, m); } return best; };
  for (const o of [{}, { pull: 2 }, { mode: 'v2' }]) { const Fx = SS.buildStructure(site, { ...P, ...o }, new Set());
    const bad = Fx.cellPolys.filter(cp => !cp.narrow && cp.raw.filter(p => site.inSite(p)).length > cp.raw.length / 2 && minW(cp.V.map(v => v.p)) < P.minThick - 0.5); assert.equal(bad.length, 0, JSON.stringify(o)); }
});
test('a site without main attractors still builds in every mode', () => {
  const s2 = JSON.parse(JSON.stringify(snap)); s2.attractors = s2.attractors.filter(a => a.kind !== 'main'); const site2 = SS.prepareSite(s2);
  assert.equal(site2.cores.length, 0);
  for (const mode of ['v0', 'v1', 'v2', 'radial', 'dual', 'frei', 'vein', 'slime']) { const Fx = SS.buildStructure(site2, { ...P, mode }, new Set()); assert.ok(Fx.cells.length >= 20, mode + ' ' + Fx.cells.length); assert.ok(Fx.towers.every(t => t[4]), 'no big tower without a main attractor'); }
});

// 跨路：走廊压在张量场路面上的段做成架空，净空按顶标高；柱子不立在路面上
test('street crossings are elevated with enough clearance; no column on a road surface', () => {
  assert.ok(F.nRoad > 50 && F.roadL > 500, 'street spans found ' + F.nRoad);
  assert.equal(SS.roadSpan(3.6).ok, false); assert.ok(SS.roadSpan(7.2).ok && SS.roadSpan(7.2).clear >= 5); assert.equal(SS.roadSpan(10.8).floors, 1);
  const g = F.grid; for (const c of F.columns) { const x = Math.floor((c[0] - g.xmin) / g.RES), y = Math.floor((g.ymax - c[1]) / g.RES); if (c[2] != null) assert.equal(site.roadM[y * g.W + x], 0, 'column on a road'); }
  const M = SS.meshes(F, P); let low = 0; const S = M.corridor.side;
  for (let i = 0; i < S.length; i += 3) { const x = Math.floor((S[i] - g.xmin) / g.RES), y = Math.floor((g.ymax - S[i + 1]) / g.RES); if (site.roadM[y * g.W + x] && site.landM[y * g.W + x] && !site.waterM[y * g.W + x] && S[i + 2] > 0.01 && S[i + 2] < 5 - 0.01) low++; }
  assert.ok(low / (S.length / 3) < 0.02, 'corridor geometry between the street and 5 m: ' + low);
});

// 极端情况：没有主干路时主路间距不失控，重要路口退到贯通 × 贯通
test('main-road spacing stays sensible without main roads', () => {
  const a = JSON.parse(JSON.stringify(snap)); a.roads = a.roads.filter(r => r.grade !== 'main'); const sa = SS.prepareSite(a);
  assert.ok(sa.d1 >= 1.6 * sa.d2 && sa.d1 <= 3.5 * sa.d2, 'd1 ' + sa.d1); assert.ok(sa.hubs.length > 0, 'through x through junctions');
  const b = JSON.parse(JSON.stringify(a)); b.roads = b.roads.filter(r => r.grade === 'local'); const sb = SS.prepareSite(b); assert.ok(sb.d1 <= 3.5 * sb.d2, 'd1 ' + sb.d1);
  assert.ok(Math.abs(site.d1 - 378) < 5, 'P2 unchanged ' + site.d1);
});

// 页面脚本能解析（防止改动时把半行代码注释掉、括号不配对）
test('index.html inline script parses', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]); assert.ok(scripts.length >= 1);
  for (const src of scripts) assert.doesNotThrow(() => new Function(src));
});

// 行尾注释里不能藏代码（拖动预览、放射蛛网的过滤都曾因此失效，解析检查发现不了）
test('no statement hidden inside a // comment', () => {
  const engine = readFileSync(new URL('engine/structure.js', dir), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const code = /\bif \(|\b(const|let|var) [\w$]+ =|[\w$\]]\s*=\s*[\w$.]+\(|\breturn\b[^：]*;/;
  const bad = [];
  for (const src of [engine, ...scripts]) for (const line of src.split('\n')) { const m = line.match(/(^|[^:'"\\/])\/\/(.*)$/); if (m && code.test(m[2])) bad.push(m[2].trim().slice(0, 80)); }
  assert.deepEqual(bad, []);
});

test('radial web clears the ordinary seeds inside the web radius', () => {
  const Fr = SS.buildStructure(site, { ...P, mode: 'radial', trace: 1 }, new Set()), T = Fr.trace, Rw = Math.min(650, Math.max(260, 0.9 * P.coreR));
  for (const c of site.cores) { const loose = T.seedsW.filter((q, i) => !T.fixedS[i] && Math.hypot(q[0] - c[0], q[1] - c[1]) < Rw); assert.equal(loose.length, 0, 'loose seeds near core ' + loose.length); }
});

test('two close main attractors both keep their plaza seeds', () => {
  const s2 = JSON.parse(JSON.stringify(snap)), m = s2.attractors.find(a => a.kind === 'main'), r0 = F.rings.find(g => Math.hypot(g.c[0] - m.x, g.c[1] - m.y) < 1).r, D = 2.1 * r0; let q = null;
  for (let k = 0; k < 8 && !q; k++) { const p = [m.x + D * Math.cos(k * Math.PI / 4), m.y + D * Math.sin(k * Math.PI / 4)]; if (site.inSite(p)) q = p; }
  assert.ok(q, 'a spot near the first core');
  s2.attractors.push({ ...m, x: q[0], y: q[1] }); const site2 = SS.prepareSite(s2), F2 = SS.buildStructure(site2, { ...P, trace: 1 }, new Set());
  for (const g of F2.rings) assert.ok(F2.trace.seedsW.some(p => Math.hypot(p[0] - g.c[0], p[1] - g.c[1]) < 1), 'plaza centre seed kept at ' + g.c.map(Math.round));
});

test('corridor centreline length counts only the part inside the site', () => {
  let inL = 0, all = 0; for (const f of F.fibres) for (let k = 1; k < f.P.length; k++) { const l = Math.hypot(f.P[k][0] - f.P[k - 1][0], f.P[k][1] - f.P[k - 1][1]); all += l; if (site.inSite([(f.P[k][0] + f.P[k - 1][0]) / 2, (f.P[k][1] + f.P[k - 1][1]) / 2])) inL += l; }
  assert.ok(Math.abs(F.stats.totL - inL) < 1, 'totL ' + F.stats.totL + ' in site ' + inL);
  assert.ok(F.stats.totL < all, 'some centreline lies outside the site');
});

test('each corridor carries the width it was built with', () => {
  const Fw = SS.buildStructure(site, { ...P, wS: 25, wP: 12 }, new Set());
  assert.ok(Fw.fibres.filter(f => f.prim).every(f => f.w === 25), 'primary lifted to the secondary width');
  const F1 = SS.buildStructure(site, { ...P, mode: 'v1', wCore: 10, wS: 20 }, new Set()), ws = F1.fibres.filter(f => !f.prim).map(f => f.w);
  assert.ok(Math.min(...ws) < 15 && Math.max(...ws) > 19.9, 'secondary width graded from the cores: ' + Math.min(...ws) + '–' + Math.max(...ws));
});

test('GeoJSON export keeps curved centrelines and works without a snapshot origin', () => {
  const src = html.match(/\$\('geoBtn'\)\.onclick = (\(\) => \{[\s\S]*?features: feats \}\)\); \})/)[1];
  let out = null; const fake = { prim: false, w: 18, P: Array.from({ length: 41 }, (_, i) => [i * 2, Math.sin(i / 6) * 30]) };
  const run = Function('F', 'P', 'SNAP', 'dl', 'return ' + src)({ cellPolys: [], fibres: [fake], towers: [] }, { deckZ: 7.2 }, {}, (n, s) => { out = JSON.parse(s); });
  run();
  const f = out.features.find(x => x.properties.layer === 'corridor centreline');
  assert.ok(f.geometry.coordinates.length > 5, 'curve kept: ' + f.geometry.coordinates.length + ' points');
  assert.deepEqual(f.geometry.coordinates.at(-1), [80, +(Math.sin(40 / 6) * 30).toFixed(2)]);
  assert.equal(f.properties.width_m, 18);
});

// 方案打分（与张量场工作室统一：5 组 0–100、按权重加权）；后台线程脚本能解析
test('structure score: six groups in 0–100 (registration only with plot registration), weighted total, deterministic; worker script parses', () => {
  const s = SS.scoreStructure(F); assert.deepEqual(Object.keys(s.groups).sort(), ['cells', 'eff', 'prim', 'reg', 'room', 'span']);
  assert.ok(s.groups.reg == null || Math.abs(s.groups.reg - 100 * F.reg.aligned / F.reg.targets.length) < 1e-9, 'registration = share of plot centres that became junctions');
  assert.equal(SS.scoreStructure(SS.buildStructure(site, { ...P, reg: 0 }, new Set())).groups.reg, null, 'no registration, no registration score');
  for (const v of Object.values(s.groups)) if (v != null) assert.ok(v >= 0 && v <= 100);
  assert.ok(s.total > 40 && s.total <= 100, 'P2 default scores sensibly ' + s.total);
  assert.equal(SS.scoreStructure(SS.buildStructure(site, P, new Set())).total, s.total, 'same seed, same score');
  const only = SS.scoreStructure(F, { room: 0, cells: 0, prim: 1, span: 0, eff: 0 }); assert.equal(only.total, s.groups.prim, 'weights select groups');
  const sk = SS.runSketch(F); assert.equal(sk.cells.length, F.cellPolys.length); assert.equal(sk.towers.length, F.towers.length);
  assert.doesNotThrow(() => new Function('importScripts', readFileSync(new URL('./engine/compare-worker.js', import.meta.url), 'utf8')));
});

// 走廊顶面标高：一般等于顶标高，大塔旁抬高 14.4 m
test('deck height follows the deck level and rises next to towers', () => {
  const z = SS.deckHeight(F, 7.2); const big = F.towers.find(t => t[2] > 20);
  assert.equal(z(F.site.cen ? F.site.cen[0] + 1e5 : 1e7, 1e7), 7.2);
  if (big) assert.ok(Math.abs(z(big[0] + big[2], big[1]) - 21.6) < 0.01);
});

test('roads with fewer than two points in the snapshot are dropped, not a crash (v0.9.32)', () => {
  const bad = JSON.parse(JSON.stringify(snap)), n0 = bad.roads.length; bad.roads.push({ grade: 'main', width: 12, pts: [[500, 500]] }, { grade: 'local', width: 6, pts: [] }, { grade: 'main', width: 12, pts: [[10, 10], [NaN, 5]] });
  const s2 = SS.prepareSite(bad); assert.equal(s2.snap.roads.length, n0); assert.equal(bad.roads.length, n0 + 3, 'the snapshot itself is not changed');
  const F2 = SS.buildStructure(s2, P, new Set()); assert.equal(F2.fibres.length, F.fibres.length, 'same structure as without them');
});
// v0.9.44
test('one room count: stats.cells = cell polygons; room-land patches kept separately', () => {
  assert.equal(F.stats.cells, F.cellPolys.length); assert.equal(F.stats.roomPieces, F.cells.length);
  const inner = F.cellPolys.filter((c, i) => !F.plazas.some(z => z.cell === i) && site.inSite(c.poly.reduce((s, p) => [s[0] + p[0] / c.poly.length, s[1] + p[1] / c.poly.length], [0, 0]))).length; assert.ok(F.stats.roomPieces >= inner, 'every room inside the site (towers aside) has room land: ' + F.stats.roomPieces + ' / ' + inner);   // v0.9.51：原来直接比室的总数，场地外的室也算在里面
});
test('no parks on screen: untouched plots are only recorded, and stay room land', () => {
  assert.ok(Array.isArray(F.reg.untouched)); assert.equal(F.reg.parks, undefined);
  assert.ok(!/公园|parks/.test(html.replace(/<!--[\s\S]*?-->/g, '')), 'the page no longer shows parks');
  const g = F.grid; let n = 0; for (let i = 0; i < g.W * g.H; i++) if (g.roomLand[i] && F.reg.untouchedSet.has(F.reg.plotLab[i])) n++; assert.ok(F.reg.untouched.length === 0 || n > 0, 'untouched plots are farmland');
});
test('pull 1 is built in one pass with the ring enlarged up front, and stays fast', () => {
  const t = Date.now(), F1 = SS.buildStructure(site, { ...P, pull: 1, towerPin: 0 } /* v0.9.51：原来的拉法（塔跟着拉）*/, new Set()), ms = Date.now() - t;
  assert.deepEqual(F1.ringExtra, site.coreAtt ? site.coreAtt.map(() => 30) : site.cores.map(() => 30)); assert.ok(F1.plazas.every(z => z.ok), 'tower feet inside their cells'); assert.ok(ms < 12000, 'pull 1 took ' + ms + ' ms');
});
test('start from wool: off by default; on it is fixed (no randomness), bundles the holes down, and gives A and B', () => {
  assert.equal(P.wool, 0); assert.equal(F.wool, undefined);
  const B1 = SS.buildStructure(site, { ...P, wool: 1 }, new Set()), B2 = SS.buildStructure(site, { ...P, wool: 1, seed: 9 }, new Set());
  assert.ok(B1.wool && B1.wool.out === 'B' && B1.wool.holes.length > B1.wool.kept.length && B1.wool.kept.length > 20);
  assert.equal(B1.cellPolys.length, B2.cellPolys.length); assert.deepEqual(B1.nodeP, B2.nodeP, 'same result for any seed');
  const A1 = SS.buildStructure(site, { ...P, wool: 1, woolOut: 'A' }, new Set()); assert.equal(A1.wool.out, 'A'); assert.equal(A1.P.pull, 0, 'A is not stretched');
  assert.ok(B1.reg.aligned > 0.4 * B1.reg.targets.length && A1.reg.aligned > 0.3 * A1.reg.targets.length);
});
test('plot registration in the other seven modes: junctions moved only (v0.9.45)', () => {
  for (const mode of ['v1', 'slime']) { const Fm = SS.buildStructure(site, { ...P, mode }, new Set()), F0 = SS.buildStructure(site, { ...P, mode, reg: 0 }, new Set());
    assert.ok(Fm.reg && Fm.reg.snapOnly, mode + ' registers'); assert.equal(F0.reg, null);
    const nat = Fm.reg.targets.filter(t => F0.inner.some(k => Math.hypot(F0.nodeP[k][0] - t.c[0], F0.nodeP[k][1] - t.c[1]) < 25)).length;
    assert.ok(Fm.reg.aligned > nat, `${mode}: ${Fm.reg.aligned} junctions on centres vs ${nat} without registration`); }
});
test('spurs: off by default; on, unlinked plot centres reach the nearest corridor (≤ longest spur, never over water)', () => {
  assert.equal(P.spur, 0); assert.equal(F.reg.spur, 0); assert.equal(F.reg.spurOn, false);
  const Fs = SS.buildStructure(site, { ...P, spur: 1 }, new Set()), g = Fs.reg, G = Fs.grid;
  assert.ok((g.aligned + g.linked) / g.targets.length > 0.9, 'linked share ' + (g.aligned + g.linked) / g.targets.length);
  assert.equal(g.aligned, F.reg.aligned, 'spurs come after registration and do not move junctions');
  for (const o of g.spurs) { assert.ok(o.len <= P.spurMax * 1.15 + 1e-6, 'spur ' + o.len);
    for (let u = 0; u <= 1; u += 0.1) { const p = [o.q[0] + (o.c[0] - o.q[0]) * u, o.q[1] + (o.c[1] - o.q[1]) * u]; assert.ok(site.inSite(p) && !site.inWater(p), 'spur over water');
      const x = Math.floor((p[0] - G.xmin) / G.RES), y = Math.floor((G.ymax - p[1]) / G.RES); assert.equal(G.corr[y * G.W + x], 1, 'spur is a corridor'); } }
  const deg = Fs.nodeP.map(() => 0); for (const e of Fs.edges) { deg[e.a]++; deg[e.b]++; }
  const ends = Fs.edges.filter(e => e.spur); assert.equal(ends.length, g.spur); for (const e of ends) assert.equal(deg[e.b], 1, 'spur ends at the plot centre');
  const s = SS.scoreStructure(Fs); assert.ok(Math.abs(s.groups.reg - 100 * (g.aligned + 0.5 * g.linked) / g.targets.length) < 1e-9, 'linked centres count half');
  const Fs2 = SS.buildStructure(site, { ...P, spur: 1, spurMax: 30 }, new Set()); assert.ok(Fs2.reg.spur < g.spur && Fs2.reg.spurs.every(o => o.len <= 30 * 1.15 + 1e-6), 'longest spur respected');
  const Fv = SS.buildStructure(site, { ...P, mode: 'vein', spur: 1 }, new Set()); assert.ok(Fv.reg.spur > 20, 'spurs in the other modes too');
});
test('pull 1–1.5: tower rings may grow past 30 m (up to 60 m) until the feet fit; above 1.5 they stop at 30 m', () => {
  const F15 = SS.buildStructure(site, { ...P, pull: 1.5, towerPin: 0 }, new Set()); assert.ok(F15.ringExtra.some(e => e > 30) && F15.ringExtra.every(e => e <= 60)); assert.ok(F15.plazas.every(z => z.ok), 'tower feet inside their cells at pull 1.5');
  const F2 = SS.buildStructure(site, { ...P, pull: 2, towerPin: 0 }, new Set()); assert.ok(F2.ringExtra.every(e => e <= 30));
  assert.ok(/id="pullHint">推荐 0–0\.75，最多 1\.5。塔所在的室不参与拉扯/.test(html) && /id="pull" min="0" max="1\.5"/.test(html) && /超过 0\.75/.test(html), 'pull hint: 0–0.75 recommended, slider stops at 1.5, warning above 0.75');
});
test('demo legend: bottom-right card lists the colours of the current stage; seeds turn grey from 07 (v0.9.46)', () => {
  assert.ok(/id="dmLeg"/.test(html) && /id="dmLegBtn"/.test(html), 'legend card and phone button');
  for (const k of ['k === 4', 'k === 5', 'k === 6', 'k === 7 || k === 8', 'k === 9 || k === 10']) assert.ok(html.includes(k), 'legend rows for ' + k);
  assert.ok(/dmLegUpdate\(k\)/.test(html), 'legend follows the stage'); assert.ok(/const sgk = at\(7\)/.test(html), 'seeds fade to grey in 07');
  assert.ok(!/粉 = 靠近主线/.test(html), 'colour names moved out of the 07 caption into the legend');
});

test('v0.9.50: the engine and the page say room (室), not farm; old saved score weights move over', () => {
  const html = readFileSync(new URL('index.html', import.meta.url), 'utf8'), eng = readFileSync(new URL('engine/structure.js', import.meta.url), 'utf8');
  const bad = /\b(farm|farmA|farmHa|farmMesh|farmT|farmImg|farm3|farmPieces|farmShare|corrPerFarm|paintFarm3|c_farm|lgFarm)\b/;
  const mig = "if ('farm' in s) { if (!('room' in s)) s.room = s.farm; delete s.farm; }";
  assert.ok(html.includes(mig), 'old saved weights (farm) are moved to room');
  for (const [name, src] of [['engine/structure.js', eng], ['index.html', html.replace(mig, '')]]) { const m = src.match(bad); assert.ok(!m, name + ' still says ' + (m && m[0])); }
  assert.ok('room' in SS.SCORE_W0 && !('farm' in SS.SCORE_W0) && /SCORE_B = \{ room:/.test(eng));
  assert.ok(F.grid.roomLand && !F.grid.farm && F.stats.roomA > 0 && !('farmA' in F.stats));
  const s = { farm: 7, cells: 30 }; if ('farm' in s) { if (!('room' in s)) s.room = s.farm; delete s.farm; } assert.deepEqual(s, { cells: 30, room: 7 });
});

test('v0.9.54: rebuilding the 3D view frees the old meshes on the graphics card (no leak)', () => {
  const src = html.match(/function freeObj\(o\) \{.*\n/)[0], freeObj = new Function(src + 'return freeObj;')();
  let geo = 0, inst = 0; const kid = (isInst) => ({ geometry: { dispose: () => geo++ }, isInstancedMesh: isInst, dispose: () => inst++ });
  const grp = { isObject3D: true, kids: [kid(false), kid(false), kid(true)], traverse(f) { f(this); this.kids.forEach(f); } };
  freeObj(grp); assert.equal(geo, 3, 'every geometry disposed'); assert.equal(inst, 1, 'instanced meshes disposed');
  freeObj(null); freeObj([1, 2]); freeObj({});   /* G also holds a canvas and plain arrays: skipped */
  const bs = html.slice(html.indexOf('function buildScene() {'), html.indexOf('G.site = new THREE.Group();'));
  assert.ok(/scene\.remove\(G\[k\]\); freeObj\(G\[k\]\);/.test(bs), 'old groups are freed, not only removed');
  assert.ok(/G\.roadTex\.dispose\(\)/.test(bs), 'old road texture freed');
  assert.ok(/scene\.remove\(G\.hi\); freeObj\(G\.hi\);/.test(html), 'old highlight freed');
});

test('v0.9.55: wider pull band beside a tower: the cells next to the tower along the pull are no longer over-stretched (Station P2, pull 1.5)', () => {
  const longest = Pp => { const F_ = SS.buildStructure(site, { ...P, pull: 1.5, ...Pp }, new Set()), C = F_.towers[1], t0 = [F_.nrm[1], -F_.nrm[0]], n0 = F_.nrm; let mx = 0;
    for (const q of F_.cellPolys) { const Q = q.poly, c = Q.reduce((s, p) => [s[0] + p[0] / Q.length, s[1] + p[1] / Q.length], [0, 0]), u = (c[0] - C[0]) * t0[0] + (c[1] - C[1]) * t0[1], v = (c[0] - C[0]) * n0[0] + (c[1] - C[1]) * n0[1];
      if (Math.abs(u) > 120 && Math.abs(u) < 700 && Math.abs(v) < 220) { const pr = Q.map(p => p[0] * t0[0] + p[1] * t0[1]); mx = Math.max(mx, Math.max(...pr) - Math.min(...pr)); } }
    return { mx, pinned: F_.pinned }; };
  const now = longest({}), old = longest({ _kO: 2 });
  assert.ok(now.pinned && now.pinned.every(Boolean), 'both towers still left out of the pull'); assert.ok(now.mx < 560, 'longest cell beside the tower ' + Math.round(now.mx) + ' m'); assert.ok(old.mx > 650, 'old narrow band: ' + Math.round(old.mx) + ' m');
});

// v0.9.56：水面 / 泛洪区放稀。P2 没有泛洪区，这里在西北角加一块 900 × 1000 m 的假泛洪区
const zoneSnap = (() => { const step = 10, nx = Math.ceil(snap.w / step), ny = Math.ceil(snap.h / step), z = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) * step, y = (j + .5) * step; z[j * nx + i] = x > 200 && x < 1100 && y > 1500 && y < 2500 ? 1 : 0; }
  return { ...snap, zone: { step, nx, ny, data: Buffer.from(z).toString('base64') } }; })();
test('v0.9.56: sliders at × 1 give exactly the old structure and score (water and flood zone mapped, nothing scaled)', () => {
  const old = { ...P }; delete old.kWater; delete old.kFlood;
  const A = SS.buildStructure(SS.prepareSite(zoneSnap), { ...P, kWater: 1, kFlood: 1 }, new Set()), B = SS.buildStructure(SS.prepareSite(snap), old, new Set());
  assert.equal(A.cellPolys.length, B.cellPolys.length); assert.equal(SS.scoreStructure(A).total.toFixed(6), SS.scoreStructure(B).total.toFixed(6));
  assert.ok(A.wetRooms.flood > 0 && A.wetRooms.zone, 'flood rooms are counted even at × 1: ' + JSON.stringify(A.wetRooms));
});
test('v0.9.56: flood zone × 2 gives fewer, larger rooms there; main lines stay covered; score not pulled down by the bigger rooms', () => {
  const s = SS.prepareSite(zoneSnap), A = SS.buildStructure(s, { ...P, kFlood: 1 }, new Set()), B = SS.buildStructure(SS.prepareSite(zoneSnap), { ...P, kFlood: 2 }, new Set()), a = SS.scoreStructure(A), b = SS.scoreStructure(B);
  assert.ok(s.zone && s.inZone([600, 2000]) && !s.inZone([1500, 1000]), 'zone decoded from the snapshot');
  assert.ok(B.wetRooms.flood < A.wetRooms.flood, 'flood rooms ' + A.wetRooms.flood + ' → ' + B.wetRooms.flood);
  assert.ok(b.groups.prim >= a.groups.prim - 5, 'main lines stay continuous: prim ' + a.groups.prim.toFixed(0) + ' → ' + b.groups.prim.toFixed(0));
  assert.ok(b.groups.cells >= a.groups.cells - 10, 'cells group not pulled down by the intended big rooms: ' + a.groups.cells.toFixed(0) + ' → ' + b.groups.cells.toFixed(0));
  let full = 0, n = 0; for (let x = 250; x < 1100; x += 50) for (let y = 1550; y < 2500; y += 50) { if (B.wetKind([x, y]) !== 2) continue; n++; if (B.wetK([x, y]) === 2) { full++; assert.ok(Math.abs(B.spacingAt([x, y]) - 2 * A.spacingAt([x, y])) < 1e-6); } }
  assert.ok(full > 0.15 * n, 'spacing × 2 over much of the zone (not right beside a main line): ' + full + ' / ' + n);
  assert.equal(B.wetK([1500, 1000]), 1, 'outside the zone nothing changes');
});
