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
  for (let a = 0; a < Z.cent.length; a++) for (let b = a + 1; b < Z.cent.length; b++) if (!Z.cent[a].tower || !Z.cent[b].tower) assert.ok(Math.hypot(Z.cent[a].p[0] - Z.cent[b].p[0], Z.cent[a].p[1] - Z.cent[b].p[1]) > 400, 'centres keep their spacing');
  assert.ok(Math.abs(sum(Z.shares) - 1) < 1e-6 && Math.abs(sum(K.shares) - 1) < 1e-6, 'every parcel has one use');
  assert.ok(Z.shares.farm > 0.35 && Z.shares.farm < 0.6, 'mostly farmland, not only farmland: ' + Z.shares.farm);
  assert.ok(Z.bands[Z.bands.length - 1].farm > Z.bands[0].farm, 'more farmland farther from the towers');
  assert.ok(Math.abs(K.shares.public - Z.shares.public) < 0.03, 'the parks keep the public land’s area');
  assert.ok(K.park.n <= Z.cent.length && K.park.links >= 1 && K.shares.agripark > 0, 'one main park a settlement at most, joined along farmland');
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
