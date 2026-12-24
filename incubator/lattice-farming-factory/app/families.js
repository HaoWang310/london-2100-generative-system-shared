// The module families: pure geometry generators, no three.js. Each family builds a module from its parameters at three levels:
// lod 0 = the voxel (envelope zones), 1 = the structure (frames, racks, trays, tanks, lights, pipes), 2 = the structure + the produce.
// A generator returns { items, env, dims, m } :
//   items: [key, mat, x, y, z, sx, sy, sz, rx, ry, rz]   (unit primitives or plant prototypes, centred, z up, metres)
//   env:   [zone, x0, y0, z0, x1, y1, z1]                  (grow | aisle | service | water | public)
//   dims:  [{a:[x,y,z], b:[x,y,z], t:'label', o:[dx,dy,dz]}]
//   m:     metrics { floor, grow, plants, clear, ... }
// All sizes in metres. Every default is PROPOSED until the indoor research's verified data replace it (status shown in the app).
(function (root) {
'use strict';
const MAXI = 40000;                      // instance budget per family build, produce thinned past it
function K() {
  const it = [], env = [], dims = []; let n = 0, thin = 1;
  const o = {
    it, env, dims,
    box(mat, x0, y0, z0, x1, y1, z1) { it.push(['box', mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 0, 0, 0]); },
    cylZ(mat, x, y, z0, z1, r) { it.push(['cyl', mat, x, y, (z0 + z1) / 2, r, r, z1 - z0, 0, 0, 0]); },
    cylX(mat, x0, x1, y, z, r) { it.push(['cyl', mat, (x0 + x1) / 2, y, z, r, r, Math.abs(x1 - x0), 0, Math.PI / 2, 0]); },
    cylY(mat, x, y0, y1, z, r) { it.push(['cyl', mat, x, (y0 + y1) / 2, z, r, r, Math.abs(y1 - y0), Math.PI / 2, 0, 0]); },
    sph(mat, x, y, z, rx, ry, rz) { it.push(['sph', mat, x, y, z, rx, ry, rz, 0, 0, 0]); },
    p(key, mat, x, y, z, s, rz, sz) { n++; if (n % thin) return; it.push([key, mat, x, y, z, s, s, sz == null ? s : sz, 0, 0, rz || 0]); },
    pr(key, mat, x, y, z, sx, sy, sz, rx, ry, rz) { n++; if (n % thin) return; it.push([key, mat, x, y, z, sx, sy, sz, rx, ry, rz]); },
    zone(z, x0, y0, z0, x1, y1, z1) { env.push([z, x0, y0, z0, x1, y1, z1]); },
    dim(a, b, t, off) { dims.push({ a, b, t, o: off || [0, 0, 0] }); },
    budget(est) { thin = Math.max(1, Math.ceil(est / MAXI)); return thin; },
    get thin() { return thin; }
  };
  return o;
}
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
const f1 = v => (Math.round(v * 10) / 10).toString(), f2 = v => (Math.round(v * 100) / 100).toString();
const range = (a, b, step) => { const r = []; for (let v = a; v <= b + 1e-9; v += step) r.push(v); return r; };
function along(L, s, edge) { const n = Math.max(1, Math.floor((L - 2 * edge) / s) + 1), used = (n - 1) * s, x0 = (L - used) / 2; return range(0, n - 1, 1).map(i => x0 + i * s); }
function figure(k, x, y) { k.it.push(['figure', 'figure', x, y, 0, 1, 1, 1, 0, 0, 0]); }

// ---------------------------------------------------------------- crops: how each one is drawn, its default spacing and height
const CROPS = {
  lettuce:    { name: 'Lettuce',            sp: 0.20, h: 0.18, key: 'lettuce', mat: 'leaf1', pitch: 0.45 },
  herbs:      { name: 'Herbs (basil)',      sp: 0.15, h: 0.25, key: 'herb',    mat: 'leaf3', pitch: 0.50 },
  kale:       { name: 'Kale',               sp: 0.25, h: 0.35, key: 'kale',    mat: 'leaf2', pitch: 0.60 },
  micro:      { name: 'Microgreens',        sp: 0.00, h: 0.06, key: 'carpet',  mat: 'leaf4', pitch: 0.30 },
  strawberry: { name: 'Strawberries',       sp: 0.25, h: 0.25, key: 'straw',   mat: 'leaf2', pitch: 0.65, fruit: 'fruitR' },
  wheat:      { name: 'Wheat (dwarf)',      sp: 0.05, h: 0.50, key: 'wheat',   mat: 'leaf3', pitch: 0.90, head: 'grain' },
  rice:       { name: 'Rice (dwarf)',       sp: 0.10, h: 0.60, key: 'rice',    mat: 'leaf4', pitch: 1.00, water: true },
};

// ================================================================ the families
const F = {};

// ---- 1. Stacked racks: leafy greens, herbs, microgreens, strawberries, dwarf wheat and rice in trays
F.racks = {
  name: 'Stacked racks', cat: 'Indoor, vertical farm', short: 'Racks of trays or gullies under LED bars, many tiers high: greens, herbs, microgreens, strawberries, dwarf wheat and rice.',
  systems: ['NFT gullies', 'Deep-water trays', 'Aeroponic trays'],
  params: [
    ['crop', 'Crop', 'sel', 'lettuce', Object.keys(CROPS)],
    ['sys', 'Growing system', 'sel', 0, [0, 1, 2], ['NFT gullies', 'Deep-water trays', 'Aeroponic trays (root mist chamber)']],
    ['L', 'Rack length', 'm', 14.4, 2.4, 36, 0.6], ['D', 'Rack depth', 'm', 1.2, 0.6, 1.6, 0.05],
    ['tiers', 'Tiers', '', 8, 1, 16, 1], ['pitch', 'Tier pitch (0 = the crop\'s own)', 'm', 0, 0, 1.4, 0.05],
    ['racks', 'Racks side by side', '', 4, 1, 12, 1], ['aisle', 'Aisle (0 = trays moved by robots)', 'm', 1.2, 0, 1.6, 0.05],
    ['spc', 'Plant spacing (0 = the crop\'s own)', 'm', 0, 0, 0.5, 0.01], ['base', 'Lowest tier above the floor', 'm', 0.35, 0.15, 0.8, 0.05]],
  build(P, lod) {
    const k = K(), c = CROPS[P.crop] || CROPS.lettuce, pitch = P.pitch || c.pitch, sp = P.spc || c.sp;
    const L = P.L, D = P.D, n = P.racks, a = P.aisle, gap = a > 0 ? a : 0.15, W = n * D + (n - 1) * gap + (a > 0 ? 2 * a : 0.3);
    const top = P.base + P.tiers * pitch, clear = top + 0.6;
    const y0 = a > 0 ? a : 0.15;
    const plantsPer = sp > 0 ? Math.floor(L / sp) * Math.max(1, Math.floor(D / sp)) : 0;
    k.budget(plantsPer * P.tiers * n * (c.fruit ? 2 : 1) * (c.key === 'wheat' ? 1.3 : 1));
    for (let r = 0; r < n; r++) {
      const yA = y0 + r * (D + gap), yB = yA + D;
      k.zone('grow', 0, yA, 0, L, yB, top);
      if (r < n - 1 || a > 0) k.zone('aisle', 0, yB, 0, L, yB + (r < n - 1 ? gap : a), 2.4);
      if (lod === 0) continue;
      const posts = along(L, 2.0, 0.03);
      for (const x of posts) for (const y of [yA + 0.03, yB - 0.03]) k.box('frame', x - 0.03, y - 0.03, 0, x + 0.03, y + 0.03, top + 0.1);
      for (let t = 0; t < P.tiers; t++) {
        const z = P.base + t * pitch;
        k.box('frame', 0, yA, z - 0.05, L, yA + 0.04, z); k.box('frame', 0, yB - 0.04, z - 0.05, L, yB, z);
        if (P.sys === 0) {                        // NFT: gullies 0.1 wide across the rack depth? along the rack, at the plant spacing
          const rows = sp > 0 ? Math.max(1, Math.floor(D / Math.max(sp, 0.12))) : 1;
          for (let j = 0; j < rows; j++) { const yc = yA + (j + 0.5) * D / rows; k.box('tray', 0, yc - 0.05, z, L, yc + 0.05, z + 0.07); }
        } else if (P.sys === 1) k.box('tray', 0, yA, z, L, yB, z + 0.18);
        else { k.box('tray', 0, yA, z, L, yB, z + 0.04); k.box('tray2', 0, yA + 0.02, z - 0.28, L, yB - 0.02, z - 0.06); }
        if (c.water && P.sys !== 0) k.box('water', 0.02, yA + 0.02, z + 0.02, L - 0.02, yB - 0.02, z + 0.12);
        // LED bars under the tier above (or a canopy rail on the top tier)
        const zl = z + pitch - (P.sys === 2 ? 0.34 : 0.07);
        for (const yl of along(D, 0.3, 0.1)) k.box('led', 0.1, yA + yl - 0.025, zl - 0.02, L - 0.1, yA + yl + 0.025, zl);
        if (lod < 2) continue;
        const zt = z + (P.sys === 1 ? 0.18 : 0.07);
        if (c.key === 'carpet') { k.it.push(['carpet', c.mat, L / 2, (yA + yB) / 2, zt + 0.03, L - 0.1, D - 0.1, 0.06, 0, 0, 0]); continue; }
        if (c.key === 'wheat' || c.key === 'rice') k.it.push(['carpet', c.mat, L / 2, (yA + yB) / 2, zt + c.h * 0.4, L - 0.06, D - 0.06, c.h * 0.8, 0, 0, 0]);   // v5: the stems as one mass standing on the tray
        const rows = Math.max(1, Math.floor(D / sp));
        for (let j = 0; j < rows; j++) for (const x of along(L, sp, sp / 2)) {
          const y = yA + (j + 0.5) * D / rows, jit = c.key === 'wheat' || c.key === 'rice' ? 0 : (rnd() - 0.5) * 0.02;
          k.p(c.key, c.mat, x + jit, y + jit, zt, 1, rnd() * 6.28);
          if (c.fruit) k.p('berries', c.fruit, x + jit, y + jit, zt, 1, rnd() * 6.28);
          if (c.head) k.p('heads', c.head, x, y, zt, 1, rnd() * 6.28);
        }
      }
      if (lod >= 1) { k.cylZ('pipe', 0.15, yA + D / 2, 0, top, 0.03); k.cylZ('pipe', L - 0.15, yA + D / 2, 0, top, 0.03); }
    }
    k.zone('service', 0, 0, top, L, W, clear);
    if (lod >= 1) { k.cylX('duct', 0, L, W / 2, clear - 0.3, 0.25); }
    figure(k, -0.6, y0 > 0.5 ? y0 / 2 : -0.6);
    k.dim([0, -0.4, 0], [L, -0.4, 0], 'rack length ' + f1(L) + ' m', [0, -0.6, 0]);
    k.dim([L + 0.4, y0, 0], [L + 0.4, y0 + D, 0], 'depth ' + f2(D), [0.6, 0, 0]);
    if (a > 0 && n > 1) k.dim([L + 0.4, y0 + D, 0], [L + 0.4, y0 + D + a, 0], 'aisle ' + f2(a), [0.6, 0, 0]);
    k.dim([L + 0.3, -0.3, P.base], [L + 0.3, -0.3, P.base + pitch], 'tier ' + f2(pitch), [0.6, -0.4, 0]);
    k.dim([-0.3, W + 0.3, 0], [-0.3, W + 0.3, clear], 'clear height ' + f1(clear) + ' m', [-0.5, 0.4, 0]);
    const grow = L * D * P.tiers * n, floor = L * W;
    const reach = range(0, P.tiers - 1, 1).filter(t => P.base + t * pitch > 2.0).length;
    k.m = { floor, grow, ratio: grow / floor, plants: plantsPer * P.tiers * n, clear, tiers: P.tiers, reach, crop: c.name, W, L, thin: k.thin };
    return k;
  }
};

// ---- 2. Vertical columns: aeroponic or wicking columns standing in rows, light panels between the rows
F.columns = {
  name: 'Vertical columns', cat: 'Indoor, vertical farm', short: 'Columns that plants grow out of on every face, standing in rows between upright light panels: herbs, greens, strawberries.',
  params: [
    ['crop', 'Crop', 'sel', 'herbs', ['lettuce', 'herbs', 'kale', 'strawberry']],
    ['H', 'Column height', 'm', 3.0, 1.2, 6, 0.1], ['cw', 'Column width', 'm', 0.15, 0.08, 0.3, 0.01],
    ['cs', 'Column spacing in a row', 'm', 0.45, 0.25, 1.0, 0.05], ['rows', 'Rows', '', 5, 1, 16, 1],
    ['L', 'Row length', 'm', 8, 2, 24, 0.5], ['rs', 'Row spacing (centre to centre)', 'm', 1.2, 0.6, 2.4, 0.05], ['vs', 'Plant spacing up a column', 'm', 0.2, 0.1, 0.4, 0.01]],
  build(P, lod) {
    const k = K(), c = CROPS[P.crop] || CROPS.herbs, xs = along(P.L, P.cs, 0.3), zs = range(0.4, P.H - 0.15, P.vs);
    const W = P.rows * P.rs, clear = P.H + 0.7;
    k.budget(xs.length * zs.length * 4 * P.rows * (c.fruit ? 2 : 1));
    for (let r = 0; r < P.rows; r++) {
      const y = (r + 0.5) * P.rs;
      k.zone('grow', 0, y - 0.35, 0, P.L, y + 0.35, P.H); k.zone('aisle', 0, y + 0.35, 0, P.L, y + P.rs - 0.35, 2.4);
      if (lod === 0) continue;
      k.box('frame', 0, y - 0.04, P.H + 0.1, P.L, y + 0.04, P.H + 0.18);                 // top rail with the feed pipe
      k.cylX('pipe', 0, P.L, y, P.H + 0.24, 0.025); k.box('tray', 0, y - 0.2, 0, P.L, y + 0.2, 0.15);   // return gutter
      if (r < P.rows - 1) k.box('ledv', 0.2, y + P.rs / 2 - 0.02, 0.3, P.L - 0.2, y + P.rs / 2 + 0.02, P.H);
      for (const x of xs) {
        k.box('tray', x - P.cw / 2, y - P.cw / 2, 0.15, x + P.cw / 2, y + P.cw / 2, P.H + 0.1);
        if (lod < 2) continue;
        for (const z of zs) for (let f = 0; f < 4; f++) {
          const ang = f * Math.PI / 2, dx = Math.cos(ang) * (P.cw / 2 + 0.05), dy = Math.sin(ang) * (P.cw / 2 + 0.05);
          k.pr(c.key, c.mat, x + dx, y + dy, z, 0.8, 0.8, 0.8, 0, 0, ang);
          if (c.fruit) k.pr('berries', c.fruit, x + dx, y + dy, z, 0.8, 0.8, 0.8, 0, 0, ang);
        }
      }
    }
    k.zone('service', 0, 0, P.H + 0.3, P.L, W, clear);
    figure(k, -0.6, P.rs);
    k.dim([0, -0.3, 0], [P.L, -0.3, 0], 'row ' + f1(P.L) + ' m', [0, -0.6, 0]);
    k.dim([P.L + 0.3, 0.5 * P.rs, 0], [P.L + 0.3, 1.5 * P.rs, 0], 'rows ' + f2(P.rs) + ' apart', [0.7, 0, 0]);
    k.dim([P.L + 0.3, -0.3, 0], [P.L + 0.3, -0.3, P.H], 'column ' + f1(P.H) + ' m', [0.6, -0.4, 0]);
    const sites = xs.length * zs.length * 4 * P.rows, floor = P.L * W;
    k.m = { floor, grow: sites * P.vs * P.cs * 0.5, ratio: sites * P.vs * P.cs * 0.5 / floor, plants: sites, clear, crop: c.name, thin: k.thin };
    return k;
  }
};

// ---- 3. Rotating A-frame under glass: troughs climb a slowly turning frame so every plant passes through the daylight
F.aframe = {
  name: 'Rotating A-frame', cat: 'Sunlit, rotating', short: 'Tall A-shaped frames whose troughs turn slowly through the sunlight and the watering tray at the foot: leafy vegetables under glass.',
  params: [
    ['H', 'Frame height', 'm', 9, 3, 10, 0.5], ['tiers', 'Troughs', '', 38, 8, 40, 1], ['tl', 'Trough length', 'm', 4.5, 2, 6, 0.1],
    ['n', 'Frames in a row', '', 4, 1, 12, 1], ['gap', 'Gap between frames', 'm', 1.2, 0.6, 3, 0.1], ['rows', 'Rows', '', 2, 1, 6, 1],
    ['crop', 'Crop', 'sel', 'kale', ['lettuce', 'kale', 'herbs']], ['roof', 'Glass roof', 'chk', 1]],
  build(P, lod, t) {
    const k = K(), c = CROPS[P.crop] || CROPS.kale, base = P.H * 0.32, rowW = 2 * base + 2.0;
    const L = P.n * P.tl + (P.n - 1) * P.gap, W = P.rows * rowW, clear = P.H + 1.5;
    const per = P.tiers / 2, ph = (t || 0) * 0.08;
    k.budget(P.n * P.rows * P.tiers * Math.floor(P.tl / c.sp) * 2);
    for (let r = 0; r < P.rows; r++) for (let i = 0; i < P.n; i++) {
      const x0 = i * (P.tl + P.gap), x1 = x0 + P.tl, yc = r * rowW + rowW / 2;
      k.zone('grow', x0, yc - base, 0, x1, yc + base, P.H); k.zone('aisle', x0, yc + base, 0, x1, yc + rowW / 2 + (rowW / 2 - base), 2.4);
      if (lod === 0) continue;
      for (const x of [x0 + 0.05, x1 - 0.05]) {                 // the A: two legs and a top, and the chain loop path
        k.pr('box', 'frame', x, yc - base / 2, P.H / 2, 0.08, 0.08, Math.hypot(base, P.H), -Math.atan2(base, P.H), 0, 0);
        k.pr('box', 'frame', x, yc + base / 2, P.H / 2, 0.08, 0.08, Math.hypot(base, P.H), Math.atan2(base, P.H), 0, 0);
      }
      k.box('frame', x0, yc - 0.06, P.H - 0.15, x1, yc + 0.06, P.H); k.box('tray2', x0, yc - base - 0.2, 0, x1, yc + base + 0.2, 0.25);  // watering tray at the foot
      // troughs go round the A: up one side, down the other, moved on by the phase
      for (let j = 0; j < P.tiers; j++) {
        let u = ((j / P.tiers) + ph) % 1, side = u < 0.5 ? -1 : 1, v = u < 0.5 ? u * 2 : (1 - u) * 2;  // v = height fraction
        const z = 0.5 + v * (P.H - 1.0), y = yc + side * (base * (1 - z / P.H) + 0.25);
        k.box('tray', x0 + 0.05, y - 0.13, z - 0.07, x1 - 0.05, y + 0.13, z + 0.07);
        if (lod < 2) continue;
        for (const x of along(P.tl - 0.1, c.sp, c.sp / 2)) for (const dy of [-0.06, 0.06]) k.p(c.key, c.mat, x0 + 0.05 + x, y + dy, z + 0.07, 0.8, rnd() * 6.28);
      }
    }
    if (P.roof && lod >= 1) {                                    // a simple ridged glass roof over the rows
      for (let r = 0; r < P.rows; r++) { const yc = r * rowW + rowW / 2; k.pr('box', 'glass', L / 2, yc - rowW / 4, clear - 0.4, L + 1, rowW / 2 / Math.cos(0.4), 0.02, 0.4, 0, 0); k.pr('box', 'glass', L / 2, yc + rowW / 4, clear - 0.4, L + 1, rowW / 2 / Math.cos(0.4), 0.02, -0.4, 0, 0); }
      for (const x of along(L + 1, 4, 0)) for (let r = 0; r <= P.rows; r++) k.box('frame', x - 0.5 - 0.06, r * rowW - 0.06, 0, x - 0.5 + 0.06, r * rowW + 0.06, clear - 0.8);
    }
    figure(k, -0.8, rowW / 2);
    k.dim([0, -0.4, 0], [P.tl, -0.4, 0], 'trough ' + f1(P.tl) + ' m', [0, -0.6, 0]);
    k.dim([L + 0.4, rowW / 2, 0], [L + 0.4, rowW / 2, P.H], 'frame ' + f1(P.H) + ' m', [0.7, 0, 0]);
    k.dim([L + 0.4, rowW / 2 - base, 0], [L + 0.4, rowW / 2 + base, 0], 'base ' + f1(2 * base) + ' m', [0.7, 0, 0]);
    const plants = P.n * P.rows * P.tiers * Math.floor(P.tl / c.sp) * 2, floor = L * W, grow = P.n * P.rows * P.tiers * P.tl * 0.26;
    k.m = { floor, grow, ratio: grow / floor, plants, clear, crop: c.name, animated: true, thin: k.thin };
    return k;
  }
};

// ---- 4. Round strawberry tower: a turning drum of ring troughs round a lit core
F.carousel = {
  name: 'Round strawberry tower', cat: 'Indoor, rotating', short: 'A slowly turning drum of ring troughs round a lit core; strawberries hang over the rim. Towers stand in a grid with walkways.',
  params: [
    ['dia', 'Diameter', 'm', 3.0, 1.2, 6, 0.1], ['H', 'Height', 'm', 4.5, 1.8, 8, 0.1], ['rings', 'Rings', '', 8, 3, 16, 1],
    ['sp', 'Plant spacing round a ring', 'm', 0.25, 0.15, 0.4, 0.01], ['nx', 'Towers along', '', 3, 1, 8, 1], ['ny', 'Towers across', '', 2, 1, 6, 1],
    ['walk', 'Walkway between towers', 'm', 1.2, 0.6, 3, 0.1], ['crop', 'Crop', 'sel', 'strawberry', ['strawberry', 'herbs', 'lettuce']]],
  build(P, lod, t) {
    const k = K(), c = CROPS[P.crop] || CROPS.strawberry, R = P.dia / 2, pitch = (P.H - 0.6) / P.rings, cell = P.dia + P.walk;
    const L = P.nx * cell, W = P.ny * cell, clear = P.H + 0.8, ph = (t || 0) * 0.05;
    const perRing = Math.floor(2 * Math.PI * R / P.sp);
    k.budget(P.nx * P.ny * P.rings * perRing * 2);
    for (let i = 0; i < P.nx; i++) for (let j = 0; j < P.ny; j++) {
      const cx = (i + 0.5) * cell, cy = (j + 0.5) * cell;
      k.zone('grow', cx - R, cy - R, 0, cx + R, cy + R, P.H);
      if (lod === 0) continue;
      k.cylZ('led', cx, cy, 0.3, P.H, 0.18); k.cylZ('frame', cx, cy, 0, 0.3, R * 0.6); k.cylZ('frame', cx, cy, P.H, P.H + 0.12, R * 0.5);
      for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3 + ph; k.box('frame', cx + Math.cos(an) * (R - 0.05) - 0.03, cy + Math.sin(an) * (R - 0.05) - 0.03, 0.2, cx + Math.cos(an) * (R - 0.05) + 0.03, cy + Math.sin(an) * (R - 0.05) + 0.03, P.H); }
      for (let r = 0; r < P.rings; r++) {
        const z = 0.5 + r * pitch;
        k.it.push(['ring', 'tray', cx, cy, z, R, R, 1, 0, 0, 0]);
        if (lod < 2) continue;
        for (let q = 0; q < perRing; q++) {
          const an = q / perRing * 2 * Math.PI + ph + r * 0.3, x = cx + Math.cos(an) * (R - 0.08), y = cy + Math.sin(an) * (R - 0.08);
          k.p(c.key, c.mat, x, y, z + 0.08, 1, an);
          if (c.fruit) k.p('berries_out', c.fruit, x, y, z + 0.08, 1, an);
        }
      }
    }
    k.zone('aisle', 0, 0, 0, L, W, 2.4);
    figure(k, cell / 2 + R + P.walk / 2, cell / 2);
    k.dim([cell / 2 - R, -0.4, 0], [cell / 2 + R, -0.4, 0], 'diameter ' + f1(P.dia) + ' m', [0, -0.6, 0]);
    k.dim([cell / 2 + R, -0.4, 0], [cell / 2 + R + P.walk, -0.4, 0], 'walk ' + f1(P.walk), [0, -0.6, 0]);
    k.dim([L + 0.3, cell / 2, 0], [L + 0.3, cell / 2, P.H], 'height ' + f1(P.H) + ' m', [0.7, 0, 0]);
    const plants = P.nx * P.ny * P.rings * perRing, floor = L * W, grow = P.nx * P.ny * P.rings * 2 * Math.PI * R * 0.25;
    k.m = { floor, grow, ratio: grow / floor, plants, clear, crop: c.name, animated: true, thin: k.thin };
    return k;
  }
};

// ---- 5. High-wire glasshouse bay: tomatoes, cucumbers, peppers trained up wires from substrate gutters
F.highwire = {
  name: 'High-wire bay', cat: 'Glasshouse or tall floor', short: 'Vines trained up wires from hanging substrate gutters, double rows with a pipe-rail path between: tomatoes, cucumbers, peppers.',
  params: [
    ['crop', 'Crop', 'sel', 'tomato', ['tomato', 'cucumber', 'pepper']], ['bays', 'Bays', '', 2, 1, 6, 1], ['bw', 'Bay width', 'm', 8, 4, 12.8, 0.8],
    ['L', 'Row length', 'm', 16, 4, 60, 1], ['wire', 'Wire height', 'm', 4.0, 2.5, 6, 0.1], ['rs', 'Double rows, centre to centre', 'm', 1.6, 1.2, 2.0, 0.1],
    ['ps', 'Plant spacing in a row', 'm', 0.5, 0.25, 0.8, 0.05], ['roof', 'Glass roof (off = under a deck)', 'chk', 1]],
  build(P, lod) {
    const k = K(), W = P.bays * P.bw, rowsY = []; for (let y = P.rs / 2; y < W; y += P.rs) rowsY.push(y);
    const clear = P.wire + 1.2, fr = P.crop === 'tomato' ? 'fruitR' : P.crop === 'pepper' ? 'fruitO' : 'fruitG';
    const xs = along(P.L, P.ps, 0.4); k.budget(rowsY.length * 2 * xs.length * 9);
    for (const y of rowsY) {
      k.zone('grow', 0, y - 0.45, 0, P.L, y + 0.45, P.wire); k.zone('aisle', 0, y + 0.45, 0, P.L, y + P.rs - 0.45, 2.4);
      if (lod === 0) continue;
      for (const s of [-0.3, 0.3]) {                                  // two hanging gutters, their wires
        k.box('tray', 0, y + s - 0.12, 0.55, P.L, y + s + 0.12, 0.7); k.cylX('frame', 0, P.L, y + s, P.wire, 0.01);
        if (lod < 2) continue;
        for (const x of xs) k.pr('vine', 'leaf2', x, y + s, 0.7, 1, 1, P.wire - 0.7, 0, 0, rnd() * 6.28);
        for (const x of xs) for (let q = 0; q < 4; q++) k.p('truss', fr, x + (rnd() - 0.5) * 0.1, y + s + (rnd() - 0.5) * 0.2, 1.0 + q * (P.wire - 1.4) / 4 + rnd() * 0.3, 1, rnd() * 6.28);
      }
      k.cylX('pipe', 0, P.L, y + 0.45 + 0.13, 0.1, 0.025); k.cylX('pipe', 0, P.L, y + 0.45 + 0.43, 0.1, 0.025);  // pipe rail path
    }
    if (lod >= 1) {
      for (const x of along(P.L, 4, 0)) for (let b = 0; b <= P.bays; b++) k.box('frame', x - 0.05, b * P.bw - 0.05, 0, x + 0.05, b * P.bw + 0.05, clear);
      for (let b = 0; b <= P.bays; b++) k.box('frame', 0, b * P.bw - 0.05, clear - 0.3, P.L, b * P.bw + 0.05, clear);
      if (P.roof) for (let b = 0; b < P.bays; b++) for (let h = 0; h < 2; h++) {                     // Venlo: two pitched roofs a bay
        const yc = b * P.bw + (h + 0.5) * P.bw / 2;
        k.pr('box', 'glass', P.L / 2, yc - P.bw / 8, clear + 0.35, P.L, P.bw / 4 / Math.cos(0.4), 0.02, 0.4, 0, 0);
        k.pr('box', 'glass', P.L / 2, yc + P.bw / 8, clear + 0.35, P.L, P.bw / 4 / Math.cos(0.4), 0.02, -0.4, 0, 0);
      }
    }
    k.zone('service', 0, 0, P.wire, P.L, W, clear);
    figure(k, 0.6, rowsY[0] + P.rs / 2);
    k.dim([0, -0.4, 0], [P.L, -0.4, 0], 'row ' + f1(P.L) + ' m', [0, -0.6, 0]);
    k.dim([P.L + 0.4, 0, 0], [P.L + 0.4, P.bw, 0], 'bay ' + f1(P.bw) + ' m', [0.7, 0, 0]);
    k.dim([P.L + 0.4, rowsY[0], 0], [P.L + 0.4, rowsY[0], P.wire], 'wire ' + f1(P.wire) + ' m', [0.7, 0, 0]);
    const plants = rowsY.length * 2 * xs.length, floor = P.L * W;
    k.m = { floor, grow: floor, ratio: 1, plants, clear: clear + (P.roof ? 0.8 : 0), crop: P.crop, thin: k.thin };
    return k;
  }
};

// ---- 6. Fish tanks and floating rafts (aquaponics): fish water filtered and fed to plant rafts, returned to the fish
F.aqua = {
  name: 'Fish tanks and rafts', cat: 'Aquaponics', short: 'Round fish tanks, a drum filter and a biofilter turn fish waste into nutrients for floating rafts of greens; the clean water returns to the fish.',
  params: [
    ['tanks', 'Fish tanks', '', 4, 1, 12, 1], ['dia', 'Tank diameter', 'm', 4, 2, 10, 0.5], ['dep', 'Water depth', 'm', 1.5, 0.8, 2.5, 0.1],
    ['beds', 'Raft beds', '', 4, 0, 12, 1], ['bl', 'Raft bed length', 'm', 12, 4, 30, 1], ['bw', 'Raft bed width', 'm', 1.8, 1.0, 3.0, 0.1],
    ['fish', 'Fish shown per tank', '', 40, 0, 150, 5], ['crop', 'Crop on the rafts', 'sel', 'lettuce', ['lettuce', 'herbs', 'kale']]],
  build(P, lod) {
    const k = K(), c = CROPS[P.crop] || CROPS.lettuce, cell = P.dia + 1.2, nx = Math.ceil(P.tanks / 2), tankL = nx * cell;
    const tankW = (P.tanks > 1 ? 2 : 1) * cell, bedY0 = tankW + 2.4, L = Math.max(tankL + 4, P.bl + 1.2), W = bedY0 + P.beds * (P.bw + 0.9);
    const clear = P.dep + 2.2;
    k.budget(P.tanks * P.fish + P.beds * (P.bl / c.sp) * (P.bw / c.sp));
    for (let i = 0; i < P.tanks; i++) {
      const cx = (Math.floor(i / 2) + 0.5) * cell, cy = (i % 2 + 0.5) * cell;
      k.zone('water', cx - P.dia / 2, cy - P.dia / 2, 0, cx + P.dia / 2, cy + P.dia / 2, P.dep + 0.3);
      if (lod === 0) continue;
      k.it.push(['tankwall', 'tankwall', cx, cy, (P.dep + 0.3) / 2, P.dia / 2, P.dia / 2, P.dep + 0.3, 0, 0, 0]);
      k.cylZ('water', cx, cy, 0.02, P.dep, P.dia / 2 - 0.04);
      k.cylZ('pipe', cx, cy, 0, P.dep + 0.6, 0.06);
      if (lod < 2) continue;
      for (let f = 0; f < P.fish; f++) { const a = rnd() * 6.28, rr = Math.sqrt(rnd()) * (P.dia / 2 - 0.3); k.p('fish', 'fish', cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.2 + rnd() * (P.dep - 0.4), 1, a + 1.57); }
    }
    if (lod >= 1) {                                  // the water path: drum filter, biofilter, sump
      const fx = tankL + 0.6;
      k.box('steel', fx, 0.4, 0, fx + 1.6, 1.4, 1.3); k.cylZ('steel', fx + 0.8, 2.4, 0, 2.2, 0.6); k.box('tray2', fx, 3.4, 0, fx + 2.2, 4.6, 0.9);
      k.cylX('pipe', 0.4, fx, tankW / 2, P.dep + 0.45, 0.06); k.cylY('pipe', fx + 1.1, 1.4, bedY0, 0.6, 0.05);
    }
    for (let b = 0; b < P.beds; b++) {
      const y0 = bedY0 + b * (P.bw + 0.9);
      k.zone('grow', 0.6, y0, 0, 0.6 + P.bl, y0 + P.bw, 0.6); k.zone('aisle', 0.6, y0 + P.bw, 0, 0.6 + P.bl, y0 + P.bw + 0.9, 2.4);
      if (lod === 0) continue;
      k.box('tray', 0.6, y0, 0, 0.6 + P.bl, y0 + P.bw, 0.35); k.box('water', 0.65, y0 + 0.05, 0.05, 0.55 + P.bl, y0 + P.bw - 0.05, 0.3);
      k.box('raft', 0.65, y0 + 0.05, 0.3, 0.55 + P.bl, y0 + P.bw - 0.05, 0.34);
      if (lod < 2) continue;
      for (const x of along(P.bl, c.sp, c.sp / 2)) for (const y of along(P.bw, c.sp, c.sp / 2)) k.p(c.key, c.mat, 0.6 + x, y0 + y, 0.34, 1, rnd() * 6.28);
    }
    figure(k, -0.6, tankW + 1.2);
    k.dim([cell / 2 - P.dia / 2, -0.4, 0], [cell / 2 + P.dia / 2, -0.4, 0], 'tank ' + f1(P.dia) + ' m', [0, -0.6, 0]);
    k.dim([-0.4, cell / 2, 0], [-0.4, cell / 2, P.dep], 'water ' + f1(P.dep) + ' m', [-0.7, 0, 0]);
    if (P.beds) k.dim([0.6, W + 0.3, 0], [0.6 + P.bl, W + 0.3, 0], 'raft bed ' + f1(P.bl) + ' m', [0, 0.6, 0]);
    const floor = L * W, water = P.tanks * Math.PI * (P.dia / 2) ** 2 * P.dep;
    k.m = { floor, grow: P.beds * P.bl * P.bw, ratio: P.beds * P.bl * P.bw / floor, plants: Math.round(P.beds * (P.bl / c.sp) * (P.bw / c.sp)), clear, water_m3: water, load_kPa: P.dep * 9.81 * 1.02 + 0.5, crop: c.name + ' and fish', thin: k.thin };
    return k;
  }
};

// ---- 7. Mushroom room: shelves of beds, tiers close together, in a closed climate room
F.mushroom = {
  name: 'Mushroom room', cat: 'Indoor, dark', short: 'A closed, dark, humid room of shelf beds stacked close together; mushrooms flush from the compost or substrate in waves.',
  params: [['L', 'Room length', 'm', 20, 6, 40, 1], ['sw', 'Shelf width', 'm', 1.4, 1.0, 1.8, 0.05], ['shelves', 'Shelves', '', 3, 1, 8, 1],
    ['tiers', 'Tiers', '', 6, 2, 8, 1], ['pitch', 'Tier pitch', 'm', 0.55, 0.35, 0.8, 0.05], ['aisle', 'Aisle', 'm', 1.0, 0.7, 1.5, 0.05]],
  build(P, lod) {
    const k = K(), W = P.shelves * P.sw + (P.shelves + 1) * P.aisle, top = 0.3 + P.tiers * P.pitch, clear = top + 0.9;
    k.budget(P.shelves * P.tiers * (P.L / 0.12) * (P.sw / 0.12) * 0.5);
    for (let s = 0; s < P.shelves; s++) {
      const y0 = P.aisle + s * (P.sw + P.aisle);
      k.zone('grow', 0, y0, 0, P.L, y0 + P.sw, top); k.zone('aisle', 0, y0 - P.aisle, 0, P.L, y0, 2.4);
      if (lod === 0) continue;
      for (const x of along(P.L, 2.5, 0.05)) for (const y of [y0, y0 + P.sw]) k.box('frame', x - 0.03, y - 0.03, 0, x + 0.03, y + 0.03, top);
      for (let t = 0; t < P.tiers; t++) {
        const z = 0.3 + t * P.pitch; k.box('tray', 0, y0, z, P.L, y0 + P.sw, z + 0.04); k.box('soil', 0.05, y0 + 0.05, z + 0.04, P.L - 0.05, y0 + P.sw - 0.05, z + 0.24);
        if (lod < 2) continue;
        for (const x of along(P.L, 0.16, 0.1)) for (const y of along(P.sw, 0.16, 0.08)) if (rnd() < 0.55) k.p('mush', 'mush', x + (rnd() - 0.5) * 0.08, y0 + y + (rnd() - 0.5) * 0.08, z + 0.24, 0.6 + rnd() * 0.6, rnd() * 6.28);
      }
    }
    k.zone('aisle', 0, W - P.aisle, 0, P.L, W, 2.4); k.zone('service', 0, 0, top, P.L, W, clear);
    if (lod >= 1) { k.cylX('duct', 0, P.L, W / 2, clear - 0.35, 0.3); k.box('wall', -0.15, 0, 0, 0, W, clear); }
    figure(k, 0.8, P.aisle / 2);
    k.dim([0, -0.4, 0], [P.L, -0.4, 0], 'room ' + f1(P.L) + ' m', [0, -0.6, 0]);
    k.dim([P.L + 0.4, P.aisle, 0], [P.L + 0.4, P.aisle + P.sw, 0], 'shelf ' + f2(P.sw), [0.7, 0, 0]);
    k.dim([P.L + 0.3, -0.3, 0.3], [P.L + 0.3, -0.3, 0.3 + P.pitch], 'tier ' + f2(P.pitch), [0.6, -0.4, 0]);
    const grow = P.shelves * P.tiers * P.L * P.sw, floor = P.L * W;
    k.m = { floor, grow, ratio: grow / floor, clear, tiers: P.tiers, reach: range(0, P.tiers - 1, 1).filter(t => 0.3 + t * P.pitch > 2.0).length, crop: 'Mushrooms', thin: k.thin };
    return k;
  }
};

// ---- 8. Insect crates: crates of larvae on feed, in high stacks moved by robots
F.insects = {
  name: 'Insect crates', cat: 'Protein, automated', short: 'Crates of larvae on feed stacked high in a warm, dark climate room; robots move whole stacks between rearing, feeding and harvest.',
  params: [['cl', 'Crate length', 'm', 0.8, 0.4, 1.2, 0.05], ['cw', 'Crate width', 'm', 0.6, 0.3, 1.0, 0.05], ['ch', 'Crate height', 'm', 0.2, 0.12, 0.35, 0.01],
    ['stackH', 'Stack height', 'm', 4.0, 1.5, 10, 0.1], ['sx', 'Stacks along', '', 12, 2, 40, 1], ['rows', 'Rows of stacks', '', 4, 1, 12, 1], ['lane', 'Robot lane', 'm', 2.4, 1.2, 4, 0.1]],
  build(P, lod) {
    const k = K(), per = Math.floor(P.stackH / P.ch), L = P.sx * (P.cl + 0.1), W = P.rows * P.cw * 2 + Math.ceil(P.rows / 2) * P.lane + P.lane, clear = P.stackH + 1.2;
    let y = P.lane;
    for (let r = 0; r < P.rows; r++) {
      k.zone('grow', 0, y, 0, L, y + P.cw, P.stackH);
      if (lod >= 1) for (let i = 0; i < P.sx; i++) {
        const x0 = i * (P.cl + 0.1);
        k.box('pallet', x0, y, 0, x0 + P.cl, y + P.cw, 0.12);
        for (let q = 0; q < per; q++) { const z = 0.12 + q * P.ch; k.box('crate', x0 + 0.01, y + 0.01, z, x0 + P.cl - 0.01, y + P.cw - 0.01, z + P.ch - 0.025); if (lod >= 2) k.box('feed', x0 + 0.03, y + 0.03, z + 0.02, x0 + P.cl - 0.03, y + P.cw - 0.03, z + P.ch * 0.45); }
      }
      y += P.cw; if (r % 2 === 1 || r === P.rows - 1) { k.zone('aisle', 0, y, 0, L, y + P.lane, 2.4); if (lod >= 1) k.box('robot', L * 0.3, y + 0.3, 0, L * 0.3 + 1.4, y + P.lane - 0.3, 0.5); y += P.lane; }
    }
    k.zone('service', 0, 0, P.stackH, L, W, clear);
    figure(k, -0.6, P.lane / 2);
    k.dim([0, -0.4, 0], [P.cl, -0.4, 0], 'crate ' + f2(P.cl) + ' x ' + f2(P.cw), [0, -0.6, 0]);
    k.dim([L + 0.4, P.lane, 0], [L + 0.4, P.lane, P.stackH], 'stack ' + f1(P.stackH) + ' m', [0.7, 0, 0]);
    k.dim([-0.4, 0, 0], [-0.4, P.lane, 0], 'robot lane ' + f1(P.lane), [-0.8, 0, 0]);
    const grow = P.sx * P.rows * per * P.cl * P.cw, floor = L * Math.max(W, y);
    k.m = { floor, grow, ratio: grow / floor, clear, crates: P.sx * P.rows * per, crop: 'Insect larvae (protein, feed)', thin: 1 };
    return k;
  }
};

// ---- 9. Fermentation hall: steel vessels for precision fermentation, mycoprotein or cultivated meat, platforms and pipe racks
F.fermenter = {
  name: 'Fermentation hall', cat: 'Protein, bioprocess', short: 'Steel vessels in which microbes or cells make proteins: milk and egg proteins, mycoprotein, cultivated meat. Platforms reach the vessel tops.',
  params: [['vol', 'Vessel volume', 'm3', 50, 1, 400, 1], ['hd', 'Height to diameter', '', 3, 1.5, 5, 0.1], ['n', 'Vessels', '', 6, 1, 16, 1],
    ['gap', 'Space between vessels', 'm', 2.5, 1.2, 6, 0.1], ['prod', 'Product', 'sel', 'milk', ['milk', 'myco', 'meat']], ['cut', 'Cut the front open', 'chk', 1]],
  build(P, lod) {
    const k = K(), D = Math.cbrt(4 * P.vol / (Math.PI * P.hd)), Hv = D * P.hd, cell = D + P.gap, nx = Math.ceil(P.n / 2);
    const L = nx * cell + 2, W = 2 * cell + 3, legs = 1.2, plat = legs + Hv * 0.85, clear = legs + Hv + 2.5;
    for (let i = 0; i < P.n; i++) {
      const cx = (Math.floor(i / 2) + 0.5) * cell + 1, cy = i % 2 ? W - cell / 2 : cell / 2;
      k.zone('grow', cx - D / 2, cy - D / 2, 0, cx + D / 2, cy + D / 2, legs + Hv);
      if (lod === 0) continue;
      k.it.push(['vessel', 'steel', cx, cy, legs + Hv / 2, D / 2, D / 2, Hv, 0, 0, 0]);
      for (let a = 0; a < 4; a++) k.cylZ('frame', cx + Math.cos(a * 1.57 + 0.78) * D * 0.4, cy + Math.sin(a * 1.57 + 0.78) * D * 0.4, 0, legs + 0.2, 0.06);
      k.cylZ('pipe', cx + D / 2 + 0.2, cy, 0, clear - 0.6, 0.05);
      if (lod >= 2) k.it.push(['broth', P.prod === 'meat' ? 'broth2' : 'broth', cx, cy, legs + Hv * 0.4, D / 2 - 0.05, D / 2 - 0.05, Hv * 0.75, 0, 0, 0]);
    }
    k.zone('aisle', 0, cell, 0, L, W - cell, 2.4); k.zone('service', 0, 0, legs + Hv, L, W, clear);
    if (lod >= 1) {
      k.box('grate', 0, cell - 0.2, plat, L, W - cell + 0.2, plat + 0.08);
      for (const x of along(L, 4, 0.2)) for (const y of [cell - 0.2, W - cell + 0.2]) k.box('frame', x - 0.06, y - 0.06, 0, x + 0.06, y + 0.06, plat);
      k.box('frame', 0, cell - 0.2, plat + 1.0, L, cell - 0.16, plat + 1.05); k.box('frame', 0, W - cell + 0.16, plat + 1.0, L, W - cell + 0.2, plat + 1.05);
      k.cylX('pipe', 0, L, W / 2, clear - 0.5, 0.12); k.cylX('pipe', 0, L, W / 2 + 0.4, clear - 0.5, 0.08);
    }
    figure(k, 1.2, W / 2);
    k.dim([1 + cell / 2 - D / 2, -0.4, 0], [1 + cell / 2 + D / 2, -0.4, 0], 'vessel ' + f1(D) + ' m', [0, -0.6, 0]);
    k.dim([-0.4, cell / 2, 0], [-0.4, cell / 2, legs + Hv], f1(legs + Hv) + ' m to the top', [-0.8, 0, 0]);
    const floor = L * W, prod = { milk: 'Milk and egg proteins', myco: 'Mycoprotein', meat: 'Cultivated meat' }[P.prod];
    k.m = { floor, clear, vessel_D: D, vessel_H: Hv, volume_m3: P.vol * P.n, crop: prod, cutaway: P.cut, thin: 1 };
    return k;
  }
};

// ---- 10. Algae photobioreactors: thin glass tubes in upright panels, lit, with a pump and harvest skid
F.algae = {
  name: 'Algae tubes', cat: 'Protein, bioprocess', short: 'Upright panels of thin glass tubes in which microalgae (spirulina, chlorella) grow in light; pumped round and harvested continuously.',
  params: [['pl', 'Panel length', 'm', 8, 2, 20, 0.5], ['ph', 'Panel height', 'm', 3, 1, 5, 0.1], ['td', 'Tube diameter', 'm', 0.06, 0.03, 0.12, 0.005],
    ['tp', 'Tube spacing', 'm', 0.15, 0.08, 0.3, 0.01], ['panels', 'Panels', '', 6, 1, 20, 1], ['ps', 'Panel spacing', 'm', 1.0, 0.5, 2, 0.05]],
  build(P, lod) {
    const k = K(), W = P.panels * P.ps + 1, L = P.pl + 2.5, clear = P.ph + 1, zs = range(0.4, P.ph, P.tp);
    for (let p = 0; p < P.panels; p++) {
      const y = 0.5 + (p + 0.5) * P.ps;
      k.zone('grow', 1, y - 0.1, 0, 1 + P.pl, y + 0.1, P.ph); k.zone('aisle', 1, y + 0.1, 0, 1 + P.pl, y + P.ps - 0.1, 2.4);
      if (lod === 0) continue;
      for (const x of [1, 1 + P.pl]) k.box('frame', x - 0.04, y - 0.04, 0, x + 0.04, y + 0.04, P.ph + 0.2);
      for (const z of zs) k.cylX(lod >= 2 ? 'algae' : 'glass', 1, 1 + P.pl, y, z, P.td / 2);
    }
    if (lod >= 1) { k.box('steel', 0, 0.5, 0, 0.8, 0.5 + P.panels * P.ps, 1.4); k.cylZ('steel', 0.4, W - 0.4, 0, 2.2, 0.45); }
    figure(k, 1 + P.pl / 2, 0.5 + P.ps);
    k.dim([1, -0.2, 0], [1 + P.pl, -0.2, 0], 'panel ' + f1(P.pl) + ' m', [0, -0.6, 0]);
    k.dim([L, 0.5 + P.ps / 2, 0], [L, 0.5 + P.ps / 2, P.ph], 'height ' + f1(P.ph), [0.6, 0, 0]);
    const vol = P.panels * zs.length * P.pl * Math.PI * (P.td / 2) ** 2;
    k.m = { floor: L * W, clear, culture_m3: vol, tubes_km: P.panels * zs.length * P.pl / 1000, crop: 'Microalgae', thin: 1 };
    return k;
  }
};

// ---- 11. Dwarf orchard beds: soil beds deep enough for dwarfing rootstocks, trees in rows, for terraces and biomes
F.orchard = {
  name: 'Dwarf orchard bed', cat: 'Terrace or biome', short: 'Deep soil beds with fruit trees on dwarfing rootstocks in close rows, on a terrace or in a glazed biome; trellised like a hedge of fruit.',
  params: [['L', 'Bed length', 'm', 16, 4, 40, 1], ['rows', 'Tree rows', '', 3, 1, 8, 1], ['rs', 'Row spacing', 'm', 3.0, 1.5, 5, 0.1],
    ['ts', 'Tree spacing in a row', 'm', 1.0, 0.6, 4, 0.1], ['th', 'Tree height', 'm', 3.0, 1.8, 5, 0.1], ['soil', 'Soil depth', 'm', 1.0, 0.6, 1.6, 0.1],
    ['fruit', 'Fruit', 'sel', 'apple', ['apple', 'pear', 'citrus', 'fig']]],
  build(P, lod) {
    const k = K(), W = P.rows * P.rs, xs = along(P.L, P.ts, P.ts / 2), clear = P.soil + P.th + 1, fm = P.fruit === 'citrus' ? 'fruitO' : P.fruit === 'pear' ? 'grain' : P.fruit === 'fig' ? 'leaf1' : 'fruitR';
    k.zone('grow', 0, 0, 0, P.L, W, P.soil + P.th);
    if (lod >= 1) {
      k.box('planter', -0.25, -0.25, 0, P.L + 0.25, W + 0.25, P.soil); k.box('soil', 0, 0, P.soil - 0.05, P.L, W, P.soil + 0.02);
      for (let r = 0; r < P.rows; r++) {
        const y = (r + 0.5) * P.rs;
        for (const x of along(P.L, 4, 0.3)) k.box('frame', x - 0.03, y - 0.03, P.soil, x + 0.03, y + 0.03, P.soil + P.th);
        for (const z of [0.8, 1.6, 2.4].filter(z => z < P.th)) k.cylX('frame', 0, P.L, y, P.soil + z, 0.006);
        if (lod < 2) continue;
        for (const x of xs) {
          k.pr('trunk', 'trunk', x, y, P.soil, 1, 1, P.th, 0, 0, 0);
          k.pr('canopy', 'leaf2', x, y, P.soil + P.th * 0.55, Math.min(P.ts, 1.4), 0.7, P.th * 0.9, 0, 0, rnd());
          for (let q = 0; q < 10; q++) k.p('apple', fm, x + (rnd() - 0.5) * Math.min(P.ts, 1.2), y + (rnd() - 0.5) * 0.8, P.soil + 0.6 + rnd() * (P.th - 0.8), 1, 0);
        }
      }
    }
    figure(k, -0.6, P.rs / 2);
    k.dim([0, -0.6, 0], [P.L, -0.6, 0], 'bed ' + f1(P.L) + ' m', [0, -0.6, 0]);
    k.dim([P.L + 0.6, 0.5 * P.rs, 0], [P.L + 0.6, 1.5 * P.rs, 0], 'rows ' + f1(P.rs) + ' apart', [0.7, 0, 0]);
    k.dim([P.L + 0.6, -0.4, 0], [P.L + 0.6, -0.4, P.soil], 'soil ' + f1(P.soil), [0.7, -0.4, 0]);
    k.dim([P.L + 0.6, -0.4, P.soil], [P.L + 0.6, -0.4, P.soil + P.th], 'tree ' + f1(P.th), [0.7, -0.4, 0]);
    k.m = { floor: P.L * W, grow: P.L * W, ratio: 1, plants: xs.length * P.rows, clear, load_kPa: P.soil * 18, crop: P.fruit, thin: k.thin };
    return k;
  }
};

// ---- 12. Aeroponic root boxes: potatoes and other roots grown with the roots in a misted dark chamber, tubers picked from the side
F.rootbox = {
  name: 'Aeroponic root boxes', cat: 'Indoor, vertical farm', short: 'Plants sit in the lid of a dark box; their roots hang in a fine mist and the tubers (seed potatoes, roots) are picked from the side.',
  params: [['bl', 'Box length', 'm', 4, 1.2, 8, 0.2], ['bw', 'Box width', 'm', 1.2, 0.8, 1.6, 0.05], ['bd', 'Root chamber depth', 'm', 0.9, 0.5, 1.4, 0.05],
    ['n', 'Boxes', '', 6, 1, 16, 1], ['aisle', 'Aisle', 'm', 1.0, 0.7, 1.5, 0.05], ['ps', 'Plant spacing', 'm', 0.3, 0.15, 0.5, 0.01], ['lift', 'Box raised on legs', 'm', 0.3, 0, 0.8, 0.05]],
  build(P, lod) {
    const k = K(), W = P.n * (P.bw + P.aisle) + P.aisle, top = P.lift + P.bd, clear = top + 2.4;
    for (let b = 0; b < P.n; b++) {
      const y0 = P.aisle + b * (P.bw + P.aisle);
      k.zone('grow', 0, y0, 0, P.bl, y0 + P.bw, top + 0.8); k.zone('aisle', 0, y0 - P.aisle, 0, P.bl, y0, 2.4);
      if (lod === 0) continue;
      k.box('tray2', 0, y0, P.lift, P.bl, y0 + P.bw, P.lift + P.bd); k.box('tray', 0, y0 - 0.02, top, P.bl, y0 + P.bw + 0.02, top + 0.04);
      for (const x of along(P.bl, 1.2, 0.05)) for (const y of [y0 + 0.05, y0 + P.bw - 0.05]) k.box('frame', x - 0.03, y - 0.03, 0, x + 0.03, y + 0.03, P.lift);
      k.cylX('pipe', 0, P.bl, y0 + P.bw / 2, P.lift + 0.15, 0.02);
      for (const x of along(P.bl, 2.4, 0.4)) k.box('led', x - 0.6, y0 + 0.1, top + 1.6, x + 0.6, y0 + P.bw - 0.1, top + 1.65);
      if (lod < 2) continue;
      for (const x of along(P.bl, P.ps, P.ps / 2)) for (const y of along(P.bw, P.ps, P.ps / 2)) {
        k.p('kale', 'leaf2', x, y0 + y, top + 0.04, 1.4, rnd() * 6.28);
        for (let q = 0; q < 4; q++) k.p('tuber', 'grain', x + (rnd() - 0.5) * 0.2, y0 + y + (rnd() - 0.5) * 0.2, top - 0.1 - rnd() * (P.bd - 0.3), 0.7 + rnd() * 0.6, rnd() * 6);
        k.pr('roots', 'root', x, y0 + y, top - P.bd * 0.4, 1, 1, P.bd * 0.75, 0, 0, 0);
      }
    }
    figure(k, -0.6, P.aisle / 2);
    k.dim([0, -0.4, 0], [P.bl, -0.4, 0], 'box ' + f1(P.bl) + ' m', [0, -0.6, 0]);
    k.dim([P.bl + 0.4, P.aisle, P.lift], [P.bl + 0.4, P.aisle, top], 'root chamber ' + f2(P.bd), [0.7, 0, 0]);
    const plants = P.n * Math.floor(P.bl / P.ps) * Math.floor(P.bw / P.ps);
    k.m = { floor: P.bl * W, grow: P.n * P.bl * P.bw, ratio: P.n * P.bl * P.bw / (P.bl * W), plants, clear, crop: 'Seed potatoes and roots', thin: k.thin };
    return k;
  }
};

// ---- 13. Home growing wall: the 1.5 x 1.5 m growing room in every home
F.home = {
  name: 'Home growing wall', cat: 'In the home', short: 'The growing corner in every home: lit shelves of herbs, salad and microgreens in a 1.5 by 1.5 m room, refilled by hand.',
  params: [['w', 'Wall width', 'm', 1.2, 0.6, 1.5, 0.05], ['d', 'Shelf depth', 'm', 0.45, 0.3, 0.6, 0.05], ['tiers', 'Shelves', '', 4, 2, 6, 1], ['pitch', 'Shelf pitch', 'm', 0.42, 0.3, 0.6, 0.02]],
  build(P, lod) {
    const k = K(), room = 1.5, clear = 2.4, top = 0.3 + P.tiers * P.pitch, x0 = (room - P.w) / 2;
    k.zone('grow', x0, 0, 0, x0 + P.w, P.d, top); k.zone('aisle', 0, P.d, 0, room, room, clear);
    if (lod >= 1) {
      k.box('wall', 0, -0.1, 0, room, 0, clear); k.box('wall', -0.1, -0.1, 0, 0, room, clear);
      for (const x of [x0, x0 + P.w]) k.box('frame', x - 0.02, 0, 0, x + 0.02, P.d, top);
      for (let t = 0; t < P.tiers; t++) {
        const z = 0.3 + t * P.pitch; k.box('tray', x0, 0, z, x0 + P.w, P.d, z + 0.06); k.box('led', x0 + 0.05, 0.1, z + P.pitch - 0.05, x0 + P.w - 0.05, P.d - 0.1, z + P.pitch - 0.03);
        if (lod < 2) continue;
        const crop = [CROPS.herbs, CROPS.lettuce, CROPS.micro, CROPS.strawberry][t % 4];
        if (crop.key === 'carpet') { k.it.push(['carpet', crop.mat, x0 + P.w / 2, P.d / 2, z + 0.09, P.w - 0.1, P.d - 0.1, 0.06, 0, 0, 0]); continue; }
        for (const x of along(P.w, crop.sp, 0.1)) for (const y of along(P.d, crop.sp, 0.08)) { k.p(crop.key, crop.mat, x0 + x, y, z + 0.06, 0.9, rnd() * 6); if (crop.fruit) k.p('berries', crop.fruit, x0 + x, y, z + 0.06, 0.9, rnd() * 6); }
      }
    }
    figure(k, room * 0.6, room * 0.7);
    k.dim([0, room + 0.2, 0], [room, room + 0.2, 0], 'room 1.5 m', [0, 0.5, 0]);
    k.dim([x0, -0.3, 0], [x0 + P.w, -0.3, 0], 'wall ' + f2(P.w), [0, -0.5, 0]);
    k.m = { floor: room * room, grow: P.w * P.d * P.tiers, ratio: P.w * P.d * P.tiers / (room * room), clear, tiers: P.tiers, crop: 'Herbs, salad, microgreens', thin: 1 };
    return k;
  }
};

root.FAM = { F, CROPS, ORDER: ['racks', 'columns', 'rootbox', 'carousel', 'aframe', 'highwire', 'aqua', 'mushroom', 'insects', 'fermenter', 'algae', 'orchard', 'home'] };
})(typeof window !== 'undefined' ? window : globalThis);
