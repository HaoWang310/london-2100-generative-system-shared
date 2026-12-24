// The plant kit (v3, 19 Dec): the module library's low-poly crop shapes (copied from App 1 v1, unchanged in App 1), shared by the
// lattice app's near plants (proxies) and its isolated module view. Two levels: G.* = the near shapes (true leaves, berries, trusses),
// LO.* = the far shapes (a few triangles each), so many plants stay light on a laptop's graphics chip. Sizes in metres, z up.
(function (root) {
'use strict';
const T = root.THREE;
const MATC = {
  frame: 0x7C7C7C, tray: 0xCBCBC6, tray2: 0x4D4D4D, led: 0xF0F0F0, ledv: 0xF0F0F0, pipe: 0x6E6E6E, duct: 0x6E6E6E, steel: 0xCBCBC6, grate: 0x6E6E6E,
  glass: 0xCBCBC6, raft: 0xF0F0F0, soil: 0x444444, planter: 0x7C7C7C, trunk: 0x6E6E6E, root: 0xCBCBC6, pallet: 0x6E6E6E, crate: 0x7C7C7C, feed: 0x444444,
  robot: 0xF0F0F0, tankwall: 0xCBCBC6, broth: 0xF2D99E, broth2: 0xE8684A, algae: 0x647741, mush: 0xF0F0F0, fish: 0xCBCBC6,
  leaf1: 0xA9B57F, leaf2: 0x647741, leaf3: 0x90A470, leaf4: 0xAFC194, fruitR: 0xE8684A, fruitO: 0xEFA65C, fruitG: 0x445428, grain: 0xF2D99E
};
const OPAC = { glass: 0.14, tankwall: 0.22, algae: 0.85, root: 0.45 };
function merge(list) {                       // merge non-indexed copies of geometries, each with its own transform
  let n = 0; const parts = list.map(([g, m]) => { const q = (g.index ? g.toNonIndexed() : g.clone()); q.applyMatrix4(m); n += q.attributes.position.count; return q; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const q of parts) { pos.set(q.attributes.position.array, o * 3); q.computeVertexNormals(); nor.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.computeBoundingSphere(); return out;
}
const M4 = (x, y, z, sx, sy, sz, rx, ry, rz) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx, sy, sz));
const G = {};
G.box = new T.BoxGeometry(1, 1, 1);
G.cyl = new T.CylinderGeometry(1, 1, 1, 16, 1).rotateX(Math.PI / 2);
G.sph = new T.SphereGeometry(1, 14, 10);
const leaf = new T.IcosahedronGeometry(1, 0), blob = new T.IcosahedronGeometry(1, 1), cone = new T.ConeGeometry(1, 1, 5).rotateX(Math.PI / 2), stem = new T.CylinderGeometry(1, 1, 1, 4).rotateX(Math.PI / 2);
function rosette(nLeaf, r, h, lw, tilt, extra) {
  const L = []; for (let i = 0; i < nLeaf; i++) { const a = i / nLeaf * 6.283; L.push([leaf, M4(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, h * 0.45, r * 0.55, lw, h * 0.45, 0, tilt, a)]); }
  L.push([leaf, M4(0, 0, h * 0.5, r * 0.35, r * 0.35, h * 0.5)]); if (extra) L.push(...extra); return merge(L);
}
G.lettuce = rosette(7, 0.17, 0.15, 0.06, 0.5);
G.kale = rosette(6, 0.22, 0.34, 0.05, 0.35);
G.herb = merge([0, 1, 2].map(i => { const a = i * 2.09; return [leaf, M4(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.12, 0.035, 0.035, 0.12)]; }).concat([0, 1, 2, 3].map(i => { const a = i * 1.57; return [leaf, M4(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.2, 0.04, 0.025, 0.02, 0, 0.4, a)]; })));
G.carpet = G.box;
G.straw = rosette(5, 0.2, 0.16, 0.07, 0.55);
G.berries = merge([0, 1, 2, 3].map(i => { const a = i * 1.57 + 0.4; return [cone, M4(Math.cos(a) * 0.11, Math.sin(a) * 0.11, -0.03, 0.018, 0.018, 0.045, Math.PI, 0, 0)]; }));
G.berries_out = merge([0, 1, 2].map(i => [cone, M4(0.1, (i - 1) * 0.05, -0.06 - i * 0.02, 0.02, 0.02, 0.05, Math.PI, 0, 0)]));
G.wheat = merge([0, 1, 2, 3].map(i => { const a = i * 1.57; return [stem, M4(Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0.22, 0.003, 0.003, 0.44, Math.sin(a) * 0.06, Math.cos(a) * 0.06, 0)]; }).concat([[leaf, M4(0, 0, 0.12, 0.05, 0.05, 0.12)]]));
G.heads = merge([0, 1, 2, 3].map(i => { const a = i * 1.57; return [leaf, M4(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.47, 0.01, 0.01, 0.04)]; }));
G.rice = merge([0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.047; return [G.box, M4(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.28, 0.006, 0.02, 0.56, Math.sin(a) * 0.25, Math.cos(a) * 0.25, a)]; }));
G.truss = merge([0, 1, 2, 3].map(i => [leaf, M4((i % 2) * 0.05, (i > 1 ? 1 : 0) * 0.05, -i * 0.03, 0.035, 0.035, 0.035)]));
G.mush = merge([[stem, M4(0, 0, 0.025, 0.012, 0.012, 0.05)], [blob, M4(0, 0, 0.055, 0.04, 0.04, 0.022)]]);
G.fish = merge([[blob, M4(0, 0, 0, 0.18, 0.045, 0.06)], [cone, M4(-0.21, 0, 0, 0.05, 0.012, 0.08, 0, Math.PI / 2, 0)]]);
G.trunk = merge([[stem, M4(0, 0, 0.5, 0.05, 0.05, 1)]]);
G.canopy = new T.IcosahedronGeometry(0.5, 1);
G.apple = new T.IcosahedronGeometry(0.04, 0);
G.tuber = new T.IcosahedronGeometry(1, 0).scale(0.05, 0.035, 0.035);
G.roots = new T.ConeGeometry(0.12, 1, 8, 1, true).rotateX(-Math.PI / 2);
G.figure = merge([[stem, M4(-0.09, 0, 0.42, 0.065, 0.065, 0.84)], [stem, M4(0.09, 0, 0.42, 0.065, 0.065, 0.84)], [G.box, M4(0, 0, 1.15, 0.38, 0.2, 0.62)],
  [stem, M4(-0.24, 0, 1.12, 0.05, 0.05, 0.62)], [stem, M4(0.24, 0, 1.12, 0.05, 0.05, 0.62)], [G.sph, M4(0, 0, 1.64, 0.11, 0.11, 0.14)]]);
// lattice extras: a tomato vine of one storey (leaves round a stem, unit height, scaled to the bay), a cluster of oyster mushrooms on a block,
// a potato plant on its box, an insect crate, an algae tube
G.vine1 = (() => { const L = [[stem, M4(0, 0, 0.5, 0.008, 0.008, 1)]]; for (let z = 0.08; z < 1; z += 0.09) { const a = z * 23; L.push([leaf, M4(Math.cos(a) * 0.1, Math.sin(a) * 0.1, z, 0.12, 0.05, 0.012, 0, 0.25, a)]); } return merge(L); })();
G.oyster = merge([0, 1, 2, 3, 4].map(i => { const a = i * 1.26; return [blob, M4(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.02 * (i % 3), 0.05, 0.035, 0.012, 0, 0.3, a)]; }));
G.potato = rosette(6, 0.3, 0.42, 0.07, 0.3);
G.crate = merge([[G.box, M4(0, 0, 0.06, 0.6, 0.4, 0.12)]]);
G.tube = new T.CylinderGeometry(0.06, 0.06, 1, 8, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5);
// far shapes: one or two leaves, a dot of fruit
const LO = {};
LO.lettuce = merge([[leaf, M4(0, 0, 0.07, 0.15, 0.15, 0.07)]]);
LO.kale = merge([[leaf, M4(0, 0, 0.16, 0.18, 0.18, 0.16)]]);
LO.herb = merge([[leaf, M4(0, 0, 0.12, 0.06, 0.06, 0.12)]]);
LO.straw = merge([[leaf, M4(0, 0, 0.08, 0.17, 0.17, 0.08)]]);
LO.berries = merge([[leaf, M4(0.1, 0, -0.03, 0.03, 0.03, 0.04)], [leaf, M4(-0.08, 0.05, -0.03, 0.03, 0.03, 0.04)]]);
LO.wheat = merge([[leaf, M4(0, 0, 0.25, 0.05, 0.05, 0.25)]]);
LO.heads = merge([[leaf, M4(0, 0, 0.47, 0.03, 0.03, 0.05)]]);
LO.vine1 = merge([[leaf, M4(0, 0, 0.5, 0.16, 0.16, 0.5)]]);
LO.truss = merge([[leaf, M4(0, 0, 0, 0.06, 0.06, 0.06)]]);
LO.oyster = merge([[leaf, M4(0, 0, 0.02, 0.09, 0.06, 0.03)]]);
LO.potato = merge([[leaf, M4(0, 0, 0.2, 0.3, 0.3, 0.2)]]);
LO.crate = G.crate; LO.tube = new T.CylinderGeometry(0.06, 0.06, 1, 4, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5); LO.fish = merge([[leaf, M4(0, 0, 0, 0.18, 0.05, 0.05)]]);
function special(key, it, cut) {            // geometries built with their true size (not scaled): rings, tanks, vessels, vines
  const R = it[5], h = it[7];
  if (key === 'ring') { const p = [[R - 0.2, -0.06], [R - 0.2, 0.06], [R - 0.18, 0.06], [R - 0.18, -0.04], [R + 0.02, -0.04], [R + 0.02, 0.06], [R + 0.04, 0.06], [R + 0.04, -0.06]].map(([a, b]) => new T.Vector2(a, b)); return new T.LatheGeometry(p, 48).rotateX(Math.PI / 2); }
  if (key === 'tankwall') return new T.CylinderGeometry(R, R, h, 40, 1, true).rotateX(Math.PI / 2);
  if (key === 'broth') return new T.CylinderGeometry(R, R, h, 32, 1).rotateX(Math.PI / 2);
  if (key === 'vessel') {
    const th = cut ? Math.PI * 1.45 : Math.PI * 2, ts = cut ? Math.PI * 1.05 : 0, d = R * 0.35;
    const body = new T.CylinderGeometry(R, R, h - 2 * d, 40, 1, true, ts, th).rotateX(Math.PI / 2);
    const top = new T.SphereGeometry(R, 40, 8, ts, th, 0, Math.PI / 2).scale(1, d / R, 1).rotateX(Math.PI / 2).translate(0, 0, h / 2 - d);
    const bot = new T.SphereGeometry(R, 40, 8, ts, th, Math.PI / 2, Math.PI / 2).scale(1, d / R, 1).rotateX(Math.PI / 2).translate(0, 0, -h / 2 + d);
    return merge([[body, new T.Matrix4()], [top, new T.Matrix4()], [bot, new T.Matrix4()]]);
  }
  if (key === 'vine') { const L = [[stem, M4(0, 0, h / 2, 0.008, 0.008, h)]]; for (let z = 0.25; z < h; z += 0.32) { const a = z * 7; L.push([leaf, M4(Math.cos(a) * 0.12, Math.sin(a) * 0.12, z, 0.14, 0.06, 0.012, 0, 0.2, a)]); } return merge(L); }
  return null;
}
const SPECIAL = new Set(['ring', 'tankwall', 'broth', 'vessel', 'vine']);
root.PK = { G, LO, merge, M4, special, SPECIAL, MATC, OPAC };
})(window);

// COPY of the farming tower chat's plants.js (v7, 19 Dec), taken 19 Dec night for the plant library. Only change: the return line exports more helpers.
// plants.js (v6, 19 Dec): clay plants built from their structure (trunk, branches, leaves), not blobs.
// The user (19 Dec): "a mix of canopy sizes", "just circular blob trees is not giving the effect"; references: the Barbican
// Conservatory, the Sky Garden, the Eden Project (layers: canopy, understorey, ground; trailing edges; terraces).
// PLANTS.make(kind, seed, H) -> { wood: {pos, idx}, leaf: {pos, idx}, fruit: {pos, idx}, H, W }   (metres, z up, origin at the base)
// PLANTS.person(seed) -> the same, a 1.75-1.85 m clay figure.  PLANTS.KINDS lists the kinds with their layer and usual height.
const PLANTS = (function () {
  'use strict';
  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
  function perp(d) { const a = Math.abs(d[2]) < 0.92 ? [0, 0, 1] : [1, 0, 0]; const u = norm(cross(d, a)); return [u, cross(d, u)]; }
  function rot(v, k, ang) { const c = Math.cos(ang), s = Math.sin(ang); return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); }
  class Acc { constructor() { this.pos = []; this.idx = []; } v(p) { this.pos.push(p[0], p[1], p[2]); return this.pos.length / 3 - 1; } t(a, b, c) { this.idx.push(a, b, c); } }

  // a tube through pts with radii rs (parallel-transported frames, so it never twists), a pointed cap at the end
  function tube(A, pts, rs, n) {
    let pu = null; const rings = [];
    for (let i = 0; i < pts.length; i++) {
      const d = norm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      let u = pu ? sub(pu, mul(d, dot(pu, d))) : perp(d)[0]; if (len(u) < 1e-6) u = perp(d)[0]; u = norm(u); pu = u; const v = cross(d, u);
      const ring = []; for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; ring.push(A.v(add(pts[i], add(mul(u, Math.cos(a) * rs[i]), mul(v, Math.sin(a) * rs[i]))))); }
      rings.push(ring);
    }
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k]; A.t(a, b, c); A.t(a, c, d); }
    const L = rings[rings.length - 1], e = pts.length - 1, tip = A.v(add(pts[e], mul(norm(sub(pts[e], pts[e - 1] || pts[e])), rs[e] * 0.8)));
    for (let k = 0; k < n; k++) A.t(L[k], L[(k + 1) % n], tip);
  }
  // a simple leaf: a folded blade from base along dir, its face toward up; droop bends the tip down (4 triangles)
  function leaf(A, base, dir, up, L, W, droop) {
    const side = norm(cross(dir, up)), un = norm(cross(side, dir)), dz = t => -droop * L * t * t;
    const P = (t, s, h) => add(add(base, mul(dir, t * L)), add(mul(side, s * W), [0, 0, h]));
    const b = A.v(base), m = A.v(add(P(0.48, 0, dz(0.48)), mul(un, 0.10 * W))), l1 = A.v(P(0.22, -0.40, dz(0.22))), l2 = A.v(P(0.62, -0.42, dz(0.62))),
      r1 = A.v(P(0.22, 0.40, dz(0.22))), r2 = A.v(P(0.62, 0.42, dz(0.62))), tp = A.v(P(1, 0, dz(1)));
    A.t(b, l1, m); A.t(l1, l2, m); A.t(l2, tp, m); A.t(tp, r2, m); A.t(r2, r1, m); A.t(r1, b, m);
  }
  // a long blade along a curved midrib (banana, taro, palm and fern fronds): mid(t) gives the rib, wid(t) the half-width, fold lifts the rib;
  // tear: chance a segment of one half is missing (banana leaves tear in the wind)
  function blade(A, mid, side, wid, segs, fold, tear, R) {
    let prev = null;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, c = mid(t), w = wid(t), s = side(t);
      const row = [A.v(add(c, add(mul(s, -w), [0, 0, -fold * w]))), A.v(c), A.v(add(c, add(mul(s, w), [0, 0, -fold * w])))];
      if (prev) { const tl = tear && R() < tear, tr = tear && R() < tear;
        if (!tl) { A.t(prev[0], row[0], row[1]); A.t(prev[0], row[1], prev[1]); }
        if (!tr) { A.t(prev[1], row[1], row[2]); A.t(prev[1], row[2], prev[2]); } }
      prev = row;
    }
  }
  function ball(A, c, r) { // a small low sphere (fruit, heads)
    const n = 7, m = 5, ids = [];
    for (let j = 0; j <= m; j++) { const ph = j / m * Math.PI; for (let i = 0; i < n; i++) { const th = i / n * 2 * Math.PI; ids.push(A.v([c[0] + r * Math.sin(ph) * Math.cos(th), c[1] + r * Math.sin(ph) * Math.sin(th), c[2] + r * Math.cos(ph)])); } }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, cc = (j + 1) * n + (i + 1) % n, d = (j + 1) * n + i; A.t(a, b, cc); A.t(a, cc, d); }
  }
  const sidesFor = r => r > 0.18 ? 10 : r > 0.08 ? 8 : r > 0.035 ? 6 : 4;

  // ---------------------------------------------------------------- broadleaf trees and shrubs: a branching skeleton with sprays of leaves
  // S: stems, stemTilt, L[depth] (as a share of the height), kids[depth], spread[depth] (deg), up[depth] (bend toward the sky, minus = weeping),
  //    gnarl, r0 (trunk radius / height), leafFrom (depth), sprays[depth], leaves (per spray), leafL, leafW, droop, fruit, fruitR
  function broadleaf(S, seed, H, lod) {
    lod = lod || 1;
    const R = rng(seed), wood = new Acc(), lf = new Acc(), fr = new Acc(); let nFruit = 0;
    const jit = k => (R() * 2 - 1) * k;
    function spray(p, d, depth) {
      const m = Math.max(3, Math.round((S.leaves + Math.floor(R() * 3)) * lod));
      for (let i = 0; i < m; i++) {
        const az = i / m * 2 * Math.PI + jit(0.4), [u, v] = perp(d), out = norm(add(mul(d, 0.55 + R() * 0.3), add(mul(u, Math.cos(az)), mul(v, Math.sin(az)))));
        const dir = norm(add(out, [0, 0, -S.droop * 0.6 + jit(0.15)])), upv = norm(add([0, 0, 1], mul(out, 0.4 + jit(0.3)))), sc = 0.75 + R() * 0.5;
        leaf(lf, add(p, mul(out, 0.02 * H)), dir, upv, S.leafL * sc, S.leafW * sc, S.droop);
      }
      if (S.fruit && R() < S.fruit) { nFruit++; ball(fr, add(p, [jit(0.15), jit(0.15), -S.fruitR * 2.2]), S.fruitR); }
    }
    function grow(p, d, L, r, depth) {
      const n = depth === 0 ? 7 : depth === 1 ? 6 : 4, pts = [p], rs = [r * (depth === 0 ? 1.45 : 1)]; let q = p, dd = d;
      for (let i = 1; i <= n; i++) {
        dd = norm(add(add(dd, [0, 0, (S.up[depth] || 0)]), [jit(S.gnarl), jit(S.gnarl), jit(S.gnarl * 0.5)]));
        q = add(q, mul(dd, L / n)); pts.push(q); rs.push(r * Math.max(0.2, 1 - (S.taper || 0.55) * i / n));
      }
      tube(wood, pts, rs, sidesFor(r));
      const at = t => { const f = t * n, i = Math.min(n - 1, Math.floor(f)); return [lerp(pts[i], pts[i + 1], f - i), rs[i] + (rs[i + 1] - rs[i]) * (f - i), norm(sub(pts[i + 1], pts[i]))]; };
      if (depth < S.kids.length) {
        const k = S.kids[depth] + (R() < 0.35 ? 1 : 0), from = S.from[depth] != null ? S.from[depth] : 0.45, rot0 = R() * 6.28;
        for (let j = 0; j < k; j++) {
          const t = depth === 0 && S.crown ? 1 : Math.min(1, from + (1 - from) * (j + 0.5) / k + jit(0.06)), [c, rc, pd] = at(t);
          const [u] = perp(pd), ax = rot(u, pd, rot0 + j * 2.39996 + jit(0.4)), sp = (S.spread[depth] + jit(10)) * Math.PI / 180;
          const nd = norm(rot(pd, ax, sp)), cl = S.L[depth + 1] * H * (0.75 + R() * 0.45) * (depth === 0 ? 1 : (1.15 - 0.4 * t));
          grow(c, nd, cl, Math.max(0.012, rc * (S.kidR || 0.62)), depth + 1);
        }
      }
      if (depth >= S.leafFrom) {
        const ns = S.sprays[depth] || 1;
        for (let j = 0; j < ns; j++) { const t = ns === 1 ? 1 : 0.35 + 0.65 * j / (ns - 1), [c, , pd] = at(t); spray(c, pd, depth); }
      }
    }
    for (let s = 0; s < S.stems; s++) {
      const az = s / S.stems * 6.28 + R() * 1.2, tl = (S.stems > 1 ? S.stemTilt : jit(S.stemTilt || 4)) * Math.PI / 180;
      const d = norm([Math.sin(tl) * Math.cos(az), Math.sin(tl) * Math.sin(az), Math.cos(tl)]), b = S.stems > 1 ? [Math.cos(az) * 0.12 * S.r0 * H * 4, Math.sin(az) * 0.12 * S.r0 * H * 4, 0] : [0, 0, 0];
      grow(b, d, S.L[0] * H * (S.stems > 1 ? 0.8 + R() * 0.4 : 1), S.r0 * H * (S.stems > 1 ? 0.7 : 1), 0);
    }
    return fit({ wood, leaf: lf, fruit: fr }, H, S.keepH);
  }
  // scale to the asked height (the skeleton is grown loosely; the height is the design figure)
  function fit(o, H, keep) {
    let zmax = 0, wx = 0; for (const A of [o.wood, o.leaf, o.fruit]) for (let i = 0; i < A.pos.length; i += 3) { zmax = Math.max(zmax, A.pos[i + 2]); wx = Math.max(wx, Math.hypot(A.pos[i], A.pos[i + 1])); }
    const k = keep || zmax <= 0 ? 1 : H / zmax;
    if (k !== 1) for (const A of [o.wood, o.leaf, o.fruit]) for (let i = 0; i < A.pos.length; i++) A.pos[i] *= k;
    return { wood: o.wood, leaf: o.leaf, fruit: o.fruit, H: zmax * k, W: 2 * wx * k };
  }

  const SPECIES = {
    // big fruit canopy, a dense dome of drooping sprays (mango-like, a warm-house tree)
    mango: { stems: 1, L: [0.30, 0.34, 0.24, 0.15, 0.09], kids: [5, 3, 3, 3], spread: [36, 40, 42, 46], up: [0, 0.10, 0.06, 0.03, -0.02], from: [0.8, 0.35, 0.35, 0.3],
      gnarl: 0.10, r0: 0.024, leafFrom: 3, sprays: { 3: 3, 4: 3 }, leaves: 13, leafL: 0.46, leafW: 0.15, droop: 0.5, fruit: 0.10, fruitR: 0.07 },
    // tall, more open and upright canopy (avocado / walnut-like)
    avocado: { stems: 1, L: [0.38, 0.32, 0.22, 0.13, 0.08], kids: [4, 3, 3, 2], spread: [30, 38, 40, 44], up: [0, 0.16, 0.10, 0.05, 0.0], from: [0.75, 0.4, 0.4, 0.4],
      gnarl: 0.08, r0: 0.020, leafFrom: 3, sprays: { 3: 3, 4: 3 }, leaves: 11, leafL: 0.42, leafW: 0.19, droop: 0.25, fruit: 0.08, fruitR: 0.06 },
    // fig: several stems from the ground, a wide umbrella of big leaves
    fig: { stems: 4, stemTilt: 26, L: [0.42, 0.30, 0.20, 0.12], kids: [3, 3, 2], spread: [38, 42, 46], up: [0, 0.05, 0.03, 0.0], from: [0.5, 0.4, 0.4],
      gnarl: 0.12, r0: 0.028, leafFrom: 2, sprays: { 2: 2, 3: 3 }, leaves: 6, leafL: 0.42, leafW: 0.36, droop: 0.15, fruit: 0.15, fruitR: 0.045 },
    // olive: a leaning, gnarled trunk and an airy crown of fine leaves
    olive: { stems: 1, stemTilt: 12, L: [0.30, 0.36, 0.25, 0.14, 0.08], kids: [3, 3, 3, 3], spread: [34, 44, 46, 50], up: [0, 0.06, 0.04, 0.0, -0.04], from: [0.7, 0.35, 0.35, 0.3],
      gnarl: 0.28, r0: 0.040, taper: 0.62, leafFrom: 3, sprays: { 3: 2, 4: 3 }, leaves: 8, leafL: 0.20, leafW: 0.045, droop: 0.2, fruit: 0, fruitR: 0.03 },
    // citrus: a short trunk, a dense round crown, fruit showing
    citrus: { stems: 1, L: [0.22, 0.32, 0.26, 0.16, 0.10], kids: [4, 3, 3, 2], spread: [40, 46, 48, 50], up: [0, 0.10, 0.04, 0.0, -0.02], from: [0.9, 0.3, 0.3, 0.3],
      gnarl: 0.10, r0: 0.030, leafFrom: 3, sprays: { 3: 2, 4: 2 }, leaves: 9, leafL: 0.24, leafW: 0.11, droop: 0.2, fruit: 0.4, fruitR: 0.055 },
    // pomegranate / guava: a multi-stem small tree, slightly weeping
    pomegranate: { stems: 3, stemTilt: 18, L: [0.40, 0.32, 0.22, 0.12], kids: [3, 3, 3], spread: [34, 40, 44], up: [0, 0.04, 0.0, -0.05], from: [0.45, 0.35, 0.3],
      gnarl: 0.14, r0: 0.022, leafFrom: 2, sprays: { 2: 1, 3: 3 }, leaves: 8, leafL: 0.22, leafW: 0.08, droop: 0.35, fruit: 0.25, fruitR: 0.05 },
    // berry and coffee shrubs: many stems from the ground, a soft mound
    shrub: { stems: 7, stemTilt: 30, L: [0.55, 0.40, 0.25], kids: [3, 3], spread: [36, 40], up: [0, 0.06, 0.02], from: [0.4, 0.35],
      gnarl: 0.16, r0: 0.012, leafFrom: 1, sprays: { 1: 1, 2: 3 }, leaves: 7, leafL: 0.14, leafW: 0.07, droop: 0.25, fruit: 0.2, fruitR: 0.02 },
  };

  // ---------------------------------------------------------------- palms, bananas, tree ferns, big leaves, herbs, trailing plants
  function palm(seed, H) { // date palm: a ringed trunk, a crown of arching feather fronds, hanging dates
    const R = rng(seed), wood = new Acc(), lf = new Acc(), fr = new Acc(), jit = k => (R() * 2 - 1) * k;
    const lean = [jit(0.12), jit(0.12)], th = H - 2.2, pts = [], rs = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([lean[0] * th * t * t, lean[1] * th * t * t, th * t]); rs.push(0.30 * (1 - 0.12 * t) * (1 + 0.10 * (i % 2))); }
    tube(wood, pts, rs, 10);
    const top = pts[24], nf = 22;
    for (let f = 0; f < nf; f++) {
      const az = f * 2.39996 + jit(0.2), el = (f < 6 ? 62 : f < 14 ? 32 : 6) * Math.PI / 180 + jit(0.12), L = 3.4 + R() * 0.8;
      const h = [Math.cos(az), Math.sin(az), 0], d0 = norm([h[0] * Math.cos(el), h[1] * Math.cos(el), Math.sin(el)]), sag = 0.55 + R() * 0.3;
      const mid = t => add(top, add(mul(d0, L * t), [0, 0, -sag * L * t * t])), rp = []; for (let i = 0; i <= 8; i++) rp.push(mid(i / 8));
      tube(wood, rp, rp.map((_, i) => 0.05 * (1 - i / 9) + 0.01), 4);
      const sd = norm(cross(d0, [0, 0, 1]));
      for (let i = 3; i <= 30; i++) { const t = i / 31, c = mid(t), dn = norm(sub(mid(Math.min(1, t + 0.03)), c)), ll = 0.75 * Math.sin(Math.PI * (0.15 + 0.85 * t)) + 0.15;
        for (const s of [-1, 1]) { const ld = norm(add(add(mul(sd, s), mul(dn, 0.7)), [0, 0, 0.35])); leaf(lf, c, ld, norm(cross(ld, sd)), ll, 0.06, 0.25); } }
    }
    for (let b = 0; b < 3; b++) { const az = b * 2.1 + R(); for (let k = 0; k < 14; k++) ball(fr, add(top, [Math.cos(az) * (0.5 + R() * 0.3), Math.sin(az) * (0.5 + R() * 0.3), -0.4 - R() * 0.7]), 0.05); }
    return fit({ wood, leaf: lf, fruit: fr }, H, true);
  }
  function banana(seed, H) { // a clump of soft stems, each with huge arching paddle leaves (torn), one hanging bunch
    const R = rng(seed), wood = new Acc(), lf = new Acc(), fr = new Acc(), jit = k => (R() * 2 - 1) * k, ns = 3 + Math.floor(R() * 3);
    for (let s = 0; s < ns; s++) {
      const az = s / ns * 6.28 + jit(0.4), o = s === 0 ? [0, 0, 0] : [Math.cos(az) * 0.45, Math.sin(az) * 0.45, 0], sh = (s === 0 ? 0.62 : 0.35 + R() * 0.25) * H;
      tube(wood, [o, add(o, [jit(0.06), jit(0.06), sh * 0.5]), add(o, [jit(0.1), jit(0.1), sh])], [0.13, 0.11, 0.09], 8);
      const top = add(o, [0, 0, sh]), nl = 6 + Math.floor(R() * 3);
      for (let l = 0; l < nl; l++) {
        const a = l * 2.39996 + az, el = (55 - l * 5 + jit(8)) * Math.PI / 180, L = (0.38 + R() * 0.12) * H, hd = [Math.cos(a), Math.sin(a), 0];
        const d0 = norm([hd[0] * Math.cos(el), hd[1] * Math.cos(el), Math.sin(el)]), sag = 0.45 + l * 0.06, sd = norm(cross(d0, [0, 0, 1]));
        const mid = t => add(top, add(mul(d0, L * t), [0, 0, -sag * L * t * t])); tube(wood, [mid(0), mid(0.18)], [0.035, 0.03], 4);
        blade(lf, t => mid(0.18 + 0.82 * t), () => sd, t => 0.11 * H * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.95)), 0.6), 10, 0.25, 0.18, R);
      }
      if (s === 0) { const b0 = add(top, [0.25, 0, -0.1]); tube(wood, [top, b0, add(b0, [0.1, 0, -0.6])], [0.03, 0.03, 0.025], 5);
        for (let k = 0; k < 7; k++) ball(fr, add(b0, [0.1 + jit(0.12), jit(0.12), -0.15 - k * 0.07]), 0.08 - k * 0.006); }
    }
    return fit({ wood, leaf: lf, fruit: fr }, H, true);
  }
  function treefern(seed, H) { // a rough trunk and a ring of arching, finely cut fronds (the Sky Garden's shade zone)
    const R = rng(seed), wood = new Acc(), lf = new Acc(), jit = k => (R() * 2 - 1) * k, th = H * 0.62, pts = [], rs = [];
    const lean = [jit(0.15), jit(0.15)]; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([lean[0] * th * t * t, lean[1] * th * t * t, th * t]); rs.push(0.16 * (1.25 - 0.3 * t) + 0.02 * (i % 2)); }
    tube(wood, pts, rs, 9); const top = pts[10], nf = 13;
    for (let f = 0; f < nf; f++) {
      const az = f * 2.39996, el = (48 + jit(14)) * Math.PI / 180, L = H * (0.55 + R() * 0.12), d0 = norm([Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)]);
      const sag = 0.75, mid = t => add(top, add(mul(d0, L * t), [0, 0, -sag * L * t * t])), sd = norm(cross(d0, [0, 0, 1]));
      for (let i = 2; i <= 22; i++) { const t = i / 23, c = mid(t), dn = norm(sub(mid(Math.min(1, t + 0.03)), c)), ll = 0.55 * Math.sin(Math.PI * Math.min(1, 0.1 + t)) + 0.08;
        for (const s of [-1, 1]) { const ld = norm(add(mul(sd, s), mul(dn, 0.35))); leaf(lf, c, ld, norm(cross(ld, sd)), ll, 0.10, 0.3); } }
    }
    return fit({ wood, leaf: lf, fruit: new Acc() }, H, true);
  }
  function bigleaf(seed, H) { // taro / elephant ear: heart-shaped leaves on long stalks
    const R = rng(seed), wood = new Acc(), lf = new Acc(), jit = k => (R() * 2 - 1) * k, n = 6 + Math.floor(R() * 4);
    for (let l = 0; l < n; l++) {
      const az = l * 2.39996 + jit(0.3), el = (58 + jit(14)) * Math.PI / 180, ps = H * (0.55 + R() * 0.25), d0 = [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)];
      const tip = add(mul(d0, ps), [0, 0, 0]); tube(wood, [[0, 0, 0], mul(d0, ps * 0.5), tip], [0.03, 0.025, 0.02], 5);
      const hd = norm([Math.cos(az), Math.sin(az), -0.6 - R() * 0.5]), sd = norm(cross(hd, [0, 0, 1])), L = H * (0.45 + R() * 0.15);
      blade(lf, t => add(tip, add(mul(hd, L * (t - 0.22)), [0, 0, -0.12 * L * t * t])), () => sd, t => L * 0.42 * Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.95)) * (t < 0.22 ? 1.15 : 1), 8, 0.15, 0, R);
    }
    return fit({ wood, leaf: lf, fruit: new Acc() }, H, true);
  }
  function cover(seed, H) { // ground cover under the trees (ferns, ginger, hostas): a low arching clump of long leaves, cheap enough to plant by the hundred
    const R = rng(seed), lf = new Acc(), jit = k => (R() * 2 - 1) * k, n = 12 + Math.floor(R() * 8), broad = R() < 0.5;
    for (let l = 0; l < n; l++) { const az = l * 2.39996 + jit(0.2), el = (42 + jit(18)) * Math.PI / 180, d = [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)];
      leaf(lf, [jit(0.05), jit(0.05), 0], d, norm(add([0, 0, 1], mul(d, -0.4))), H * (1.3 + R() * 0.5), H * (broad ? 0.55 : 0.22), 0.55); }
    return fit({ wood: new Acc(), leaf: lf, fruit: new Acc() }, H, true);
  }
  function herb(seed, H) { // herbs, strawberries, lettuce: a low rosette
    const R = rng(seed), lf = new Acc(), jit = k => (R() * 2 - 1) * k, n = 9 + Math.floor(R() * 5);
    for (let l = 0; l < n; l++) { const az = l * 2.39996, el = (30 + jit(20)) * Math.PI / 180, d = [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)];
      leaf(lf, [jit(0.03), jit(0.03), 0], d, norm(add([0, 0, 1], mul(d, -0.3))), H * (1.1 + R() * 0.4), H * 0.5, 0.35); }
    return fit({ wood: new Acc(), leaf: lf, fruit: new Acc() }, H, true);
  }
  function trailing(seed, H) { // a curtain of trailing stems hanging over an edge (the Barbican's balconies), H = the longest hang
    const R = rng(seed), wood = new Acc(), lf = new Acc(), jit = k => (R() * 2 - 1) * k, n = 13;
    for (let s = 0; s < n; s++) {
      const x0 = (s / (n - 1) - 0.5) * 1.7 + jit(0.1), hang = H * (0.15 + 0.85 * R() * R()), sway = jit(0.3), pts = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([x0 + sway * t * t + 0.05 * Math.sin(t * 9 + s), 0.1 + 0.3 * Math.sin(Math.min(1, t * 2.2) * 1.4) + jit(0.02), 0.15 - hang * t * t * (1.25 - 0.25 * t)]); }
      tube(wood, pts, pts.map(() => 0.007), 3);
      for (let i = 1; i <= 12; i++) { const p = pts[i], m = R() < 0.7 ? 2 : 1; for (let k = 0; k < m; k++) { const az = R() * 6.28, d = norm([Math.cos(az), 0.5 + R() * 0.6, -0.2 + Math.sin(az) * 0.5]); leaf(lf, p, d, norm([0, 1, 0.4]), 0.08 + R() * 0.07, 0.06 + R() * 0.03, 0.15); } }
    }
    return { wood, leaf: lf, fruit: new Acc(), H, W: 1.8 };
  }
  // ---------------------------------------------------------------- a clay figure, 1.75-1.85 m (standing, a stride, or sitting)
  function person(seed, pose) {
    const R = rng(seed), A = new Acc(), jit = k => (R() * 2 - 1) * k, h = 1.75 + R() * 0.1, s = h / 1.8, st = pose === 'walk' ? 0.22 : 0.06;
    const hip = [0, 0, 0.92 * s], sh = [0, 0, 1.44 * s], sit = pose === 'sit';
    if (sit) { hip[2] = 0.46 * s; sh[2] = 0.98 * s;
      for (const y of [-0.1, 0.1]) tube(A, [[0, y * s, 0.46 * s], [0.42 * s, y * s, 0.48 * s], [0.46 * s, y * s, 0.06]], [0.075 * s, 0.06 * s, 0.045 * s], 6); }
    else for (const [y, k] of [[-0.1, 1], [0.1, -1]]) tube(A, [[0, y * s, 0.9 * s], [k * st * 0.5, y * s, 0.48 * s], [k * st, y * s, 0.05]], [0.075 * s, 0.058 * s, 0.045 * s], 6);
    tube(A, [add(hip, [0, 0, -0.06 * s]), hip, add(hip, [0, 0, 0.25 * s]), add(sh, [0, 0, -0.06 * s])], [0.1 * s, 0.16 * s, 0.14 * s, 0.165 * s], 12);
    for (const y of [-0.1, 0.1]) ball(A, add(sh, [0, y * s, -0.05 * s]), 0.12 * s);   // round shoulders (no pointed top)
    for (const [y, k] of [[-0.21, 1], [0.21, -1]]) { const a = [0, y * s, sh[2] - 0.04]; tube(A, [a, add(a, [-k * st * 0.4, y * 0.15, -0.3 * s]), add(a, [-k * st * 0.6 + (sit ? 0.25 : 0), y * 0.1, -0.58 * s])], [0.05 * s, 0.042 * s, 0.035 * s], 5); }
    tube(A, [add(sh, [0, 0, 0.0]), add(sh, [0, 0, 0.1 * s])], [0.055 * s, 0.05 * s], 5); ball(A, add(sh, [0.01, 0, 0.24 * s]), 0.11 * s);
    return { wood: A, leaf: new Acc(), fruit: new Acc(), H: sh[2] + 0.35 * s, W: 0.5 };
  }

  const KINDS = {
    mango: ['Mango (canopy)', 'canopy', 12], avocado: ['Avocado (canopy)', 'canopy', 14], palm: ['Date palm (emergent)', 'emergent', 13],
    fig: ['Fig, many stems', 'small tree', 6.5], olive: ['Olive', 'small tree', 5], pomegranate: ['Pomegranate', 'small tree', 4],
    citrus: ['Citrus', 'small tree', 3.5], banana: ['Banana', 'big leaves', 4.5], treefern: ['Tree fern (shade)', 'big leaves', 4.2],
    shrub: ['Berries and coffee', 'shrub', 1.3], bigleaf: ['Taro, elephant ear', 'ground', 1.5], herb: ['Herbs, strawberries', 'ground', 0.3], cover: ['Ferns, ginger (ground cover)', 'ground', 0.5],
  };
  function make(kind, seed, H, lod) {
    H = H || (KINDS[kind] ? KINDS[kind][2] : 2);
    if (SPECIES[kind]) return broadleaf(SPECIES[kind], seed, H, lod);
    return { palm, banana, treefern, bigleaf, herb, cover, trailing }[kind](seed, H);
  }
  return { make, person, KINDS, SPECIES, broadleaf, fit, blade, rng, tube, leaf, ball, Acc };   // plant library copy: + SPECIES, broadleaf, fit, blade exported
})();
if (typeof window !== 'undefined') window.PLANTS = PLANTS;

// crops_hd.js (plant library v1, 19 Dec night): the farm crops in high detail, built from their structure like the tower kit
// (leaves as curved, ruffled surfaces, stems as tubes, fruit and tubers as bodies). Sits on top of plants_tower_copy.js (PLANTS).
// CROPS_HD.make(kind, seed, H) -> { wood: {pos, idx}, leaf: {pos, idx}, fruit: {pos, idx}, H, W }   metres, z up, origin at the base
//   (the potato's origin is the lid of its root box: roots and tubers hang below z = 0).
const CROPS_HD = (function () {
  'use strict';
  const P = (typeof window !== 'undefined' ? window : globalThis).PLANTS;
  const { rng, tube, leaf, ball, Acc, blade, fit } = P;
  const D2R = Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dirOf = (az, el) => [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)];
  const empty = () => new Acc();

  // a leaf as a surface: nu steps along, nv across; shape(t) = half-width profile; cup lifts the edges; ruf waves the edge;
  // droop bends the tip down; twist turns the blade along its length
  function sheet(A, base, dir, up, L, W, o) {
    o = o || {};
    const nu = o.nu || 6, nv = o.nv || 4, cup = o.cup == null ? 0.25 : o.cup, ruf = o.ruf || 0, droop = o.droop == null ? 0.3 : o.droop;
    const shape = o.shape || (t => Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.75)), ph = o.ph == null ? 0 : o.ph, wf = o.wf || 9;
    let side = cross(dir, up); if (Math.hypot(...side) < 1e-6) side = cross(dir, [1, 0, 0]); side = norm(side);
    const un = norm(cross(side, dir)), ids = [];
    for (let i = 0; i <= nu; i++) {
      const t = i / nu, w = W * shape(t), c = add(add(base, mul(dir, t * L * (1 - 0.25 * droop * t))), [0, 0, -droop * L * t * t]);
      for (let j = 0; j <= nv; j++) {
        const s = j / nv * 2 - 1, wav = ruf * w * Math.sin(t * wf + s * 2.6 + ph) * Math.abs(s);
        ids.push(A.v(add(add(c, mul(side, s * w)), mul(un, cup * w * s * s + wav))));
      }
    }
    const row = nv + 1;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = ids[i * row + j], b = ids[i * row + j + 1], c = ids[(i + 1) * row + j + 1], d = ids[(i + 1) * row + j]; A.t(a, b, c); A.t(a, c, d); }
  }
  // a body of revolution round a vertical axis through c: prof = [[r, z], ...] bottom to top (berries, tubers, mushroom caps)
  function lathe(A, c, prof, n, sx, sy, dir) {
    n = n || 8; sx = sx || 1; sy = sy || 1; const ids = [];
    let u = [1, 0, 0], v = [0, 1, 0], w = [0, 0, 1];
    if (dir) { w = norm(dir); u = norm(cross(Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], w)); v = cross(w, u); }
    for (const [r, z] of prof) for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; ids.push(A.v(add(c, add(add(mul(u, Math.cos(a) * r * sx), mul(v, Math.sin(a) * r * sy)), mul(w, z))))); }
    for (let i = 0; i + 1 < prof.length; i++) for (let k = 0; k < n; k++) { const a = ids[i * n + k], b = ids[i * n + (k + 1) % n], cc = ids[(i + 1) * n + (k + 1) % n], d = ids[(i + 1) * n + k]; A.t(a, b, cc); A.t(a, cc, d); }
  }
  // a small seed body: 6 points, 8 triangles (wheat grains, buds)
  function grain(A, c, r, d) {
    d = norm(d); const u = norm(cross(Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], d)), v = cross(d, u);
    const t = A.v(add(c, mul(d, r * 1.6))), b = A.v(add(c, mul(d, -r * 1.2))), s = [[u, 1], [v, 0.6], [mul(u, -1), 1], [mul(v, -1), 0.6]].map(([q, k]) => A.v(add(c, mul(q, r * k))));
    for (let k = 0; k < 4; k++) { A.t(t, s[k], s[(k + 1) % 4]); A.t(b, s[(k + 1) % 4], s[k]); }
  }
  // a stem curve from p0 going d, bending toward the sky by up each step
  function curve(p0, d, L, n, up, wob, R) {
    const pts = [p0]; let p = p0, q = norm(d);
    for (let i = 1; i <= n; i++) { q = norm(add(q, [wob * (R() * 2 - 1), wob * (R() * 2 - 1), up])); p = add(p, mul(q, L / n)); pts.push(p); }
    return pts;
  }
  const ripple = R => R() * 6.28;

  // ---------------------------------------------------------------- leafy greens
  function lettuce(seed, H) {          // butterhead: whorls of cupped, soft leaves closing to a heart
    const R = rng(seed), lf = empty(), n = 24;
    for (let l = 0; l < n; l++) {
      const t = l / (n - 1), az = l * 2.39996 + R() * 0.25, el = (8 + 70 * Math.pow(t, 1.3)) * D2R, d = dirOf(az, el);
      const L = H * (1.45 - 0.85 * t) * (0.9 + R() * 0.2);
      sheet(lf, [0, 0, 0.005 + t * H * 0.2], d, [0, 0, 1], L, L * (0.62 + R() * 0.1),
        { nu: 6, nv: 4, cup: 0.35 + 0.55 * t, ruf: 0.14, droop: 0.28 * (1 - t), ph: ripple(R), wf: 11, shape: s => Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.8)), 0.6) });
    }
    return fit({ wood: empty(), leaf: lf, fruit: empty() }, H, true);
  }
  function kale(seed, H) {              // curly kale: a short stem, long ruffled leaves on stalks
    const R = rng(seed), wood = empty(), lf = empty(), n = 13;
    const st = curve([0, 0, 0], [0, 0, 1], H * 0.35, 4, 0.3, 0.06, R); tube(wood, st, st.map((_, i) => 0.012 - i * 0.0015), 6);
    for (let l = 0; l < n; l++) {
      const t = l / (n - 1), z = H * (0.08 + 0.27 * t), az = l * 2.39996, el = (30 + 45 * t) * D2R, d = dirOf(az, el);
      const base = [0, 0, z], pet = curve(base, d, H * 0.18, 3, 0.05, 0.02, R); tube(wood, pet, pet.map(() => 0.0035), 4);
      sheet(lf, pet[pet.length - 1], norm(add(d, [0, 0, 0.2])), [0, 0, 1], H * (0.62 - 0.2 * t), H * 0.14,
        { nu: 10, nv: 4, cup: 0.15, ruf: 0.55, wf: 26, droop: 0.4 - 0.25 * t, ph: ripple(R) });
    }
    return fit({ wood, leaf: lf, fruit: empty() }, H, true);
  }
  function chard(seed, H) {             // Swiss chard: broad glossy leaves on thick stalks (outdoor beds)
    const R = rng(seed), wood = empty(), lf = empty(), n = 9;
    for (let l = 0; l < n; l++) {
      const t = l / (n - 1), az = l * 2.39996, el = (48 + 30 * t) * D2R, d = dirOf(az, el);
      const pet = curve([Math.cos(az) * 0.01, Math.sin(az) * 0.01, 0], d, H * 0.42, 4, 0.04, 0.02, R); tube(wood, pet, pet.map((_, i) => 0.009 - i * 0.001), 5);
      sheet(lf, pet[pet.length - 1], norm(add(d, [0, 0, 0.1])), [0, 0, 1], H * (0.7 - 0.15 * t), H * 0.26,
        { nu: 8, nv: 4, cup: 0.25, ruf: 0.18, wf: 14, droop: 0.35, ph: ripple(R) });
    }
    return fit({ wood, leaf: lf, fruit: empty() }, H, true);
  }
  function basil(seed, H) {             // basil: a branched stem with opposite pairs of cupped leaves
    const R = rng(seed), wood = empty(), lf = empty();
    function shoot(p0, d, L, nodes, k) {
      const pts = curve(p0, d, L, nodes * 2, 0.18, 0.03, R); tube(wood, pts, pts.map((_, i) => 0.004 * k * (1 - i / pts.length * 0.6)), 4);
      for (let i = 1; i <= nodes; i++) {
        const p = pts[i * 2], f = 1 - i / (nodes + 1) * 0.55, a0 = i * Math.PI / 2 + R() * 0.3;
        for (const s of [0, Math.PI]) sheet(lf, p, dirOf(a0 + s, (25 + 25 * (i / nodes)) * D2R), [0, 0, 1], 0.07 * f * k, 0.042 * f * k, { nu: 5, nv: 4, cup: 0.6, droop: 0.25, ruf: 0.04, ph: ripple(R) });
        if (k > 0.8 && i <= 2) shoot(p, dirOf(a0 + Math.PI / 2, 55 * D2R), L * 0.45, 2, 0.6);
      }
      const tip = pts[pts.length - 1]; for (let k2 = 0; k2 < 4; k2++) sheet(lf, tip, dirOf(k2 * 1.57, 60 * D2R), [0, 0, 1], 0.03 * k, 0.018 * k, { nu: 4, nv: 2, cup: 0.6, droop: 0.1 });
    }
    shoot([0, 0, 0], [0, 0, 1], H * 0.9, 4, 1);
    return fit({ wood, leaf: lf, fruit: empty() }, H, false);
  }
  function micro(seed) {                // a tray tile of microgreens, 0.5 x 0.25 m: dense sprouts with two seed leaves
    const R = rng(seed), wood = empty(), lf = empty();
    for (let i = 0; i < 170; i++) {
      const x = (R() - 0.5) * 0.48, y = (R() - 0.5) * 0.23, h = 0.035 + R() * 0.03, top = [x + (R() - 0.5) * 0.01, y + (R() - 0.5) * 0.01, h];
      tube(wood, [[x, y, 0], [(x + top[0]) / 2, (y + top[1]) / 2, h * 0.55], top], [0.0009, 0.0008, 0.0007], 3);
      const az = R() * 6.28; for (const s of [0, Math.PI]) leaf(lf, top, dirOf(az + s, 20 * D2R), [0, 0, 1], 0.012, 0.009, 0.2);
    }
    return { wood, leaf: lf, fruit: empty(), H: 0.065, W: 0.5 };
  }

  // ---------------------------------------------------------------- fruit and vines
  function berryAt(A, c, r, ripe) {     // a strawberry: a cone with a round shoulder, tip down
    lathe(A, c, [[0.0, -r * 1.35], [r * 0.55, -r * 1.0], [r * 0.95, -r * 0.35], [r, 0.1 * r], [r * 0.7, r * 0.45], [0.0, r * 0.55]].map(([a, b]) => [a * (ripe ? 1 : 0.7), b * (ripe ? 1 : 0.7)]), 8);
  }
  function strawberry(seed, H) {        // a crown of trifoliate leaves on long stalks; trusses of berries hang over the gully edge (+x)
    const R = rng(seed), wood = empty(), lf = empty(), fr = empty(), n = 14;
    for (let l = 0; l < n; l++) {
      const az = l * 2.39996, el = (40 + R() * 35) * D2R, pet = curve([0, 0, 0.01], dirOf(az, el), H * (0.45 + R() * 0.35), 5, 0.02, 0.04, R);
      tube(wood, pet, pet.map(() => 0.0022), 4); const tip = pet[pet.length - 1], d = norm(sub(tip, pet[pet.length - 2]));
      for (const da of [-0.75, 0, 0.75]) {
        const dd = norm(add(dirOf(az + da, 10 * D2R), mul(d, 0.2)));
        sheet(lf, tip, dd, [0, 0, 1], H * 0.36 * (da ? 0.9 : 1), H * 0.2, { nu: 5, nv: 4, cup: 0.25, ruf: 0.22, wf: 22, droop: 0.25, ph: ripple(R), shape: s => Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + s * 0.85)), 0.55) });
      }
    }
    for (let k = 0; k < 4; k++) {      // trusses: out over the edge and down
      const az = (R() - 0.5) * 1.6, pts = [[0, 0, 0.02], [0.08 * Math.cos(az), 0.08 * Math.sin(az), 0.07], [0.16 * Math.cos(az), 0.16 * Math.sin(az), 0.03], [0.2 * Math.cos(az), 0.2 * Math.sin(az), -0.08 - R() * 0.1]];
      tube(wood, pts, pts.map(() => 0.0018), 3);
      const e = pts[3]; for (let b = 0; b < 3; b++) berryAt(fr, add(e, [(R() - 0.5) * 0.05, (R() - 0.5) * 0.05, -b * 0.02]), 0.014 + R() * 0.008, R() < 0.7);
    }
    return { wood, leaf: lf, fruit: fr, H, W: 0.45 };
  }
  function tomato(seed, H) {            // a high-wire tomato: the lowered stem along the gutter, then up a string to the wire (+x along the row)
    const R = rng(seed), wood = empty(), lf = empty(), fr = empty(), zg = 0.5, run = 1.1;
    const pts = [[0, 0, zg], [run * 0.5, 0, zg + 0.02], [run, 0, zg + 0.1], [run + 0.15, 0, zg + 0.45]];
    for (let z = zg + 0.8; z <= H; z += 0.3) pts.push([run + 0.15 + 0.035 * Math.sin(z * 5), 0.03 * Math.cos(z * 4), z]);
    tube(wood, pts, pts.map((_, i) => 0.011 - i / pts.length * 0.004), 6);
    tube(wood, [[run + 0.15, 0, zg + 0.4], [run + 0.15, 0, H + 0.25]], [0.0015, 0.0015], 3);                         // the string
    tube(wood, [[run + 0.15 - 0.15, 0, H + 0.25], [run + 0.15 + 0.15, 0, H + 0.25]], [0.004, 0.004], 4);            // the hook on the wire
    const stemAt = z => [run + 0.15 + 0.035 * Math.sin(z * 5), 0.03 * Math.cos(z * 4), z];
    let side = 1;
    for (let z = H - 2.2; z < H - 0.05; z += 0.22) {        // leaves only on the top 1.9 m (the lower ones are taken off, as growers do)
      side = -side; const p = stemAt(z), az = (side > 0 ? Math.PI / 2 : -Math.PI / 2) + (R() - 0.5) * 0.6;
      const rach = curve(p, dirOf(az, 30 * D2R), 0.48, 6, -0.12, 0.02, R); tube(wood, rach, rach.map(() => 0.0035), 4);
      for (let i = 1; i < rach.length; i++) {
        const q = rach[i], dd = norm(sub(q, rach[i - 1])), sd = norm(cross(dd, [0, 0, 1]));
        for (const s of (i === rach.length - 1 ? [0] : [-1, 1])) sheet(lf, q, s ? norm(add(mul(sd, s), mul(dd, 0.4))) : dd, [0, 0, 1], 0.13, 0.06, { nu: 5, nv: 4, cup: 0.15, ruf: 0.25, wf: 18, droop: 0.4, ph: ripple(R) });
      }
    }
    for (let z = zg + 0.9; z < H - 0.5; z += 0.55) {       // trusses: ripe below, green above
      const p = stemAt(z), az = R() * 6.28, ped = curve(p, dirOf(az, -10 * D2R), 0.2, 4, -0.08, 0.02, R); tube(wood, ped, ped.map(() => 0.003), 3);
      const ripe = z < H * 0.55;
      for (let f = 0; f < 6; f++) { const q = ped[Math.min(ped.length - 1, 1 + Math.floor(f / 2))]; ball(fr, add(q, [(R() - 0.5) * 0.06, (R() - 0.5) * 0.06, -0.035 - (f % 2) * 0.02]), ripe ? 0.03 : 0.024); }
    }
    const top = stemAt(H); for (let k = 0; k < 5; k++) sheet(lf, top, dirOf(k * 1.26, 50 * D2R), [0, 0, 1], 0.07, 0.03, { nu: 4, nv: 2, ruf: 0.3, droop: 0.2 });
    return { wood, leaf: lf, fruit: fr, H: H + 0.25, W: run + 0.6 };
  }
  function potato(seed, H) {            // aeroponic potato: leaves above the box lid (z = 0), roots in the mist below, tubers on the stolons
    const R = rng(seed), wood = empty(), lf = empty(), fr = empty();
    for (let s = 0; s < 4; s++) {
      const az = s * 1.57 + R() * 0.5, st = curve([0, 0, 0], dirOf(az, 72 * D2R), H * (0.8 + R() * 0.25), 6, 0.06, 0.05, R);
      tube(wood, st, st.map((_, i) => 0.006 - i * 0.0006), 5);
      for (let i = 2; i < st.length; i++) {               // compound leaves along the stem
        const p = st[i], a = az + i * 2.2, rach = curve(p, dirOf(a, 25 * D2R), 0.16, 4, -0.05, 0.02, R); tube(wood, rach, rach.map(() => 0.002), 3);
        for (let j = 1; j < rach.length; j++) {
          const q = rach[j], dd = norm(sub(q, rach[j - 1])), sd = norm(cross(dd, [0, 0, 1]));
          for (const sg of (j === rach.length - 1 ? [0] : [-1, 1])) sheet(lf, q, sg ? norm(add(mul(sd, sg), mul(dd, 0.3))) : dd, [0, 0, 1], 0.085, 0.048, { nu: 4, nv: 4, cup: 0.3, droop: 0.2, ruf: 0.05, ph: ripple(R) });
        }
      }
      const tip = st[st.length - 1]; for (let f = 0; f < 4; f++) ball(lf, add(tip, [(R() - 0.5) * 0.06, (R() - 0.5) * 0.06, 0.02 + R() * 0.03]), 0.008);
    }
    for (let r = 0; r < 26; r++) {                         // roots in the mist chamber
      const az = R() * 6.28, rt = curve([0, 0, -0.02], [Math.cos(az) * 0.3, Math.sin(az) * 0.3, -1], 0.35 + R() * 0.4, 6, -0.02, 0.12, R);
      tube(wood, rt, rt.map(() => 0.0022), 3);
    }
    for (let t = 0; t < 7; t++) {                          // stolons with tubers
      const az = t * 0.9 + R() * 0.4, sl = curve([0, 0, -0.03], dirOf(az, -25 * D2R), 0.12 + R() * 0.12, 4, -0.05, 0.05, R); tube(wood, sl, sl.map(() => 0.0025), 3);
      const e = sl[sl.length - 1], r0 = 0.025 + R() * 0.02;
      lathe(fr, e, [[0, -r0], [r0 * 0.7, -r0 * 0.75], [r0, 0], [r0 * 0.7, r0 * 0.75], [0, r0]], 8, 1.35, 1.0, dirOf(az, 0));
    }
    return { wood, leaf: lf, fruit: fr, H, W: 0.6 };
  }
  function wheat(seed, H) {             // dwarf wheat, a 0.25 x 0.25 m tile: culms, arching blades and the ears
    const R = rng(seed), wood = empty(), lf = empty(), fr = empty();
    for (let c = 0; c < 26; c++) {
      const x = (R() - 0.5) * 0.24, y = (R() - 0.5) * 0.24, h = H * (0.82 + R() * 0.18), lean = [(R() - 0.5) * 0.12, (R() - 0.5) * 0.12, 1];
      const st = curve([x, y, 0], lean, h * 0.86, 5, 0.25, 0.01, R); tube(wood, st, st.map(() => 0.0018), 3);
      for (let b = 0; b < 2; b++) {
        const p = st[1 + b * 2], az = R() * 6.28, L = 0.16 + R() * 0.08;
        blade(lf, t => add(p, [Math.cos(az) * L * t, Math.sin(az) * L * t, L * (0.7 * t - 0.75 * t * t)]), () => norm([-Math.sin(az), Math.cos(az), 0]), t => 0.006 * (1 - t * 0.8), 5, 0.3, 0, R);
      }
      const top = st[st.length - 1], d = norm(sub(top, st[st.length - 2]));
      for (let g = 0; g < 11; g++) {    // the ear: spikelets in two ranks
        const q = add(top, mul(d, g * 0.0068)), s = g % 2 ? 1 : -1, off = norm(cross(d, [0.3, 1, 0]));
        grain(fr, add(q, mul(off, s * 0.0045)), 0.0042, norm(add(d, mul(off, s * 0.5))));
      }
    }
    return { wood, leaf: lf, fruit: fr, H, W: 0.25 };
  }
  // ---------------------------------------------------------------- mushrooms
  function oyster(seed, H) {            // oyster mushrooms on a hanging column bag
    const R = rng(seed), wood = empty(), fr = empty(), lf = empty(), h = H || 0.9;
    lathe(wood, [0, 0, 0], [[0.0, 0], [0.12, 0.02], [0.13, h * 0.5], [0.12, h * 0.97], [0.03, h], [0.0, h + 0.05]], 12);
    tube(wood, [[0, 0, h], [0, 0, h + 0.35]], [0.003, 0.003], 3);
    for (let c = 0; c < 9; c++) {
      const az = c * 2.4 + R() * 0.4, z = h * (0.12 + 0.8 * R()), base = [Math.cos(az) * 0.13, Math.sin(az) * 0.13, z];
      for (let k = 0; k < 6; k++) {
        const a = az + (R() - 0.5) * 1.1, s = 0.035 + R() * 0.03;
        sheet(fr, add(base, [0, 0, (R() - 0.5) * 0.05]), dirOf(a, (10 + R() * 25) * D2R), [0, 0, 1], s, s * 0.9,
          { nu: 4, nv: 6, cup: -0.35, droop: 0.15, ruf: 0.12, wf: 20, ph: ripple(R), shape: t => Math.sqrt(Math.max(0, Math.sin(Math.PI * (0.25 + t * 0.75)))) });
      }
    }
    return { wood, leaf: lf, fruit: fr, H: h + 0.35, W: 0.4 };
  }
  function button(seed) {               // button mushrooms on a 0.6 x 0.6 m compost bed
    const R = rng(seed), wood = empty(), fr = empty();
    lathe(wood, [0, 0, 0], [[0.0, 0.0], [0.42, 0.0], [0.42, 0.04], [0.0, 0.045]], 4, 1, 1);
    for (let i = 0; i < 46; i++) {
      const x = (R() - 0.5) * 0.52, y = (R() - 0.5) * 0.52, r = 0.012 + R() * 0.02, z = 0.04;
      lathe(fr, [x, y, z], [[r * 0.35, 0], [r * 0.38, r * 0.7], [r, r * 0.75], [r * 0.95, r * 1.1], [r * 0.6, r * 1.45], [0, r * 1.55]], 8);
    }
    return { wood, leaf: empty(), fruit: fr, H: 0.09, W: 0.6 };
  }
  // ---------------------------------------------------------------- outdoor: espalier fruit, grass, climbers
  function espalier(seed, H) {          // an espalier apple on wires: a trunk and flat tiers of arms with fruiting spurs (in the plane y = 0)
    const R = rng(seed), wood = empty(), lf = empty(), fr = empty(), h = H || 2.0, tiers = [0.55, 1.05, 1.55].filter(z => z < h - 0.2);
    tube(wood, [[0, 0, 0], [0.01, 0, h * 0.5], [0, 0, tiers[tiers.length - 1] + 0.25]], [0.045, 0.035, 0.022], 8);
    for (const z of tiers) for (const s of [-1, 1]) {
      const arm = [[0, 0, z - 0.08], [s * 0.15, 0, z], [s * 0.7, 0, z + 0.01], [s * 1.35, 0, z + 0.03]]; tube(wood, arm, [0.025, 0.022, 0.017, 0.01], 6);
      for (let x = 0.2; x < 1.35; x += 0.16) {
        const p = [s * x, 0, z + 0.01], sp = [p, add(p, [(R() - 0.5) * 0.04, (R() - 0.5) * 0.06, 0.06 + R() * 0.04])]; tube(wood, sp, [0.007, 0.005], 4);
        for (let k = 0; k < 5; k++) sheet(lf, sp[1], dirOf(R() * 6.28, (10 + R() * 40) * D2R), [0, 0, 1], 0.08, 0.04, { nu: 4, nv: 2, cup: 0.2, droop: 0.3, ruf: 0.05 });
        if (R() < 0.35) ball(fr, add(p, [0, (R() - 0.5) * 0.08, -0.05]), 0.035);
      }
    }
    tube(wood, [[-1.45, 0, 0], [-1.45, 0, h]], [0.03, 0.03], 6); tube(wood, [[1.45, 0, 0], [1.45, 0, h]], [0.03, 0.03], 6);   // the posts
    for (const z of tiers) tube(wood, [[-1.45, 0, z + 0.02], [1.45, 0, z + 0.02]], [0.002, 0.002], 3);                         // the wires
    return { wood, leaf: lf, fruit: fr, H: h, W: 2.9 };
  }
  function grass(seed, H) {             // a meadow tuft (the public deck's planting strip)
    const R = rng(seed), lf = empty(), wood = empty(), fr = empty();
    for (let b = 0; b < 34; b++) {
      const az = R() * 6.28, el = (55 + R() * 30) * D2R, L = H * (0.6 + R() * 0.6), p = [(R() - 0.5) * 0.06, (R() - 0.5) * 0.06, 0];
      blade(lf, t => add(p, [Math.cos(az) * Math.cos(el) * L * t * 1.2, Math.sin(az) * Math.cos(el) * L * t * 1.2, L * (Math.sin(el) * t - 0.35 * t * t)]), () => norm([-Math.sin(az), Math.cos(az), 0]), t => 0.004 * (1 - t * 0.7), 5, 0.2, 0, R);
    }
    for (let s = 0; s < 4; s++) { const st = curve([(R() - 0.5) * 0.04, (R() - 0.5) * 0.04, 0], [(R() - 0.5) * 0.2, (R() - 0.5) * 0.2, 1], H * 1.25, 4, 0.1, 0.02, R); tube(wood, st, st.map(() => 0.0012), 3); grain(fr, st[st.length - 1], 0.008, norm(sub(st[4], st[3]))); }
    return { wood, leaf: lf, fruit: fr, H: H * 1.3, W: 0.4 };
  }
  function climber(seed, H) {           // a climber on a steel mesh (the green screen): stems zig-zag up the plane y = 0 with heart-shaped leaves
    const R = rng(seed), wood = empty(), lf = empty(), h = H || 4;
    for (let s = 0; s < 3; s++) {
      const pts = []; let x = (s - 1) * 0.25;
      for (let z = 0; z <= h; z += 0.15) { x += (R() - 0.5) * 0.12; x = Math.max(-0.6, Math.min(0.6, x)); pts.push([x, 0.02, z]); }
      tube(wood, pts, pts.map((_, i) => 0.008 - i / pts.length * 0.005), 4);
      for (let i = 1; i < pts.length; i++) for (let k = 0; k < 2; k++) {
        const p = pts[i], az = (k ? 0.3 : -0.3) + Math.PI / 2 + (R() - 0.5) * 0.8;
        sheet(lf, p, norm([Math.cos(az) * 0.6 + (R() - 0.5) * 0.8, Math.sin(az), -0.2]), [0, 1, 0.3], 0.09, 0.05, { nu: 4, nv: 4, cup: 0.2, droop: 0.3, shape: t => Math.pow(Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.75)), 0.5) });
      }
    }
    return { wood, leaf: lf, fruit: empty(), H: h, W: 1.3 };
  }

  // fruit trees for the oval orchards and the terraces, on the tower kit's branching (shares of the height, see plants_tower_copy.js)
  const SP = P.SPECIES;
  SP.apple = { stems: 1, L: [0.30, 0.34, 0.24, 0.14, 0.08], kids: [5, 3, 3, 2], spread: [58, 44, 44, 46], up: [0, 0.05, 0.05, 0.02, -0.02], from: [0.55, 0.35, 0.35, 0.3],
    gnarl: 0.14, r0: 0.032, leafFrom: 3, sprays: { 3: 2, 4: 3 }, leaves: 8, leafL: 0.11, leafW: 0.055, droop: 0.25, fruit: 0.45, fruitR: 0.04 };
  SP.pear = { stems: 1, L: [0.34, 0.34, 0.22, 0.12, 0.07], kids: [4, 3, 3, 2], spread: [30, 32, 36, 40], up: [0, 0.14, 0.10, 0.05, 0.0], from: [0.6, 0.4, 0.4, 0.35],
    gnarl: 0.10, r0: 0.030, leafFrom: 3, sprays: { 3: 2, 4: 3 }, leaves: 8, leafL: 0.10, leafW: 0.05, droop: 0.15, fruit: 0.3, fruitR: 0.045 };
  SP.cherry = { stems: 1, L: [0.28, 0.36, 0.25, 0.14, 0.08], kids: [5, 3, 3, 3], spread: [50, 46, 48, 50], up: [0, 0.04, 0.02, -0.02, -0.05], from: [0.6, 0.35, 0.35, 0.3],
    gnarl: 0.12, r0: 0.030, leafFrom: 3, sprays: { 3: 2, 4: 3 }, leaves: 9, leafL: 0.12, leafW: 0.045, droop: 0.4, fruit: 0.35, fruitR: 0.016 };
  SP.blueberry = { stems: 9, stemTilt: 22, L: [0.6, 0.35, 0.2], kids: [3, 3], spread: [30, 38], up: [0, 0.08, 0.03], from: [0.45, 0.35],
    gnarl: 0.12, r0: 0.010, leafFrom: 1, sprays: { 1: 1, 2: 3 }, leaves: 7, leafL: 0.05, leafW: 0.025, droop: 0.15, fruit: 0.3, fruitR: 0.009 };

  const KINDS = {
    lettuce:    ['Lettuce (butterhead)', 'Leafy greens, racks (NFT, deep water)', 0.18],
    kale:       ['Curly kale', 'Leafy greens, racks; outdoor beds', 0.45],
    chard:      ['Swiss chard', 'Outdoor beds on the terraces', 0.5],
    basil:      ['Basil', 'Herbs, troughs and columns', 0.3],
    micro:      ['Microgreens (tray tile 0.5 x 0.25 m)', 'Racks, the nursery', 0.065],
    strawberry: ['Strawberry', 'Fruit racks, gullies (mid tier)', 0.25],
    tomato:     ['Tomato on a high wire', 'Daylight rows (high wire, 4.8 m)', 4.2],
    potato:     ['Potato, aeroponic (roots and tubers below the lid)', 'Root boxes (low tier)', 0.55],
    wheat:      ['Dwarf wheat (tile 0.25 x 0.25 m)', 'Grain chamber (tall tier)', 0.55],
    oyster:     ['Oyster mushrooms on a column bag', 'Mushroom room', 0.9],
    button:     ['Button mushrooms on a compost bed', 'Mushroom room shelves', 0.09],
    apple:      ['Apple, dwarf', 'Oval orchards (soil)', 3.2],
    pear:       ['Pear, dwarf', 'Oval orchards (soil)', 3.6],
    cherry:     ['Cherry, dwarf', 'Oval orchards; terraces', 3.4],
    espalier:   ['Espalier apple on wires', 'Terrace edges, the orchard paths', 2.0],
    blueberry:  ['Blueberry', 'Terrace beds', 1.3],
    grass:      ['Meadow grass', 'The public deck planting strip', 0.4],
    climber:    ['Climber on a mesh', 'The green-screen facade', 4.0],
  };
  const FN = { lettuce, kale, chard, basil, micro, strawberry, tomato, potato, wheat, oyster, button, espalier, grass, climber };
  function make(kind, seed, H) {
    H = H || (KINDS[kind] ? KINDS[kind][2] : 1);
    if (FN[kind]) return FN[kind](seed, H);
    if (SP[kind]) return P.broadleaf(SP[kind], seed, H, 1);
    return null;
  }
  return { make, KINDS, has: k => !!KINDS[k] };
})();
if (typeof window !== 'undefined') window.CROPS_HD = CROPS_HD;

// plantlib.js (plant library v1, 19 Dec night): one plug-and-play entry to every high-detail plant, for any of our three.js viewers.
// Load, in this order: three.min.js, plants_tower_copy.js, crops_hd.js, plantlib.js. Then:
//   PLANTLIB.KINDS                          -> { id: { name, use, H, group } }
//   PLANTLIB.geometry(THREE, id, seed, H)    -> a BufferGeometry with three groups (0 wood/stems, 1 leaves, 2 fruit/tubers/caps), cached
//   PLANTLIB.materials(THREE, look, id)      -> the three materials; look 'clay' (all #ECE9E3) or 'colour' (the project palette)
//   PLANTLIB.instanced(THREE, id, list, look, {variants, H}) -> a Group of InstancedMeshes; list = [[x, y, z, rotZ, scale], ...]
//   PLANTLIB.tris(id)                        -> triangles in one plant, for budgets
// Rule (the user, 19 Dec): viewers stay low poly; only what is in the asked-for view is swapped to these plants.
(function (root) {
'use strict';
const P = root.PLANTS, C = root.CROPS_HD;
const KINDS = {};
const GROUP = k => ['apple', 'pear', 'cherry', 'espalier', 'blueberry'].includes(k) ? 'Fruit trees and bushes'
  : ['grass', 'climber', 'chard'].includes(k) ? 'Outdoor beds and facades' : ['oyster', 'button'].includes(k) ? 'Mushrooms' : 'Crops';
for (const [k, v] of Object.entries(C.KINDS)) KINDS[k] = { name: v[0], use: v[1], H: v[2], group: GROUP(k) };
for (const [k, v] of Object.entries(P.KINDS)) if (!KINDS[k]) KINDS[k] = { name: v[0], use: 'The tower kit (' + v[1] + ')', H: v[2], group: 'Tower kit: trees and planting' };
KINDS.trailing = { name: 'Trailing plants over an edge', use: 'The tower kit (edges)', H: 1.2, group: 'Tower kit: trees and planting' };
KINDS.person_stand = { name: 'Person, standing', use: 'Scale', H: 1.8, group: 'People' };
KINDS.person_walk = { name: 'Person, walking', use: 'Scale', H: 1.8, group: 'People' };
KINDS.person_sit = { name: 'Person, sitting', use: 'Scale', H: 1.3, group: 'People' };

function raw(id, seed, H) {
  if (id.startsWith('person_')) return P.person(seed, id.slice(7));
  return C.has(id) ? C.make(id, seed, H) : P.make(id, seed, H || (KINDS[id] && KINDS[id].H));
}
const GEO = new Map();
function geometry(T, id, seed, H) {
  seed = seed || 1; const key = id + '|' + seed + '|' + (H || '');
  if (GEO.has(key)) return GEO.get(key);
  const o = raw(id, seed, H), parts = [o.wood, o.leaf, o.fruit];
  let nv = 0, ni = 0; for (const a of parts) { nv += a.pos.length / 3; ni += a.idx.length; }
  const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni), g = new T.BufferGeometry(); let ov = 0, oi = 0;
  parts.forEach((a, m) => {
    pos.set(a.pos, ov * 3); for (let i = 0; i < a.idx.length; i++) idx[oi + i] = a.idx[i] + ov;
    if (a.idx.length) g.addGroup(oi, a.idx.length, m); ov += a.pos.length / 3; oi += a.idx.length;
  });
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
  g.userData = { H: o.H, W: o.W, tris: ni / 3, shared: true }; GEO.set(key, g); return g;
}
const tris = id => geometry(root.THREE, id, 1).userData.tris;
// the project palette (colour look); clay is one colour for everything (the farming chat's clay style)
const WOOD = 0x6E6E6E, LEAF = { lettuce: 0xAFC194, micro: 0xCFDCBC, basil: 0x90A470, wheat: 0xA9B57F, grass: 0xA9B57F, potato: 0x90A470, chard: 0x647741, kale: 0x5E6A48, oyster: 0xF0F0F0, button: 0xF0F0F0 };
const FRUIT = { potato: 0xF2D99E, wheat: 0xF2D99E, oyster: 0xF0F0F0, button: 0xF0F0F0, grass: 0xF2D99E, blueberry: 0x5E6A48, pear: 0xA9B57F, espalier: 0xE8684A };
const MAT = new Map();
function materials(T, look, id) {
  const key = look + '|' + id; if (MAT.has(key)) return MAT.get(key);
  const clay = look !== 'colour', c = clay ? [0xECE9E3, 0xECE9E3, 0xECE9E3] : [id === 'oyster' || id === 'button' ? 0xCBCBC6 : WOOD, LEAF[id] || 0x647741, FRUIT[id] || 0xE8684A];
  const m = c.map(col => new T.MeshStandardMaterial({ color: col, roughness: 0.92, metalness: 0, side: T.DoubleSide }));
  MAT.set(key, m); return m;
}
function instanced(T, id, list, look, opt) {
  opt = opt || {}; const nVar = opt.variants || 4, g = new T.Group(), by = Array.from({ length: nVar }, () => []);
  list.forEach((q, i) => by[(q[5] != null ? q[5] : i) % nVar].push(q));
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), p = new T.Vector3();
  by.forEach((L, v) => {
    if (!L.length) return;
    const mesh = new T.InstancedMesh(geometry(T, id, 11 + v * 7, opt.H), materials(T, look, id), L.length);
    L.forEach((t, i) => { e.set(0, 0, t[3] || 0); q.setFromEuler(e); const k = t[4] || 1; s.set(k, k, k); p.set(t[0], t[1], t[2]); m.compose(p, q, s); mesh.setMatrixAt(i, m); });
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.plant = id; g.add(mesh);
  });
  return g;
}
root.PLANTLIB = { KINDS, raw, geometry, materials, instanced, tris, version: 'v1 (19 Dec)' };
})(window);
