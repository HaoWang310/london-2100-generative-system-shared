// 结构工作室 · 伦敦真实地块回归测试（v0.9.49）：node --test incubator/structure-studio/
// assets/london/ 里是从线上伦敦地图（google-map-live）导出的 4 块地的快照（去掉了只用来画底图的 context）。
// 这 4 块地在 v0.9.48 的伦敦检查里拉扯 1 时出过塔座悬空：
//   Hampstead Heath、Isle of Dogs、Thamesmead —— 走廊拐角在红线外，室尖外面缺一块三角板（v0.9.49 补上）；
//   Stratford —— 室伸出红线，塔座和走廊都在红线处平口截断（这是规则，不算悬空，单独记）；
//   Hampstead Heath 用以前那组用户参数时 —— 室尖缩在路口两个口之间，节点板拉直线，室尖外面空一块（v0.9.49 补上）。
// 每块地、拉扯 0.5（默认）和 1：塔脚都落在室里；塔座边外 4 m 都有同高的走廊板（红线处的平口除外）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const self = {}; for (const f of ['engine/structure.js', 'engine/deck.js', 'engine/tower.js']) new Function('self', 'module', readFileSync(new URL(f, dir), 'utf8'))(self, undefined);
const SS = self.SS, html = readFileSync(new URL('index.html', dir), 'utf8'), P0 = Function('return ' + html.match(/const P = (\{[^}]*\});/)[1])();
const LONDON = ['hampstead-heath', 'isle-of-dogs', 'thamesmead', 'stratford'];
const snapOf = n => JSON.parse(readFileSync(new URL('assets/london/' + n + '.snapshot.json', dir), 'utf8'));

// 悬空分两种：hang = 红线以内、边外 4 m 没有同高的板（要等于 0）；cut = 量到了红线外或离红线不到 6.5 m（塔座和走廊都在红线处平口截断，不算悬空）
export function hangCheck(snap, P) { const site = SS.prepareSite(snap), F = SS.buildStructure(site, P, new Set()), D = SS.deck.buildDeck(F, SS.deck.DEF), dm = SS.deck.deckMesh(D, 1);
  const G = new Map(), C = 6; for (let q = 0; q < dm.top.length; q += 9) { const xs = [dm.top[q], dm.top[q + 3], dm.top[q + 6]], ys = [dm.top[q + 1], dm.top[q + 4], dm.top[q + 7]];
    for (let x = Math.floor(Math.min(...xs) / C); x <= Math.floor(Math.max(...xs) / C); x++) for (let y = Math.floor(Math.min(...ys) / C); y <= Math.floor(Math.max(...ys) / C); y++) { const k = x + ',' + y; if (!G.has(k)) G.set(k, []); G.get(k).push(q); } }
  const zTop = (x, y) => { let z = -1; for (const q of (G.get(Math.floor(x / C) + ',' + Math.floor(y / C)) || [])) { const a = dm.top, d = (a[q + 4] - a[q + 7]) * (a[q] - a[q + 6]) + (a[q + 6] - a[q + 3]) * (a[q + 1] - a[q + 7]); if (!d) continue;
    const u = ((a[q + 4] - a[q + 7]) * (x - a[q + 6]) + (a[q + 6] - a[q + 3]) * (y - a[q + 7])) / d, v = ((a[q + 7] - a[q + 1]) * (x - a[q + 6]) + (a[q] - a[q + 6]) * (y - a[q + 7])) / d, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; z = Math.max(z, u * a[q + 2] + v * a[q + 5] + w * a[q + 8]); } return z; };
  const towers = F.plazas.map(z => { const T = SS.plazaTiers(z, site), g = T.grid; let hang = 0, cut = 0, area = 0; const at = [];
    for (let i = 0; i < z.poly.length; i++) { const a = z.poly[i], b = z.poly[(i + 1) % z.poly.length]; area += a[0] * b[1] - b[0] * a[1]; } const sg = area > 0 ? 1 : -1;
    for (let i = 0; i < z.poly.length; i++) { const a = z.poly[i], b = z.poly[(i + 1) % z.poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue; const nx = sg * (b[1] - a[1]) / L, ny = -sg * (b[0] - a[0]) / L;
      for (let s = 0; s < L; s++) { const p = [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L], o = [p[0] + nx * 4, p[1] + ny * 4], q = [p[0] - nx * 1.5, p[1] - ny * 1.5];
        const gi = Math.floor((q[0] - g.x0) / g.res), gj = Math.floor((q[1] - g.y0) / g.res), lv = T.levels.reduce((m, L_, li) => L_.mask[gj * g.W + gi] ? li + 1 : m, 0); if (!lv) continue;
        if (zTop(o[0], o[1]) >= [0, 7.2, 11.8, 16.4][lv] - 0.3) continue; if (!site.inSite(o) || site.bdist(p) < 6.5) cut++; else { hang++; if (at.length < 3) at.push(p.map(Math.round)); } } }
    return { ok: z.ok, gap: z.gap, hang, cut, at }; });
  return { F, D, towers }; }

for (const name of LONDON) for (const pull of [0.5, 1]) test('London ' + name + ' · pull ' + pull + ': feet in the room, no hanging tower base inside the red line', () => {
  const r = hangCheck(snapOf(name), { ...P0, pull }); assert.ok(r.towers.length > 0, 'no towers');
  r.towers.forEach((t, i) => { assert.ok(t.ok, `tower ${i}: feet out of the room (gap ${t.gap.toFixed(1)} m)`); assert.equal(t.hang, 0, `tower ${i}: ${t.hang} m of tower base hang over no deck at ${JSON.stringify(t.at)}`); }); });

test('London hampstead-heath · the old user set (pull 1, two primaries, wider corridors): the room tip between two mouths is closed', () => {
  const PU = { ...P0, nPrim: 2, coreR: 1100, sCore: 170, sOut: 160, pull: 1, wS: 21, wP: 28, blendK: 1.45, minThick: 24, colStep: 60, setback: 8 }, r = hangCheck(snapOf('hampstead-heath'), PU);
  r.towers.forEach((t, i) => { assert.ok(t.ok, 'tower ' + i + ' feet'); assert.equal(t.hang, 0, `tower ${i}: ${t.hang} m hang at ${JSON.stringify(t.at)}`); }); });

test('London: the red-line corner plate is what closes the hole (Isle of Dogs and Thamesmead, pull 1)', () => {
  for (const name of ['isle-of-dogs', 'thamesmead']) { const r = hangCheck(snapOf(name), { ...P0, pull: 1 }); assert.ok(r.D.stats.tips.cutCorner >= 1, name + ': no red-line corner plate'); }
  const off = SS.deck.DEF.cutCorner, offH = SS.deck.DEF.holeFill; SS.deck.DEF.cutCorner = false; SS.deck.DEF.holeFill = false; /* v0.9.51：查洞补板也会把这个洞补上，两样都关才能看到 */ try { const r = hangCheck(snapOf('isle-of-dogs'), { ...P0, pull: 1 }); assert.ok(r.towers.some(t => t.hang > 0), 'without the corner plate the hole should come back'); } finally { SS.deck.DEF.cutCorner = off; SS.deck.DEF.holeFill = offH; } });

test('London Stratford · pull 1: where the room runs past the red line the base and the deck are both cut flat (counted apart, not as hanging)', () => {
  const r = hangCheck(snapOf('stratford'), { ...P0, pull: 1, towerPin: 0 } /* v0.9.51：塔所在的室不拉以后是正圆、碰不到红线；按原来的拉法看红线切平 */); assert.ok(r.towers.some(t => t.cut > 0), 'expected a red-line cut next to the base'); assert.ok(r.towers.every(t => t.hang === 0)); });

test('London snapshots carry no base-map context (only what the engine needs)', () => {
  for (const name of LONDON) { const s = snapOf(name); assert.equal(s.format, 'structure-studio/snapshot@1'); assert.ok(!('context' in s), name + ' still has context'); for (const k of ['site', 'roads', 'field', 'attractors']) assert.ok(k in s, name + ' misses ' + k); } });

// v0.9.51：塔所在的室不参与拉扯。离得够远的塔（车站 P2、Stratford）塔所在的室三档拉扯都是正圆、不放大塔环；
// 沿拉扯方向挨得太近的两座（Hampstead Heath、Thamesmead、Isle of Dogs）自动退回原来的做法，结果和关掉这一项时逐项相同
const roundness = z => { const r = z.poly.map(p => Math.hypot(p[0] - z.c[0], p[1] - z.c[1])); return Math.max(...r) / Math.min(...r); };
test('v0.9.51: the tower cell is left out of the pull and stays round; towers too close along the pull fall back to the old way', () => {
  for (const pull of [0.5, 1, 1.5]) { const site = SS.prepareSite(snapOf('stratford')), F = SS.buildStructure(site, { ...P0, pull }, new Set());
    assert.deepEqual(F.pinned, [true, true]); assert.equal(F.ringExtra, null, 'no ring enlargement'); for (const z of F.plazas) { assert.ok(z.ok, 'feet in the room'); assert.ok(roundness(z) < 1.05, 'round tower cell at pull ' + pull + ': ' + roundness(z).toFixed(3)); } }
  const site = SS.prepareSite(snapOf('isle-of-dogs')), A = SS.buildStructure(site, { ...P0, pull: 1 }, new Set()), B = SS.buildStructure(site, { ...P0, pull: 1, towerPin: 0 }, new Set());
  assert.deepEqual(A.pinned, [false, false], 'Isle of Dogs: the two towers are too close along the pull');
  assert.deepEqual(A.ringExtra, B.ringExtra); assert.equal(A.cellPolys.length, B.cellPolys.length); assert.deepEqual(SS.scoreStructure(A).groups, SS.scoreStructure(B).groups, 'same result as the old way');
});
// v0.9.51：查洞补板。Hampstead Heath 用以前那组用户参数时，路口旁边一块约 8 m² 的洞（四面都是板或室）补成三层板；默认参数下不补任何东西
test('v0.9.51: hole check fills the small closed hole next to the tower cell (Hampstead Heath, old user set), and nothing elsewhere', () => {
  const PU = { ...P0, nPrim: 2, coreR: 1100, sCore: 170, sOut: 160, pull: 1, wS: 21, wP: 28, blendK: 1.45, minThick: 24, colStep: 60, setback: 8 };
  const r = hangCheck(snapOf('hampstead-heath'), PU), t = r.D.stats.tips; assert.equal(t.holeFill, 1); assert.ok(t.holes[0].area > 4 && t.holes[0].area < 20, 'about 8 m²: ' + t.holes[0].area); assert.deepEqual(t.holes[0].lvs, [1, 2, 3]);
  assert.equal(r.D.stats.badPlates, 0); assert.ok(r.towers.every(x => x.hang === 0));
  for (const name of LONDON) assert.equal(hangCheck(snapOf(name), { ...P0 }).D.stats.tips.holeFill, 0, name + ' default: nothing to fill');
});

// v0.9.52：Kentish Town（19 公顷，1 座塔）。3 块 0.5 公顷以上的地块能放 4 个对位中心，但全在塔周围（2.3 × 塔环半径）里，所以 0 / 0；
// 结果不变，只记下个数，页面上说清楚原因
test('v0.9.52: Kentish Town shows 0 / 0 because every plot centre lies in the tower ring, and the page says so', () => {
  const site = SS.prepareSite(snapOf('kentish-town')), F = SS.buildStructure(site, { ...P0 }, new Set());
  assert.equal(F.reg.targets.length, 0); assert.equal(F.reg.nearTower, 4); assert.ok(F.reg.towerR > 150 && F.reg.towerR < 260, 'tower ring reach ' + F.reg.towerR);
  assert.ok(html.includes('个地块中心都在塔周围约') && html.includes("L('塔周围不对位', 'Tower ring, not registered')"), 'the page explains the 0 / 0');
  const P2 = SS.buildStructure(SS.prepareSite(JSON.parse(readFileSync(new URL('assets/station-p2.snapshot.json', dir), 'utf8'))), { ...P0 }, new Set()); assert.ok(P2.reg.targets.length > 0 && Number.isInteger(P2.reg.nearTower));
});

// v0.9.52：塔所在的室离红线太近、中间放不下一条环形走廊时，这座塔照原来的做法跟着拉。
// Croydon、Royal Docks 用以前那组用户参数（走廊 28 m）时，圆的室和红线之间只剩 6–8 m，走廊被红线切掉，塔座外面悬空 56 m、10 m；现在退回原来的做法，不悬空。默认参数下照样不拉
test('v0.9.52: a tower whose round cell would leave no room for a corridor before the red line stretches as before (Croydon, Royal Docks)', () => {
  const PU = { ...P0, nPrim: 2, coreR: 1100, sCore: 170, sOut: 160, pull: 1, wS: 21, wP: 28, blendK: 1.45, minThick: 24, colStep: 60, setback: 8 };
  for (const name of ['croydon', 'royal-docks']) {
    const u = hangCheck(snapOf(name), PU); assert.ok(u.F.pinned.every(v => !v), name + ' user set: falls back'); assert.ok(u.towers.every(t => t.ok && t.hang === 0), name + ' user set: ' + JSON.stringify(u.towers.map(t => t.hang)));
    const d = hangCheck(snapOf(name), { ...P0 }); assert.ok(d.F.pinned.every(v => v), name + ' default: left out of the pull'); assert.ok(d.towers.every(t => t.ok && t.hang === 0)); }
});
