// The research line's hand-overs between the apps (shared copy, 4 Dec 2026). Pure functions: no DOM, so they are
// tested in Node (tools/tests/line.test.mjs). The apps themselves are not changed; each step is handed what the
// next app already reads.
//
//   01 → 02  the mould page's cell package (format 'loop-city-cell-package'), as it sends it to the wool page
//   02 → 03  the wool page's parcel package (type 'loop-city-parcel-package', step 17), turned here into the site
//            Tensor Studio reads from its parent: window.__TENSOR_SITE_INPUT__ = { ring, features, ... } in WGS84
//   03 → 04  Structure Studio takes the network from Tensor Studio's window itself (its own snapshotFrom)
//
// The conversion 02 → 03 follows the one the wool's own "base for the tensor field" page made (25 Nov 2026):
// the wool's roads by class, the short junction stubs across the site edge (Tensor Studio anchors its main streets
// where streets cross the edge), rail and water as they are, the parks kept apart. Everything in the package is
// British National Grid metres; Tensor Studio's own bngToWGS84 is used, so a ring sent to it lands back where it was.

import { bngToWGS84, MAX_SIDE_M, MIN_AREA_M2 } from '../incubator/tensor-studio/scripts/site_builder.js?v=3583649';

const WOOL_CLS = { M: 'trunk', A: 'primary', B: 'secondary', C: 'tertiary' };   // the wool's own road classes
const EX_CLS = { M: 'motorway', A: 'primary', B: 'secondary' };                 // existing roads

const closeRing = r => (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1]) ? r.concat([r[0].slice()]) : r);
const boxOf = pts => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const q of pts) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); }
  return [a, b, c, d];
};
const areaOf = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(s / 2); };
const ll = p => p.map(q => { const v = bngToWGS84(q[0], q[1]); return [+v[0].toFixed(7), +v[1].toFixed(7)]; });

export function isCellPackage(pkg) { return !!pkg && pkg.format === 'loop-city-cell-package'; }
export function isParcelPackage(pkg) { return !!pkg && pkg.type === 'loop-city-parcel-package' && Array.isArray(pkg.parcels); }

/** The size Tensor Studio will check: across (m) and area (m²) of the ring it is sent, and whether it fits; how many pieces the parcels make and the area (m²) of those not sent. */
export function siteSize(pkg) {
  const ring = (pkg.site?.rings?.[0]) || pkg.parcels?.[0]?.outline || [];
  const b = boxOf(ring), across = Math.max(b[2] - b[0], b[3] - b[1]), area = areaOf(ring);
  // the parcels taken may make several pieces (the wool's siteRings, largest first): only the first goes on, the rest is left behind
  const rings = pkg.site?.rings || [], pieces = Math.max(1, rings.length), left = rings.slice(1).reduce((s, r) => s + areaOf(r), 0);
  return { across, area, fits: across <= MAX_SIDE_M && area >= MIN_AREA_M2, maxAcross: MAX_SIDE_M, minArea: MIN_AREA_M2, pieces, left };
}

/** The wool's parcel package → what Tensor Studio reads as window.__TENSOR_SITE_INPUT__ (without its callbacks). */
export function tensorSiteInput(pkg) {
  if (!isParcelPackage(pkg)) throw new Error('not a parcel package');
  const ring = (pkg.site?.rings?.[0]) || pkg.parcels[0].outline;
  const roads = [];
  for (const r of pkg.roads || []) roads.push({ coords: ll(r.p), cls: WOOL_CLS[r.cls] || 'minor', brunnel: null });
  for (const j of pkg.site?.junctions || []) roads.push({ coords: ll(j.stub), cls: WOOL_CLS[j.cls] || 'secondary', brunnel: null });
  // the wool bands put the existing roads among pkg.roads (existing_in_roads); an older package lists them apart
  if (!pkg.existing_in_roads) for (const r of pkg.existing?.roads || []) roads.push({ coords: ll(r.p), cls: EX_CLS[r.c] || 'minor', brunnel: null });
  const features = {
    roads,
    rails: (pkg.existing?.rail || []).map(r => ({ coords: ll(r.p), brunnel: null })),
    waters: (pkg.existing?.water || []).map(w => [ll(closeRing(w))]),
    waterways: [],
    buildings: [],                                                            // none at this scale: the streets run free
    parks: (pkg.parks || []).map(d => [ll(closeRing(d.outline))])            // a park stays a park
  };
  return { ring: ll(closeRing(ring)), features, elevation: null };
}
