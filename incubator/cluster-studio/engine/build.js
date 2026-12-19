/* Cluster Studio · the buildings, floor by floor.
   CS.massing decides where the masses stand, how high they are and which towers are bridged. This file gives them their form:
   every building is a stack of floors; each floor is one outline, found on a small grid as the zero line of a field that is
   positive inside and about metres from the edge. A floor is drawn as a thick white slab, six tenths of the floor height, over a band of glass set well back under it;
   what a floor leaves uncovered of the one below is a roof, planted. Shapes that come near each other melt together, because
   their fields are joined with a soft maximum. Nothing here changes the massing's counts: positions, heights and bridges are its.

     CSBuild.build(CS, base, parked, massing, { cell, every, levels, land })  ->  { layers, stats }
       levels: the site step's layers (deck2, deck3: where the structure has its 11.8 and 16.4 m levels); land: false draws no fields or parks
       layers: officeSlab / officeGlass / officeRoof, housingSlab / …, commercialSlab / … : flat [x, y, z, …] triangles
       cell:   multiplies the grid cells (1 on a desktop, larger on a phone);  every: draw one band for this many floors
   Offices (by settlement, in turn): D round towers with a waist · E soft squares that turn · B tapering · A straight with a set-back.
   Housing (by parcel, in turn): A point blocks with two wings · B slabs with waving balconies · F a broad slab with a valley cut up its faces.
   Commerce (by parcel): C pebbles with courts · I mounds with lobed floors.                                                              */
(function (root) {
  'use strict';
  var FO = 4.32, FH = 3.6, FC = 4.6, TER = 5, PI = Math.PI;   // (15 Dec 2026, late) the storey heights of CS.DEFAULTS.mass (floorOffice, floorHousing, floorShop); they were 3.9 and 4.5 here
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function sup(u, v, a, b, e) { var r = Math.hypot(u, v); if (r < 1e-6) return Math.min(a, b); var c = Math.abs(u / r), s = Math.abs(v / r); return 1 / Math.pow(Math.pow(c / a, e) + Math.pow(s / b, e), 1 / e) - r; }
  function rrect(u, v, hw, hd, r) { r = Math.min(r, hw, hd); var qx = Math.abs(u) - hw + r, qy = Math.abs(v) - hd + r; return -(Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r); }
  function smax(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; }
  function bez(a, b, bulge, n) { var mx = (a[0] + b[0]) / 2 - bulge * (b[1] - a[1]), my = (a[1] + b[1]) / 2 + bulge * (b[0] - a[0]), P = []; for (var i = 0; i <= n; i++) { var t = i / n; P.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * mx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * my + t * t * b[1]]); } return P; }
  function dline(x, y, P) { var best = 1e9; for (var i = 0; i + 1 < P.length; i++) { var ax = P[i][0], ay = P[i][1], dx = P[i + 1][0] - ax, dy = P[i + 1][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - ax - t * dx, y - ay - t * dy); if (d < best) best = d; } return best; }

  // the zero line of F - lv, pushed up from zb to zt
  function walls(A, F, w, h, x0, y0, g, lv, zb, zt) { var ox = [0, 1, 1, 0], oy = [0, 0, 1, 1], vv = [0, 0, 0, 0], cut = [0, 0, 0, 0, 0, 0, 0, 0];
    for (var j = 0; j < h - 1; j++) for (var i = 0; i < w - 1; i++) { var k0 = j * w + i; vv[0] = F[k0] - lv; vv[1] = F[k0 + 1] - lv; vv[2] = F[k0 + w + 1] - lv; vv[3] = F[k0 + w] - lv;
      var s = (vv[0] >= 0) + (vv[1] >= 0) + (vv[2] >= 0) + (vv[3] >= 0); if (s === 0 || s === 4) continue; var nc = 0;
      for (var k = 0; k < 4; k++) { var a = vv[k], b = vv[(k + 1) % 4]; if ((a >= 0) !== (b >= 0)) { var t = a / (a - b), ax = x0 + (i + ox[k]) * g, ay = y0 + (j + oy[k]) * g, bx = x0 + (i + ox[(k + 1) % 4]) * g, by = y0 + (j + oy[(k + 1) % 4]) * g; cut[2 * nc] = ax + t * (bx - ax); cut[2 * nc + 1] = ay + t * (by - ay); nc++; } }
      for (k = 0; k + 1 < nc; k += 2) A.push(cut[2 * k], cut[2 * k + 1], zb, cut[2 * k + 2], cut[2 * k + 3], zb, cut[2 * k + 2], cut[2 * k + 3], zt, cut[2 * k], cut[2 * k + 1], zb, cut[2 * k + 2], cut[2 * k + 3], zt, cut[2 * k], cut[2 * k + 1], zt); } }

  /* One building, or one group of buildings that melt together. fill(k, F, G) writes floor k's slab outline into F and its glass
     outline into G, and may return { garden: true } for a floor that stands back as a sky garden. */
  function stack(CS, out, use, gr, n, zOf, fill, o) { var N = gr.w * gr.h, buf = [0, 1, 2].map(function () { return { F: new Float32Array(N), G: new Float32Array(N), info: null, any: false }; }), T = new Float32Array(N), i;
    var slab = out[use + 'Slab'] || (out[use + 'Slab'] = []), glass = out[use + 'Glass'] || (out[use + 'Glass'] = []), roof = out[use + 'Roof'] || (out[use + 'Roof'] = []), every = o.every || 1, area = 0; stack.floor = 0;
    function make(k, b) { b.info = fill(k, b.F, b.G) || {}; b.any = false; for (var q = 0; q < N; q++) if (b.F[q] >= 0) { b.any = true; break; } return b; }
    var prev = null, cur = make(0, buf[0]), nxt, spare = [buf[1], buf[2]];
    for (var k = 0; k < n; k++) { nxt = k + 1 < n ? make(k + 1, spare.pop()) : null; var z0 = zOf(k), z1 = zOf(k + 1), st = Math.min(o.slab, (z1 - z0) * 0.64);
      if (cur.any) { var fc = 0; for (i = 0; i < N; i++) if (cur.F[i] >= 0) fc++; stack.floor += fc * gr.g * gr.g;   // (16 Dec 2026) the floor as drawn, for the accounts (CS.account)
        if (k % every === 0) { var kt = Math.min(n, k + every), zt = zOf(kt), sb = st * (kt - k); walls(cur.info.garden ? roof : glass, cur.G, gr.w, gr.h, gr.x0, gr.y0, gr.g, 0, z0, zt - sb); walls(slab, cur.F, gr.w, gr.h, gr.x0, gr.y0, gr.g, 0, zt - sb, zt); }
        for (i = 0; i < N; i++) T[i] = nxt && nxt.any ? Math.min(cur.F[i], -nxt.G[i] - 0.1) : cur.F[i];     // the top of the slab, where the glass of the next floor does not stand on it
        area += CS._raise(out, T, gr.w, gr.h, gr.x0, gr.y0, z1, z1, use + 'Slab', null, gr.g);
        if (!o.balcony || !nxt || !nxt.any || cur.info.garden) { for (i = 0; i < N; i++) T[i] = nxt && nxt.any ? Math.min(cur.F[i] - o.green, -nxt.F[i] - o.green * 0.5, o.balcony ? -cur.G[i] - 0.6 : 1e3) : cur.F[i] - o.green;   // and planted, set in from its edge
          CS._raise(out, T, gr.w, gr.h, gr.x0, gr.y0, z1 + 0.05, z1 + 0.05, use + 'Roof', null, gr.g); }
        if (k > 0 && o.under) { for (i = 0; i < N; i++) T[i] = prev && prev.any ? Math.min(cur.F[i], -prev.F[i] - 0.3) : cur.F[i]; CS._raise(out, T, gr.w, gr.h, gr.x0, gr.y0, z0, z0, use + 'Slab', null, gr.g); } }   // its underside where it reaches past the floor below (a bridge)
      if (prev) spare.push(prev); prev = cur; cur = nxt; }
    if (REC && CUR) REC.push({ use: CUR.use, cluster: CUR.cluster, parcel: CUR.parcel, kind: CUR.kind, floor: stack.floor });
    return area; }
  function grid(x0, y0, x1, y1, g) { return { x0: x0, y0: y0, g: g, w: Math.ceil((x1 - x0) / g) + 2, h: Math.ceil((y1 - y0) / g) + 2 }; }

  // ---- the office towers ----------------------------------------------------------------------------------------------------------
  var TOWER = {
    D: function (t, k, u, v) { var n = t.n, q = k / (n - 1), sc = (1 + 0.5 * Math.exp(-k / 2.4)) * (1 - 0.13 * Math.pow(Math.sin(PI * Math.min(1, q * 1.08)), 2)); if (k === n - 1) sc *= 0.9; if (k % 9 === 8 && k < n - 2) sc *= 0.86;
      var th = Math.atan2(v, u), r = Math.hypot(u, v), a = t.r * 0.95 * sc, b = t.r * 0.84 * sc, c = Math.cos(th), s = Math.sin(th); return a * b / Math.hypot(b * c, a * s) * (1 + 0.055 * Math.cos(3 * th - k * 0.17 - t.rot)) - r; },      // a round tower with a waist; three soft lobes turn floor by floor
    E: function (t, k, u, v) { var n = t.n, q = k / (n - 1), e = q * q * (3 - 2 * q), sc = (1 + 0.45 * Math.exp(-k / 2.2)) * (1 - 0.16 * Math.pow(Math.sin(PI * Math.min(1, q * 1.1)), 2)) * (1 + 0.05 * q); if (k === n - 1) sc *= 0.92; if (k % 9 === 8 && k < n - 2) sc *= 0.86;
      var ro = t.rot + t.twist * e, c = Math.cos(ro), s = Math.sin(ro), x = u * c + v * s, y = -u * s + v * c, th = Math.atan2(y, x), ph = k * 0.55, r = Math.hypot(x, y); return (sup(x, y, t.r * 0.9 * sc, t.r * 0.76 * sc, 3.6) + r) * (1 + 0.045 * Math.cos(2 * th + ph) + 0.027 * Math.cos(5 * th - 1.7 * ph)) - r; },   // a soft square turning about 100 degrees; every plate's edge waves
    B: function (t, k, u, v) { var n = t.n, q = k / (n - 1), sc = (1 + 0.9 * Math.exp(-k / 3)) * (1 + 0.06 * Math.sin(PI * q)) * (1 - 0.42 * Math.pow(q, 1.7)) * (k < n - 3 ? 1 : [0.9, 0.74, 0.5][k - (n - 3)]);
      var ro = t.rot + 0.73 * q, c = Math.cos(ro), s = Math.sin(ro); return sup(u * c + v * s, -u * s + v * c, t.r * 1.05 * sc, t.r * 0.8 * sc, 2.5); },                                                        // flares at the foot, tapers and turns to a rounded tip
    F: function (t, k, u, v) { var q = k / Math.max(1, t.n - 1), sc = (1 + 0.12 * Math.exp(-k / 1.5)) * (q < 0.7 ? 1 : 1 - 0.3 * (q - 0.7) / 0.3), c = Math.cos(t.rot), s = Math.sin(t.rot), x = Math.abs(u * c + v * s), y = Math.abs(-u * s + v * c), h = t.r * 0.82 * sc, ch = h * 0.3;
      return Math.min(h - x, h - y, (2 * h - ch - x - y) / Math.SQRT2); },                                                                                       // (16 Dec 2026) a chamfered square, the top three tenths drawn in
    A: function (t, k, u, v) { var sc = k < t.n * 0.7 ? 1 : 0.8, c = Math.cos(t.rot), s = Math.sin(t.rot); return rrect(u * c + v * s, -u * s + v * c, t.r * 0.95 * sc, t.r * 0.8 * sc, 4.5 * sc); } };                     // straight, rounded corners, one set-back
  // (15 Dec 2026) the kind the annealing gave (M.kinds, CS.KINDS), drawn with its own form or, until that is made, with the form it stands in for (`as`);
  //   with no annealing, the kinds in turn as before
  function form(CS, M, use, id, turn) { var kd = M.kinds && M.kinds[use][id]; if (!kd) return turn; var as = CS.KINDS[use][kd].as || kd; M.drawnAs = M.drawnAs || {}; if (as !== kd) M.drawnAs[use + kd] = as; return as; }
  // (15 Dec 2026) the structure's and the streets' edges as signed distances read between the cells of the grid (positive outside, metres), so a floor that
  //   stops at one of them has a smooth edge; read at the nearest cell, as before, the edge took the 2 m steps of the grid.
  var NEAR = 14;   // the lowest terraces meet the structure where the way from the building to the structure's edge is shorter than this: a point is covered when its
                   //   distance to the building plus its distance to the structure is under it. A bridge of ground between the two, widest where they are
                   //   nearest; before, a band 11 m wide ran along the structure wherever the parcel touched it, a ribbon by itself
  // a piece of a terrace floor smaller than CRUMB m² is no building: what is left of a terrace cut by a street, the structure or the site's line is taken away
  var CRUMB = 90;
  function crumbs(F, Gl, gr, least) { var n = gr.w * gr.h, seen = new Uint8Array(n), st = new Int32Array(n), a, q, top, k; for (a = 0; a < n; a++) { if (seen[a] || !(F[a] > 0)) continue; var comp = [a]; seen[a] = 1; top = 0; st[top++] = a;
      while (top) { q = st[--top]; var x = q % gr.w, nb = [x ? q - 1 : -1, x < gr.w - 1 ? q + 1 : -1, q - gr.w, q + gr.w]; for (k = 0; k < 4; k++) { var c = nb[k]; if (c >= 0 && c < n && !seen[c] && F[c] > 0) { seen[c] = 1; st[top++] = c; comp.push(c); } } }
      if (comp.length * gr.g * gr.g < least) for (k = 0; k < comp.length; k++) { F[comp[k]] = Math.min(F[comp[k]], -0.5); Gl[comp[k]] = F[comp[k]] - 0.8; } } }
  function signed(CS, B, mask) { var n = B.W * B.H, inv = new Uint8Array(n), q; for (q = 0; q < n; q++) inv[q] = mask[q] ? 0 : 1; var dOut = CS._edt(mask, B.W, B.H), dIn = CS._edt(inv, B.W, B.H), f = new Float32Array(n);
    for (q = 0; q < n; q++) f[q] = mask[q] ? -(dIn[q] - B.G / 2) : dOut[q] - B.G / 2;
    for (var pass = 0; pass < 2; pass++) { var t = new Float32Array(n), W = B.W, H = B.H, x, y; for (y = 0; y < H; y++) for (x = 0; x < W; x++) { q = y * W + x; t[q] = x && y && x < W - 1 && y < H - 1 ? (f[q] * 4 + (f[q - 1] + f[q + 1] + f[q - W] + f[q + W]) * 2 + f[q - W - 1] + f[q - W + 1] + f[q + W - 1] + f[q + W + 1]) / 16 : f[q]; } f = t; }
    return f; }
  // (17 Dec 2026) where the structure has its second and third levels (11.8 and 16.4 m): the tops of the site step's layers deck2 and deck3, read onto the
  //   parcels' grid; the office terraces at those heights reach out to the structure only there (elsewhere there is no walkway at that height to meet)
  function levels(CS, B, L) { if (!L || !L.deck2 || !L.deck3) return null; if (B._lv && B._lv.src === L.deck2) return B._lv; var out = { src: L.deck2, m: {} };
    [['2', L.deck2], ['3', L.deck3], ['1', L.deck1 || []]].forEach(function (e) { var a = e[1], m = new Uint8Array(B.W * B.H), t, i, j;
      for (t = 0; t + 8 < a.length; t += 9) { if (e[0] === '1' && Math.abs((a[t + 2] + a[t + 5] + a[t + 8]) / 3 - 7.2) > 2.3) continue; var ax = a[t], ay = a[t + 1], bx = a[t + 3], by = a[t + 4], cx = a[t + 6], cy = a[t + 7], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue;
        var i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - B.ox) / B.G)), i1 = Math.min(B.W - 1, Math.floor((Math.max(ax, bx, cx) - B.ox) / B.G)), j0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - B.oy) / B.G)), j1 = Math.min(B.H - 1, Math.floor((Math.max(ay, by, cy) - B.oy) / B.G));
        for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) { var x = B.ox + (i + 0.5) * B.G, y = B.oy + (j + 0.5) * B.G, l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (l1 >= -0.05 && l2 >= -0.05 && l1 + l2 <= 1.05) m[j * B.W + i] = 1; } }
      out[e[0]] = CS._edt(m, B.W, B.H); out.m[e[0]] = m; });   // metres to the level's slab
    return (B._lv = out); }
  function edges(CS, B) { return B._edges || (B._edges = { deck: signed(CS, B, B.deck), road: signed(CS, B, B.road) }); }
  function bil(B, f, x, y) { var u = (x - B.ox) / B.G - 0.5, v = (y - B.oy) / B.G - 0.5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= B.W - 1 || j >= B.H - 1) return -9; var a = u - i, b = v - j, k = j * B.W + i;
    return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + B.W] * (1 - a) + f[k + B.W + 1] * a) * b; }
  // the ground a settlement's offices may spread their two lowest terraces over: their own parcels, and from them the land that is no parcel (the footway, the
  //   strip to the structure) as far as 16 m, never across a street, the water, another parcel or the site's line. Before, the terraces came up to the
  //   structure over anything but a street: out of the site, over water, and as a sliver on the far side of a street.
  function reach(CS, B, ps) { var W = B.W, H = B.H, n = W * H, m = new Uint8Array(n), dist = new Int16Array(n).fill(-1), Q = [], h = 0, own = {}, q, k; ps.forEach(function (p) { own[p] = 1; B.parcels[p].cells.forEach(function (c) { m[c] = 1; dist[c] = 0; Q.push(c); }); });
    while (h < Q.length) { q = Q[h++]; if (dist[q] >= 8) continue; var x = q % W, y = (q / W) | 0, nb = [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, y > 0 ? q - W : -1, y < H - 1 ? q + W : -1];
      for (k = 0; k < 4; k++) { var c = nb[k]; if (c < 0 || dist[c] >= 0 || !B.site[c] || B.water[c] || B.road[c] || (B.label[c] >= 0 && !own[B.label[c]])) continue; dist[c] = dist[q] + 1; m[c] = 1; Q.push(c); } }
    return signed(CS, B, m); }
  function offices(CS, B, K, M, out, st, o) { var G = B.G, by = {}, order = [], kinds = ['D', 'E', 'B', 'A'], LV = o.levels;
    M.office.forEach(function (t) { if (!by[t.cluster]) { by[t.cluster] = []; order.push(t.cluster); } by[t.cluster].push(t); });
    function zOf(k) { return k < 2 ? k * 3.6 : k < 4 ? 7.2 + (k - 2) * 4.6 : 16.4 + (k - 4) * FO; }   // (17 Dec 2026) the terraces' roofs at the structure's three levels: 7.2, 11.8 and 16.4 m
    order.forEach(function (c, ci) { var tw = by[c].map(function (t, i) { var top = t.h;   /* (15 Dec 2026, late) t.h is the top above the ground (the deck's top was added again: offices drawn 17 m taller than planned) */ return { x: t.x, y: t.y, r: t.r, n: Math.max(8, 2 + Math.round((top - 7.2) / FO)), rot: M.anneal ? t.rot : hash(ci * 17 + i) * 6.283, twist: (hash(ci * 5 + i) > 0.5 ? 1 : -1) * 1.75, parcel: t.parcel }; }), kind = form(CS, M, 'office', c, kinds[ci % kinds.length]);
      var ps = []; tw.forEach(function (t) { if (ps.indexOf(t.parcel) < 0) ps.push(t.parcel); }); var S = ps.map(function (p) { return CS._sd(B, B.parcels[p]); });
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; S.forEach(function (s) { x0 = Math.min(x0, s.x0); y0 = Math.min(y0, s.y0); x1 = Math.max(x1, s.x0 + s.w * G); y1 = Math.max(y1, s.y0 + s.h * G); });
      tw.forEach(function (t) { x0 = Math.min(x0, t.x - t.r * 2.2); y0 = Math.min(y0, t.y - t.r * 2.2); x1 = Math.max(x1, t.x + t.r * 2.2); y1 = Math.max(y1, t.y + t.r * 2.2); });
      var gr = grid(x0, y0, x1, y1, 1.6 * o.cell), N = gr.w * gr.h, land = new Float32Array(N), dk = new Float32Array(N), dd = new Float32Array(N), d2 = new Float32Array(N), d3 = new Float32Array(N), rd = new Float32Array(N), ok = new Float32Array(N), E = edges(CS, B), RC = reach(CS, B, ps), i, j;
      for (j = 0; j < gr.h; j++) for (i = 0; i < gr.w; i++) { var x = gr.x0 + i * gr.g, y = gr.y0 + j * gr.g, m = -50; for (var q = 0; q < S.length; q++) m = Math.max(m, CS._samp(S[q], x, y)); land[j * gr.w + i] = m - 3;
        var ix = Math.floor((x - B.ox) / G), iy = Math.floor((y - B.oy) / G), gi = ix < 0 || iy < 0 || ix >= B.W || iy >= B.H ? -1 : iy * B.W + ix; var sd = bil(B, E.deck, x, y), sr = bil(B, E.road, x, y); dk[j * gr.w + i] = gi < 0 ? -1 : sd - 1; dd[j * gr.w + i] = gi < 0 ? 99 : Math.max(0, sd); d2[j * gr.w + i] = gi < 0 || !LV ? 99 : LV['2'][gi]; d3[j * gr.w + i] = gi < 0 || !LV ? 99 : LV['3'][gi];   /* (18 Dec 2026) metres already: they were doubled */ rd[j * gr.w + i] = gi < 0 ? 99 : sr - 1.5; ok[j * gr.w + i] = gi < 0 ? -9 : -bil(B, RC, x, y); }   // rd: off the streets, 1.5 m back from their edge
      // a wing of terraces from the tallest tower's parcel-mates out to the far corner of each parcel; bridges where the massing joined two towers
      var tall = tw.reduce(function (a, b) { return b.n > a.n ? b : a; }), tails = [], links = [];
      ps.forEach(function (p, pi) { var u = B.parcels[p]; if (u.a < 800) return; var far = null, fd = -1; for (var q = 0; q < u.cells.length; q += 7) { var cx = B.ox + (u.cells[q] % B.W + 0.5) * G, cy = B.oy + (((u.cells[q] / B.W) | 0) + 0.5) * G, d = Math.hypot(cx - tall.x, cy - tall.y); if (d > fd) { fd = d; far = [cx, cy]; } }
        var near = tw.reduce(function (a, b) { return Math.hypot(far[0] - b.x, far[1] - b.y) < Math.hypot(far[0] - a.x, far[1] - a.y) ? b : a; }); if (kind !== 'A') tails.push(bez([near.x, near.y], far, hash(ci * 3 + pi) > 0.5 ? 0.3 : -0.3, 12)); });
      M.bridges.forEach(function (b, bi) { if (b.use !== 'office') return; var A = null, Bt = null; tw.forEach(function (t) { if (Math.hypot(t.x - b.a[0], t.y - b.a[1]) < t.r + 3) A = t; if (Math.hypot(t.x - b.b[0], t.y - b.b[1]) < t.r + 3) Bt = t; });
        if (A && Bt && A !== Bt) links.push({ n: Math.max(1, Math.min(4, Math.round((b.span == null ? 60 : b.span) / 15))), k: 2 + Math.round((b.z - 7.2) / FO), P: bez([A.x, A.y], [Bt.x, Bt.y], hash(bi) > 0.5 ? 0.16 : -0.16, 12), a: A, b: Bt }); });
      var nmax = tw.reduce(function (a, t) { return Math.max(a, t.n); }, 0), W4 = [2.0, 4.4, 4.4, 2.4], f = TOWER[kind], ap = M.params.meet ? M.params.apron : 0;
      CUR = { use: 'office', cluster: c, kind: kind }; st.officeA += stack(CS, out, 'office', gr, nmax, zOf, function (k, F, Gl) { var soft = k < TER ? 7 : 4.5;
        var i0 = 0, i1 = gr.w, j0 = 0, j1 = gr.h; F.fill(-1e3); Gl.fill(-1e3);
        if (k >= TER) { var bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; tw.forEach(function (t) { if (k < t.n) { bx0 = Math.min(bx0, t.x - t.r * 1.6); by0 = Math.min(by0, t.y - t.r * 1.6); bx1 = Math.max(bx1, t.x + t.r * 1.6); by1 = Math.max(by1, t.y + t.r * 1.6); } });
          i0 = Math.max(0, Math.floor((bx0 - gr.x0) / gr.g) - 2); i1 = Math.min(gr.w, Math.ceil((bx1 - gr.x0) / gr.g) + 3); j0 = Math.max(0, Math.floor((by0 - gr.y0) / gr.g) - 2); j1 = Math.min(gr.h, Math.ceil((by1 - gr.y0) / gr.g) + 3); }   // towers joined by a bridge are both inside this box
        for (var j = j0; j < j1; j++) for (var i = i0; i < i1; i++) { var q = j * gr.w + i; if (k < TER && land[q] < -ap - 4) continue; var x = gr.x0 + i * gr.g, y = gr.y0 + j * gr.g, v = -1e3, t, d;
          for (var a = 0; a < tw.length; a++) { t = tw[a]; if (k >= t.n) continue; d = Math.hypot(x - t.x, y - t.y); if (d > t.r * 2.4 + (k < TER ? 30 : 0)) continue; v = smax(v, f(t, k, x - t.x, y - t.y), soft); if (k < TER) v = smax(v, kind === 'F' ? t.r + 46 - 10.5 * k - d : t.r + 24 - 6.5 * k - d, soft); }   // terraces ringing every foot (F: a landscape, wider and gentler)
          if (k < TER && kind !== 'F') for (a = 0; a < tails.length; a++) v = smax(v, Math.max(2, 16 - 3.4 * k) - dline(x, y, tails[a]), soft);
          if (k < 2 && kind === 'F') for (a = 0; a < tails.length; a++) v = Math.min(v, dline(x, y, tails[a]) - 4);                                              // (16 Dec 2026) F: a valley 8 m wide cut through the landscape's lowest two floors, out to the parcel's far corner
          v = Math.min(v, rd[q]);                                                                                                                              // no floor of a building over a street; only the bridges cross
          for (a = 0; a < links.length; a++) { var l = links[a], wi = k - l.k + 1, w = l.n === 4 || (l.n === 3 && wi <= 2) || (l.n === 2 && (wi === 1 || wi === 2)) || (l.n === 1 && wi === 1) ? W4[wi] : 0; if (w && k < l.a.n - 3 && k < l.b.n - 3) v = smax(v, w - dline(x, y, l.P), soft); }                                            // a bridge one to four floors deep by its span (a floor for every 15 m), grown out of the floors
          if (k < TER) { v = Math.min(v, land[q]); if (ap && (k < 2 || (k < 4 && LV))) v = Math.max(v, Math.min(ap + land[q] + 3, (k < 2 ? NEAR + v - dd[q] : NEAR - 3 * (k - 1) + v - Math.max(dd[q], (k === 2 ? d2 : d3)[q] - 1)))); v = Math.min(v, dk[q], rd[q], ok[q]); }                                                   // inside its parcels; the lowest two reach to the structure; (17 Dec 2026) the third and fourth to its second and third levels, where it has them
          F[q] = v; Gl[q] = v - 0.8; }
        if (k < TER) crumbs(F, Gl, gr, CRUMB);
        return { garden: kind !== 'B' && kind !== 'A' && kind !== 'F' && k % 9 === 8 && k >= TER }; }, { slab: 2.3, green: 2.0, every: o.every, under: true });
      st.officeKinds[kind] = (st.officeKinds[kind] || 0) + 1; }); }

  // ---- housing --------------------------------------------------------------------------------------------------------------------
  function axisOf(B, u) { var W = B.W, m = u.cells.length, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0, k, cx, cy; for (k = 0; k < m; k++) { sx += u.cells[k] % W; sy += (u.cells[k] / W) | 0; } sx /= m; sy /= m;
    for (k = 0; k < m; k++) { cx = u.cells[k] % W - sx; cy = ((u.cells[k] / W) | 0) - sy; sxx += cx * cx; sxy += cx * cy; syy += cy * cy; } return { th: 0.5 * Math.atan2(2 * sxy, sxx - syy), x: B.ox + (sx + 0.5) * B.G, y: B.oy + (sy + 0.5) * B.G }; }
  // (16 Dec 2026, night) the point blocks (A) and the slabs (B) stay 1.5 m inside their parcels: a wing or a balcony reached over a street
  function housing(CS, B, K, M, out, st, o) { var by = {}, order = [], kinds = ['B', 'F', 'A'];
    M.housing.forEach(function (t) { if (!by[t.parcel]) { by[t.parcel] = []; order.push(t.parcel); } by[t.parcel].push(t); });
    function zOf(k) { return k * FH; }
    function wave(th, ph, m) { return 1.2 + 0.95 * Math.sin(m * th + ph) + 0.38 * Math.sin(2.3 * m * th - 1.7 * ph); }
    order.forEach(function (pid, pi) { var ts = by[pid], kind = form(CS, M, 'housing', pid, kinds[pi % kinds.length]), u = B.parcels[pid], S = CS._sd(B, u), hmax = ts.reduce(function (a, t) { return Math.max(a, t.h); }, 0);
      if (ts[0].low) { ts.forEach(function (t) { var n = Math.max(4, Math.round(t.h / FH)), c = Math.cos(t.rot), s2 = Math.sin(t.rot), R = t.ra + 6, gr = grid(t.x - R, t.y - R, t.x + R, t.y + R, 1.2 * o.cell);   // (16 Dec 2026) a low slab along a narrow parcel: a rounded box, its top floor set back
          CUR = { use: 'housing', cluster: K.own[pid], parcel: pid, kind: 'R' }; st.housingA += stack(CS, out, 'housing', gr, n, zOf, function (k, F, Gl) { var q = k >= n - 1 ? 1.2 : 0; for (var j = 0; j < gr.h; j++) for (var i = 0; i < gr.w; i++) { var X = gr.x0 + i * gr.g, Y = gr.y0 + j * gr.g, x = X - t.x, y = Y - t.y, lx = x * c + y * s2, ly = -x * s2 + y * c,
              v = Math.min(rrect(lx, ly, t.ra - q, t.rb - q, 2.5), CS._samp(S, X, Y) - 2); F[j * gr.w + i] = v; Gl[j * gr.w + i] = v - 0.8; } }, { slab: 1.9, green: 1.2, balcony: false, every: o.every }); });
        st.housingKinds.R = (st.housingKinds.R || 0) + 1; return; }
      if (kind === 'F') { var ax = axisOf(B, u), c = Math.cos(ax.th), s = Math.sin(ax.th), w = 0, d = 0, ok = false;
        [[84, 32], [66, 28], [52, 24], [42, 21]].some(function (wd) { w = wd[0]; d = wd[1]; ok = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0]].every(function (e) { return CS._samp(S, ax.x + c * e[0] * w / 2 - s * e[1] * d / 2, ax.y + s * e[0] * w / 2 + c * e[1] * d / 2) > 1.5; }); return ok; });
        if (!ok) kind = 'B'; else { var n = Math.max(8, Math.min(16, Math.round(hmax / FH))), hw = w / 2, hd = d / 2, R = Math.hypot(hw, hd) + 6, gr = grid(ax.x - R, ax.y - R, ax.x + R, ax.y + R, 1.25 * o.cell), ph = hash(pid) * 6.283, cuts = [[1, -0.42, 0.062], [-1, 0.4, -0.058]];
          CUR = { use: 'housing', cluster: K.own[pid], parcel: pid, kind: 'F' }; st.housingA += stack(CS, out, 'housing', gr, n, zOf, function (k, F, Gl) { for (var j = 0; j < gr.h; j++) for (var i = 0; i < gr.w; i++) { var x = gr.x0 + i * gr.g - ax.x, y = gr.y0 + j * gr.g - ax.y, lx = x * c + y * s, ly = -x * s + y * c, b = rrect(lx, ly, hw, hd, hd * 0.72), th = Math.atan2(ly / hd, lx / hw), nt = 1e3;
              for (var q = 0; q < 2; q++) { var uu = cuts[q][1] + cuts[q][2] * k; if (Math.abs(uu) < 0.5) nt = Math.min(nt, -sup(lx - uu * w, ly - cuts[q][0] * d * 0.42, w * 0.115, d * 0.36, 2.3)); }        // the valley: it moves sideways floor by floor, so it climbs the face on a slant
              F[j * gr.w + i] = Math.min(b + 0.6 + 0.6 * wave(th, ph + k * 0.5, 4), nt); Gl[j * gr.w + i] = Math.min(b - 1.6, nt - 2.2); } }, { slab: 1.9, green: 1.2, balcony: true, every: o.every });
          st.housingKinds.F = (st.housingKinds.F || 0) + 1; return; } }
      if (kind === 'H') { var axH = axisOf(B, u), ch = Math.cos(axH.th), sh = Math.sin(axH.th), nxH = -sh, nyH = ch, mlo = 1e9, mhi = -1e9, q0;   // (16 Dec 2026) terraces on a hillside: rows along the parcel, each floor 4 m further north
        if (nyH < 0) { nxH = -nxH; nyH = -nyH; }
        for (q0 = 0; q0 < u.cells.length; q0 += 3) { var cxh = B.ox + (u.cells[q0] % B.W + 0.5) * B.G, cyh = B.oy + (((u.cells[q0] / B.W) | 0) + 0.5) * B.G, mh = (cxh - axH.x) * nxH + (cyh - axH.y) * nyH; if (mh < mlo) mlo = mh; if (mh > mhi) mhi = mh; }
        var nH = Math.max(3, Math.min(9, Math.round(hmax / FH))), DH = 22, rows = [], nr = Math.max(1, Math.min(3, Math.floor((mhi - mlo - 8) / 27))), gap = nr > 1 ? (mhi - mlo - 8 - nr * DH) / (nr - 1) : 0;
        for (var rI = 0; rI < nr; rI++) rows.push({ c: mlo + 4 + DH / 2 + rI * (DH + Math.max(4, gap)), n: Math.max(3, nH - (nr - 1 - rI)) });   // the rows further north stand taller: the slope rises away from the sun
        var grH = grid(S.x0, S.y0, S.x0 + S.w * B.G, S.y0 + S.h * B.G, 1.2 * o.cell);
        CUR = { use: 'housing', cluster: K.own[pid], parcel: pid, kind: 'H' }; st.housingA += stack(CS, out, 'housing', grH, nH, zOf, function (k, F, Gl) { for (var j = 0; j < grH.h; j++) for (var i = 0; i < grH.w; i++) { var X = grH.x0 + i * grH.g, Y = grH.y0 + j * grH.g, m = (X - axH.x) * nxH + (Y - axH.y) * nyH, v = -1e3;
            var l = (X - axH.x) * ch + (Y - axH.y) * sh;
            for (var r = 0; r < rows.length; r++) { var R0 = rows[r]; if (k >= R0.n) continue; var half = (DH - 4 * k) / 2; if (half < 3) continue; var ph2 = ((l + 13 * r + 7 * k) % 29 + 29) % 29; v = Math.max(v, Math.min(half - Math.abs(m - (R0.c + 2 * k)), 12.5 - Math.abs(ph2 - 14.5))); }   // houses 25 m long with 4 m between, shifted floor by floor: a village on a slope
            v = Math.min(v, CS._samp(S, X, Y) - 4); F[j * grH.w + i] = v; Gl[j * grH.w + i] = v - 1.0; } }, { slab: 1.9, green: 1.4, balcony: false, every: o.every });
        st.housingKinds.H = (st.housingKinds.H || 0) + 1; return; }
      ts.forEach(function (t, ti) { var n = Math.max(6, Math.round(t.h / FH)), c = Math.cos(t.rot), s = Math.sin(t.rot), R = 26, gr = grid(t.x - R, t.y - R, t.x + R, t.y + R, 1.2 * o.cell), ph = hash(pid * 7 + ti) * 6.283, sc = Math.max(0.8, Math.min(1.15, t.ra / 11)), gb = hash(pid + ti * 3) * 6.283;
        if (kind === 'E') { var lean = [0.55, -0.45, 0][ti % 3] * (hash(pid) > 0.5 ? 1 : -1), LE = Math.max(13, Math.min(20, t.ra * 1.4)), RE = LE + Math.abs(lean) * n + 8, grE = grid(t.x - RE, t.y - RE, t.x + RE, t.y + RE, 1.2 * o.cell);   // (16 Dec 2026) a slab in a white frame; two of three lean
          CUR = { use: 'housing', cluster: K.own[pid], parcel: pid, kind: 'E' }; st.housingA += stack(CS, out, 'housing', grE, n, zOf, function (k, F, Gl) { for (var j = 0; j < grE.h; j++) for (var i = 0; i < grE.w; i++) { var X = grE.x0 + i * grE.g, Y = grE.y0 + j * grE.g, x = X - t.x, y = Y - t.y, lx = x * c + y * s - lean * k, ly = -x * s + y * c, b = rrect(lx, ly, LE, 6.2, 1.2);
              var v = Math.min(b + (k % 3 === 2 ? 1.8 : 1.0), CS._samp(S, X, Y) - 2); F[j * grE.w + i] = v; Gl[j * grE.w + i] = Math.min(b - 0.9, v - 1.0); } }, { slab: 2.2, green: 1.2, balcony: false, every: o.every }); return; }
        CUR = { use: 'housing', cluster: K.own[pid], parcel: pid, kind: kind }; st.housingA += stack(CS, out, 'housing', gr, n, zOf, kind === 'A' ? function (k, F, Gl) { var top = k >= n - 3 ? 2 : 0;                                                                              // a point block with two wings; the top three floors stand back
          for (var j = 0; j < gr.h; j++) for (var i = 0; i < gr.w; i++) { var x = gr.x0 + i * gr.g - t.x, y = gr.y0 + j * gr.g - t.y, lx = (x * c + y * s) / sc, ly = (-x * s + y * c) / sc, v = Math.min(Math.max(rrect(lx, ly, 11, 6.5, 2), rrect(lx + 5, ly, 4.5, 10, 2), rrect(lx - 5, ly, 4.5, 10, 2)) * sc - top, CS._samp(S, gr.x0 + i * gr.g, gr.y0 + j * gr.g) - 1.5); F[j * gr.w + i] = v; Gl[j * gr.w + i] = v - 0.7; } }   // (16 Dec 2026, night) inside its parcel: a wing reached over a street
        : function (k, F, Gl) { var top = k >= n - 2, q = top ? 0.8 : 1, gard = k % 4 === 2 && !top && k > 1;                                                                                                  // a slab whose balconies wave; the wave drifts upward; here and there a balcony swells into a garden
          for (var j = 0; j < gr.h; j++) for (var i = 0; i < gr.w; i++) { var x = gr.x0 + i * gr.g - t.x, y = gr.y0 + j * gr.g - t.y, lx = x * c + y * s, ly = -x * s + y * c, b = rrect(lx, ly, 15 * q * sc, 10 * q * sc, 6.4 * q), th = Math.atan2(ly / 10, lx / 15), dth = Math.atan2(Math.sin(th - gb - k), Math.cos(th - gb - k));
            var inP = CS._samp(S, gr.x0 + i * gr.g, gr.y0 + j * gr.g) - 1.5; F[j * gr.w + i] = Math.min(b + (top ? 0.6 : 0.2 + 0.75 * wave(th, ph + k * 0.42, 5) + (gard ? 3.2 * Math.exp(-dth * dth / 0.18) : 0)), inP); Gl[j * gr.w + i] = Math.min(b - 1.2, inP - 1.2); } return { garden: gard }; }, { slab: kind === 'A' ? 2.1 : 1.9, green: kind === 'A' ? 2.2 : 1.1, balcony: kind !== 'A', every: o.every }); });
      st.housingKinds[kind] = (st.housingKinds[kind] || 0) + 1; }); }

  // ---- commerce -------------------------------------------------------------------------------------------------------------------
  function commerce(CS, B, K, M, out, st, o) { var G = B.G, ci = 0;
    B.parcels.forEach(function (u, ui) { if (K.z[ui] !== 'commercial' || u.a < 700) return; var S = CS._sd(B, u); if (S.max < 9) return; var cen = K.cent[K.own[ui]].p, dC = Math.hypot(cen[0] - u.x, cen[1] - u.y), nmax = Math.max(4, Math.min(9, Math.round(9 - dC / 70)));
      var kind = form(CS, M, 'commercial', ui, u.a < 1800 ? 'C' : ['C', 'I'][ci++ % 2]), pb = [], want = Math.max(1, Math.min(5, Math.round(u.a / 2600))), cand = [], q;
      for (q = 0; q < u.cells.length; q += 5) { var cx = B.ox + (u.cells[q] % B.W + 0.5) * G, cy = B.oy + (((u.cells[q] / B.W) | 0) + 0.5) * G; cand.push([cx, cy, CS._samp(S, cx, cy)]); }
      if (M.shops) pb = M.shops.filter(function (t) { return t.parcel === ui; }).map(function (t) { return [t.x, t.y, 0, t]; }); else { pb.push([S.ax, S.ay, S.max]); while (pb.length < want) { var best = null, bs = 9; cand.forEach(function (p) { var m = p[2]; pb.forEach(function (b) { m = Math.min(m, Math.hypot(p[0] - b[0], p[1] - b[1]) * 0.45); }); if (m > bs) { bs = m; best = p; } }); if (!best) break; pb.push(best); } }   // pebbles where there is most room, apart from each other; since 15 Dec 2026 (night) CS.massing makes them and the annealing moves them
      if (!pb.length) return;
      pb = pb.map(function (p, i) { if (p[3]) return { x: p[3].x, y: p[3].y, a: p[3].a, b: p[3].b, rot: p[3].rot, n: p[3].n, dx: p[3].dx, dy: p[3].dy, ph: p[3].ph }; var a = Math.max(11, Math.min(46, p[2] * 1.25)), n = Math.max(3, Math.round(nmax * Math.max(0.5, Math.min(1, a / 34)))); return { x: p[0], y: p[1], a: a, b: a * (0.62 + 0.16 * hash(ui * 3 + i)), rot: hash(ui * 11 + i) * PI, n: n, dx: (hash(ui + i * 5) - 0.5) * 12, dy: (hash(ui * 2 + i * 7) - 0.5) * 12, ph: hash(ui * 13 + i) * 6.283 }; });
      var links = []; for (var i = 0; i < pb.length; i++) for (var j = i + 1; j < pb.length; j++) if (Math.hypot(pb[i].x - pb[j].x, pb[i].y - pb[j].y) < 110) links.push({ P: bez([pb[i].x, pb[i].y], [pb[j].x, pb[j].y], hash(ui + i * 3 + j) > 0.5 ? 0.22 : -0.22, 10), k: 1 + Math.floor(hash(ui * 5 + i + j) * Math.max(1, Math.min(pb[i].n, pb[j].n) - 2)) });
      var gr = grid(S.x0, S.y0, S.x0 + S.w * G, S.y0 + S.h * G, 1.6 * o.cell), nn = pb.reduce(function (a, p) { return Math.max(a, p.n); }, 0), lobed = kind === 'I';
      if (kind === 'E' || kind === 'H') {   // (16 Dec 2026) floating plates (E), a mass spiralling up (H); the folded shell (F) was tried and taken out of the library
        var clip = function (x, y) { var ix = Math.floor((x - B.ox) / G), iy = Math.floor((y - B.oy) / G); return Math.min(CS._samp(S, x, y) - 4, ix < 0 || iy < 0 || ix >= B.W || iy >= B.H ? -1 : bil(B, edges(CS, B).deck, x, y) - 1); };
        var nf = kind === 'E' ? nn : 2 * nn + 2, SP = null, WB = 0;
        if (kind === 'E') { var axE = axisOf(B, u), ce = Math.cos(axE.th), se = Math.sin(axE.th), lo = 1e9, hi = -1e9, q1;   // (16 Dec 2026, night) one long, low building along the parcel: a spine down its long axis
          for (q1 = 0; q1 < u.cells.length; q1 += 3) { var xe = B.ox + (u.cells[q1] % B.W + 0.5) * G, ye = B.oy + (((u.cells[q1] / B.W) | 0) + 0.5) * G, le = (xe - axE.x) * ce + (ye - axE.y) * se; if (CS._samp(S, xe, ye) > 8) { if (le < lo) lo = le; if (le > hi) hi = le; } }
          SP = bez([axE.x + ce * lo, axE.y + se * lo], [axE.x + ce * hi, axE.y + se * hi], hash(ui) > 0.5 ? 0.08 : -0.08, 16); nf = Math.min(4, Math.max(2, nn));
          WB = Math.min(17, Math.max(8, S.max * 0.72)); }
        var zE = kind === 'H' ? function (k) { return k * FC * 0.5; } : function (k) { return k * FC; };
        CUR = { use: 'commercial', cluster: K.own[ui], parcel: ui, kind: kind }; st.commercialA += stack(CS, out, 'commercial', gr, nf, zE, function (k, F, Gl) {
          for (var j = 0; j < gr.h; j++) for (var i = 0; i < gr.w; i++) { var x = gr.x0 + i * gr.g, y = gr.y0 + j * gr.g, v = -1e3, g = -1e3;
            for (var a = 0; a < pb.length; a++) { var p = pb[a], c = Math.cos(p.rot), s = Math.sin(p.rot), f, gg;
              if (kind === 'E') { if (a > 0) continue; var sh2 = (k % 2 ? 1 : -1) * 3.5 * Math.min(1, k), dl = dline(x - sh2 * Math.sin(axE.th), y + sh2 * Math.cos(axE.th), SP), wv = WB * (1 - 0.1 * k) * (1 + 0.24 * Math.sin(((x - axE.x) * ce + (y - axE.y) * se) / 21 + k * 1.7 + p.ph));   // the plates: wide and thin, each a little narrower, their edges waving
                f = wv - dl; gg = WB * (1 - 0.13 * k) * 0.55 - dl; }                                                                                                          // the glass far back under them: thin plates floating
              else { var hn = 2 * p.n + 2; if (k >= hn) continue; var t2 = k / Math.max(1, hn - 1), R = p.a * (1 - 0.32 * t2), w = Math.max(9, 0.42 * R), ux3 = x - p.x, uy3 = y - p.y, r3 = Math.hypot(ux3, uy3), a0 = p.rot + 0.49 * k, span = 4.36, dth = Math.atan2(Math.sin(Math.atan2(uy3, ux3) - a0 - span / 2), Math.cos(Math.atan2(uy3, ux3) - a0 - span / 2));
                f = Math.min(R - r3, r3 - (R - w), (span / 2 - Math.abs(dth)) * Math.max(r3, 4)); gg = f - 0.9; }                                                                   // a ring of 250 degrees, a little turned and drawn in every half floor
              v = smax(v, f, 3); g = Math.max(g, gg); }
            var cl = clip(x, y); F[j * gr.w + i] = Math.min(v, cl); Gl[j * gr.w + i] = Math.min(g, cl - 1); } }, { slab: kind === 'E' ? 0.55 : 1.4, green: 2.0, every: 1 });
        st.commercialKinds[kind] = (st.commercialKinds[kind] || 0) + 1; return; }
      CUR = { use: 'commercial', cluster: K.own[ui], parcel: ui, kind: kind }; st.commercialA += stack(CS, out, 'commercial', gr, nn, function (k) { return k * FC; }, function (k, F, Gl) { var soft = k < 2 ? 5 : 3;
        for (var j = 0; j < gr.h; j++) for (var i = 0; i < gr.w; i++) { var x = gr.x0 + i * gr.g, y = gr.y0 + j * gr.g, v = -1e3, hole = 1e3;
          for (var a = 0; a < pb.length; a++) { var p = pb[a]; if (k >= p.n) continue; var t = p.n > 1 ? k / (p.n - 1) : 0, sc = lobed ? 1 - 0.62 * Math.pow(t, 1.25) : 0.8 + 0.28 * Math.pow(Math.sin(PI * Math.min(1, t * 1.05 + 0.12)), 0.8) - 0.4 * t * t * t;
            var ro = p.rot + 0.22 * t, c = Math.cos(ro), s = Math.sin(ro), ux = x - p.x - p.dx * t, uy = y - p.y - p.dy * t, lx = ux * c + uy * s, ly = -ux * s + uy * c, f = sup(lx, ly, p.a * sc, p.b * sc, 2.3);
            if (lobed) { var th = Math.atan2(ly, lx), r = Math.hypot(lx, ly); f = (f + r) * (1 + 0.09 * Math.cos(3 * th + p.ph + k * 0.9) + 0.06 * Math.cos(5 * th - k * 1.3)) - r; }                   // each floor its own outline
            else if (p.a >= 26) hole = Math.min(hole, -sup(lx, ly, p.a * (0.28 + 0.14 * t), p.b * (0.28 + 0.14 * t), 2.3));                                                                              // a court, widening upward
            v = smax(v, f, soft); }
          for (a = 0; a < links.length; a++) if (k === links[a].k || k === 0) v = smax(v, 4.5 - dline(x, y, links[a].P), soft);
          var ix = Math.floor((x - B.ox) / G), iy = Math.floor((y - B.oy) / G), gi = ix < 0 || iy < 0 || ix >= B.W || iy >= B.H ? -1 : iy * B.W + ix;
          v = Math.min(v, hole, CS._samp(S, x, y) - 4, gi < 0 ? -1 : bil(B, edges(CS, B).deck, x, y) - 1); F[j * gr.w + i] = v; Gl[j * gr.w + i] = v - (lobed ? 1.0 : 0.8); } }, { slab: 2.7, green: 2.0, every: 1 });
      st.commercialKinds[kind] = (st.commercialKinds[kind] || 0) + 1; }); }

  // (16 Dec 2026) the floor area of what is drawn, every floor, by settlement (st.gfa, as CS.massing's gfa) and building (st.forms): CS.account takes it
  var REC = null, CUR = null;

  /* (17 Dec 2026) the land between the buildings: the fields' ridges (a farm), glasshouses (a farm beside the city, under 4 ha), the productive
     landscape's terraces (agripark), and the parks' lake, paths and trees. All low and inside the parcel; nothing here is counted as floor area. */
  // (18 Dec 2026) where a 7.2 m surface (an office terrace, a housing tower's foot walk) comes to the structure but its real 7.2 m slab stands back 4-12 m
  //   (under the 11.8 m level, which is wider), a slab at 7.2 m carries the surface on to it: inside the structure's band, within 12 m of the surface,
  //   only where the two are less than 14 m apart, never over a street; 0.6 m thick, as the structure's own
  function infill(CS, B, K, M, out, st, o) { st.infillA = 0; var LV = o.levels; if (!LV || !LV.m || !LV.m['1']) return; var W = B.W, H = B.H, n = W * H, G = B.G, mk = new Uint8Array(n), q, i, j;
    B.parcels.forEach(function (u, p) { if (K.z[p] === 'office') u.cells.forEach(function (c) { mk[c] = 1; }); });
    var A = M.layers && M.layers.walk || []; for (var t = 0; t + 8 < A.length; t += 9) { var cx = (A[t] + A[t + 3] + A[t + 6]) / 3, cy = (A[t + 1] + A[t + 4] + A[t + 7]) / 3, ix = Math.floor((cx - B.ox) / G), iy = Math.floor((cy - B.oy) / G); if (ix >= 0 && iy >= 0 && ix < W && iy < H) mk[iy * W + ix] = 1; }
    var dM = CS._edt(mk, W, H), s1 = signed(CS, B, LV.m['1']), E = edges(CS, B), f = new Float32Array(n).fill(-1), i0 = W, i1 = -1, j0 = H, j1 = -1;
    for (q = 0; q < n; q++) { if (!B.deck[q] || LV.m['1'][q] || dM[q] > 12 || s1[q] > 12) continue; var v = Math.min(-E.deck[q] + 0.6, s1[q] + 0.6, 12 - dM[q], 14 - dM[q] - Math.max(0, s1[q]), E.road[q] - 0.5);
      if (v > 0) { f[q] = v; i = q % W; j = (q / W) | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; } }
    if (i1 < 0) return; i0 = Math.max(0, i0 - 3); j0 = Math.max(0, j0 - 3); i1 = Math.min(W - 1, i1 + 3); j1 = Math.min(H - 1, j1 + 3);
    for (q = 0; q < n; q++) if (f[q] < 0) { i = q % W; j = (q / W) | 0; if (i >= i0 && i <= i1 && j >= j0 && j <= j1) { var near = -1; if (B.deck[q] && !LV.m['1'][q] && !B.road[q]) near = Math.max(-1, Math.min(-E.deck[q] + 0.6, s1[q] + 0.6, 12 - dM[q], 14 - dM[q] - Math.max(0, s1[q]), E.road[q] - 0.5)); f[q] = near; } }
    var w = i1 - i0 + 1, h = j1 - j0 + 1, F = new Float32Array(w * h); for (j = 0; j < h; j++) for (i = 0; i < w; i++) F[j * w + i] = f[(j0 + j) * W + i0 + i];
    st.infillA = CS._raise(out, F, w, h, B.ox + (i0 + 0.5) * G, B.oy + (j0 + 0.5) * G, M.params.deckZ, M.params.deckZ - 0.6, 'deckFill', 'deckFillSide', G); }
  function land(CS, B, K, M, out, st, o) { var G = B.G, U = B.parcels, nb = B.nb, CITY = { housing: 1, commercial: 1, office: 1 }; st.land = { ridges: 0, glasshouses: 0, terraces: 0, lakes: 0, paths: 0, trees: 0, glassA: 0, glassLand: 0 };
    U.forEach(function (u, i) { var z = K.z[i]; if ((z !== 'farm' && z !== 'agripark' && z !== 'public') || u.a < 1500) return;
      var S = CS._sd(B, u), cs = z === 'farm' ? 2.0 : 1.5, gr = grid(S.x0, S.y0, S.x0 + S.w * G, S.y0 + S.h * G, cs * o.cell), N = gr.w * gr.h, F = new Float32Array(N), E = new Float32Array(N), ax = axisOf(B, u), c = Math.cos(ax.th), s = Math.sin(ax.th), q, ii, jj;
      for (jj = 0; jj < gr.h; jj++) for (ii = 0; ii < gr.w; ii++) E[jj * gr.w + ii] = CS._samp(S, gr.x0 + ii * gr.g, gr.y0 + jj * gr.g);
      var LM = function (q2) { var x = gr.x0 + (q2 % gr.w) * gr.g - ax.x, y = gr.y0 + ((q2 / gr.w) | 0) * gr.g - ax.y; return [x * c + y * s, -x * s + y * c]; };
      if (z === 'farm') { var city = (nb[i] || []).some(function (j) { return CITY[K.z[j]]; });
        if (city && u.a < 40000 && S.max >= 10) { for (q = 0; q < N; q++) { var lm = LM(q); F[q] = Math.min(4 - Math.abs(((lm[1] % 14) + 14) % 14 - 7), 18 - Math.abs(((lm[0] % 42) + 42) % 42 - 21), E[q] - 3); }   // glasshouses 8 m wide, 36 m long, in rows 14 m apart
          CS._raise(out, F, gr.w, gr.h, gr.x0, gr.y0, 3.2, 0, 'glasshouse', 'glasshouseWall', gr.g); st.land.glasshouses++; st.land.glassLand += u.a; for (q = 0; q < N; q++) if (F[q] > 0) st.land.glassA += gr.g * gr.g; }
        else { for (q = 0; q < N; q++) { var lr = LM(q); F[q] = Math.min(1.3 - Math.abs(((lr[1] % 7) + 7) % 7 - 3.5), E[q] - 2); }   // ridges 2.6 m wide every 7 m, along the field's length
          CS._raise(out, F, gr.w, gr.h, gr.x0, gr.y0, 0.18, 0.18, 'ridge', null, gr.g); st.land.ridges++; }
        return; }
      if (z === 'agripark') { for (var lv = 0; lv < 4; lv++) { var d0 = 3 + lv * 6; if (S.max < d0 + 3) break; for (q = 0; q < N; q++) F[q] = E[q] - d0;   // terraces: four steps of 0.8 m, each 6 m in from the one below,
          CS._raise(out, F, gr.w, gr.h, gr.x0, gr.y0, 0.8 * (lv + 1), 0.8 * lv, lv % 2 ? 'ridge' : 'fieldStep', 'fieldStepWall', gr.g); }   //   light and dark in turn, so the steps read from above
        st.land.terraces++; return; }
      // a park: its lake (from 30 m of room), its paths (a loop and spokes out to the edge) and its trees
      var cx = 0, cy = 0, best = -1; for (q = 0; q < N; q++) if (E[q] > best) { best = E[q]; cx = gr.x0 + (q % gr.w) * gr.g; cy = gr.y0 + ((q / gr.w) | 0) * gr.g; }
      var lake = S.max >= 30, LR = S.max * 0.34, ph = hash(i) * 6.28, ring = S.max * 0.55, spokes = [];
      for (var sp = 0; sp < 3; sp++) { var a0 = ph + sp * 2.094, R = S.max * 2; spokes.push([[cx + Math.cos(a0) * (lake ? LR + 2 : 0), cy + Math.sin(a0) * (lake ? LR + 2 : 0)], [cx + Math.cos(a0) * R, cy + Math.sin(a0) * R]]); }
      var Lk = new Float32Array(N), Pth = new Float32Array(N);
      for (q = 0; q < N; q++) { var X = gr.x0 + (q % gr.w) * gr.g, Y = gr.y0 + ((q / gr.w) | 0) * gr.g, dx = X - cx, dy = Y - cy, th = Math.atan2(dy, dx);
        Lk[q] = lake ? Math.min(LR * (1 + 0.16 * Math.sin(3 * th + ph)) - Math.hypot(dx, dy), E[q] - 6) : -99;   // no lake: far from one everywhere (it was -1, and a park without a lake had no trees)
        var pd = Math.abs(E[q] - ring * (1 + 0.1 * Math.sin(2 * th + ph))) - 1.2; for (sp = 0; sp < 3; sp++) pd = Math.min(pd, dline(X, Y, spokes[sp]) - 1.0);
        Pth[q] = Math.min(-pd, E[q] - 0.5, -Lk[q] - 1.5); }
      if (lake) { CS._raise(out, Lk, gr.w, gr.h, gr.x0, gr.y0, 0.06, 0.06, 'parkLake', null, gr.g); st.land.lakes++; }
      CS._raise(out, Pth, gr.w, gr.h, gr.x0, gr.y0, 0.05, 0.05, 'parkPath', null, gr.g); st.land.paths++;
      var T1 = new Float32Array(N).fill(-9), T2 = new Float32Array(N).fill(-9), TS = 8.5, n0 = 0;   // the trees: one in each 8.5 m square, nudged, in groves with clearings between, not on a path or in the lake
      for (var ty = S.y0; ty < S.y0 + S.h * G; ty += TS) for (var tx = S.x0; tx < S.x0 + S.w * G; tx += TS) { var hh = hash(i * 7919 + Math.round(tx) * 31 + Math.round(ty)), px = tx + (hh - 0.5) * 8, py = ty + (hash(hh * 1e4) - 0.5) * 8, gi = Math.round((px - gr.x0) / gr.g), gj = Math.round((py - gr.y0) / gr.g);
        if (gi < 1 || gj < 1 || gi >= gr.w - 1 || gj >= gr.h - 1) continue; var g0 = gj * gr.w + gi; if (E[g0] < 3 || Pth[g0] > -2.5 || Lk[g0] > -3.5) continue;
        if (Math.sin(px / 23 + ph) + Math.sin(py / 19 - ph) + Math.sin((px + py) / 31 + 2 * ph) < -0.5) continue;   // a clearing
        var rr = 2.8 + 1.4 * hh, rq = Math.ceil(rr / gr.g) + 1; n0++;
        for (var dj = -rq; dj <= rq; dj++) for (var di = -rq; di <= rq; di++) { var q3 = (gj + dj) * gr.w + gi + di; if (q3 < 0 || q3 >= N) continue; var dd = Math.hypot(di, dj) * gr.g; T1[q3] = Math.max(T1[q3], rr - dd); T2[q3] = Math.max(T2[q3], rr * 0.62 - dd); } }
      if (n0) { CS._raise(out, T1, gr.w, gr.h, gr.x0, gr.y0, 5.2, 2.6, 'treeCrown', 'treeCrown', gr.g); CS._raise(out, T2, gr.w, gr.h, gr.x0, gr.y0, 7.4, 5.2, 'treeTop', 'treeCrown', gr.g); st.land.trees += n0; } }); }
  function build(CS, B, K, M, opt) { var o = { cell: (opt && opt.cell) || 1, every: (opt && opt.every) || 1, levels: levels(CS, B, opt && opt.levels) }, out = {}, st = { officeA: 0, housingA: 0, commercialA: 0, officeKinds: {}, housingKinds: {}, commercialKinds: {}, tris: 0, forms: [] }, layers = {}, k;
    REC = st.forms; CUR = null; offices(CS, B, K, M, out, st, o); housing(CS, B, K, M, out, st, o); commerce(CS, B, K, M, out, st, o); REC = null; if (!opt || opt.land !== false) land(CS, B, K, M, out, st, o); infill(CS, B, K, M, out, st, o); CUR = null;
    st.gfa = K.cent.map(function () { return { office: 0, housing: 0, commercial: 0 }; }); st.forms.forEach(function (r) { if (st.gfa[r.cluster]) st.gfa[r.cluster][r.use] += r.floor; });
    for (k in out) { layers[k] = new Float32Array(out[k]); st.tris += out[k].length / 9; }
    return { layers: layers, stats: st }; }
  var API = { build: build, KINDS: { office: ['D', 'E', 'B', 'A', 'F'], housing: ['B', 'F', 'A', 'R', 'E', 'H'], commercial: ['C', 'I', 'E', 'H'] }, _sup: sup, _rrect: rrect, _smax: smax, _walls: walls, _stack: stack };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.CSBuild = API;
})(typeof self !== 'undefined' ? self : this);
