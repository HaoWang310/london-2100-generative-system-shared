// Cluster Studio · the engine on the built-in site, and what the page takes from Structure Studio (8 Dec 2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const INC = fileURLToPath(new URL('../', import.meta.url)), read = f => readFileSync(INC + f, 'utf8');
const load = (f, name) => { const self = {}; new Function('self', 'module', read(f))(self, undefined); return self[name]; };
const SS = load('structure-studio/engine/structure.js', 'SS'), CS = load('cluster-studio/engine/cluster.js', 'CS');
const page = read('cluster-studio/index.html'), ssPage = read('structure-studio/index.html');
const m = /const P = (\{[^}]*\});/.exec(ssPage);

function run(site, mass) { const snap = JSON.parse(read('structure-studio/assets/' + site + '.snapshot.json')), P0 = Function('return ' + m[1])();
  const F = SS.buildStructure(SS.prepareSite(snap), { ...P0, ...(snap.structureParams || {}) }, new Set()), B = CS.base(snap, F), Z = CS.zone(B), K = CS.parks(B, Z), M = CS.massing(B, K, mass), A = CS.account(B, K, M);
  return { snap, B, Z, K, M, A }; }
const sum = o => ['farm', 'agripark', 'public', 'housing', 'commercial', 'office'].reduce((s, k) => s + o[k], 0);

test('the page reads Structure Studio as it is: its engine, its defaults, its two stores, and never writes to them', () => {
  assert.ok(m, 'Structure Studio still keeps its defaults as "const P = {…};" (the page reads them the same way)');
  assert.ok(page.includes("/const P = (\\{[^}]*\\});/"), 'the page uses the same pattern');
  assert.ok(page.includes('<script src="../structure-studio/engine/structure.js"></script>'), 'the engine is Structure Studio’s own file, not a copy');
  assert.ok(page.includes("indexedDB.open('structureStudio', 1)") && ssPage.includes("indexedDB.open('structureStudio', 1)"), 'the same database and version');
  for (const s of ['inputs', 'snaps']) assert.ok(page.includes(`createObjectStore('${s}', { keyPath: 'id' })`) && ssPage.includes(`createObjectStore('${s}', { keyPath: 'id' })`), s + ': made the way Structure Studio makes it');
  assert.ok(page.includes("'readonly'") && !page.includes("'readwrite'"), 'read only');
  assert.ok(!/localStorage\.setItem\('structureStudio/.test(page), 'nothing of Structure Studio’s is written');
});

test('Station P2: uses, parks, masses and bridges follow the rules', () => { const { B, Z, K, M, A } = run('station-p2');
  assert.ok(B.parcels.length > 250 && B.towers.length === 2, 'the parcels and the two planting towers');
  assert.ok(Z.cent.length >= 5 && Z.cent.filter(c => c.tower).length === 2, 'the towers are centres, and the walkway gives more');
  for (let a = 0; a < Z.cent.length; a++) for (let b = a + 1; b < Z.cent.length; b++) if (!Z.cent[a].tower || !Z.cent[b].tower) assert.ok(Math.hypot(Z.cent[a].p[0] - Z.cent[b].p[0], Z.cent[a].p[1] - Z.cent[b].p[1]) > 520, 'centres keep their spacing');
  assert.ok(Math.abs(sum(Z.shares) - 1) < 1e-6 && Math.abs(sum(K.shares) - 1) < 1e-6, 'every parcel has one use');
  assert.ok(Z.shares.farm > 0.35 && Z.shares.farm < 0.6, 'mostly farmland, not only farmland: ' + Z.shares.farm);
  assert.ok(Z.bands[Z.bands.length - 1].farm > Z.bands[0].farm, 'more farmland farther from the towers');
  for (const k of ['farm', 'housing', 'public', 'office', 'commercial']) assert.ok(Math.abs(Z.shares[k] - Z.target[k]) < 0.01, k + ' is within one point of its target: ' + Z.shares[k] + ' / ' + Z.target[k]);
  const city = Z.cent.map(c => c.city), tw = Z.cent.filter(c => c.tower).map(c => c.city); assert.ok(Math.min(...tw) >= Math.max(...city) * 0.8 && Math.max(...city) > 1.5 * Math.min(...city), 'the settlements at the main attractors are the large ones');
  assert.ok(Math.abs(K.shares.public - Z.shares.public) < 0.03, 'the parks keep the public land’s area');
  assert.ok(K.park.n <= Z.cent.length + 2 && K.park.links >= 1 && K.shares.agripark > 0, 'one main park a settlement (a second piece only where the first can grow no further), joined along farmland: ' + K.park.n);
  assert.ok(Math.abs((K.shares.farm + K.shares.agripark) - Z.shares.farm) < 0.03, 'the productive landscape is still farmland');
  const s = M.stats; assert.ok(s.office > 10 && s.housing > 20 && s.commercial > 10, 'three kinds of mass');
  assert.ok(s.bridgeOffice > 0 && s.bridgeHousing > 0, 'offices to offices, housing to housing');
  assert.ok(s.lowBridge >= M.params.clear && M.params.clear > M.params.deckTop, 'every bridge passes over the structure: ' + s.lowBridge);
  for (const b of M.bridges) assert.ok(b.use === 'office' || b.use === 'housing');
  for (const [k, a] of Object.entries(M.layers)) { assert.equal(a.length % 9, 0, k + ': whole triangles'); assert.ok(a.every(Number.isFinite), k + ': finite'); }
  assert.ok(A.total.residents > 0 && A.total.jobs > 0 && A.clusters.length === K.cent.length);
  const again = run('station-p2').M.stats; assert.deepEqual(again, s, 'the same seed gives the same city');
});

test('switches: no bridges, and masses that do not reach the structure', () => { const { M } = run('station-p2', { bridges: false, meet: false });
  assert.equal(M.stats.bridgeOffice + M.stats.bridgeHousing, 0); assert.ok(!M.layers.bridgeOffice && !M.layers.bridgeHousing); assert.ok(M.stats.office > 10);
});

test('Station P2: a lake is water to its middle, not a rim 30 m wide', () => { const { B } = run('station-p2'), C = CS.context(B, {}), w = C.water; let a = 0;
  for (let q = 0; q < w.length; q += 9) a += Math.abs((w[q + 3] - w[q]) * (w[q + 7] - w[q + 1]) - (w[q + 6] - w[q]) * (w[q + 4] - w[q + 1])) / 2;
  let all = 0; for (let k = 0; k < B.W * B.H; k++) if (B.water[k]) all++; all *= B.G * B.G;
  const dS = CS._edt(B.site, B.W, B.H); let rim = 0; for (let k = 0; k < B.W * B.H; k++) if (B.water[k] && dS[k] < 30) rim++; rim *= B.G * B.G;
  assert.ok(a > 1.5 * rim && a > 0.7 * all && a <= 1.05 * all, 'the water drawn: ' + Math.round(a) + ' m²; the rim alone ' + Math.round(rim) + '; all in the frame, far lakes too, ' + Math.round(all));
  assert.ok(/water: \['water', COL\.water/.test(read('cluster-studio/index.html')), 'drawn in the colour of its key'); });
test('Station P2: the ground of a tower’s room is farmland, though the room is no parcel', () => { const { B } = run('station-p2');
  const g = CS.ground(B, B.parcels.map(() => 'housing')); assert.ok(g.g_farm && g.g_farm.length > 0, 'farmland under the tower base, whatever the parcels are');
  let inRoom = 0, onRoad = 0; for (let q = 0; q < g.g_farm.length; q += 9) { const x = (g.g_farm[q] + g.g_farm[q + 3] + g.g_farm[q + 6]) / 3, y = (g.g_farm[q + 1] + g.g_farm[q + 4] + g.g_farm[q + 7]) / 3, i = Math.floor((x - B.ox) / B.G), j = Math.floor((y - B.oy) / B.G), k = j * B.W + i;
    if (B.room[k] >= 0 && B.rooms[B.room[k]].tower) inRoom++; if (B.road[k]) onRoad++; }
  const tris = g.g_farm.length / 9; assert.ok(inRoom > tris * 0.95 && onRoad < tris * 0.1, 'inside the rooms of the towers and off the streets (edge triangles apart): ' + inRoom + ' / ' + tris + ', on a street ' + onRoad);
  assert.ok(B.parcels.every(u => !B.rooms[B.room[u.cells[0]]].tower), 'still no parcel there, so the shares are as before'); });

test('Station P2: the zoning answers to its controls, one thing each', () => { const { B, Z } = run('station-p2'), zone = o => CS.zone(B, o), spread = Z0 => { const c = Z0.cent.map(c => c.city); return Math.max(...c) / Math.min(...c); };
  assert.ok(B.attractors.length === 4 && Z.attractors === B.attractors, 'the attractors of the tensor field are read from the snapshot');
  const more = zone({ share: { office: 0.2 } }); assert.ok(Math.abs(more.shares.office - 0.2) < 0.01 && Math.abs(more.shares.farm - 0.35) < 0.01 && Math.abs(more.shares.housing - Z.shares.housing) < 0.01, 'a larger share of offices is taken from the farmland');
  assert.ok(spread(zone({ conc: 0 })) < spread(Z), 'concentration makes the settlements differ: ' + spread(zone({ conc: 0 })) + ' < ' + spread(Z));
  const loose = zone({ clump: 0 }), n = p => p.public + p.office + p.commercial; assert.ok(n(Z.patches) < n(loose.patches), 'clumping joins parcels of a kind: ' + n(Z.patches) + ' < ' + n(loose.patches));
  // 2026-12-09：住宅也成片；落单的地块并回同类；成片程度整根滑杆都起作用；不用随机数
  { const all = p => n(p) + p.housing, half = zone({ clump: 0.3 }), most = zone({ clump: 1 });
    assert.ok(all(loose.patches) > all(half.patches) && all(half.patches) > all(Z.patches) && all(Z.patches) > all(most.patches), 'more clumping, fewer patches, all the way along: ' + [loose, half, Z, most].map(r => all(r.patches)));
    assert.ok(Z.patches.housing < loose.patches.housing && Z.patches.housing <= 22, 'housing joins up too: ' + Z.patches.housing);
    assert.ok(Z.strays <= 3 && Z.strays < loose.strays / 4 && Z.tidied > 0, 'parcels with no neighbour of their own kind: ' + Z.strays + ' (parcel by parcel: ' + loose.strays + ')');
    const nb = B.nb, shut = r => r.z.filter((u, k) => u === 'farm' && nb[k].length && !nb[k].some(b => r.z[b] === 'farm')).length; assert.ok(shut(Z) <= 1 && shut(loose) <= 2, 'farmland shut in by the city: ' + shut(Z));
    for (const r of [loose, half, Z, most]) for (const u of ['housing', 'public', 'office', 'commercial']) assert.ok(Math.abs(r.shares[u] - r.target[u]) < 0.0045, 'the shares hold after the strays are joined: ' + u + ' ' + r.shares[u]);
    assert.deepEqual(zone({}).z, Z.z, 'the same input, the same plan'); assert.ok(!/rnd\(|Math\.random/.test(read('cluster-studio/engine/cluster.js').match(/function zone[\s\S]*?function shares/)[0]), 'no random numbers in the zoning'); }
  assert.ok(zone({ spacing: 300 }).cent.length > Z.cent.length, 'a smaller spacing gives more settlements');
  const dOff = Z0 => { let s = 0, a = 0; B.parcels.forEach((u, k) => { if (Z0.z[k] === 'office') { s += Z0.dC[k] * u.a; a += u.a; } }); return s / a; };
  assert.ok(dOff(zone({ follow: { office: 'outer' } })) > dOff(Z) * 1.15, 'offices sent to the edge stand farther from their centres');
  for (const f of CS.FOLLOW) { const z = zone({ follow: { office: f, commercial: f, public: f, housing: f } }); assert.ok(Math.abs(z.shares.farm - z.target.farm) < 0.015, f + ' keeps the shares'); }
  assert.deepEqual(zone({}).z, Z.z, 'the same input gives the same zoning');
  assert.ok(Z.full >= 1 && Z.full <= 2 && zone({ conc: 0 }).full === 0 && Z.cent.every(c => c.city <= c.land * 0.99), 'the settlements at the towers are full at the default concentration, none when all are alike');
  assert.match(read('cluster-studio/index.html'), /id="h_conc"[\s\S]*markAttr: \['mark'/, 'the page says when settlements are full and marks the attractors');
});
