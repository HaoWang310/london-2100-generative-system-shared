// The research line (app/line.js): the steps are catalogue apps, each app still has the hand-over the line relies on,
// and the wool's parcel package becomes a site Tensor Studio builds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tensorSiteInput, siteSize, isParcelPackage, isCellPackage } from '../../app/line-handover.js';
import { buildTensorSite, wgs84ToBNG } from '../../incubator/tensor-studio/scripts/site_builder.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = p => readFileSync(join(ROOT, p), 'utf8');
const PKG = JSON.parse(read('tools/tests/fixtures/parcel-package-p2.json'));

test('the five steps are the catalogue apps, in order, and their pages exist', async () => {
  const src = read('app/line.js');
  const ids = [...src.matchAll(/\{ id: '([a-z0-9-]+)', num: '(\d\d)', src: '([^']+)'/g)].map(m => ({ id: m[1], num: m[2], src: m[3] }));
  assert.deepEqual(ids.map(s => s.id), ['google-map-live', 'loop-city-mould-growth', 'loop-city-wool', 'tensor-studio', 'structure-studio']);
  assert.deepEqual(ids.map(s => s.num), ['00', '01', '02', '03', '04']);
  const cat = JSON.parse(read('incubator/catalogue.json')).items.map(i => i.id);
  for (const s of ids) {
    assert.ok(cat.includes(s.id), `${s.id} is in the catalogue`);
    assert.ok(existsSync(join(ROOT, s.src.endsWith('/') ? s.src + 'index.html' : s.src)), `${s.src} exists`);
  }
});

test('01 → 02: the mould page opens the wool by window.open and answers "wool-ready" with the cell package', () => {
  const m = read('incubator/loop-city-mould-growth/index.html');
  assert.match(m, /WOOL: "\.\.\/loop-city-wool\/index\.html"/);
  assert.match(m, /this\.win = window\.open\(this\.WOOL, this\.NAME\)/);
  assert.match(m, /d\.type !== "wool-ready"/);
  assert.match(m, /postMessage\(\{ type: "loop-city-cell-package", pkg: this\.last \}/);
  const w = read('incubator/loop-city-wool/index.html');
  assert.match(w, /const STORE = 'loopCity\.wool\.pkg';/);
  assert.match(w, /stored = sessionStorage\.getItem\(STORE\)/);
  assert.match(w, /d\.type === 'loop-city-cell-package' && d\.pkg\) start\(d\.pkg\)/);
  assert.match(w, /\[#&\]nosample/);
  assert.equal(isCellPackage({ format: 'loop-city-cell-package' }), true);
});

test('02 → 03: the wool still makes its parcel package from the parcels taken', () => {
  const w = read('incubator/loop-city-wool/index.html');
  assert.match(w, /\nfunction bpReady\(\) \{/);
  assert.match(w, /\nfunction bdParcelPackage\(L0\) \{/);
  assert.match(w, /type: 'loop-city-parcel-package', version: 2/);
  assert.match(w, /s\.textContent = \$\('appSrc'\)\.textContent;/, 'the wool code runs as a plain script, so its functions are on its window');
  const t = read('incubator/tensor-studio/index.html');
  assert.match(t, /host = window\.parent\.__TENSOR_SITE_INPUT__ \|\| null/);
  assert.match(t, /buildTensorSite\(\{ \.\.\.feats, ring: host\.ring, elevation: host\.elevation/);
});

test('02 → 03: the parcel package becomes a site that lands where it was and that Tensor Studio builds', () => {
  assert.ok(isParcelPackage(PKG));
  const size = siteSize(PKG);
  assert.ok(size.fits, `fits: ${Math.round(size.across)} m across, ${Math.round(size.area)} m²`);
  const s = tensorSiteInput(PKG);
  const ring = s.ring;
  assert.deepEqual(ring[0], ring[ring.length - 1], 'closed');
  for (const [lng, lat] of ring) assert.ok(lng > -1.5 && lng < 1 && lat > 51 && lat < 52.5, 'London, WGS84');
  const src = PKG.site.rings[0];
  for (let i = 0; i < src.length; i += Math.max(1, Math.floor(src.length / 20))) {
    const [e, n] = wgs84ToBNG(...ring[i]);
    assert.ok(Math.hypot(e - src[i][0], n - src[i][1]) < 0.5, 'back in British National Grid within 0.5 m');
  }
  assert.ok(s.features.roads.length >= PKG.roads.length, 'every wool road, and the junction stubs');
  assert.ok(s.features.roads.every(r => ['trunk', 'primary', 'secondary', 'tertiary', 'minor', 'motorway'].includes(r.cls)));
  assert.equal(s.features.parks.length, PKG.parks.length);
  const wind = JSON.parse(read('incubator/tensor-studio/assets/luton_wind.json'));
  const { D } = buildTensorSite({ ...s.features, ring: s.ring, elevation: null, wind, clip: null, keepBuildings: false });
  assert.ok(D.w > 0 && D.h > 0 && D.pieces.length >= 1, 'Tensor Studio builds the site');
});

test('03 → 04: Structure Studio still takes a network from a Tensor Studio window', () => {
  const st = read('incubator/structure-studio/index.html');
  assert.match(st, /\nfunction snapshotFrom\(win, step = 10\) \{/);
  assert.match(st, /\nasync function addInput\(snap, kind, fname\) \{/);
  assert.match(st, /\$\('busy'\)\.style\.display = 'block'; SITE = null;/);
  const ts = read('incubator/tensor-studio/app.js');
  assert.match(ts, /window\.__ts6 = \{ roadNet: \(\) =>/);
});

test('02 → 03: parcels that make several pieces: only the largest goes on, and the line says how much is left behind', () => {
  const r0 = PKG.site.rings[0], shift = r => r.map(([x, y]) => [x + 5000, y]), two = { ...PKG, site: { ...PKG.site, rings: [r0, shift(r0)] } };
  const one = siteSize(PKG), s2 = siteSize(two);
  assert.equal(one.pieces, PKG.site.rings.length); if (one.pieces === 1) assert.equal(one.left, 0);
  assert.equal(s2.pieces, 2); assert.ok(Math.abs(s2.left - one.area) < 1, 'the piece not sent'); assert.equal(s2.area, one.area, 'what is checked is still the first ring');
  assert.deepEqual(tensorSiteInput(two).ring, tensorSiteInput(PKG).ring, 'Tensor Studio is sent the first ring, as before');
  const line = read('app/line.js');
  assert.match(line, /if \(size\.pieces > 1\) toast\(tx\('onePiece'/, 'the line warns, then hands the first piece on as before');
  assert.match(line, /onePiece: \{ zh: '[^']*\{k\}[^']*\{ha\}[^']*\{left\}[^']*', en: '[^']*\{k\}[^']*\{ha\}[^']*\{left\}/);
});
