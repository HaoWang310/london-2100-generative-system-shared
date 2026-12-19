/* Cluster Studio · engine (8 Dec 2026). The step after Structure Studio: the cells the structure cuts out get
   uses, the settlements get parks, and the built parcels get planning masses (form only: no facades, no floors).
   Everything is worked on one 2 m grid over the site (EPSG:27700 metres): masks, distance fields and their
   contours. A mass is a contour of a distance field pushed up, so offsets, rounded corners, terraces and the
   strip that meets the structure all come from the same thing. No dependencies; runs in a page and in Node.

   CS.base(snapshot, F)      the grid: site, water, roads, deck, cells -> parcels, the walkway graph's scores
   CS.zone(base, Z)          step 1: settlement centres, farm share by distance from the towers, the mix
   CS.parks(base, zoned, K)  step 2: one main park a settlement, linked along farmland
   CS.context(base) / CS.ground(base, z)   what lies under the masses: site, water, deck, towers / the parcels by use
   CS.massing(base, parked, M)  steps 3-4: masses, sky bridges over the structure, the strip that meets it
   CS.account(base, parked, mass)  step 5: the clusters' areas, floor space, residents and jobs                */
(function (root) {
  'use strict';
  var G = 2, GRID = G, INF = 1e20;
  var DEF = {
    // (17 Dec 2026, 0.7.5) the shares 25 / 16 / 7 / 7, as a primary station of the loop (were 22 / 14 / 10 / 9): counted by the floors drawn the old ones gave 2.1 jobs a resident
    zone: { spacing: 520, cutoff: 0.30, conc: 0.75, clump: 0.6, trunk: 0.5, share: { housing: 0.25, public: 0.16, office: 0.07, commercial: 0.07 },
            follow: { office: 'main', commercial: 'road', public: 'water', housing: 'even' },
            // (12 Dec 2026) the thresholds that move area between the uses: the smaller of a size and a share of the land, so a large site does not
            //   take a whole quarter for a 'stray' and a small one keeps its own scale. [m2, share of the land]
            lim: { join: [38000, 0.03], scrap: [2600, 0.002], over: [3800, 0.003] },
            // (12 Dec 2026) one main park per site: the settlement at the best waterside (what the park keeps near, first) takes this share of the park quota,
            //   the others less in proportion. Used only where it makes the largest park larger.
            mainPark: 0.4,    // (17 Dec 2026) tried at this share and, where that makes the largest park no larger, at 5 points more (see zone)
            local: { from: 12000, to: 20000, keep: 4000, gain: 0.05 },   // (14 Dec 2026) a settlement's park of 1.2–2 ha is made up to 2 ha, the London Plan's local park, from the quotas under 0.5 ha
            scrapFarm: 3000,   // (14 Dec 2026) a piece of farmland smaller than this, on its own among the city: taken by what is around it
            // (12 Dec 2026) the station quarter, where a Loop City station (station: {x, y} in the site's metres, CS.loopPlace gives it) is within near.within
            //   of a parcel: the settlement with the most land within near.within of it takes these shares of the office and commerce quotas, and in every
            //   settlement offices and shops rank parcels nearer the station first (near.office / near.commercial m off the rank, falling off over near.reach).
            //   Used only where no fewer offices and no fewer shops are then within near.within of the station, and more of one of them.
            station: null, quarter: { office: 0.5, commercial: 0.35 }, near: { within: 800, reach: 600, office: 300, commercial: 300 } },
    parks: { openMax: null, parkEven: 0.9,   // (14 Dec 2026, 0.3.4) the most of the farmland that may become productive landscape by the links and the waterside (null: no limit); the fields opened for the 400 m rule are not held by it
      goals: { park: 1, local: 0.7, walk: 0.9, walkReach: 100, waterside: 0.5, open: [0.15, 0.3], field: 0.4 },   // what step 2 is for, shown beside what it reached (park.goals); nothing is changed to reach them
      waterside: { min: 50000, share: 0.5, within: 12 },   // (14 Dec 2026) the waterside open: where under half of it is park or productive landscape, its fields become productive landscape
      gap: 16, pocket: 4000, neigh: 20000, district: 200000, reach: 400, link: 600, linkOn: true,
             // (12 Dec 2026) the two set by what they are, in m2: a pocket park is under 0.4 ha (the park sizes below, as the London Plan grades them), a corner shop up to 0.75 ha;
             //   the floor steps (agripark, pocket park, corner shop) may take a share up to slack from its target, where every other step keeps tol
             pocketMax: 4000, shopMax: 7500, slack: 0.008 },
    // (12 Dec 2026) the street edge as drawn: the footway between the carriageway and the parcels (as wide as the strip the parcels are cut back by,
    //   road width / 2 + 1.5 m) and the radius the carriageways of two streets are joined by at a junction
    street: { footway: 2.0, corner: 4, lot: 2 },   // (18 Dec 2026) 2.0 m: the clear width Manual for Streets asks of a street in general (1.5 m where that cannot be had; it was 1.5)
    mass: { seed: 7, sigma: 330, deckZ: 7.2, deckTop: 16.4, clear: 21, apron: 11, officeSpan: 170, housingSpan: 95, spanMax: 60,
              // (18 Dec 2026) step 4 anneals the bridges: whether (bridgeAnneal), what it weighs (bridgeW: wind, sun, level), and the wind over which a bridge is glazed (glaze; 1.5: none)
              bridgeAnneal: true, bridgeW: { wind: 1, sun: 1, level: 1 }, glaze: 0.8, bridgeHigh: true, rideW: 1.5,
            // (16 Dec 2026) the floor area each form is drawn with (engine/build.js), as a share of the massing's estimate of it (a drum's floors), measured on Station P2 and
            //   four loop sites: the annealing weighs a settlement's floor area with them, as CS.account counts it from the forms drawn. A kind drawn as another takes that one's
            formArea: { office: { A: 1.77, B: 1.52, D: 1.65, E: 1.70, F: 1.75 }, housing: { A: 1.02, B: 1.77, E: 0.82, F: 3.08, H: 0.85, R: 1.02 }, commercial: { C: 0.98, E: 0.91, H: 1.52, I: 0.85 } },   // (16 Dec 2026, night) the six new forms measured on P2 and four loop sites
            housingGrid: 34, housingEdge: 15, housingMax: 10, slabs: true, slabMax: 90,   // (16 Dec 2026) housing: candidates on a 34 m grid, 15 m inside the parcel, ten at most (was 40, 17, 7); a low slab where no tower fits
              // (15 Dec 2026) no sky bridge with a clear span (between the two towers' faces) over spanMax
           
            floorOffice: 4.32, floorHousing: 3.6, floorShop: 4.6, bridges: true, meet: true,
            // (15 Dec 2026) the library: the kinds in use; the annealing: its steps (0: the rule's towers as they are, kinds in turn), how much freedom is left at
            //   the end (rand 0–1), whether housing towers may be taken away or put back (count), and the weights of the energy's six terms
            kinds: { office: ['A', 'B', 'D', 'E', 'F'], housing: ['A', 'B', 'E', 'F', 'H'], commercial: ['C', 'E', 'H', 'I'] },
            anneal: { steps: 100000, rand: 0.3, count: true, lat: 51.5, bearing: 225, w: { sky: 1, sun: 2, wind: 1, gap: 3, gfa: 1, mix: 1, relief: 0.5 } } },
    account: { m2Resident: 30, m2JobOffice: 12, m2JobShop: 18, net: 0.8, reach: { within: 710, per: 8 }, yield: { field: 3, agripark: 1.5, glass: 50, tray: 3, tower: 60, eat: 149 } },   // (18 Dec 2026) net: the share of a drawn floor (its outline: cores, corridors and walls in) that is usable, as the space standards count
    // (12 Dec 2026) the loop: a site within `reach` of one of Loop City's stations takes the shares of that station's kind; a site further away, or with
    //   less than `minLand` of parcels, keeps the defaults above. The primary stations keep the defaults (Station P2 is one).
    loop: { reach: 5000, minLand: 100000, share: { primary: { housing: 0.25, public: 0.16, office: 0.07, commercial: 0.07 },   // (16 Dec 2026) was 22 / 14 / 10 / 9: counted by the floors drawn, Station P2 had 2.1 jobs a resident and 7.4 m² of park each
                                                   airport: { housing: 0.26, public: 0.16, office: 0.11, commercial: 0.09 },   // (16 Dec 2026, night) was 26 / 12 / 14 / 11: 4.8 m² of park a resident
                                                   secondary: { housing: 0.21, public: 0.16, office: 0.04, commercial: 0.05 } } }   // (16 Dec 2026, night) was 18 / 14 / 6 / 6: 1.8 jobs a resident, as many as a primary station
  };
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in (b || {})) if (b[k] !== undefined) o[k] = (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) ? merge(a[k], b[k]) : b[k]; return o; }
  // (12 Dec 2026) one size, the smaller of [m2, share of the land]; and how near a share can be held: 0.4 points, or half the middle-sized parcel where
  //   the parcels are so few and large that 0.4 points is less than half of one (Kentish Town: 6.3 ha, the middle parcel 1.4% of it)
  function capOf(l, landA) { return Math.min(l[0], l[1] * landA); }
  function tolOf(B) { var a = B.parcels.map(function (u) { return u.a; }).sort(function (x, y) { return x - y; }); return a.length ? Math.max(0.004, 0.5 * a[a.length >> 1] / B.landA) : 0.004; }
  function limits(landA, Zin, Kin) { var Z = merge(DEF.zone, Zin), K = merge(DEF.parks, Kin); return { join: capOf(Z.lim.join, landA), scrap: capOf(Z.lim.scrap, landA), over: capOf(Z.lim.over, landA), pocket: K.pocketMax, shop: K.shopMax }; }
  // where a site is on the loop: the station it belongs to (a site made by tools/loop-batch.py names it; any other is placed by the middle of its
  //   window), how far, and the shares that go with it. stations: Loop City's, as assets/loop-stations.json lists them (BNG metres).
  function loopPlace(snap, stations, landA, Lin) { var L = merge(DEF.loop, Lin), lp = snap && snap.loop, o = snap && snap.origin, best = null, bd = Infinity;
    var x = lp ? lp.station_E : o ? o[0] + (snap.w || 0) / 2 : NaN, y = lp ? lp.station_N : o ? o[1] + (snap.h || 0) / 2 : NaN;
    (stations || []).forEach(function (s) { var d = lp ? (s.id === lp.station ? 0 : Infinity) : Math.hypot(s.E - x, s.N - y); if (d < bd) { bd = d; best = s; } });
    var out = { station: best ? best.id : null, kind: best ? best.kind : null, dist: isFinite(bd) ? bd : null, made: !!lp, onLoop: !!best && bd <= L.reach, small: landA < L.minLand };
    out.share = out.onLoop && !out.small ? merge({}, L.share[out.kind] || L.share.primary) : null;
    out.at = best && o ? { x: best.E - o[0], y: best.N - o[1] } : null;   // the station in the site's own metres, for zone's station quarter
    return out; }
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---- grid tools -------------------------------------------------------------------------------------------
  // exact Euclidean distance (metres) from every cell to the nearest cell where on[i] is set
  function edt(on, W, H, g) { g = g || G;
    var n = Math.max(W, H), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), out = new Float32Array(W * H), x, y, q, k, s;
    function pass(len) { k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (q = 1; q < len; q++) { do { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
      k = 0; for (q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; } }
    for (x = 0; x < W; x++) { for (y = 0; y < H; y++) f[y] = on[y * W + x] ? 0 : INF; pass(H); for (y = 0; y < H; y++) out[y * W + x] = d[y]; }
    for (y = 0; y < H; y++) { for (x = 0; x < W; x++) f[x] = out[y * W + x]; pass(W); for (x = 0; x < W; x++) out[y * W + x] = Math.min(1e6, Math.sqrt(d[x])) * g; }
    return out; }
  function blur(f, W, H, times) { var t = new Float32Array(W * H), x, y, i;
    for (var n = 0; n < (times || 1); n++) {
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; t[i] = (f[y * W + (x > 0 ? x - 1 : x)] + f[i] + f[y * W + (x < W - 1 ? x + 1 : x)]) / 3; }
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; f[i] = (t[(y > 0 ? y - 1 : y) * W + x] + t[i] + t[(y < H - 1 ? y + 1 : y) * W + x]) / 3; } }
    return f; }
  // even-odd fill of rings (grid coordinates) into buf
  function fillRings(buf, W, H, rings, val) { var y0 = H, y1 = 0, r, i, p;
    for (r = 0; r < rings.length; r++) for (i = 0; i < rings[r].length; i++) { p = rings[r][i][1]; if (p < y0) y0 = p; if (p > y1) y1 = p; }
    y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(H - 1, Math.ceil(y1));
    for (var y = y0; y <= y1; y++) { var yc = y + 0.5, xs = [];
      for (r = 0; r < rings.length; r++) { var R = rings[r], n = R.length;
        for (i = 0; i < n; i++) { var a = R[i], b = R[(i + 1) % n]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } }
      xs.sort(function (u, w) { return u - w; });
      for (i = 0; i + 1 < xs.length; i += 2) { var xa = Math.max(0, Math.ceil(xs[i] - 0.5)), xb = Math.min(W - 1, Math.ceil(xs[i + 1] - 0.5) - 1); for (var x = xa; x <= xb; x++) buf[y * W + x] = val; } } }
  // every cell within r (grid units) of the segment a-b
  function stampSeg(buf, W, H, a, b, r, val) { var x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r)), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0]) + r)), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r)), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1]) + r));
    var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, r2 = r * r;
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var px = x + 0.5 - a[0], py = y + 0.5 - a[1], t = Math.max(0, Math.min(1, (px * dx + py * dy) / L2)), ex = px - t * dx, ey = py - t * dy; if (ex * ex + ey * ey <= r2) buf[y * W + x] = val; } }

  /* A contour pushed up. f holds values at cell centres of a w x h window whose cell (0,0) has its centre at
     (x0, y0); "inside" is f >= 0. Writes the top at zTop into out[cap] and, with zBot < zTop, the sides into
     out[wall]. Whole squares of a row are joined into one strip. Returns the area of the top (m2). */
  function raise(out, f, w, h, x0, y0, zTop, zBot, cap, wall, g) { g = g || GRID; var C = out[cap] || (out[cap] = []), Wl = wall ? (out[wall] || (out[wall] = [])) : null, area = 0, P = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], cut = [[0, 0], [0, 0], [0, 0], [0, 0]];
    var ox = [0, 1, 1, 0], oy = [0, 0, 1, 1];
    for (var j = 0; j < h - 1; j++) { var run = -1;
      for (var i = 0; i < w; i++) { var full = false, v0, v1, v2, v3;
        if (i < w - 1) { v0 = f[j * w + i]; v1 = f[j * w + i + 1]; v2 = f[(j + 1) * w + i + 1]; v3 = f[(j + 1) * w + i]; full = v0 >= 0 && v1 >= 0 && v2 >= 0 && v3 >= 0; }
        if (full) { if (run < 0) run = i; continue; }
        if (run >= 0) { var xa = x0 + run * g, xb = x0 + i * g, ya = y0 + j * g, yb = ya + g; C.push(xa, ya, zTop, xb, ya, zTop, xb, yb, zTop, xa, ya, zTop, xb, yb, zTop, xa, yb, zTop); area += (xb - xa) * g; run = -1; }
        if (i >= w - 1) break;
        if (!(v0 >= 0 || v1 >= 0 || v2 >= 0 || v3 >= 0)) continue;
        var vv = [v0, v1, v2, v3], n = 0, nc = 0;
        for (var k = 0; k < 4; k++) { var a = vv[k], b = vv[(k + 1) % 4], ax = x0 + (i + ox[k]) * g, ay = y0 + (j + oy[k]) * g;
          if (a >= 0) { P[n][0] = ax; P[n][1] = ay; n++; }
          if ((a >= 0) !== (b >= 0)) { var t = a / (a - b), bx = x0 + (i + ox[(k + 1) % 4]) * g, by = y0 + (j + oy[(k + 1) % 4]) * g; P[n][0] = ax + t * (bx - ax); P[n][1] = ay + t * (by - ay); cut[nc][0] = P[n][0]; cut[nc][1] = P[n][1]; nc++; n++; } }
        for (k = 1; k < n - 1; k++) { C.push(P[0][0], P[0][1], zTop, P[k][0], P[k][1], zTop, P[k + 1][0], P[k + 1][1], zTop); area += Math.abs((P[k][0] - P[0][0]) * (P[k + 1][1] - P[0][1]) - (P[k + 1][0] - P[0][0]) * (P[k][1] - P[0][1])) / 2; }
        if (Wl && zBot < zTop) for (k = 0; k + 1 < nc; k += 2) { var p = cut[k], q = cut[k + 1]; Wl.push(p[0], p[1], zBot, q[0], q[1], zBot, q[0], q[1], zTop, p[0], p[1], zBot, q[0], q[1], zTop, p[0], p[1], zTop); } } }
    return area; }
  // a drum: an ellipse lofted from z0 to h, narrowing a little, its top cut on a slope toward (tx, ty)
  function drum(out, layer, cx, cy, ra, rb, rot, z0, h, taper, tx, ty, crown) { var A = out[layer] || (out[layer] = []), n = 36, m = 4, prev = null, c = Math.cos(rot), s = Math.sin(rot), tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    for (var k = 0; k <= m; k++) { var t = k / m, sc = 1 - (1 - taper) * Math.pow(t, 1.8), ring = [];
      for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, ex = Math.cos(a) * ra * sc, ey = Math.sin(a) * rb * sc, x = ex * c - ey * s, y = ex * s + ey * c, z = z0 + (h - z0) * t;
        if (k === m) z += (x * tx + y * ty) / Math.max(ra, rb) * 0.012 * h * crown; ring.push([cx + x, cy + y, z]); }
      if (prev) for (i = 0; i < n; i++) { var j = (i + 1) % n, p = prev[i], q = prev[j], r = ring[j], u = ring[i]; A.push(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2], p[0], p[1], p[2], r[0], r[1], r[2], u[0], u[1], u[2]); }
      prev = ring; }
    var zc = 0; for (i = 0; i < n; i++) zc += prev[i][2] / n;
    for (i = 0; i < n; i++) { p = prev[i]; q = prev[(i + 1) % n]; A.push(cx, cy, zc, p[0], p[1], p[2], q[0], q[1], q[2]); } }
  function bez(p, c1, c2, q, n) { var o = []; for (var i = 0; i < n; i++) { var t = i / (n - 1), u = 1 - t; o.push([u * u * u * p[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * q[0], u * u * u * p[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * q[1]]); } return o; }
  /* a sky bridge: a ribbon between two towers, bowed in plan, cambered, wider and deeper where it leaves a tower;
     its underside never comes below `clear`. Returns the lowest underside. */
  function bridge(out, layer, p, q, zTop, w, dep, bulge, camber, clear) { var A = out[layer] || (out[layer] = []), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 1) return Infinity;
    var nx = -dy / L, ny = dx / L, pts = bez(p, [p[0] + dx * 0.33 + nx * bulge * L, p[1] + dy * 0.33 + ny * bulge * L], [p[0] + dx * 0.66 + nx * bulge * L, p[1] + dy * 0.66 + ny * bulge * L], q, 24), S = [], low = Infinity;
    for (var i = 0; i < pts.length; i++) { var t = i / (pts.length - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = -(b[1] - a[1]) / tl, uy = (b[0] - a[0]) / tl,
        e = Math.pow(Math.abs(2 * t - 1), 3), hw = w * (1 + 2 * e) / 2, zt = zTop + camber * Math.sin(Math.PI * t), zb = Math.max(clear, zt - dep * (1 + 1.3 * e)); if (zb < low) low = zb;
      S.push([pts[i][0] + ux * hw, pts[i][1] + uy * hw, pts[i][0] - ux * hw, pts[i][1] - uy * hw, zt, zb]); }
    function quad(a, b, c, d) { A.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]); }
    for (i = 0; i + 1 < S.length; i++) { var s = S[i], u = S[i + 1];
      quad([s[0], s[1], s[4]], [s[2], s[3], s[4]], [u[2], u[3], u[4]], [u[0], u[1], u[4]]); quad([s[0], s[1], s[5]], [s[0], s[1], s[4]], [u[0], u[1], u[4]], [u[0], u[1], u[5]]);
      quad([s[2], s[3], s[4]], [s[2], s[3], s[5]], [u[2], u[3], u[5]], [u[2], u[3], u[4]]); quad([s[2], s[3], s[5]], [s[0], s[1], s[5]], [u[0], u[1], u[5]], [u[2], u[3], u[5]]); }
    return low; }
  // (18 Dec 2026) the frame of a glass gallery: a post every ~3 m on both faces, along the same curve as bridge()
  function mullions(out, layer, p, q, zTop, w, hgt, bulge, camber, every) { var A = out[layer] || (out[layer] = []), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 1) return 0;
    var nx = -dy / L, ny = dx / L, pts = bez(p, [p[0] + dx * 0.33 + nx * bulge * L, p[1] + dy * 0.33 + ny * bulge * L], [p[0] + dx * 0.66 + nx * bulge * L, p[1] + dy * 0.66 + ny * bulge * L], q, 48), cum = [0], i, n = 0;
    for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var tot = cum[cum.length - 1], k = Math.max(2, Math.round(tot / every)), s0 = 0.08 * tot, s1 = 0.92 * tot, hs = 0.13;
    function post(x, y, ux, uy, z0, z1) { var vx = -uy, vy = ux, c = [[x - ux * hs - vx * hs, y - uy * hs - vy * hs], [x + ux * hs - vx * hs, y + uy * hs - vy * hs], [x + ux * hs + vx * hs, y + uy * hs + vy * hs], [x - ux * hs + vx * hs, y - uy * hs + vy * hs]];
      for (var m = 0; m < 4; m++) { var a = c[m], b = c[(m + 1) % 4]; A.push(a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1, a[0], a[1], z0, b[0], b[1], z1, a[0], a[1], z1); } }
    for (var j = 0; j <= k; j++) { var sv = s0 + (s1 - s0) * j / k; for (i = 1; i < cum.length && cum[i] < sv; i++); var f = (sv - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), t = (i - 1 + f) / (pts.length - 1),
        x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, tx = pts[i][0] - pts[i - 1][0], ty = pts[i][1] - pts[i - 1][1], tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl,
        e = Math.pow(Math.abs(2 * t - 1), 3), hw = w * (1 + 2 * e) / 2, zt = zTop + camber * Math.sin(Math.PI * t);
      post(x - uy * hw, y + ux * hw, ux, uy, zt, zt + hgt); post(x + uy * hw, y - ux * hw, ux, uy, zt, zt + hgt); n++; }
    return n; }
  // minimum spanning forest: edges [i, j, weight]
  function forest(n, edges) { var par = []; for (var i = 0; i < n; i++) par.push(i); function find(a) { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }
    return edges.slice().sort(function (a, b) { return a[2] - b[2]; }).filter(function (e) { var a = find(e[0]), b = find(e[1]); if (a === b) return false; par[a] = b; return true; }); }


  // (18 Dec 2026) the sky bridges, annealed: of the candidate bridges of one use (two towers near enough, a clear span not over spanMax) the set that joins as
  //   many towers as the candidates can, at the least cost, and the height of each. A bridge's cost: its span; the wind on it (how broadside it lies to the
  //   prevailing wind, the wind's growth with height, less where a taller tower stands upwind of it); the sun it takes from housing (the floors of the
  //   equinox day, 9:00 to 15:00, whose facade sees the sun through the bridge); and none through a third tower. Its heights: whole floors, from the clear
  //   height up. Every candidate group left in more pieces than its candidates allow costs `join` a piece.
  function bridgeAnneal(C, n, W, opt, rnd) { var nE = C.length, on = new Uint8Array(nE), hz = new Int32Array(nE), par = new Int32Array(n), e, i;
    function find(a) { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }
    function pieces() { for (i = 0; i < n; i++) par[i] = i; var p = n; for (e = 0; e < nE; e++) if (on[e]) { var a = find(C[e].i), b = find(C[e].k); if (a !== b) { par[a] = b; p--; } } return p; }
    for (i = 0; i < n; i++) par[i] = i; var p0 = n; for (e = 0; e < nE; e++) { var a0 = find(C[e].i), b0 = find(C[e].k); if (a0 !== b0) { par[a0] = b0; p0--; } }
    function cost() { var c = 0; for (e = 0; e < nE; e++) if (on[e]) c += C[e].cost[hz[e]]; return c + W.join * (pieces() - p0) + (opt.extra ? opt.extra(on, hz) : 0); }
    opt.start.forEach(function (e0) { on[e0[0]] = 1; hz[e0[0]] = e0[1]; }); var E0 = cost(), E = E0, best = E, bOn = on.slice(), bHz = hz.slice(), steps = opt.steps, kept = 0;
    for (var s = 0; s < steps && nE; s++) { var Tm = 0.4 * Math.pow(0.01, s / steps), x = Math.floor(rnd() * nE), o0 = on[x], h0 = hz[x];
      if (on[x] && C[x].cost.length > 1 && rnd() < 0.45) hz[x] = (h0 + (rnd() < 0.5 ? 1 : C[x].cost.length - 1)) % C[x].cost.length; else { on[x] = 1 - on[x]; if (on[x]) hz[x] = Math.floor(rnd() * C[x].cost.length); }
      var E1 = cost(); if (E1 <= E || rnd() < Math.exp((E - E1) / Tm)) { E = E1; kept++; if (E < best - 1e-12) { best = E; bOn = on.slice(); bHz = hz.slice(); } } else { on[x] = o0; hz[x] = h0; } }
    on = bOn; hz = bHz; var out = []; for (e = 0; e < nE; e++) if (on[e]) out.push([e, hz[e]]); return { edges: out, E0: E0, E: best, pieces: pieces() - p0, kept: kept };
  }
  // the cost of one bridge at each of its heights (see bridgeAnneal)
  function bridgeCosts(c, Z, all, env, W, spanMax) { var a = c.a, b = c.b, L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, cross = Math.abs(ux * env.WY - uy * env.WX), wd = c.w;
    c.cross = cross; c.wind = []; c.sun = []; c.cost = []; c.z = []; c.expo = []; c.gsun = [];
    Z.forEach(function (z) { var th = c.dep, hit = false, sh = 0, k, t;
      for (k = 1; k <= 5; k++) { var px = a.x + (b.x - a.x) * k / 6, py = a.y + (b.y - a.y) * k / 6, cover = false;
        for (t = 0; t < all.length; t++) { var o = all[t]; if (o === a || o === b) continue; var vx = o.x - px, vy = o.y - py;
          if (o.top > z - th && Math.hypot(vx, vy) < o.r + wd / 2) hit = true;
          if (!cover && o.top > z) { var al = vx * env.WX + vy * env.WY, lt = Math.abs(vx * env.WY - vy * env.WX); if (al > 0 && al < 150 && lt < o.r + 4) cover = true; } }
        if (cover) sh++; }
      if (hit) return;   // through a third tower: not at this height
      var wind = cross * Math.pow(z / 10, 0.22) * (1 - 0.6 * sh / 5) * (0.5 + c.span / 60), fh = 0, COL = env.cols ? [-0.8, -0.4, 0, 0.4, 0.8] : [0];
      for (t = 0; t < all.length; t++) { var h = all[t]; if (!h.fl) continue; for (var q = 0; q < env.SUN.length; q++) { var sn = env.SUN[q], den = sn[0] * uy - sn[1] * ux; if (Math.abs(den) < 1e-6) continue;
        for (var cc = 0; cc < COL.length; cc++) { var kk = COL[cc], co = Math.sqrt(1 - kk * kk);
        var fx = h.x + (sn[0] * co - sn[1] * kk) * h.r, fy = h.y + (sn[1] * co + sn[0] * kk) * h.r, qx = a.x - fx, qy = a.y - fy, al2 = (qx * uy - qy * ux) / den, sp2 = (qx * sn[1] - qy * sn[0]) / den; if (al2 <= 0 || sp2 < -wd / 2 || sp2 > L + wd / 2) continue;
        for (var f = 0; f < h.fl; f++) { var zr = (f + 0.5) * 3.6 + al2 / sn[2]; if (zr > z - th && zr < z + 0.5) fh += 1 / COL.length; } } } }
      var gs = 0; if (env.gnd) { var GM = env.gnd; for (q = 0; q < env.SUN.length; q++) { var sq = env.SUN[q], ox2 = -sq[0] * z * sq[2], oy2 = -sq[1] * z * sq[2], ns = Math.max(2, Math.ceil(L / GM.G)), nw = Math.max(1, Math.round(wd / GM.G));
        for (var s2 = 0; s2 < ns; s2++) for (var w2 = 0; w2 < nw; w2++) { var tt = (s2 + 0.5) / ns, ww = ((w2 + 0.5) / nw - 0.5) * wd, gx = a.x + (b.x - a.x) * tt - uy * ww + ox2, gy = a.y + (b.y - a.y) * tt + ux * ww + oy2,
          ci = Math.floor((gx - GM.ox) / GM.G), cj = Math.floor((gy - GM.oy) / GM.G); if (ci >= 0 && cj >= 0 && ci < GM.W && cj < GM.H && GM.m[cj * GM.W + ci]) gs += (L / ns) * (wd / nw); } } gs /= env.SUN.length; }
      c.z.push(z); c.expo.push(cross * Math.pow(z / 10, 0.22) * (1 - 0.6 * sh / 5)); c.wind.push(wind); c.sun.push(fh / env.SUN.length); c.gsun.push(gs); c.cost.push(0.4 + 0.6 * c.span / spanMax + W.wind * wind + W.sun * fh / env.SUN.length + (W.gsun || 0) * gs + W.level * Math.abs(z - c.zr) / c.zr); });   // level: off the rule's height (the towers' sky lobbies)
    return c.z.length > 0; }

  // ---- the grid of a site -----------------------------------------------------------------------------------
  function base(snap, F) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    snap.pieces.forEach(function (pc) { pc.outer.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }); });
    var pad = 24, ox = Math.floor(x0 - pad), oy = Math.floor(y0 - pad), W = Math.ceil((x1 + pad - ox) / G), H = Math.ceil((y1 + pad - oy) / G), N = W * H;
    function g(p) { return [(p[0] - ox) / G, (p[1] - oy) / G]; }
    var site = new Uint8Array(N), water = new Uint8Array(N), road = new Uint8Array(N), mainL = new Uint8Array(N), thruL = new Uint8Array(N), room = new Int16Array(N).fill(-1), i, k;
    snap.pieces.forEach(function (pc) { fillRings(site, W, H, [pc.outer.map(g)].concat((pc.holes || []).map(function (h) { return h.map(g); })), 1); });
    (snap.water || []).forEach(function (w) { var rings = typeof w[0][0] === 'number' ? [w] : w; fillRings(water, W, H, rings.map(function (r) { return r.map(g); }), 1); });
    (snap.roads || []).forEach(function (r) { var pts = (r.pts || []).map(g), rad = ((r.width || 6) / 2 + 1.5) / G, line = r.grade === 'main' ? mainL : r.grade === 'through' ? thruL : null;
      for (var s = 0; s + 1 < pts.length; s++) { stampSeg(road, W, H, pts[s], pts[s + 1], rad, 1); if (line) stampSeg(line, W, H, pts[s], pts[s + 1], 0.8, 1); } });
    var tmp = new Uint8Array(N), rooms = [];
    F.cellPolys.forEach(function (cp, ci) { tmp.fill(0); fillRings(tmp, W, H, [cp.poly.map(g)], 1); var n = 0; for (i = 0; i < N; i++) if (tmp[i] && site[i] && room[i] < 0) n++;
      if (n * G * G <= 600) return; var id = rooms.length; rooms.push({ cell: ci, a: n * G * G, tower: false }); for (i = 0; i < N; i++) if (tmp[i] && site[i] && room[i] < 0) room[i] = id; });
    var deck = new Uint8Array(N); for (i = 0; i < N; i++) deck[i] = site[i] && room[i] < 0 ? 1 : 0;
    var towers = (F.towers || []).map(function (t) { return [t[0], t[1]]; });
    var ptowers = (F.towers || []).map(function (t) { return { x: t[0], y: t[1], r: (t[2] || 24) * (t[5] || 1), top: t[3] || 178.5 }; });   // (15 Dec 2026, late) the planting towers as Structure Studio has them: radius × scale, top (24 × 1.03 m, 178.5 m); the annealing took 24 m and 170 m
    towers.forEach(function (t) { var c = g(t), r = 42 / G; for (var y = Math.max(0, Math.floor(c[1] - r)); y <= Math.min(H - 1, c[1] + r); y++) for (var x = Math.max(0, Math.floor(c[0] - r)); x <= Math.min(W - 1, c[0] + r); x++) { var id = room[y * W + x]; if (id >= 0 && Math.hypot(x + 0.5 - c[0], y + 0.5 - c[1]) <= r) rooms[id].tower = true; } });
    var dWater = edt(water, W, H), dDeck = edt(deck, W, H), dRoad = edt(road, W, H), dMain = edt(mainL, W, H), dThru = edt(thruL, W, H);
    function dTower(x, y) { var d = Infinity; for (var t = 0; t < towers.length; t++) d = Math.min(d, Math.hypot(x - towers[t][0], y - towers[t][1])); return d; }
    // parcels: what is left of a cell between the streets and the water
    var label = new Int32Array(N).fill(-1), parcels = [], stack = new Int32Array(N);
    for (var s0 = 0; s0 < N; s0++) { if (label[s0] !== -1 || room[s0] < 0 || road[s0] || water[s0] || rooms[room[s0]].tower) continue;
      var rid = room[s0], id = parcels.length, cells = [], top = 0; stack[top++] = s0; label[s0] = id;
      while (top) { var c = stack[--top]; cells.push(c); var cx = c % W, cy = (c / W) | 0, nb = [cx > 0 ? c - 1 : -1, cx < W - 1 ? c + 1 : -1, cy > 0 ? c - W : -1, cy < H - 1 ? c + W : -1];
        for (k = 0; k < 4; k++) { var m = nb[k]; if (m >= 0 && label[m] === -1 && room[m] === rid && !road[m] && !water[m]) { label[m] = id; stack[top++] = m; } } }
      if (cells.length * G * G <= 400) { for (k = 0; k < cells.length; k++) label[cells[k]] = -2; continue; }
      var sx = 0, sy = 0, bx0 = W, by0 = H, bx1 = 0, by1 = 0, mw = Infinity, mm = Infinity, mt = Infinity;
      for (k = 0; k < cells.length; k++) { c = cells[k]; cx = c % W; cy = (c / W) | 0; sx += cx; sy += cy; if (cx < bx0) bx0 = cx; if (cx > bx1) bx1 = cx; if (cy < by0) by0 = cy; if (cy > by1) by1 = cy; if (dWater[c] < mw) mw = dWater[c]; if (dMain[c] < mm) mm = dMain[c]; if (dThru[c] < mt) mt = dThru[c]; }
      sx /= cells.length; sy /= cells.length; var best = cells[0], bd = Infinity; for (k = 0; k < cells.length; k++) { c = cells[k]; var dd = Math.hypot(c % W - sx, ((c / W) | 0) - sy); if (dd < bd) { bd = dd; best = c; } }
      var px = ox + (best % W + 0.5) * G, py = oy + (((best / W) | 0) + 0.5) * G;
      parcels.push({ id: id, room: rid, cells: Int32Array.from(cells), a: cells.length * G * G, x: px, y: py, dT: dTower(px, py), dW: Math.max(0, mw - G / 2), dMain: Math.max(0, mm - G / 2), dThru: Math.max(0, mt - G / 2), box: [bx0, by0, bx1, by1] }); }
    for (i = 0; i < N; i++) if (label[i] === -2) label[i] = -1;
    // neighbours: two parcels both within 8 m of one cell between them
    var near = parcels.map(function () { return new Set(); }), R = 4, seen = [];
    for (var y = R; y < H - R; y++) for (var x = R; x < W - R; x++) { i = y * W + x; if (label[i] >= 0 || !site[i]) continue; seen.length = 0;
      for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) { var l = label[i + dy * W + dx]; if (l >= 0 && seen.indexOf(l) < 0) seen.push(l); }
      for (var a = 0; a < seen.length; a++) for (var b = a + 1; b < seen.length; b++) { near[seen[a]].add(seen[b]); near[seen[b]].add(seen[a]); } }
    // the walkway graph: how much passes through each node (betweenness), weighted by length
    var P = F.nodeP.map(function (p) { return [p[0], p[1]]; }), adj = P.map(function () { return []; });
    F.edges.forEach(function (e) { var w = Math.hypot(P[e.a][0] - P[e.b][0], P[e.a][1] - P[e.b][1]); adj[e.a].push([e.b, w]); adj[e.b].push([e.a, w]); });
    var bc = new Float64Array(P.length);
    for (var s = 0; s < P.length; s++) { var dist = new Float64Array(P.length).fill(Infinity), sig = new Float64Array(P.length), pred = P.map(function () { return []; }), order = [], done = new Uint8Array(P.length); dist[s] = 0; sig[s] = 1;
      for (;;) { var u = -1, du = Infinity; for (k = 0; k < P.length; k++) if (!done[k] && dist[k] < du) { du = dist[k]; u = k; } if (u < 0) break; done[u] = 1; order.push(u);
        adj[u].forEach(function (e) { var nd = du + e[1]; if (nd < dist[e[0]] - 1e-9) { dist[e[0]] = nd; sig[e[0]] = sig[u]; pred[e[0]] = [u]; } else if (Math.abs(nd - dist[e[0]]) <= 1e-9) { sig[e[0]] += sig[u]; pred[e[0]].push(u); } }); }
      var del = new Float64Array(P.length); for (k = order.length - 1; k >= 0; k--) { var wn = order[k]; pred[wn].forEach(function (v) { del[v] += sig[v] / sig[wn] * (1 + del[wn]); }); if (wn !== s) bc[wn] += del[wn]; } }
    var bmax = 0; for (k = 0; k < P.length; k++) if (bc[k] > bmax) bmax = bc[k];
    var nodes = P.map(function (p, k) { var c = g(p), ix = Math.floor(c[0]), iy = Math.floor(c[1]); if (ix < 0 || iy < 0 || ix >= W || iy >= H || !site[iy * W + ix]) return null;
      var acc = dMain[iy * W + ix] < 70 ? 1 : dThru[iy * W + ix] < 45 ? 0.6 : 0.25, r = 150 / G, n = 0, on = 0;
      for (var y = Math.max(0, Math.floor(iy - r)); y <= Math.min(H - 1, iy + r); y++) for (var x = Math.max(0, Math.floor(ix - r)); x <= Math.min(W - 1, ix + r); x++) if (Math.hypot(x - ix, y - iy) <= r) { n++; if (label[y * W + x] >= 0) on++; }
      return { k: k, p: p, bc: bmax ? bc[k] / bmax : 0, acc: acc, land: n ? on / n : 0 }; }).filter(Boolean);
    var siteA = 0; for (i = 0; i < N; i++) siteA += site[i]; siteA *= G * G;
    // (12 Dec 2026) the carriageway's edge, exactly: for each cell the distance (m) from the nearest carriageway (negative on it), each street the exact
    //   nearest of its own segments, two streets joined by a smooth minimum (the kerb's radius at a junction, DEF.street.corner); only near the streets.
    //   The parcels, the footway and the verges are drawn to it, so their edge runs with the street and not in steps of the 2 m grid.
    var edge = new Float32Array(N).fill(1e9), tmpE = new Float32Array(N).fill(1e9), seen = [], KR = DEF.street.corner, REACH = DEF.street.footway + 8;
    var band = new Uint8Array(N), TE = snap.trunkEdge || [];   // (15 Dec 2026) the trunk road's footway is drawn between the carriageway and the pieces too, where the site is not
    // a street that ends on another street running through (a T junction): its end is flat. Where streets only meet end to end nothing would cover the junction behind a flat end, so those keep their round ends
    var RS = (snap.roads || []).filter(function (r) { return r.pts && r.pts.length > 1; }), joined = function (p, self) { return RS.some(function (o) { if (o === self) return false; var Q = o.pts, h2 = (o.width || 6.5) / 2;
      if (Math.hypot(Q[0][0] - p[0], Q[0][1] - p[1]) < h2 || Math.hypot(Q[Q.length - 1][0] - p[0], Q[Q.length - 1][1] - p[1]) < h2) return false;
      for (var i = 0; i + 1 < Q.length; i++) { var a = Q[i], b = Q[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)); if (Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) < 1) return true; } return false; }); };
    (snap.roads || []).concat(snap.trunkEdge || []).forEach(function (r) { var P = r.pts || [], h = (r.width || 6.5) / 2;   // (15 Dec 2026) the trunk road's carriageways too: a footway along it, corners where a street joins it
      // (15 Dec 2026) a street that ends at a junction ends flat there, not in a half circle: the half circle reached the far kerb of the street it joins and the corner's smoothing pushed that kerb out
      var isT = TE.indexOf(r) >= 0, flat0 = P.length > 1 && !isT && joined(P[0], r), flat1 = P.length > 1 && !isT && joined(P[P.length - 1], r), n0 = P.length > 1 ? [P[1][0] - P[0][0], P[1][1] - P[0][1]] : null, n1 = P.length > 1 ? [P[P.length - 2][0] - P[P.length - 1][0], P[P.length - 2][1] - P[P.length - 1][1]] : null;
      var nearE = h + REACH, behind = function (px, py) { return (flat0 && Math.hypot(px - P[0][0], py - P[0][1]) < nearE && (px - P[0][0]) * n0[0] + (py - P[0][1]) * n0[1] < 0) || (flat1 && Math.hypot(px - P[P.length - 1][0], py - P[P.length - 1][1]) < nearE && (px - P[P.length - 1][0]) * n1[0] + (py - P[P.length - 1][1]) * n1[1] < 0); };   // just behind a flat end: none of this street's segments counts there
      for (var s = 0; s + 1 < P.length; s++) { var a = P[s], b = P[s + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, m = h + REACH;
        var xa = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m - ox) / G)), xb = Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) + m - ox) / G)), ya = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m - oy) / G)), yb = Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + m - oy) / G));
        for (var y = ya; y <= yb; y++) for (var x = xa; x <= xb; x++) { var px = ox + (x + 0.5) * G, py = oy + (y + 0.5) * G, tr = ((px - a[0]) * dx + (py - a[1]) * dy) / L2, t = Math.max(0, Math.min(1, tr)), d = Math.hypot(a[0] + t * dx - px, a[1] + t * dy - py) - h, c = y * W + x;
          if (behind(px, py)) continue;
          if (d < REACH && d < tmpE[c]) { if (tmpE[c] === 1e9) seen.push(c); tmpE[c] = d; } if (d < DEF.street.footway + G && (isT || !site[c])) band[c] = 1; } }   // (15 Dec 2026, late) a street's footway beyond the pieces too: in the gap where it runs to the trunk road, along the site's edge, round a round end (a flat end has none behind it)
      seen.forEach(function (c) { var e0 = edge[c], e1 = tmpE[c], hh = Math.max(KR - Math.abs(e0 - e1), 0) / KR; edge[c] = Math.min(e0, e1) - hh * hh * KR / 4; tmpE[c] = 1e9; }); seen.length = 0; });
    // (15 Dec 2026) the junctions' larger corners (engine/site.js lays them, snap.cornerPolys): carriageway too, so the footway and the parcels go round them
    (snap.cornerPolys || []).forEach(function (Rg) { if (!Rg || Rg.length < 3) return; var b = [Infinity, Infinity, -Infinity, -Infinity]; Rg.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
      var xa = Math.max(0, Math.floor((b[0] - REACH - ox) / G)), xb = Math.min(W - 1, Math.ceil((b[2] + REACH - ox) / G)), ya = Math.max(0, Math.floor((b[1] - REACH - oy) / G)), yb = Math.min(H - 1, Math.ceil((b[3] + REACH - oy) / G));
      for (var y = ya; y <= yb; y++) for (var x = xa; x <= xb; x++) { var px = ox + (x + 0.5) * G, py = oy + (y + 0.5) * G, din = false, dm = Infinity;
        for (var i = 0, j = Rg.length - 1; i < Rg.length; j = i++) { var a = Rg[j], c2 = Rg[i]; if ((c2[1] > py) !== (a[1] > py) && px < (a[0] - c2[0]) * (py - c2[1]) / (a[1] - c2[1]) + c2[0]) din = !din;
          var dx = c2[0] - a[0], dy = c2[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L2)); dm = Math.min(dm, Math.hypot(a[0] + t * dx - px, a[1] + t * dy - py)); }
        var dd = din ? -dm : dm, cc = y * W + x; if (dd < REACH && dd < edge[cc]) edge[cc] = dd; } });
    var rings = rooms.map(function (r) { return ring(F.cellPolys[r.cell].poly); });   // (14 Dec 2026) each room's own outline, for drawing its parcels' edges exactly
    var wIx = waterIndex(snap, ox, oy, W, H, water), wSD = wIx.field();   // (15 Dec 2026) the water's edge read exactly (waterIndex, below)
    return { G: G, ox: ox, oy: oy, W: W, H: H, site: site, water: water, waterIx: wIx, waterSD: wSD, road: road, deck: deck, room: room, rooms: rooms, rings: rings, label: label, parcels: parcels, near: near, towers: towers, ptowers: ptowers, nodes: nodes,
      dWater: dWater, dDeck: dDeck, dRoad: dRoad, siteA: siteA, edge: edge, band: band, attractors: (snap.attractors || []).filter(function (a) { return isFinite(a.x) && isFinite(a.y); }), landA: parcels.reduce(function (s, u) { return s + u.a; }, 0), sd: [] }; }

  // signed distance of a parcel in its own window (positive inside), smoothed; pad cells of margin
  function sdOf(B, p) { if (B.sd[p.id]) return B.sd[p.id]; var pad = 10, i0 = Math.max(0, p.box[0] - pad), j0 = Math.max(0, p.box[1] - pad), i1 = Math.min(B.W - 1, p.box[2] + pad), j1 = Math.min(B.H - 1, p.box[3] + pad), w = i1 - i0 + 1, h = j1 - j0 + 1, m = new Uint8Array(w * h), o = new Uint8Array(w * h), k;
    for (k = 0; k < p.cells.length; k++) { var c = p.cells[k]; m[(((c / B.W) | 0) - j0) * w + (c % B.W - i0)] = 1; } for (k = 0; k < w * h; k++) o[k] = m[k] ? 0 : 1;
    var din = edt(o, w, h), dout = edt(m, w, h), f = new Float32Array(w * h), mx = 0, am = 0; for (k = 0; k < w * h; k++) f[k] = m[k] ? din[k] - G / 2 : -(dout[k] - G / 2); blur(f, w, h, 2);
    exact(B, f, w, h, i0, j0, [p.room]);
    for (k = 0; k < w * h; k++) if (f[k] > mx) { mx = f[k]; am = k; }
    return (B.sd[p.id] = { f: f, w: w, h: h, i0: i0, j0: j0, x0: B.ox + (i0 + 0.5) * G, y0: B.oy + (j0 + 0.5) * G, max: mx, ax: B.ox + (i0 + am % w + 0.5) * G, ay: B.oy + (j0 + ((am / w) | 0) + 0.5) * G }); }
  // (14 Dec 2026) a parcel's field drawn exactly. Its edge is the nearest of three: its room's own outline (the room polygon Structure Studio drew),
  //   the footway's outer edge (B.edge − footway), and the water and the site's own line (from the grid, as before); where the room's line meets the
  //   street the corner is rounded by DEF.street.lot. All three are exact distances, so the edge has no step of the grid in it. Before (12 Dec) the
  //   field near a street was swapped for the street's distance in the parcel's own cells only, and changed sign at the cell beside them: a 2 m stair.
  //   f: the field of the mask on a window w × h of the grid from (i0, j0), blurred; ids: the rooms whose outlines bound it (their union).
  //   The mask's own field plus 3 m keeps the other pieces of the same room, across a street (at least 9.5 m away), out of this one.
  function ring(P) { var n = P.length, p = new Float64Array(2 * n), bb = [Infinity, Infinity, -Infinity, -Infinity], i, q;
    for (i = 0; i < n; i++) { p[2 * i] = P[i][0]; p[2 * i + 1] = P[i][1]; if (P[i][0] < bb[0]) bb[0] = P[i][0]; if (P[i][0] > bb[2]) bb[2] = P[i][0]; if (P[i][1] < bb[1]) bb[1] = P[i][1]; if (P[i][1] > bb[3]) bb[3] = P[i][1]; }
    var BS = 4, rows = []; for (q = 0; q <= Math.ceil((bb[3] - bb[1]) / BS); q++) rows.push([]);
    for (i = 0; i < n; i++) { var ya = p[2 * i + 1], yb = p[2 * ((i + 1) % n) + 1]; for (q = Math.floor((Math.min(ya, yb) - bb[1]) / BS); q <= Math.floor((Math.max(ya, yb) - bb[1]) / BS); q++) rows[q].push(i); }
    return { p: p, n: n, bb: bb, BS: BS, rows: rows }; }
  function ringSD(R, list, x, y) { var P = R.p, n = R.n, d = Infinity, q, s, a, b;
    for (q = 0; q < list.length; q++) { s = list[q]; var ax = P[2 * s], ay = P[2 * s + 1], bx = P[2 * ((s + 1) % n)], by = P[2 * ((s + 1) % n) + 1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-12, t = ((x - ax) * dx + (y - ay) * dy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; var ex = ax + t * dx - x, ey = ay + t * dy - y, e2 = ex * ex + ey * ey; if (e2 < d) d = e2; }
    var ins = false, row = Math.floor((y - R.bb[1]) / R.BS), L2 = row >= 0 && row < R.rows.length ? R.rows[row] : [];   // inside: the crossings of a ray to +x, from the edges in this row of the outline
    for (q = 0; q < L2.length; q++) { s = L2[q]; a = P[2 * s + 1]; b = P[2 * ((s + 1) % n) + 1]; if ((a > y) !== (b > y) && x < P[2 * s] + (y - a) * (P[2 * ((s + 1) % n)] - P[2 * s]) / (b - a)) ins = !ins; }
    d = Math.sqrt(d); return ins ? d : -d; }
  // (15 Dec 2026) the water read exactly. The grid above says which cells are water (for the parcels and every count), but a stream 3-6 m wide on a
  //   2 m grid has an edge of 2 m steps, and so had the parcels beside it. Here the edge is the water's own outline: at(x, y) is the signed distance to
  //   it (positive in the water), from the outline's segments within 8 m (a hash of 8 m buckets) and a crossing count for inside; beyond 8 m of any
  //   outline the grid says which side, as ±8. A stream narrower than WATER_MIN (2 m, by its mean width: twice its area over its perimeter) is widened
  //   to it, so that it is drawn as one line, not a row of beads. field(): at() at every cell's centre (B.waterSD), for the parcels' edges.
  var WATER_MIN = 2, WATER_BK = 8, WATER_CAP = 8;
  function inRing(R, x, y) { var P = R.p, n = R.n, ins = false, row = Math.floor((y - R.bb[1]) / R.BS), L2 = row >= 0 && row < R.rows.length ? R.rows[row] : [], q, s, a, b;
    for (q = 0; q < L2.length; q++) { s = L2[q]; a = P[2 * s + 1]; b = P[2 * ((s + 1) % n) + 1]; if ((a > y) !== (b > y) && x < P[2 * s] + (y - a) * (P[2 * ((s + 1) % n)] - P[2 * s]) / (b - a)) ins = !ins; } return ins; }
  function waterIndex(snap, ox, oy, W, H, water) { var BK = WATER_BK, CAP = WATER_CAP, BW = Math.ceil(W * G / BK) + 1, BH = Math.ceil(H * G / BK) + 1, bins = new Array(BW * BH), polys = [];
    // (16 Dec 2026) the outlines' corners are rounded first (Chaikin, twice: each corner cut a quarter of its sides, at most 3 m): a loop site's water comes in long
    //   straight pieces with sharp corners. At most 3 m, so the parcels (drawn up to 3 m past their cells) still reach it; the grid (which cells are water) is not changed
    function chaikin(r) { var o = r; for (var it = 0; it < 2; it++) { var q = []; for (var i = 0; i < o.length; i++) { var a = o[i], b = o[(i + 1) % o.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(0.25, 3 / L); q.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], [b[0] - t * (b[0] - a[0]), b[1] - t * (b[1] - a[1])]); } o = q; } return o; }
    (snap.water || []).forEach(function (w) { var rr = (typeof w[0][0] === 'number' ? [w] : w).filter(function (r) { return r && r.length > 2; }).map(chaikin); if (!rr.length) return; var A = 0, L = 0;
      var R = rr.map(function (r, ri) { var a = 0; for (var i = 0; i < r.length; i++) { var p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; L += Math.hypot(q[0] - p[0], q[1] - p[1]); } A += (ri ? -1 : 1) * Math.abs(a) / 2; return ring(r); });
      polys.push({ R: R, delta: L > 0 ? Math.max(0, (WATER_MIN - 2 * Math.max(A, 0) / L) / 2) : 0 }); });   // the outer ring and its holes: inside is an odd count over them
    polys.forEach(function (po, pi) { po.R.forEach(function (R, ri) { var P = R.p; for (var s = 0; s < R.n; s++) { var t = (s + 1) % R.n, xa = Math.min(P[2 * s], P[2 * t]), xb = Math.max(P[2 * s], P[2 * t]), ya = Math.min(P[2 * s + 1], P[2 * t + 1]), yb = Math.max(P[2 * s + 1], P[2 * t + 1]);
      var i0 = Math.max(0, Math.floor((xa - ox) / BK)), i1 = Math.min(BW - 1, Math.floor((xb - ox) / BK)), j0 = Math.max(0, Math.floor((ya - oy) / BK)), j1 = Math.min(BH - 1, Math.floor((yb - oy) / BK));
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) { var b = j * BW + i; (bins[b] || (bins[b] = [])).push(pi, ri, s); } } }); });
    var dIn = null; function deep(c) { if (!dIn) { var o = new Uint8Array(W * H); for (var k = 0; k < W * H; k++) o[k] = water[k] ? 0 : 1; dIn = edt(o, W, H); } return water[c] && dIn[c] > 6; }
    var dm = new Float64Array(polys.length).fill(Infinity), seen = [];
    function at(x, y) { var bi = Math.floor((x - ox) / BK), bj = Math.floor((y - oy) / BK), ci = Math.min(W - 1, Math.max(0, Math.floor((x - ox) / G))), cj = Math.min(H - 1, Math.max(0, Math.floor((y - oy) / G))), c = cj * W + ci, n = 0, q, best;
      for (var j = Math.max(0, bj - 1); j <= Math.min(BH - 1, bj + 1); j++) for (var i = Math.max(0, bi - 1); i <= Math.min(BW - 1, bi + 1); i++) { var L2 = bins[j * BW + i]; if (!L2) continue;
        for (q = 0; q < L2.length; q += 3) { var pi = L2[q], R = polys[pi].R[L2[q + 1]], P = R.p, s = L2[q + 2], t = (s + 1) % R.n, ax = P[2 * s], ay = P[2 * s + 1], dx = P[2 * t] - ax, dy = P[2 * t + 1] - ay, l2 = dx * dx + dy * dy || 1e-12, u = ((x - ax) * dx + (y - ay) * dy) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u;
          var ex = ax + u * dx - x, ey = ay + u * dy - y, e2 = ex * ex + ey * ey; if (dm[pi] === Infinity) seen[n++] = pi; if (e2 < dm[pi]) dm[pi] = e2; } }
      best = n ? (water[c] && deep(c) ? CAP : -CAP) : (water[c] ? CAP : -CAP);
      for (q = 0; q < n; q++) { var p2 = seen[q], po = polys[p2], d = Math.min(CAP, Math.sqrt(dm[p2])), ins = false; dm[p2] = Infinity; for (var r = 0; r < po.R.length; r++) if (inRing(po.R[r], x, y)) ins = !ins; var v = (ins ? d : -d) + po.delta; if (v > best) best = v; }
      return best; }
    function near(c) { var x = ox + (c % W + 0.5) * G, y = oy + (((c / W) | 0) + 0.5) * G, bi = Math.floor((x - ox) / BK), bj = Math.floor((y - oy) / BK); for (var j = Math.max(0, bj - 1); j <= Math.min(BH - 1, bj + 1); j++) for (var i = Math.max(0, bi - 1); i <= Math.min(BW - 1, bi + 1); i++) if (bins[j * BW + i]) return true; return false; }
    function field() { var f = new Float32Array(W * H); for (var c = 0; c < W * H; c++) f[c] = near(c) ? at(ox + (c % W + 0.5) * G, oy + (((c / W) | 0) + 0.5) * G) : (water[c] ? CAP : -CAP); return f; }
    return { at: at, field: field, polys: polys.length }; }
  function exact(B, f, w, h, i0, j0, ids) { if (!B.rings) return f; var FW = DEF.street.footway, KC = DEF.street.lot, N = w * h, o = new Uint8Array(N), no = new Uint8Array(N), all = 1, k, c, r, q;
    var WS = B.waterSD, wet = 0; for (k = 0; k < N; k++) { c = (j0 + ((k / w) | 0)) * B.W + i0 + k % w; o[k] = B.site[c] && (WS || !B.water[c]) ? 1 : 0; no[k] = 1 - o[k]; if (!o[k]) all = 0; if (WS && WS[c] > -WATER_CAP + 0.5) wet = 1; }
    var fo = null; if (!all || wet) { var din = edt(no, w, h), dout = edt(o, w, h); fo = new Float32Array(N); for (k = 0; k < N; k++) fo[k] = o[k] ? din[k] - G / 2 : -(dout[k] - G / 2); blur(fo, w, h, 2);
      // (15 Dec 2026) the water's edge exactly (B.waterSD), not the grid's: the parcel runs 0.6 m under the water, which is drawn over it, so no ground shows between
      if (WS) for (k = 0; k < N; k++) { c = (j0 + ((k / w) | 0)) * B.W + i0 + k % w; if (WS[c] > -WATER_CAP + 0.5) fo[k] = Math.min(fo[k], 0.6 - WS[c]); } }
    var x0 = B.ox + (i0 + 0.5) * G, y0 = B.oy + (j0 + 0.5) * G, X1 = x0 + w * G, Y1 = y0 + h * G, M = 8;
    var R = ids.map(function (id) { return B.rings[id]; }).filter(function (R) { return R && R.bb[0] < X1 + M && R.bb[2] > x0 - M && R.bb[1] < Y1 + M && R.bb[3] > y0 - M; });
    var segs = R.map(function (R) { var out = [], P = R.p; for (var s = 0; s < R.n; s++) { var t = (s + 1) % R.n; if (Math.max(P[2 * s], P[2 * t]) < x0 - M || Math.min(P[2 * s], P[2 * t]) > X1 + M || Math.max(P[2 * s + 1], P[2 * t + 1]) < y0 - M || Math.min(P[2 * s + 1], P[2 * t + 1]) > Y1 + M) continue; out.push(s); } return out; });
    for (k = 0; k < N; k++) { var fk = f[k], d = fk;
      if (R.length && fk > -6 && fk < 6) { var x = x0 + (k % w) * G, y = y0 + ((k / w) | 0) * G, best = -Infinity; for (r = 0; r < R.length; r++) { var bb = R[r].bb; if (x < bb[0] - M || x > bb[2] + M || y < bb[1] - M || y > bb[3] + M) continue; q = ringSD(R[r], segs[r], x, y); if (q > best) best = q; } if (best > -Infinity) d = best; }
      c = (j0 + ((k / w) | 0)) * B.W + i0 + k % w; var e = B.edge ? B.edge[c] - FW : 1e9, hh = Math.max(KC - Math.abs(d - e), 0) / KC, v = Math.min(d, e) - hh * hh * KC / 4;
      v = Math.min(v, fk + 3); if (fo && fo[k] < v) v = fo[k]; f[k] = v; }
    return f; }
  function samp(S, x, y) { var u = (x - S.x0) / G, v = (y - S.y0) / G, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= S.w - 1 || j >= S.h - 1) return -50; var a = u - i, b = v - j, k = j * S.w + i;
    return (S.f[k] * (1 - a) + S.f[k + 1] * a) * (1 - b) + (S.f[k + S.w] * (1 - a) + S.f[k + S.w + 1] * a) * b; }

  // ---- step 1: uses ------------------------------------------------------------------------------------------
  /* Three questions, one rule each.
     Where: a settlement centre is a walkway node that most routes pass, near a main street, with land round it, no closer to
       another than the spacing; the planting towers are centres too. Every parcel belongs to its nearest centre.
     How large: the city land of settlement c is in proportion to  land_c * (0.12 + pull_c) ^ conc,  where pull comes from the
       attractors the tensor field was drawn with (a main one counts in full, a secondary one seven tenths, falling with distance).
       conc 0: every settlement equally dense; higher: the settlements near the attractors are larger.
     What: inside a settlement the nearest parcels are taken until its city land is reached; housing chooses 85% of its parcels first, then
       parks, commerce and offices (10 Dec 2026: housing was what the others left, so what it was set to keep near had no say), each by
       what it follows, a parcel beside its own kind first (clump); what they leave is housing too. What no settlement takes is farmland.
       A park or shops with a quota but no free parcel of a fitting size take the parcel nearest in size, from the housing if need be. The shares are then brought to their targets by passing a use's outermost parcels to the use that is
       short. Last the strays: a parcel with no neighbour of its own kind changes places with a parcel of like size where both
       then sit beside their own (farmland shut in by the city always; the others by the share clump gives); one still alone, if
       small and not a park, joins the use around it (11 Dec 2026). No random numbers. */
  var FOLLOW = ['centre', 'main', 'sec', 'road', 'water', 'outer', 'even'], URBAN = ['housing', 'public', 'office', 'commercial'];
  function neighbours(B) { if (B.nb) return B.nb; var W = B.W, H = B.H, lab = B.label, nb = B.parcels.map(function () { return []; }), seen = new Set(), S = 7, off = [[S, 0], [0, S], [S, S], [S, -S]];   // parcels within 14 m of each other, across a street or a walkway
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var a = lab[y * W + x]; if (a < 0) continue; for (var k = 0; k < 4; k++) { var xx = x + off[k][0], yy = y + off[k][1]; if (xx >= W || yy >= H || yy < 0) continue; var b = lab[yy * W + xx];
      if (b >= 0 && b !== a) { var key = a < b ? a * 65536 + b : b * 65536 + a; if (!seen.has(key)) { seen.add(key); nb[a].push(b); nb[b].push(a); } } } }
    return (B.nb = nb); }
  // how far each parcel is from the edge of the trunk road. The road is what engine/site.js finds between the pieces of the site (CSSite.trunk); whoever
  //   builds the base hands it over as B.trunkRuns, so the zoning and the drawing follow one and the same road. null where the site has none.
  function trunkOf(B) { if (B.dTr !== undefined) return B.dTr; var R = (B.trunkRuns || []).filter(function (r) { return r.pts && r.pts.length > 1; }); if (!R.length) return (B.dTr = null);
    function dist(x, y) { var m = Infinity; for (var r = 0; r < R.length; r++) { var P = R[r].pts, hw = (R[r].width || 12) / 2 + (R[r].verge || 0);   /* a verge between the road and the site counts as the road's: the parcel at the site's edge fronts it */ for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9))), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - hw; if (d < m) m = d; } } return m; }
    return (B.dTr = B.parcels.map(function (u) { if (dist(u.x, u.y) > 600) return Infinity; var m = Infinity; for (var a = 0; a < u.cells.length; a += 3) { var c = u.cells[a], d = dist(B.ox + (c % B.W + 0.5) * G, B.oy + (((c / B.W) | 0) + 0.5) * G); if (d < m) m = d; } return Math.max(0, m); })); }
  // 11 Dec 2026: the pull of the trunk road chosen for the site and the shares on screen. Every tenth from 0 to 1 is tried; the one with the most of the commerce on
  //   the road (within 30 m of it) wins, among those that keep every share within 0.8 points after the parks; a tie goes to the smaller pull. null: no trunk road.
  function trunkAuto(B, Zin, Kin) { if (!trunkOf(B)) return null; var d = B.dTr, best = null, tries = [];
    for (var i = 0; i <= 10; i++) { var t = i / 10, Zo = merge(Zin || {}, { trunk: t }); delete Zo.from; var Z = zoneOnce(B, Zo, 0, false), K = parks(B, Z, Kin), on = 0, all = 0, err = 0;   /* the corridor is chosen on the plan without main park and station quarter */
      B.parcels.forEach(function (u, k) { if (Z.z[k] === 'commercial') { all += u.a; if (d[k] < 30) on += u.a; } }); URBAN.forEach(function (u) { err = Math.max(err, Math.abs(K.shares[u] - Z.target[u])); });
      var r = { trunk: t, onRoad: all ? on / all : 0, err: err }; tries.push(r); if (err <= 0.008 && (!best || r.onRoad > best.onRoad + 1e-9)) best = r; }
    if (!best) best = tries.reduce(function (a, b) { return b.err < a.err ? b : a; }); return { trunk: best.trunk, onRoad: best.onRoad, tries: tries }; }
  // (12 Dec 2026) zone: the plan as it was, then with one main park, then with the station quarter; each kept only where it does what it is for
  //   (the largest park larger; offices and shops nearer the station, none of them fewer within near.within). Carried on (Z.from), neither is tried again.
  function zone(B, Zin) { var Z = merge(DEF.zone, Zin), U = B.parcels, n = U.length;
    if (Z.from && Z.from.length === n) { var Rc = zoneOnce(B, Zin, 0, false); Rc.used = { mainPark: false, quarter: false }; return Rc; }
    function biggest(z) { var seen = new Uint8Array(n), mx = 0; for (var s0 = 0; s0 < n; s0++) { if (seen[s0] || z[s0] !== 'public') continue; var a0 = 0, st = [s0]; seen[s0] = 1;
        while (st.length) { var q0 = st.pop(); a0 += U[q0].a; B.near[q0].forEach(function (b0) { if (!seen[b0] && z[b0] === 'public') { seen[b0] = 1; st.push(b0); } }); } if (a0 > mx) mx = a0; } return mx; }
    var S = Z.station, W8 = Z.near.within, near = !!S && U.some(function (u) { return Math.hypot(u.x - S.x, u.y - S.y) <= W8; });
    function within(z, use) { var a0 = 0, b0 = 0; U.forEach(function (u, k) { if (z[k] !== use) return; b0 += u.a; if (Math.hypot(u.x - S.x, u.y - S.y) <= W8) a0 += u.a; }); return b0 ? a0 / b0 : 0; }
    // (16 Dec 2026) why: for each rule tried, what it was measured by, for the panel to say whether it is used and why not
    var R = zoneOnce(B, Zin, 0, false), mp = false, qu = false, e = 1e-9, why = { mainPark: { tried: Z.mainPark > 0 }, quarter: { tried: !!(near && Z.quarter), station: !!S, near: near }, local: { tried: !!(Z.local && Z.local.to > 0) } };
    // (17 Dec 2026) tried at its share, then 5 points more: at 25 / 16 / 7 / 7 Station P2's main park at 40% made the largest park no larger (6.2 ha both ways)
    //   and was not used; at 45% it is 9.9 ha. The first that makes the largest park larger is kept (45% everywhere left Croydon two strays it had not had)
    if (Z.mainPark > 0) { var bA = biggest(R.z); why.mainPark.before = bA; why.mainPark.after = bA;
      for (var mt = 0; mt < 2 && !mp; mt++) { var mS = Math.min(0.9, Z.mainPark + 0.05 * mt), R2 = zoneOnce(B, Zin, mS, false), bB = biggest(R2.z); if (!mt || bB > bA + e) why.mainPark.after = bB; if (bB > bA + e) { R = R2; mp = true; why.mainPark.share = mS; } } }
    if (near && Z.quarter) { var R3 = zoneOnce(B, Zin, mp ? why.mainPark.share : 0, true), o0 = within(R.z, 'office'), c0 = within(R.z, 'commercial'), o1 = within(R3.z, 'office'), c1 = within(R3.z, 'commercial');
      why.quarter.office = [o0, o1]; why.quarter.shops = [c0, c1]; why.quarter.park = mp ? biggest(R3.z) / Math.max(1, biggest(R.z)) : null;
      if (o1 >= o0 - e && c1 >= c0 - e && o1 + c1 > o0 + c0 + e && (!mp || biggest(R3.z) >= 0.9 * biggest(R.z))) { R = R3; qu = true; } }
    // (14 Dec 2026) the local parks: kept where at least local.gain (5 points) more of the housing has a park of 2 ha within 400 m, no more of it is left without any park in reach
    //   after step 2, the main park keeps nine tenths and, where the station quarter is used, the offices and shops within near.within of the station are no fewer
    var lp = false; if (Z.local && Z.local.to > 0) { var R4 = zoneOnce(B, Zin, mp ? why.mainPark.share : 0, qu, true); why.local.moved = R4.localMoved; why.local.share = [localShare(B, R.z), localShare(B, R4.z)]; why.local.gain = Z.local.gain;
      if (R4.localMoved > 0 && localShare(B, R4.z) >= localShare(B, R.z) + Z.local.gain && biggest(R4.z) >= 0.9 * biggest(R.z) && (!qu || within(R4.z, 'office') + within(R4.z, 'commercial') >= within(R.z, 'office') + within(R.z, 'commercial') - e) && parks(B, R4).park.unmet.parks <= parks(B, R).park.unmet.parks + e) { R = R4; lp = true; } }
    why.mainPark.used = mp; why.quarter.used = qu; why.local.used = lp; R.used = { mainPark: mp, quarter: qu, near: near, local: lp }; R.why = why; return R; }
  // the share of the housing with a park of DEF.parks.neigh (2 ha: the London Plan's local park) within DEF.parks.reach (400 m), centre to centre
  function localShare(B, z) { var U = B.parcels, n = U.length, seen = new Uint8Array(n), big = [], s0, hA = 0, ok = 0, R = DEF.parks.reach;
    for (s0 = 0; s0 < n; s0++) { if (seen[s0] || z[s0] !== 'public') continue; var g = [], a0 = 0, st = [s0]; seen[s0] = 1; while (st.length) { var q0 = st.pop(); g.push(q0); a0 += U[q0].a; B.near[q0].forEach(function (b0) { if (!seen[b0] && z[b0] === 'public') { seen[b0] = 1; st.push(b0); } }); } if (a0 >= DEF.parks.neigh) big = big.concat(g); }
    U.forEach(function (u, k) { if (z[k] !== 'housing') return; hA += u.a; for (var i = 0; i < big.length; i++) if (Math.hypot(u.x - U[big[i]].x, u.y - U[big[i]].y) <= R) { ok += u.a; return; } }); return hA ? ok / hA : 0; }
  function zoneOnce(B, Zin, MP, QU, LP) { var Z = merge(DEF.zone, Zin), U = B.parcels, n = U.length, i, k, c;
    var sc = B.nodes.map(function (n) { return { n: n, s: (0.3 + 0.7 * Math.sqrt(n.bc)) * (0.5 + 0.5 * n.acc) * Math.min(1, n.land / 0.45) }; }).sort(function (a, b) { return b.s - a.s; }), smax = sc.length ? sc[0].s : 0;
    var cent = B.towers.map(function (t) { return { p: t, tower: true }; });
    for (i = 0; i < sc.length && sc[i].s >= Z.cutoff * smax; i++) { var p = sc[i].n.p; if (cent.every(function (c) { return Math.hypot(p[0] - c.p[0], p[1] - c.p[1]) > Z.spacing; })) cent.push({ p: p, tower: false, score: sc[i].s }); }
    var nc = cent.length, z = new Array(n).fill('farm'), own = new Int32Array(n), dC = new Float32Array(n), nb = neighbours(B);
    U.forEach(function (u, k) { var b = 0, bd = Infinity; cent.forEach(function (c, ci) { var d = Math.hypot(u.x - c.p[0], u.y - c.p[1]); if (d < bd) { bd = d; b = ci; } }); own[k] = b;
      var c = cent[b].p, m = Infinity; for (var q = 0; q < u.cells.length; q += 3) { var id = u.cells[q], d = Math.hypot(B.ox + (id % B.W + 0.5) * G - c[0], B.oy + (((id / B.W) | 0) + 0.5) * G - c[1]); if (d < m) m = d; } dC[k] = Math.max(0, m - G); });
    // the pull of the attractors, at the centres and at the parcels; a site without attractors is drawn by its towers
    var AT = (B.attractors && B.attractors.length ? B.attractors : B.towers.map(function (t) { return { x: t[0], y: t[1], kind: 'main', reach: 230 }; }));
    function pull(x, y, main) { var v = 0; AT.forEach(function (a) { if ((a.kind === 'main') === main) v = Math.max(v, Math.exp(-Math.hypot(x - a.x, y - a.y) / (2.2 * (a.reach || 200)))); }); return v; }
    var cm = cent.map(function (c) { return pull(c.p[0], c.p[1], true); }), cs = cent.map(function (c) { return pull(c.p[0], c.p[1], false); }), att = cm.map(function (v, c) { return Math.max(v, 0.7 * cs[c]); });
    var half = cent.map(function () { return 0.5; });
    var CW = { centre: att, main: cm, sec: cs, road: half, water: half, even: half, outer: cm.map(function (v, c) { return 1 - Math.max(v, cs[c]); }) };          // how strongly a settlement draws a use
    // the trunk road as a corridor (Z.trunk 0..1; 0: it has no say). Land within 160 m of it counts as nearer its centre, so the city reaches the road; the row
    //   on the road (30 m) is for commerce and offices before housing, the row behind it for housing. A park is not kept from the road: beside water it screens it.
    var TK = Math.max(0, Math.min(1, +Z.trunk || 0)), dTr = trunkOf(B);
    if (dTr && TK > 0) for (k = 0; k < n; k++) if (dTr[k] < 160) dC[k] = Math.max(0, dC[k] - 140 * TK * (1 - dTr[k] / 160));
    function keyOf(f) { var a = new Float32Array(n); U.forEach(function (u, k) { a[k] = f === 'main' ? dC[k] - 200 * pull(u.x, u.y, true) : f === 'sec' ? dC[k] - 200 * pull(u.x, u.y, false) : f === 'road' ? Math.min(u.dMain, u.dThru * 1.5, dTr && TK > 0 ? dTr[k] / TK : Infinity) * 20 + dC[k] * 0.2 : f === 'water' ? u.dW * 20 + dC[k] * 0.2 : f === 'outer' ? -dC[k] : dC[k]; }); return a; }   // which parcel of a settlement a use takes first: the lowest
    var fol = {}, key = {}; URBAN.forEach(function (u) { fol[u] = FOLLOW.indexOf(Z.follow[u]) >= 0 ? Z.follow[u] : 'even'; key[u] = keyOf(fol[u]); });
    var STN = QU && Z.station ? Z.station : null;   // the station quarter: offices and shops rank the parcels nearer the station first
    if (STN) for (k = 0; k < n; k++) { var sp = Math.exp(-Math.hypot(U[k].x - STN.x, U[k].y - STN.y) / Z.near.reach); key.office[k] -= Z.near.office * sp; key.commercial[k] -= Z.near.commercial * sp; }
    if (dTr && TK > 0) for (k = 0; k < n; k++) { if (dTr[k] < 30) { key.housing[k] += 3000 * TK; key.commercial[k] -= 200 * TK; key.office[k] -= 80 * TK; } else if (dTr[k] < 160) key.housing[k] -= 120 * TK; }   // (11 Dec 2026: housing 260 -> 3000: choosing first, it took the row on the road before commerce could)
    var sh = {}, sum = 0; URBAN.forEach(function (u) { sh[u] = Math.max(0, +Z.share[u] || 0); sum += sh[u]; }); if (sum > 0.9) { URBAN.forEach(function (u) { sh[u] *= 0.9 / sum; }); sum = 0.9; } sh.farm = 1 - sum;
    var tot = B.landA, TOL = tolOf(B), LIM = { join: capOf(Z.lim.join, tot), scrap: capOf(Z.lim.scrap, tot), over: capOf(Z.lim.over, tot) }, land = new Float64Array(nc); for (k = 0; k < n; k++) land[own[k]] += U[k].a;
    var size = new Float64Array(nc), ss = 0; for (c = 0; c < nc; c++) { size[c] = land[c] * Math.pow(0.12 + att[c], Z.conc); ss += size[c]; } for (c = 0; c < nc; c++) size[c] /= ss || 1;
    var localMoved = 0, q = {}; URBAN.forEach(function (u) { var w = new Float64Array(nc), ws = 0; for (c = 0; c < nc; c++) { w[c] = size[c] * Math.pow(0.12 + CW[fol[u]][c], Z.conc * 1.1); ws += w[c]; } for (c = 0; c < nc; c++) w[c] = sh[u] * tot * w[c] / (ws || 1); q[u] = w; });
    for (var it = 0; it < 4; it++) { var fit = new Float64Array(nc), room = new Float64Array(nc), rs = 0, os = 0; for (c = 0; c < nc; c++) { var t = 0; URBAN.forEach(function (u) { t += q[u][c]; }); var cap = land[c] * 0.92; fit[c] = t > cap ? cap / t : 1; room[c] = Math.max(0, cap - t); rs += room[c]; os += Math.max(0, t - cap); }
      if (os < 1 || rs < 1) break; URBAN.forEach(function (u) { var moved = 0; for (c = 0; c < nc; c++) { moved += q[u][c] * (1 - fit[c]); q[u][c] *= fit[c]; } for (c = 0; c < nc; c++) q[u][c] += moved * room[c] / rs; }); }   // what a settlement cannot hold goes to those with room
    // one main park: the settlement at the best waterside takes MP of the park quota; the station quarter: the settlement with the most land within near.within
    //   of the station takes the quarter's shares of the office and commerce quotas. The others give it up in proportion. Not carried on: the plan before stays.
    function lead(u, c0, share) { var tq = 0; for (c = 0; c < nc; c++) tq += q[u][c]; var want = share * tq; if (c0 < 0 || q[u][c0] >= want) return; var rest = tq - q[u][c0], give = want - q[u][c0];
      for (c = 0; c < nc; c++) if (c !== c0) q[u][c] *= rest > 0 ? (rest - give) / rest : 0; q[u][c0] = want; }
    if (!(Z.from && Z.from.length === n)) {
      if (MP > 0) { var bc = -1, bk = Infinity; for (k = 0; k < n; k++) if (key.public[k] < bk) { bk = key.public[k]; bc = own[k]; } lead('public', bc, MP); }
      if (STN) { var qa = new Float64Array(nc), qc = -1, qm = 0; for (k = 0; k < n; k++) if (Math.hypot(U[k].x - STN.x, U[k].y - STN.y) <= Z.near.within) qa[own[k]] += U[k].a;
        for (c = 0; c < nc; c++) if (qa[c] > qm) { qm = qa[c]; qc = c; } Object.keys(Z.quarter).forEach(function (u) { if (q[u]) lead(u, qc, Z.quarter[u]); }); }
      // (14 Dec 2026) the local parks: a settlement whose park quota is local.from–local.to (1.2–2 ha) is made up to local.to, the nearest to it first,
      //   from the settlements whose quota is under local.from, each keeping local.keep (0.4 ha: a pocket park); the parks' total is the same
      if (LP && Z.local) { var LQ = Z.local, need = [], pool = 0, pq = q.public, spare = function (c1) { return pq[c1] < LQ.from ? Math.max(0, pq[c1] - LQ.keep) : 0; };
        for (c = 0; c < nc; c++) { if (pq[c] >= LQ.from && pq[c] < LQ.to) need.push(c); pool += spare(c); }
        need.sort(function (a, b) { return pq[b] - pq[a] || a - b; }); var given = 0, fill = []; need.forEach(function (c0) { var w = Math.min(LQ.to - pq[c0], q.housing[c0]); if (w > 0 && given + w <= pool + 1e-6) { given += w; fill.push([c0, w]); } });
        //   housing goes the other way, so every settlement keeps the city land its attractors gave it
        if (given > 0) { for (c = 0; c < nc; c++) { var sp0 = spare(c); if (sp0 > 0) { pq[c] -= sp0 * given / pool; q.housing[c] += sp0 * given / pool; } } fill.forEach(function (e0) { pq[e0[0]] += e0[1]; q.housing[e0[0]] -= e0[1]; }); localMoved = given; } } }
    var USES0 = URBAN.concat('farm');
    var FREE = '_', ORDER = ['public', 'housing', 'commercial', 'office'], HFIRST = 0.85;   // a settlement's city land is free until a use takes it
    // (12 Dec 2026) the park is laid out here, once: it grows as one piece from the parcel its "keeps near" puts first (the waterside, by default), through
    //   the parcels beside it, each only if it brings the park nearer its quota (and no more than LIM.over past it); a second piece starts only where the first
    //   can grow no nearer. Then housing (85% of its quota), commerce and offices choose as before. The parks step no longer grows it again.
    var PROV = 1500, provided = 0, CB = 1.5 * Z.clump * Z.clump;   // clump: what a neighbour of its own kind is worth when a use chooses its parcels (two neighbours: in full)
    function same(k, u) { var m = 0, a = nb[k]; for (var j = 0; j < a.length; j++) if (z[a[j]] === u) m++; return m; }
    // carried on (Z.from, the uses of the plan before): when only a share has moved, the parcels are not chosen afresh. The plan before is kept and the steps below
    //   (level the shares, rejoin the strays) change only what the new shares ask for: about one point of the land for one point of a share, where choosing afresh
    //   moves six to fourteen. The price is that the plan then depends on how the shares were reached; chosen afresh (no Z.from) it depends on the input alone.
    var carried = !!(Z.from && Z.from.length === n);
    if (carried) { for (k = 0; k < n; k++) z[k] = Z.from[k] === 'agripark' ? 'farm' : USES0.indexOf(Z.from[k]) >= 0 ? Z.from[k] : 'farm'; for (c = 0; c < nc; c++) { var ub = 0; URBAN.forEach(function (u) { ub += q[u][c]; }); cent[c].budget = ub; } } else
    for (c = 0; c < nc; c++) { var mine = []; for (k = 0; k < n; k++) if (own[k] === c) mine.push(k); mine.sort(function (a, b) { return dC[a] - dC[b]; });
      var urb = 0; URBAN.forEach(function (u) { urb += q[u][c]; }); var S = [], acc = 0; for (i = 0; i < mine.length && acc < urb; i++) { if (acc + U[mine[i]].a - urb > urb - acc) break; S.push(mine[i]); z[mine[i]] = FREE; acc += U[mine[i]].a; } cent[c].budget = urb;   // (11 Dec 2026: the last parcel only if it brings the settlement nearer its size)
      ORDER.forEach(function (u) { var ky = key[u], lo = Infinity, hi = -Infinity, got = 0; S.forEach(function (k) { if (ky[k] < lo) lo = ky[k]; if (ky[k] > hi) hi = ky[k]; }); var rg = hi - lo + 1;
        var QQ = q[u][c] * (u === 'housing' ? HFIRST : 1);   // housing takes 85% of its quota first; what the others leave makes up the rest
        if (u === 'public') { var near = function (got, field) { return function (k) { return (z[k] === FREE || (field && z[k] === 'farm')) && Math.abs(got + U[k].a - QQ) < Math.abs(got - QQ) && got + U[k].a - QQ <= LIM.over; }; };
          for (var pc = 0; pc < 4 && got < QQ; pc++) { var sd = S.filter(near(got)).sort(function (a, b) { return ky[a] - ky[b] || a - b; })[0]; if (sd === undefined) break;
            var piece = [sd]; z[sd] = u; got += U[sd].a;   // it may grow on into the settlement's own fields (as the park step let it): the levelling below keeps the shares
            for (var gg = 0; gg < 400 && got < QQ; gg++) { var nx = mine.filter(function (k) { return near(got, true)(k) && piece.some(function (p) { return B.near[p].has(k); }); }).sort(function (a, b) { return ky[a] - ky[b] || a - b; })[0];
              if (nx === undefined) break; z[nx] = u; got += U[nx].a; piece.push(nx); } } } else
        while (got < QQ) { var best = -1, bs = Infinity; for (var j = 0; j < S.length; j++) { var k = S[j]; if (z[k] !== FREE || got + U[k].a > QQ * 1.3 + 600) continue; var s = ky[k] - CB * rg * Math.min(1, same(k, u) / 2); if (s < bs) { bs = s; best = k; } }
          if (best < 0) break; z[best] = u; got += U[best].a; }
        // every settlement its own: where the quota is real (PROV m2 or more) but no parcel was small enough to fit it, the parcel nearest it in size is taken
        //   all the same; the shares are levelled afterwards from the settlements that have more. Parks and shops only: an office may gather in a few places.
        if (!got && u !== 'office' && u !== 'housing' && q[u][c] >= PROV) { var b1 = -1, e1 = Infinity; S.forEach(function (k) { if (z[k] !== FREE && z[k] !== 'housing') return; var e = Math.abs(U[k].a - q[u][c]) / q[u][c] + 0.25 * (ky[k] - lo) / rg; if (e < e1) { e1 = e; b1 = k; } }); if (b1 >= 0) { z[b1] = u; provided++; } } });
      S.forEach(function (k) { if (z[k] === FREE) z[k] = 'housing'; }); }   // what the others leave of a settlement's city land is housing
    function sole(k) { var u = z[k]; if (u !== 'public' && u !== 'commercial') return false; var L = byC[own[k]]; for (var j = 0; j < L.length; j++) if (L[j] !== k && z[L[j]] === u) return false; return true; }   // the one park, or the one parcel of shops, of its settlement: it stays
    var byC = cent.map(function () { return []; }), rgk = {}; for (k = 0; k < n; k++) byC[own[k]].push(k);
    URBAN.forEach(function (u) { rgk[u] = cent.map(function (_, c) { var lo = Infinity, hi = -Infinity; byC[c].forEach(function (k) { if (key[u][k] < lo) lo = key[u][k]; if (key[u][k] > hi) hi = key[u][k]; }); return hi - lo + 1; }); });
    // the shares: while a use is over its target, its outermost parcel that fits goes to the use that is most short
    var USES = URBAN.concat('farm'), ar = {};
    // carried on, the parks change only at their edges (12 Dec 2026): a parcel given to the parks touches one, a parcel taken from them is at the edge, the one
    //   farthest from the water first, and no change leaves the parks in more pieces than before. Only where nothing can be found that way does a change go as before.
    function parkPieces() { var seen = new Uint8Array(n), p = 0; for (var s0 = 0; s0 < n; s0++) { if (seen[s0] || z[s0] !== 'public') continue; p++; var st = [s0]; seen[s0] = 1; while (st.length) { var a0 = st.pop(); B.near[a0].forEach(function (b0) { if (!seen[b0] && z[b0] === 'public') { seen[b0] = 1; st.push(b0); } }); } } return p; }
    function parkOk(ks, us) { var was = ks.map(function (k0) { return z[k0]; }); if (was.indexOf('public') < 0 && us.indexOf('public') < 0) return true; var p0 = parkPieces(); ks.forEach(function (k0, i0) { z[k0] = us[i0]; });
      var ok = parkPieces() <= p0 && ks.every(function (k0, i0) { if (us[i0] !== 'public' || was[i0] === 'public') return true; var t0 = false; B.near[k0].forEach(function (b0) { if (z[b0] === 'public' && ks.indexOf(b0) < 0) t0 = true; }); return t0; });
      ks.forEach(function (k0, i0) { z[k0] = was[i0]; }); return ok; }
    function level() { USES.forEach(function (u) { ar[u] = 0; }); for (k = 0; k < n; k++) ar[z[k]] += U[k].a;
      for (var t = 0; t < 400; t++) { var o = null, sU = null, od = -1, sd = 1; USES.forEach(function (u) { var d = ar[u] / tot - sh[u]; if (d > od) { od = d; o = u; } if (d < sd) { sd = d; sU = u; } }); if (od < TOL && -sd < TOL) break;
        var lim = Math.min(od, -sd) * 1.6 * tot + 1e-4 * tot, pick = -1, ps = -Infinity, cand = []; for (k = 0; k < n; k++) { if (z[k] !== o || U[k].a > lim || sole(k) || (LOCK && LOCK[k])) continue;
          var s = sU === 'farm' ? dC[k] + same(k, 'farm') * 40 : o === 'farm' ? -dC[k] - same(k, 'farm') * 40 : same(k, sU) * 10 - same(k, o) * 3 - (sU === 'housing' ? 0 : key[sU][k] / rgk[sU][own[k]]);
          if (carried && o === 'public') s += 4 * key.public[k] / rgk.public[own[k]]; cand.push([s, k]); if (s > ps) { ps = s; pick = k; } }
        if (carried && (o === 'public' || sU === 'public')) { cand.sort(function (x, y) { return y[0] - x[0] || x[1] - y[1]; }); for (var ci = 0; ci < cand.length; ci++) if (parkOk([cand[ci][1]], [sU])) { pick = cand[ci][1]; break; } }
        if (pick >= 0) { ar[o] -= U[pick].a; ar[sU] += U[pick].a; z[pick] = sU; continue; }
        // no parcel small enough: a parcel of the use that is over changes places with a smaller one of a use that is short
        //   (17 Dec 2026) the one park or parcel of shops of its settlement may too, with a parcel of its own settlement, which then is that settlement's own: at Croydon
        //   two settlements' only shops were parcels of 2.2 and 2.4 ha, and the shops stayed 1.3 points over their share, the offices 1.4 under
        var bi = -1, bj = -1, bs2 = -Infinity, sw = []; for (var i = 0; i < n; i++) { if (z[i] !== o) continue; var si0 = sole(i); for (var j = 0; j < n; j++) { var b = z[j]; if (b === o || sole(j) || (si0 && own[j] !== own[i]) || ar[b] / tot - sh[b] > -0.001) continue; var dA = U[i].a - U[j].a, room = Math.min(od, sh[b] - ar[b] / tot) * 1.6 * tot; if (dA <= 0.0005 * tot || dA > room) continue;
            var adj = nb[i].indexOf(j) >= 0 ? 1 : 0, sc2 = same(i, b) + same(j, o) - 2 * adj - same(i, o) - same(j, b) + dA / room; if (carried && (o === 'public' || b === 'public')) sw.push([sc2, i, j]); if (sc2 > bs2) { bs2 = sc2; bi = i; bj = j; } } }
        if (sw.length) { sw.sort(function (x, y) { return y[0] - x[0] || x[1] - y[1] || x[2] - y[2]; }); for (var si = 0; si < sw.length; si++) if (parkOk([sw[si][1], sw[si][2]], [z[sw[si][2]], o])) { bi = sw[si][1]; bj = sw[si][2]; break; } }
        if (bi < 0) break; var d2 = U[bi].a - U[bj].a, ub = z[bj]; ar[o] -= d2; ar[ub] += d2; z[bi] = ub; z[bj] = o; } }
    // strays: a parcel with no neighbour of its own kind changes places with a parcel of like size (within 40%) at the edge of a kind beside it, where that parcel
    //   then sits beside its own. Farmland shut in by the city and a city parcel alone in the fields always do; of the city parcels alone among other uses,
    //   the smallest first, the share that clump gives. Areas hardly change, so the shares hold.
    function strays() { var o = []; for (var a = 0; a < n; a++) if (nb[a].length && z[a] !== 'farm' && same(a, z[a]) === 0 && same(a, 'farm') < nb[a].length && !sole(a)) o.push(a); return o.sort(function (a, b) { return U[a].a - U[b].a || a - b; }); }
    function rejoin(i) { var a = z[i], best = -1, bg = 0.99; if (sole(i)) return false; for (var j = 0; j < n; j++) { var b = z[j]; if (b === a || sole(j) || Math.abs(U[i].a - U[j].a) > 0.4 * Math.max(U[i].a, U[j].a)) continue; var adj = nb[i].indexOf(j) >= 0 ? 1 : 0;
        var gi = same(i, b) - adj, gj = same(j, a) - adj, lose = same(j, b), dA = U[i].a - U[j].a; if (gi < 1 || gj < 1 || lose > 2) continue; if (carried && (a === 'public' || b === 'public') && !parkOk([i, j], [b, a])) continue;
        if (Math.abs((ar[a] - dA) / tot - sh[a]) > Math.max(TOL, Math.abs(ar[a] / tot - sh[a])) || Math.abs((ar[b] + dA) / tot - sh[b]) > Math.max(TOL, Math.abs(ar[b] / tot - sh[b]))) continue; var g = gi + gj - lose - Math.abs(U[i].a - U[j].a) / Math.max(U[i].a, U[j].a) + (own[i] === own[j] ? 0.5 : 0); if (g > bg) { bg = g; best = j; } }
      if (best < 0) return false; var d = U[i].a - U[best].a; ar[a] -= d; ar[z[best]] += d; z[i] = z[best]; z[best] = a; return true; }
    function edge() { for (var t = 0; t < 4; t++) { var m = 0; for (var i = 0; i < n; i++) { var N = nb[i].length, f = same(i, 'farm'); if (N && ((z[i] === 'farm' && f === 0) || (z[i] !== 'farm' && f === N)) && rejoin(i)) m++; } if (!m) break; } }
    level(); edge(); var budget = Math.round(Math.min(1, Z.clump) * strays().length), tidied = 0;
    for (it = 0; it < 4 && budget > 0; it++) { var L = strays(), m = 0; for (i = 0; i < L.length && budget > 0; i++) if (same(L[i], z[L[i]]) === 0 && rejoin(L[i])) { budget--; m++; tidied++; } if (!m) break; }
    level(); edge();  // (edge keeps every share within its 0.4 points)
    // joined: a stray still alone after the exchanges, no larger than LIM.join (3% of the land, at most 3.8 ha) and not a park (a small park among houses is a pocket park), takes the use
    //   most of its neighbours have (farmland apart); the shares are then levelled again elsewhere. All of them from a clump of a half up, fewer below, none at 0.
    function shutIn() { var o = []; for (var a = 0; a < n; a++) if (z[a] === 'farm' && nb[a].length && same(a, 'farm') === 0) o.push(a); return o; }   // farmland shut in by the city
    var LOCK = {};   // parcels joined below: the levelling leaves them be (11 Dec 2026: it gave a joined parcel back to its old use, and the stray was back)
    var joined = 0, JF = Math.min(1, 2 * Math.max(0, Z.clump));
    for (it = 0; it < 3 && JF > 0; it++) { var L3 = strays(), m3 = 0, jb = Math.round(JF * L3.length); for (i = 0; i < L3.length && jb > 0; i++) { var k3 = L3[i], a3 = z[k3]; if (a3 === 'public' || same(k3, a3) !== 0 || sole(k3) || U[k3].a > LIM.join) continue;
        var cnt = {}, b3 = null, bc = 0; nb[k3].forEach(function (j) { var u = z[j]; if (u !== 'farm' && u !== a3) cnt[u] = (cnt[u] || 0) + 1; });
        USES.forEach(function (u) { if (cnt[u] && (cnt[u] > bc || (cnt[u] === bc && sh[u] - ar[u] / tot > sh[b3] - ar[b3] / tot))) { bc = cnt[u]; b3 = u; } }); if (!b3) continue;
        ar[a3] -= U[k3].a; ar[b3] += U[k3].a; z[k3] = b3; LOCK[k3] = 1; m3++; jb--; joined++; } if (!m3) break; level(); edge(); }
    // a scrap of farmland (LIM.scrap: 0.2% of the land, at most 2,600 m2) still shut in by the city after that is taken by the use around it, where the shares stay within TOL
    //   (levelling again would only shut in another one elsewhere)
    if (JF > 0) shutIn().forEach(function (k) { if (U[k].a > LIM.scrap) return; var cnt = {}, b = null, bc = 0; nb[k].forEach(function (j) { cnt[z[j]] = (cnt[z[j]] || 0) + 1; }); USES.forEach(function (u) { if (cnt[u] > bc) { bc = cnt[u]; b = u; } });
      if (!b || b === 'farm' || Math.abs((ar.farm - U[k].a) / tot - sh.farm) > TOL || Math.abs((ar[b] + U[k].a) / tot - sh[b]) > TOL) return; ar.farm -= U[k].a; ar[b] += U[k].a; z[k] = b; joined++; });
    // (14 Dec 2026) and a piece of farmland under Z.scrapFarm (0.3 ha) on its own (no other field beside it or across a street or a walkway from it),
    //   not shut in but too small to farm: the park beside it takes it, else the use most around it, where the shares stay within TOL
    var scraps = 0; if (JF > 0 && Z.scrapFarm > 0) { var seenF = new Uint8Array(n); for (var f0 = 0; f0 < n; f0++) { if (seenF[f0] || z[f0] !== 'farm') continue; var gF = [], aF = 0, stF = [f0]; seenF[f0] = 1;
        while (stF.length) { var qF = stF.pop(); gF.push(qF); aF += U[qF].a; B.near[qF].forEach(function (bF) { if (!seenF[bF] && z[bF] === 'farm') { seenF[bF] = 1; stF.push(bF); } }); } if (aF >= Z.scrapFarm) continue;
        gF.forEach(function (kF) { var cnt = {}; B.near[kF].forEach(function (j) { if (z[j] !== 'farm') cnt[z[j]] = (cnt[z[j]] || 0) + 1; }); var opts = Object.keys(cnt).sort(function (x, y) { return (y === 'public') - (x === 'public') || cnt[y] - cnt[x] || (x < y ? -1 : 1); });
          for (var oi = 0; oi < opts.length; oi++) { var bU = opts[oi]; if (Math.abs((ar.farm - U[kF].a) / tot - sh.farm) > TOL || Math.abs((ar[bU] + U[kF].a) / tot - sh[bU]) > TOL) continue; ar.farm -= U[kF].a; ar[bU] += U[kF].a; z[kF] = bU; scraps++; break; } }); } }
    var left = strays(), pockets = left.filter(function (k) { return z[k] === 'public'; }).length;
    var bands = []; for (var lo = 0; lo < 1400; lo += 200) { var ta = 0, fa = 0; U.forEach(function (u, k) { if (u.dT >= lo && u.dT < lo + 200) { ta += u.a; if (z[k] === 'farm') fa += u.a; } }); if (ta > 2e4) bands.push({ d: lo + 100, farm: fa / ta, a: ta }); }
    var patches = {}; URBAN.forEach(function (u) { var seen = new Uint8Array(n), m = 0; for (k = 0; k < n; k++) { if (z[k] !== u || seen[k]) continue; m++; var st = [k]; seen[k] = 1; while (st.length) { var a = st.pop(); nb[a].forEach(function (b) { if (z[b] === u && !seen[b]) { seen[b] = 1; st.push(b); } }); } } patches[u] = m; });
    cent.forEach(function (c, ci) { c.pull = att[ci]; c.city = 0; c.land = land[ci]; }); for (k = 0; k < n; k++) if (z[k] !== 'farm') cent[own[k]].city += U[k].a;
    var full = cent.filter(function (c) { return c.city >= c.land * 0.84; }).length;                                   // settlements within eight points of what their land can hold (92%)
    return { z: z, own: own, dC: dC, cent: cent, bands: bands, full: full, strays: left.length - pockets, pockets: pockets, tidied: tidied, joined: joined, scraps: scraps, localMoved: localMoved, provided: provided, carried: carried, target: sh, patches: patches, order: ORDER, trunk: dTr ? TK : null, dTrunk: dTr, follow: fol, attractors: AT, shares: shares(B, z) }; }
  function shares(B, z) { var o = { farm: 0, agripark: 0, public: 0, housing: 0, commercial: 0, office: 0 }; B.parcels.forEach(function (u, k) { o[z[k]] += u.a; }); var s = {}; for (var k in o) s[k] = o[k] / B.landA; s.area = o; return s; }

  // ---- step 2: parks -----------------------------------------------------------------------------------------
  function parks(B, Zn, Kin) { var K = merge(DEF.parks, Kin), U = B.parcels, z = Zn.z.slice(), own = Zn.own, dC = Zn.dC, n = U.length, i;
    function groups(keys) { var seen = new Uint8Array(n), out = []; for (var s = 0; s < n; s++) { if (seen[s] || keys.indexOf(z[s]) < 0) continue; var grp = [], st = [s]; seen[s] = 1; while (st.length) { var a = st.pop(); grp.push(a); B.near[a].forEach(function (b) { if (!seen[b] && keys.indexOf(z[b]) >= 0) { seen[b] = 1; st.push(b); } }); } out.push(grp); } return out; }
    // (12 Dec 2026) the parks are laid out in step 1 (one piece a settlement, from the waterside); this step links them, opens fields and adds what the
    //   400 m rules need. Every change of use here goes through keep(): the shares after it within K.slack of their targets, or no further from them.
    //   (Until 11 Dec this step grew each main park again, gave farmland back, swapped housing left among parks and balanced the housing: four steps
    //   that undid one another; the step 1 park makes them unnecessary.)
    var tgt = Zn.target, tot = B.landA, ar = { farm: 0, public: 0, housing: 0, commercial: 0, office: 0 };
    for (i = 0; i < n; i++) ar[z[i] === 'agripark' ? 'farm' : z[i]] += U[i].a;
    function keep(d, tol) { for (var u in ar) { var now = Math.abs(ar[u] / tot - tgt[u]), then = Math.abs((ar[u] + (d[u] || 0)) / tot - tgt[u]); if (then > tol && then > now + 1e-12) return false; } return true; }
    function apply(d) { for (var u in d) ar[u] += d[u]; }
    var mains = groups(['public']), links = 0, opened = 0, capped = 0, fieldA = 0, agriA = 0, CAP = K.openMax > 0 && K.openMax < 1 ? K.openMax : null; for (i = 0; i < n; i++) { if (z[i] === 'farm' || z[i] === 'agripark') fieldA += U[i].a; if (z[i] === 'agripark') agriA += U[i].a; }
    function pts(grp, cap) { var o = []; grp.forEach(function (k) { var c = U[k].cells, st = Math.max(1, Math.floor(c.length / Math.max(4, Math.floor(cap / grp.length)))); for (var q = 0; q < c.length; q += st) o.push([B.ox + (c[q] % B.W + 0.5) * G, B.oy + (((c[q] / B.W) | 0) + 0.5) * G]); }); return o; }
    function gap(A, Bp) { var m = Infinity; for (var a = 0; a < A.length; a++) for (var b = 0; b < Bp.length; b++) { var d = Math.hypot(A[a][0] - Bp[b][0], A[a][1] - Bp[b][1]); if (d < m) m = d; } return m; }
    if (K.linkOn && mains.length > 1) { var MP = mains.map(function (g) { return pts(g, 160); }), pairs = {};
      mains.forEach(function (g, a) { var ds = []; mains.forEach(function (h, b) { if (b !== a) ds.push([gap(MP[a], MP[b]), b]); }); ds.sort(function (x, y) { return x[0] - y[0]; }).slice(0, 2).forEach(function (d) { if (d[0] < K.link) pairs[Math.min(a, d[1]) + '-' + Math.max(a, d[1])] = 1; }); });
      var cost = function (k) { return z[k] === 'public' ? 0.1 : z[k] === 'farm' || z[k] === 'agripark' ? 1 : 25; }, built = function (k) { return z[k] === 'housing' || z[k] === 'office' || z[k] === 'commercial'; };
      var PK = Object.keys(pairs); if (CAP) PK.sort(function (x, y) { var a = x.split('-').map(Number), b = y.split('-').map(Number); return gap(MP[a[0]], MP[a[1]]) - gap(MP[b[0]], MP[b[1]]) || (x < y ? -1 : 1); });   // with a limit on the farmland opened: the shortest links first
      PK.forEach(function (key) { var ab = key.split('-').map(Number), big = function (g) { return g.slice().sort(function (a, b) { return U[b].a - U[a].a; })[0]; }, s = big(mains[ab[0]]), t = big(mains[ab[1]]);
        var dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n); dist[s] = 0;
        for (;;) { var u = -1, du = Infinity; for (var k = 0; k < n; k++) if (!done[k] && dist[k] < du) { du = dist[k]; u = k; } if (u < 0 || u === t) break; done[u] = 1;
          B.near[u].forEach(function (v) { var w = Math.hypot(U[u].x - U[v].x, U[u].y - U[v].y) * (cost(u) + cost(v)) / 2; if (du + w < dist[v]) { dist[v] = du + w; prev[v] = u; } }); }
        if (!isFinite(dist[t])) return; var path = []; for (var k2 = t; k2 >= 0; k2 = prev[k2]) path.push(k2);
        if (path.filter(built).length > 1) return;                                        // no demolition: a link that would cross more than one built parcel is left out
        var add = 0; path.forEach(function (k) { if (z[k] === 'farm') add += U[k].a; }); if (CAP && add > 0 && (agriA + add) / fieldA > CAP) { capped++; return; }
        links++; agriA += add; path.forEach(function (k) { if (z[k] === 'farm') z[k] = 'agripark'; }); }); }
    // 11 Dec 2026: housing with no park within reach opens the nearest field as an agripark (still farmed, open to walk in; counted with the farmland)
    U.forEach(function (u, k) { if (z[k] !== 'housing') return; var near = false; for (var j = 0; j < n && !near; j++) if ((z[j] === 'public' || z[j] === 'agripark') && Math.hypot(u.x - U[j].x, u.y - U[j].y) <= K.reach) near = true; if (near) return;
      var bj = -1, bd = Infinity; for (var j2 = 0; j2 < n; j2++) { if (z[j2] !== 'farm') continue; var d = Math.hypot(u.x - U[j2].x, u.y - U[j2].y); if (d < bd) { bd = d; bj = j2; } } if (bj >= 0 && bd <= K.reach) { z[bj] = 'agripark'; opened++; } });
    // 11 Dec 2026: housing still with no park within reach and no field to open: the small housing parcel (K.pocketMax or less) that brings the most of it
    //   within reach becomes a pocket park; the housing lost comes back from the fields nearest the centre beside housing. (12 Dec 2026: the next parcel is tried
    //   where the best one would take a share past K.slack, instead of stopping.)
    var R = K.reach, near2 = function (a, b) { return Math.hypot(U[a].x - U[b].x, U[a].y - U[b].y) <= R; };
    function farFrom(uses) { var o = []; for (var k = 0; k < n; k++) { if (z[k] !== 'housing') continue; var ok = false; for (var j = 0; j < n && !ok; j++) if (uses.indexOf(z[j]) >= 0 && near2(k, j)) ok = true; if (!ok) o.push(k); } return o; }
    function ranked(far, max) { var C = []; for (var j = 0; j < n; j++) { if (z[j] !== 'housing' || U[j].a > max) continue; var sc = 0; far.forEach(function (k) { if (near2(k, j)) sc += U[k].a; }); /* (12 Dec 2026: a far home may itself become the shop or the park) */ sc -= U[j].a * 0.5; if (sc > 0) C.push([sc, j]); }
      return C.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).map(function (c) { return c[1]; }); }
    var pocketsAdded = 0, cornerShops = {};
    for (var s7 = 0; s7 < 20; s7++) { var far7 = farFrom(['public', 'agripark']); if (!far7.length) break; var C7 = ranked(far7, K.pocketMax), done7 = false;
      for (var c7 = 0; c7 < C7.length && !done7; c7++) { var b7 = C7[c7], need = U[b7].a, back = [];
        var F7 = []; for (var k7 = 0; k7 < n; k7++) if (z[k7] === 'farm' && B.nb[k7].some(function (j) { return z[j] === 'housing' && j !== b7; })) F7.push(k7); F7.sort(function (a, b) { return dC[a] - dC[b] || a - b; });
        F7.forEach(function (k) { if (need > 0 && Math.abs(need - U[k].a) < need) { back.push(k); need -= U[k].a; } });
        var gave = back.reduce(function (t, k) { return t + U[k].a; }, 0), d7 = { public: U[b7].a, housing: gave - U[b7].a, farm: -gave };
        if (!keep(d7, K.slack)) continue; apply(d7); z[b7] = 'public'; back.forEach(function (k) { z[k] = 'housing'; }); pocketsAdded++; done7 = true; }
      if (!done7) break; }
    // 11 Dec 2026: shops within reach of every home (K.reach, 400 m between parcel centres). For the homes without, the small housing parcel (K.shopMax or
    //   less) that brings the most of them within reach takes shops: a shop no home needs (its homes have others within reach), within 40% of its size and not the
    //   last of its settlement, moves there; failing that one is added. A corner shop is not counted as a stray. (12 Dec 2026: the next parcel is tried where
    //   the best one would take a share past K.slack, instead of stopping.)
    var shopsMoved = 0, shopsAdded2 = 0;
    for (var s6 = 0; s6 < 20; s6++) { var far6 = farFrom(['commercial']); if (!far6.length) break; var C6 = ranked(far6, K.shopMax), done6 = false;
      for (var c6 = 0; c6 < C6.length && !done6; c6++) { var b6 = C6[c6];
        // (17 Dec 2026) and not where that leaves a house beside it alone among parks (its only housing neighbour was this parcel)
        if (B.nb[b6].some(function (h) { return z[h] === 'housing' && B.nb[h].some(function (j) { return z[j] === 'public'; }) && !B.nb[h].some(function (j) { return j !== b6 && z[j] === 'housing'; }); })) continue;
        var r6 = -1, rd6 = Infinity; for (var r = 0; r < n; r++) { if (z[r] !== 'commercial' || Math.abs(U[r].a - U[b6].a) > 0.4 * Math.max(U[r].a, U[b6].a)) continue; var others = 0; for (var o = 0; o < n; o++) if (o !== r && z[o] === 'commercial' && own[o] === own[r]) others++; if (!others) continue;
          // (17 Dec 2026) a shop that would become housing with no housing beside it and a park beside it, housing left alone among parks, is not moved
          if (B.nb[r].some(function (j) { return z[j] === 'public'; }) && !B.nb[r].some(function (j) { return j !== b6 && z[j] === 'housing'; })) continue;
          var need6 = false; for (var h = 0; h < n && !need6; h++) { if (z[h] !== 'housing' || !near2(h, r)) continue; var cov6 = near2(h, b6); for (var o2 = 0; o2 < n && !cov6; o2++) if (o2 !== r && z[o2] === 'commercial' && near2(h, o2)) cov6 = true; if (!cov6) need6 = true; } if (need6) continue;
          var dd = Math.abs(U[r].a - U[b6].a); if (dd < rd6 && keep({ commercial: U[b6].a - U[r].a, housing: U[r].a - U[b6].a }, K.slack)) { rd6 = dd; r6 = r; } }
        if (r6 >= 0) { apply({ commercial: U[b6].a - U[r6].a, housing: U[r6].a - U[b6].a }); z[b6] = 'commercial'; z[r6] = 'housing'; cornerShops[b6] = 1; shopsMoved++; done6 = true; continue; }
        var d6 = { commercial: U[b6].a, housing: -U[b6].a }; if (!keep(d6, K.slack)) continue; apply(d6); z[b6] = 'commercial'; cornerShops[b6] = 1; shopsAdded2++; done6 = true; }
      if (!done6) break; }
    // (14 Dec 2026) the waterside open. Where the parcels on the water (within K.waterside.within of it) are K.waterside.min (5 ha) or more and under
    //   K.waterside.share of them is park or productive landscape, the fields on the water become productive landscape, the nearest the water first,
    //   until it is. Fields stay fields in the shares (productive landscape counts as farmland); no park or city land changes.
    var wsA = 0, wsOpen = 0, wsTurned = 0, WS = K.waterside; if (WS) { var wsC = []; U.forEach(function (u, k) { if (u.dW > WS.within) return; wsA += u.a; if (z[k] === 'public' || z[k] === 'agripark') wsOpen += u.a; else if (z[k] === 'farm') wsC.push(k); });
      if (wsA >= WS.min && wsOpen < WS.share * wsA) { wsC.sort(function (a, b) { return U[a].dW - U[b].dW || U[b].a - U[a].a || a - b; }); var agW = 0; for (i = 0; i < n; i++) if (z[i] === 'agripark') agW += U[i].a;
        for (i = 0; i < wsC.length && wsOpen < WS.share * wsA; i++) { if (CAP && (agW + U[wsC[i]].a) / fieldA > CAP) { capped++; break; } z[wsC[i]] = 'agripark'; agW += U[wsC[i]].a; wsOpen += U[wsC[i]].a; wsTurned++; } } }
    // (18 Dec 2026) housing ringed by parks (every neighbour a park) joins the park; the housing it held comes back from the farmland beside other housing,
    //   nearest the centre, as for a pocket park, or else it trades places with a park parcel of about its size beside other housing
    var ringed = 0; for (var r8 = 0; r8 < n && K.unring !== false; r8++) { if (z[r8] !== 'housing' || !B.nb[r8].length || !B.nb[r8].every(function (j) { return z[j] === 'public'; })) continue;
      var need8 = U[r8].a, back8 = [], F8 = []; for (var k8 = 0; k8 < n; k8++) if (z[k8] === 'farm' && B.nb[k8].some(function (j) { return z[j] === 'housing' && j !== r8; })) F8.push(k8); F8.sort(function (a, b) { return dC[a] - dC[b] || a - b; });
      F8.forEach(function (k) { if (need8 > 0 && Math.abs(need8 - U[k].a) < need8) { back8.push(k); need8 -= U[k].a; } });
      var gave8 = back8.reduce(function (t, k) { return t + U[k].a; }, 0), d8 = { public: U[r8].a, housing: gave8 - U[r8].a, farm: -gave8 };
      if (!keep(d8, K.slack)) { var sw = -1, sd8 = Infinity; for (k8 = 0; k8 < n; k8++) { if (z[k8] !== 'public' || !B.nb[k8].some(function (j) { return z[j] === 'housing' && j !== r8; }) || Math.abs(U[k8].a - U[r8].a) > 0.4 * Math.max(U[k8].a, U[r8].a)) continue;   // or it trades places with a park parcel of the same size beside other housing
          var dd8 = Math.abs(U[k8].a - U[r8].a); if (dd8 < sd8 && keep({ public: U[r8].a - U[k8].a, housing: U[k8].a - U[r8].a }, K.slack)) { sd8 = dd8; sw = k8; } }
        if (sw < 0) continue; apply({ public: U[r8].a - U[sw].a, housing: U[sw].a - U[r8].a }); z[r8] = 'public'; z[sw] = 'housing'; ringed++; continue; }
      apply(d8); z[r8] = 'public'; back8.forEach(function (k) { z[k] = 'housing'; }); ringed++; }
    // (18 Dec 2026) parks for the people of each settlement: where a settlement's park is short of K.parkEven (0.9) of the site's park for its housing land,
    //   a field of it beside its housing or its park becomes park (one already open first, none that cuts the largest piece of farmland), and a park parcel
    //   of a settlement with park to spare, on the park's edge, becomes a field of about the same size (within 40%; on the water, productive landscape),
    //   while every home keeps its local park: the shares stay as they were
    var evened = 0, bigP = function () { var m = 0; groups(['public']).forEach(function (g) { var a9 = 0; g.forEach(function (k) { a9 += U[k].a; }); if (a9 > m) m = a9; }); return m; }, big0 = K.parkEven ? bigP() : 0;   // the largest park keeps nine tenths of itself at least
    if (K.parkEven) for (var e9 = 0; e9 < 40; e9++) { var nc9 = Zn.cent.length, pA = new Float64Array(nc9), hA9 = new Float64Array(nc9), tP = 0, tH = 0; for (k8 = 0; k8 < n; k8++) { if (z[k8] === 'public') { pA[own[k8]] += U[k8].a; tP += U[k8].a; } if (z[k8] === 'housing') { hA9[own[k8]] += U[k8].a; tH += U[k8].a; } }
      if (!tH) break; var T9 = K.parkEven * tP / tH, lo9 = -1, lr = Infinity, hi9 = -1, hr = -Infinity; for (var c9 = 0; c9 < nc9; c9++) { if (hA9[c9] < 1500) continue; var r9 = pA[c9] / hA9[c9]; if (r9 < lr) { lr = r9; lo9 = c9; } if (r9 > hr) { hr = r9; hi9 = c9; } }
      if (lo9 < 0 || lr >= T9 || hi9 === lo9) break; var want9 = Math.min(T9 * hA9[lo9] - pA[lo9], pA[hi9] - T9 * hA9[hi9]); if (want9 < 300) break;
      var G9 = [], L9 = [], best9 = null; for (k8 = 0; k8 < n; k8++) { if (own[k8] === lo9 && (z[k8] === 'farm' || z[k8] === 'agripark') && B.nb[k8].some(function (j) { return z[j] === 'housing' || z[j] === 'public'; })) G9.push(k8);
        if (hA9[own[k8]] >= 1500 && own[k8] !== lo9 && pA[own[k8]] - U[k8].a >= T9 * hA9[own[k8]] && z[k8] === 'public' && B.nb[k8].some(function (j) { return z[j] !== 'public'; }) && !B.nb[k8].some(function (j) { return z[j] === 'housing' && B.nb[j].filter(function (q) { return z[q] === 'public'; }).length < 2; })) L9.push(k8); }
      var fTop = function () { var mx = 0, tt = 0; groups(['farm', 'agripark']).forEach(function (g) { var a9 = 0; g.forEach(function (k) { a9 += U[k].a; }); tt += a9; if (a9 > mx) mx = a9; }); return tt ? mx / tt : 0; }, f0 = fTop();
      G9 = G9.filter(function (g) { var w0 = z[g]; z[g] = 'public'; var f1 = fTop(); z[g] = w0; return f1 >= f0 - 0.01; });   // and not where it cuts the largest piece of farmland
      var P9 = [], lvG = Math.min(localShare(B, z), (K.goals || {}).local || 0); G9.forEach(function (g) { if (U[g].a > 1.5 * want9 + 2000) return; L9.forEach(function (l) { var dv = Math.abs(U[g].a - U[l].a); if (dv > 0.4 * Math.max(U[g].a, U[l].a)) return; P9.push([dv + 0.3 * Math.abs(U[g].a - want9) + (z[g] === 'agripark' ? 0 : 0.5 * U[g].a), g, l]); }); });
      P9.sort(function (a, b) { return a[0] - b[0]; }); var best9 = null;
      for (var p9 = 0; p9 < P9.length && !best9 && p9 < 60; p9++) { var g9 = P9[p9][1], l9 = P9[p9][2]; if (!keep({ public: U[g9].a - U[l9].a, farm: U[l9].a - U[g9].a }, Math.min(K.slack, 0.004))) continue; var wg = z[g9], wl = z[l9]; z[g9] = 'public'; z[l9] = 'farm'; var okL = localShare(B, z) >= lvG - 1e-9 && bigP() >= 0.92 * big0; z[g9] = wg; z[l9] = wl; if (okL) best9 = P9[p9]; }   // and every home keeps its local park
      if (!best9) break; var d9 = { public: U[best9[1]].a - U[best9[2]].a, farm: U[best9[2]].a - U[best9[1]].a }; apply(d9); z[best9[1]] = 'public'; z[best9[2]] = K.waterside && U[best9[2]].dW <= K.waterside.within ? 'agripark' : 'farm'; evened++; }
    // what the 400 m rules could not reach within K.slack: the share of the housing still without shops / a park within reach (the page says so)
    var hA = 0, noShop = 0, noPark = 0; farFrom(['commercial']).forEach(function (k) { noShop += U[k].a; }); farFrom(['public', 'agripark']).forEach(function (k) { noPark += U[k].a; }); for (i = 0; i < n; i++) if (z[i] === 'housing') hA += U[i].a;
    var nb2 = B.nb, left2 = 0; for (var k2b = 0; k2b < n; k2b++) { var u2 = z[k2b]; if (u2 === 'farm' || u2 === 'agripark' || u2 === 'public' || cornerShops[k2b] || !nb2[k2b].length) continue;   // strays after this step: not pocket parks, corner shops or the one shop of a settlement
      if (nb2[k2b].some(function (j) { return z[j] === u2; }) || !nb2[k2b].some(function (j) { return z[j] !== 'farm' && z[j] !== 'agripark'; })) continue; if (u2 === 'commercial') { var one = true; for (var j2b = 0; j2b < n && one; j2b++) if (j2b !== k2b && z[j2b] === 'commercial' && own[j2b] === own[k2b]) one = false; if (one) continue; } left2++; }
    var pk = groups(['public']), areas = pk.map(function (g) { return g.reduce(function (s, k) { return s + U[k].a; }, 0); }), bigPts = []; pk.forEach(function (g, gi) { if (areas[gi] >= K.pocket) bigPts = bigPts.concat(pts(g, 120)); });
    var bu = 0, cov = 0; U.forEach(function (u, k) { if (z[k] !== 'housing' && z[k] !== 'office' && z[k] !== 'commercial') return; bu += u.a; if (gap([[u.x, u.y]], bigPts) < K.reach + Math.sqrt(u.a) / 2) cov += u.a; });
    var net = groups(['public', 'agripark']).filter(function (g) { return g.some(function (k) { return z[k] === 'public'; }); }).length;
    // (14 Dec 2026, 0.3.4) what step 2 is for, measured: the largest net of parks and productive landscape, the largest piece of farmland, the farmland opened
    var gA = function (g) { return g.reduce(function (s, k) { return s + U[k].a; }, 0); }, top = function (keys) { var a = groups(keys).map(gA), t = a.reduce(function (s, v) { return s + v; }, 0); return t ? Math.max.apply(null, a) / t : 0; };
    var fA2 = 0, aA2 = 0; for (i = 0; i < n; i++) { if (z[i] === 'farm' || z[i] === 'agripark') fA2 += U[i].a; if (z[i] === 'agripark') aA2 += U[i].a; }
    var netTop = top(['public', 'agripark']), fieldTop = top(['farm', 'agripark']), openShare = fA2 ? aA2 / fA2 : 0, GL = K.goals || {}, wsOn = WS && wsA >= WS.min, wsV = wsA ? wsOpen / wsA : 0, lv = localShare(B, z), pv = hA ? 1 - noPark / hA : 1;
    // (14 Dec 2026, 0.3.5) the parks reached from the three walkway levels: the share of the parks' area in parks with a cell within GL.walkReach (100 m)
    //   of a ramp's foot (B.access: where a ramp comes down to the ground, as the site step drew it). It takes the place of the largest net of parks: the
    //   parks are not joined by farmland but by the walkways (a prototype joining the nets over farmland joined 6 of 76). Left out where B.access is not given.
    var walk = null; if (B.access && B.access.length) { var wa = 0, wt = 0, R2 = GL.walkReach * GL.walkReach, AC = B.access; groups(['public']).forEach(function (g) { var a0 = gA(g), hit = false;
        for (var gi = 0; gi < g.length && !hit; gi++) { var c0 = U[g[gi]].cells; for (var ci = 0; ci < c0.length && !hit; ci += 2) { var cx = B.ox + (c0[ci] % B.W + 0.5) * G, cy = B.oy + (((c0[ci] / B.W) | 0) + 0.5) * G;
          for (var ai = 0; ai < AC.length; ai++) { var dx = AC[ai][0] - cx, dy = AC[ai][1] - cy; if (dx * dx + dy * dy <= R2) { hit = true; break; } } } } wt += a0; if (hit) wa += a0; }); walk = wt ? wa / wt : 1; }
    var goals = [{ key: 'park', value: pv, target: GL.park, ok: pv >= GL.park - 1e-9 }, { key: 'local', value: lv, target: GL.local, ok: lv >= GL.local }].concat(walk == null ? [] : [{ key: 'walk', value: walk, target: GL.walk, ok: walk >= GL.walk - 1e-9 }])
      .concat(wsOn ? [{ key: 'waterside', value: wsV, target: WS.share, ok: wsV >= WS.share - 1e-9 }] : []).concat([{ key: 'open', value: openShare, target: GL.open, ok: !!GL.open && openShare >= GL.open[0] && openShare <= GL.open[1] }, { key: 'field', value: fieldTop, target: GL.field, ok: fieldTop >= GL.field }]);
    return { z: z, own: own, dC: dC, cent: Zn.cent, bands: Zn.bands, shares: shares(B, z),
      park: { n: pk.length, pocket: areas.filter(function (a) { return a < K.pocket; }).length, neigh: areas.filter(function (a) { return a >= K.pocket && a < K.neigh; }).length, regional: areas.filter(function (a) { return a >= K.neigh && a < K.district; }).length, district: areas.filter(function (a) { return a >= K.district; }).length,
        biggest: Math.max.apply(null, areas.concat([0])), cover: bu ? cov / bu : 0, networks: net, links: links, opened: opened, pocketsAdded: pocketsAdded, ringed: ringed, evened: evened, unmet: { shops: hA ? noShop / hA : 0, parks: hA ? noPark / hA : 0 }, shopsMoved: shopsMoved, shopsAdded: shopsAdded2, corner: Object.keys(cornerShops).map(Number), strays: left2, areas: areas, local: lv, net: netTop, walk: walk, fieldTop: fieldTop, openShare: openShare, capped: capped, goals: goals, waterside: { area: wsA, open: wsA ? wsOpen / wsA : 0, turned: wsTurned } } }; }

  // ---- what is drawn under the masses ----------------------------------------------------------------------------
  // the site, the water, the structure's deck (a plain slab at its first level: a stand-in for Structure Studio's own model) and the planting towers
  function context(B, Min) { var M = merge(DEF.mass, Min), W = B.W, H = B.H, N = W * H, out = {}, k;
    function whole(mask, zTop, zBot, cap, wall) { var o = new Uint8Array(N), f = new Float32Array(N); for (k = 0; k < N; k++) o[k] = mask[k] ? 0 : 1; var din = edt(o, W, H), dout = edt(mask, W, H); for (k = 0; k < N; k++) f[k] = mask[k] ? din[k] - G / 2 : -(dout[k] - G / 2); blur(f, W, H, 1); raise(out, f, W, H, B.ox + G / 2, B.oy + G / 2, zTop, zBot, cap, wall); }
    // (15 Dec 2026) the water drawn from its own outline (B.waterIx), on a grid of 1 m in tiles of 128 m where there is water, so its edge is the outline's
    //   and not the 2 m grid's steps; 'within reach' as below, read between the cells. Deep in the water and far from it the grid answers, as ±8.
    function water1(dS, dF) { var g = 1, T = 128, n = T / g + 1, f = new Float32Array(n * n), WS = B.waterSD, X0 = B.ox + G / 2, Y0 = B.oy + G / 2, Xm = B.ox + (W - 0.5) * G, Ym = B.oy + (H - 0.5) * G;
      function bil(a, x, y) { var u = Math.min(W - 1.001, Math.max(0, (x - X0) / G)), v = Math.min(H - 1.001, Math.max(0, (y - Y0) / G)), i = u | 0, j = v | 0, s = u - i, t = v - j, c = j * W + i; return (a[c] * (1 - s) + a[c + 1] * s) * (1 - t) + (a[c + W] * (1 - s) + a[c + W + 1] * s) * t; }
      for (var ty = Y0; ty < Ym; ty += T) for (var tx = X0; tx < Xm; tx += T) { var any = false, i, j;
        for (j = Math.floor((ty - Y0) / G) - 4; j <= Math.ceil((ty + T - Y0) / G) + 4 && !any; j++) for (i = Math.floor((tx - X0) / G) - 4; i <= Math.ceil((tx + T - X0) / G) + 4; i++) { if (i < 0 || j < 0 || i >= W || j >= H) continue; if (WS[j * W + i] > -WATER_CAP + 0.5) { any = true; break; } }
        if (!any) continue;
        for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var x = tx + i * g, y = ty + j * g, ws = bil(WS, x, y), v = ws > WATER_CAP - 1 || ws < -WATER_CAP + 1 ? ws : B.waterIx.at(x, y); f[j * n + i] = Math.min(v, Math.max(30 - bil(dS, x, y), bil(dF, x, y) - 150)); }
        raise(out, f, n, n, tx, ty, 0.04, 0.04, 'water', null, g); } }
    // the water: all of it within the site's reach (a lake is a hole in the site, and wide: its middle is water too), and what lies just beyond the edge.
    //   'Within reach' is the site closed by 150 m: not farther than 150 m from the site, and not within 150 m of anywhere that is.
    var dS = edt(B.site, W, H), far = new Uint8Array(N), wat = new Uint8Array(N); for (k = 0; k < N; k++) far[k] = dS[k] > 150 ? 1 : 0; var dF = edt(far, W, H); for (k = 0; k < N; k++) wat[k] = B.water[k] && (dS[k] < 30 || dF[k] > 150) ? 1 : 0;
    whole(B.site, -0.3, -0.3, 'ground'); if (B.waterIx) water1(dS, dF); else whole(wat, 0.04, 0.04, 'water'); whole(B.deck, M.deckZ, M.deckZ - 1.2, 'deck', 'deck');
    B.towers.forEach(function (t) { drum(out, 'ptower', t[0], t[1], 22, 22, 0, 0, 178, 0.35, 0, 1, 0); });
    var layers = {}; for (var name in out) layers[name] = new Float32Array(out[name]); return layers; }
  // every parcel, flat, in a layer named after its use: g_farm, g_agripark, g_public, g_housing, g_commercial, g_office
  function ground(B, z, court) { var out = {}, isC = {}; (court || []).forEach(function (k) { isC[k] = 1; }); B.parcels.forEach(function (u, ui) { var S = sdOf(B, u); raise(out, S.f, S.w, S.h, S.x0, S.y0, 0.03, 0, 'g_' + (isC[ui] ? 'court_' : '') + z[ui]); });
    // the room a planting tower stands in is no parcel: its ground, between the streets, is farmland like the fields round it (seen through the openings of the tower base)
    if (!B.towerF) { var W = B.W, H = B.H, N = W * H, m = new Uint8Array(N), o = new Uint8Array(N), f = new Float32Array(N), k, any = 0; for (k = 0; k < N; k++) { m[k] = B.room[k] >= 0 && B.rooms[B.room[k]].tower && !B.road[k] && !B.water[k] ? 1 : 0; o[k] = m[k] ? 0 : 1; any += m[k]; }
      if (any) { var din = edt(o, W, H), dout = edt(m, W, H); for (k = 0; k < N; k++) f[k] = m[k] ? din[k] - G / 2 : -(dout[k] - G / 2); blur(f, W, H, 1); exact(B, f, W, H, 0, 0, B.rooms.map(function (r, i) { return r.tower ? i : -1; }).filter(function (i) { return i >= 0; })); } B.towerF = any ? f : false; }
    // (12 Dec 2026) the street edge: the footway (DEF.street.footway wide, between the carriageway and the parcels), the carriageway where two streets
    //   meet with the kerb's radius, drawn above it (the asphalt of the streets themselves is drawn by engine/site.js, above both), and the verges: what a street cuts off a room,
    //   too small for a parcel, planted. None of them is a parcel or counts in a share.
    if (!B.streetF && B.edge) { var W2 = B.W, H2 = B.H, N2 = W2 * H2, FW = DEF.street.footway, fw = new Float32Array(N2), as = new Float32Array(N2), own = new Int32Array(N2).fill(-1), vm = new Uint8Array(N2), vo = new Uint8Array(N2), c2;
      B.parcels.forEach(function (u) { u.cells.forEach(function (c) { own[c] = u.id; }); });
      for (c2 = 0; c2 < N2; c2++) { var e2 = B.edge[c2], on = (B.site[c2] || (B.band && B.band[c2])) && (!B.water[c2] || e2 < FW + G);   /* (15 Dec 2026, late) beside a carriageway the footway runs on over the water, as on a bridge: it was cut wherever a stream ran under or along the road */ fw[c2] = on && e2 < 1e8 ? FW - e2 : -9;   /* the footway as everything out to its outer edge: a band 1.5 m wide is thinner than a cell, its one edge is not; the carriageway covers the rest */ as[c2] = on && e2 < 1e8 ? -e2 : -9;
        vm[c2] = on && B.room[c2] >= 0 && !B.rooms[B.room[c2]].tower && own[c2] < 0 && !B.road[c2] ? 1 : 0; vo[c2] = vm[c2] ? 0 : 1; }
      var vf = new Float32Array(N2), vin = edt(vo, W2, H2), vout = edt(vm, W2, H2); for (c2 = 0; c2 < N2; c2++) vf[c2] = vm[c2] ? vin[c2] - G / 2 : -(vout[c2] - G / 2); blur(vf, W2, H2, 1);
      var vr = {}; for (c2 = 0; c2 < N2; c2++) if (vm[c2]) vr[B.room[c2]] = 1; exact(B, vf, W2, H2, 0, 0, Object.keys(vr).map(Number));
      B.streetF = { footway: fw, asphalt: as, verge: vf }; }
    if (B.streetF) { raise(out, B.streetF.footway, B.W, B.H, B.ox + G / 2, B.oy + G / 2, 0.05, 0, 'g_footway'); raise(out, B.streetF.asphalt, B.W, B.H, B.ox + G / 2, B.oy + G / 2, 0.06, 0, 'g_asphalt'); raise(out, B.streetF.verge, B.W, B.H, B.ox + G / 2, B.oy + G / 2, 0.03, 0, 'g_verge'); }
    if (B.towerF) raise(out, B.towerF, B.W, B.H, B.ox + G / 2, B.oy + G / 2, 0.03, 0, 'g_farm');
    var layers = {}; for (var name in out) layers[name] = new Float32Array(out[name]); return layers; }

  // ---- steps 3-4: masses, bridges, meeting the structure -------------------------------------------------------
  // ---- step 3: the library of buildings and the annealing (15 Dec 2026) ----------------------------------------
  //   The library: five kinds of each use (docs/保留的 18 个建筑方案.png). `fl` is the range of floors a kind is drawn well at; `as` is the form engine/build.js
  //   draws it with until its own is made. M.kinds lists the kinds in use, at least one of each use.
  //   (15 Dec 2026, night) every building takes part: the offices' towers turn and may be taken away or put back like the housing towers, and the shops'
  //   masses (made here now, no longer in engine/build.js) have their floors, point and turn set by it; the planting towers stand fixed but count in the
  //   gaps and the wind.
  //   The annealing: the rule-made towers are where it starts. One state: the kind of every settlement of offices and of every parcel of housing and commerce,
  //   every tower's point in its parcel and its floors, and whether a housing tower stands at all. One energy, six terms weighed by M.anneal.w:
  //     sky     a tower's height against the height field (the rule's own: 46–120 m offices, 21.6–75.6 m housing, by the field at its point)
  //     sun     (15 Dec 2026, evening) the share of five times of the equinox day, 9:00 to 15:00, at which a housing tower stands in the shadow of another tower
  //             or of a planting tower; and a slab whose long side is more than 15 degrees off facing south. Before: noon only, towers only, no facing
  //     wind    (the same day) the prevailing wind, from the south-west as in the reading (engine/climate.js): a tall slab broadside to it, and a gap under
  //             24 m between two towers that lies open to it. Rules of thumb, not a simulation of the flow
  //     gap     two towers closer than their radii plus the larger of 12 m and a quarter of the lower one's height
  //     gfa     a settlement's floor area of a use further than 3% from what the rule gave it
  //     mix     neighbours (within 220 m) of the same kind, kinds used unevenly, a kind on a parcel that does not suit it or at floors outside its range
  //     relief  the heights of one use in one settlement too alike (their spread under 22% of their mean)
  //   A step changes one thing: a tower's floors by up to three, its point to another within 30 m, a slab turned by up to 20 degrees, a kind, two kinds swapped, a tower (housing or office) taken away or put
  //   back (a parcel keeps one). Better is kept; worse is kept with probability exp(−ΔE / T), T falling from 0.05 to 0.05 × 10^(−3 + 2.5 × rand): `rand` is how
  //   much freedom is left at the end. The same seed gives the same city. A step costs the towers near the one changed, not the whole site.
  var KINDS = { office: { A: { fl: [11, 20] }, B: { fl: [16, 28] }, D: { fl: [12, 24] }, E: { fl: [12, 22] }, F: { fl: [14, 26] } },
                housing: { A: { fl: [8, 20] }, B: { fl: [6, 16] }, E: { fl: [14, 22] }, F: { fl: [8, 16] }, H: { fl: [3, 9] } },
                commercial: { C: { fl: [3, 9] }, E: { fl: [2, 4] }, H: { fl: [2, 5] }, I: { fl: [3, 9] } } };
  var ROUND = { D: 1, B: 1 };   // office forms with no corners: their orientation does not matter
  var FIT = { office: { A: function (f) { return 1 - Math.abs(f.fd - 0.55); }, B: function (f) { return f.fd; }, D: function (f) { return f.a / 9000; }, E: function (f) { return 1 - Math.abs(f.fd - 0.6); }, F: function (f) { return 1 - f.water / 150; } },
              housing: { A: function (f) { return 2 - f.el; }, B: function () { return 0.7; }, E: function (f) { return f.fd; }, F: function (f) { return (f.el - 1) / 1.2; }, H: function (f) { return 1 - f.fd; } },
              commercial: { C: function (f) { return 1 - f.a / 4000; }, E: function (f) { return 1 - f.deck / 40; }, H: function (f) { return 1 - f.water / 200; }, I: function (f) { return f.a / 4000; } } };
  var USES3 = ['office', 'housing', 'commercial'], LEGACY = { office: ['D', 'E', 'B', 'A'], housing: ['B', 'F', 'A'], commercial: ['C', 'I'] };
  function kindsOn(M) { var o = {}; USES3.forEach(function (u) { var l = ((M.kinds && M.kinds[u]) || []).filter(function (k, i, a) { return KINDS[u][k] && a.indexOf(k) === i; }); o[u] = l.length ? l : Object.keys(KINDS[u]); }); return o; }
  function anneal(B, Pk, M, TO, TH, TC, field, R, LO) { var A = M.anneal, Wt = A.w, U = B.parcels, z = Pk.z, FO = M.floorOffice, FH = M.floorHousing, on = kindsOn(M), nC = Pk.cent.length, i, j, k;
    var FC = M.floorShop, HR = { office: [46, 120], housing: [21.6, 75.6], commercial: [4 * FC, 9 * FC] }, FL = { office: FO, housing: FH, commercial: FC }, FMIN = { office: 8, housing: 6, commercial: 1 }, FMAX = { office: 28, housing: 22, commercial: 9 };
    function feat(ps) { var x = 0, y = 0, a = 0, wat = Infinity, dk = Infinity; ps.forEach(function (p) { var u = U[p]; x += u.x * u.a; y += u.y * u.a; a += u.a; if (u.dW < wat) wat = u.dW; for (var q = 0; q < u.cells.length; q += 3) if (B.dDeck[u.cells[q]] < dk) dk = B.dDeck[u.cells[q]]; });
      var u0 = U[ps[0]], W = B.W, m = u0.cells.length, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0, cx, cy; for (k = 0; k < m; k++) { sx += u0.cells[k] % W; sy += (u0.cells[k] / W) | 0; } sx /= m; sy /= m;
      for (k = 0; k < m; k++) { cx = u0.cells[k] % W - sx; cy = ((u0.cells[k] / W) | 0) - sy; sxx += cx * cx; sxy += cx * cy; syy += cy * cy; } var tr = sxx + syy, ds = Math.sqrt(Math.max(0, tr * tr / 4 - (sxx * syy - sxy * sxy)));
      return { x: x / a, y: y / a, a: a, water: wat, deck: dk, el: Math.sqrt((tr / 2 + ds) / Math.max(tr / 2 - ds, 1e-6)), fd: field(x / a, y / a) }; }
    // the towers and the keys (what carries a kind)
    var T = [], KEY = [], keyAt = {}, cand = {};
    function key(id, use, ps) { if (keyAt[id] == null) { keyAt[id] = KEY.length; KEY.push({ id: id, use: use, ps: ps, tw: [], nb: [], kind: null }); } else if (ps.length && KEY[keyAt[id]].ps.indexOf(ps[0]) < 0) KEY[keyAt[id]].ps.push(ps[0]); return keyAt[id]; }
    TO.forEach(function (t) { var q = key('o' + t.cluster, 'office', [t.parcel]); KEY[q].tw.push(T.length); T.push({ use: 'office', x: t.x, y: t.y, f: Math.max(FMIN.office, Math.min(FMAX.office, Math.round(t.h / FO))), r: t.r, need: t.r * 0.8 + 4, p: t.parcel, g: t.cluster, rank: t.rank || 1, i0: T.length, key: q, on: 1, base: 0, ref: t, rot: t.rot || 0, el: 0.18 }); });   // (15 Dec 2026, late) h is the top above the ground, as the massing's floor area and the drawing take it (base was the deck's top, counted twice)
    TH.forEach(function (t) { var q = key('h' + t.parcel, 'housing', [t.parcel]); KEY[q].tw.push(T.length); T.push({ use: 'housing', x: t.x, y: t.y, f: Math.max(FMIN.housing, Math.min(FMAX.housing, Math.round(t.h / FH))), r: Math.sqrt(t.ra * t.rb), need: Math.max(17, t.ra + 2), p: t.parcel, g: nC + t.cluster, rank: 1, key: q, on: 1, base: 0, ref: t, ga: Math.PI * t.ra * t.rb, rot: t.rot, el: Math.min(1, Math.max(0, t.ra / t.rb - 1.1) / 0.5) }); });
    U.forEach(function (u, ui) { if (z[ui] === 'commercial' && u.a >= 700 && sdOf(B, u).max >= 9) key('c' + ui, 'commercial', [ui]); });
    // (15 Dec 2026, night) the shops' masses take part as well: their floors, their point, their turn and whether each stands (a parcel keeps one)
    TC.forEach(function (t) { var q = key('c' + t.parcel, 'commercial', [t.parcel]); KEY[q].tw.push(T.length); T.push({ use: 'commercial', x: t.x, y: t.y, f: t.n, r: Math.sqrt(t.a * t.b), need: Math.max(9, 0.7 * t.a / 1.25), p: t.parcel, g: 2 * nC + t.cluster, rank: 1, key: q, on: 1, base: 0, ref: t, ga: Math.PI * t.a * t.b * 0.65, rot: t.rot, el: Math.min(1, Math.max(0, t.a / t.b - 1.1) / 0.5) }); });
    var n0 = T.length, NT = (TO.length + TH.length) || 1, nH0 = TH.length || 1, nK = KEY.length || 1, cnt = {}, nKu = {}, same = 0, fitSum = 0, order = {};
    USES3.forEach(function (u) { cnt[u] = {}; nKu[u] = 0; order[u] = 0; on[u].forEach(function (kd) { cnt[u][kd] = 0; }); });
    KEY.forEach(function (K0) { K0.f = feat(K0.ps); K0.fit = {}; on[K0.use].forEach(function (kd) { K0.fit[kd] = 1 - Math.max(0, Math.min(1, FIT[K0.use][kd](K0.f))); }); nKu[K0.use]++;
      var leg = LEGACY[K0.use].filter(function (kd) { return on[K0.use].indexOf(kd) >= 0; }), l = leg.length ? leg : on[K0.use]; K0.kind = l[order[K0.use]++ % l.length]; cnt[K0.use][K0.kind]++; fitSum += K0.fit[K0.kind]; });
    for (i = 0; i < KEY.length; i++) for (j = i + 1; j < KEY.length; j++) if (KEY[i].use === KEY[j].use && Math.hypot(KEY[i].f.x - KEY[j].f.x, KEY[i].f.y - KEY[j].f.y) < 220) { KEY[i].nb.push(j); KEY[j].nb.push(i); if (KEY[i].kind === KEY[j].kind) same++; }
    function setKind(q, kd) { var K0 = KEY[q], a, tw2 = gG ? K0.tw : []; for (a = 0; a < tw2.length; a++) if (T[tw2[a]].on) grp(T[tw2[a]], -1);   // a tower's floor area follows its form (formArea)
      for (a = 0; a < K0.nb.length; a++) { var o = KEY[K0.nb[a]].kind; if (o === K0.kind) same--; if (o === kd) same++; } cnt[K0.use][K0.kind]--; cnt[K0.use][kd]++; fitSum += K0.fit[kd] - K0.fit[K0.kind]; K0.kind = kd; for (a = 0; a < tw2.length; a++) if (T[tw2[a]].on) grp(T[tw2[a]], 1); }
    var nb = T.map(function () { return []; }), pc = {};
    var nbS = T.map(function () { return []; }), RS = 0;
    for (i = 0; i < n0; i++) { pc[T[i].p] = (pc[T[i].p] || 0) + 1; for (j = i + 1; j < n0; j++) { var dij = Math.hypot(T[i].x - T[j].x, T[i].y - T[j].y); if (T[i].p === T[j].p || dij < 240) { nb[i].push(j); nb[j].push(i); } } }
    function cands(p) { if (cand[p]) return cand[p]; var S = sdOf(B, U[p]), c = [], a, b; for (b = 0; b < S.h; b += 2) for (a = 0; a < S.w; a += 2) { var r = S.f[b * S.w + a]; if (r >= 8) c.push([S.x0 + a * G, S.y0 + b * G, r]); } return (cand[p] = c); }
    // the settlement's sums: floor area (against the rule's), heights
    var nG = 3 * nC, gG = new Float64Array(nG), gT = new Float64Array(nG), gS = new Float64Array(nG), gQ = new Float64Array(nG), gN = new Float64Array(nG), used = 0;
    function hOf(t) { return t.use === 'fixed' ? 1 : t.f * FL[t.use]; }
    // the sun on 21 March at five times of the day (9:00 to 15:00 solar time): toward the sun (east +x, north +y) and the shadow's length per metre of height
    var SUN = [-3, -1.5, 0, 1.5, 3].map(function (hh) { var L = A.lat * Math.PI / 180, ha = hh * 15 * Math.PI / 180, alt = Math.asin(Math.cos(L) * Math.cos(ha)), az = Math.atan2(-Math.sin(ha), -Math.sin(L) * Math.cos(ha)); return [Math.sin(az), Math.cos(az), 1 / Math.tan(alt)]; });
    // (15 Dec 2026, late) a shadow is looked for as far as the tallest tower can cast it at 9:00 (was 240 m: the tallest office's, 254 m, was cut)
    RS = 40 + Math.max(FMAX.office * FO, FMAX.housing * FH) * Math.max.apply(null, SUN.map(function (s) { return s[2]; }));
    for (i = 0; i < n0; i++) for (j = i + 1; j < n0; j++) if (Math.hypot(T[i].x - T[j].x, T[i].y - T[j].y) < RS + 30) { nbS[i].push(j); nbS[j].push(i); }
    var WX = Math.sin(A.bearing * Math.PI / 180), WY = Math.cos(A.bearing * Math.PI / 180), PTW = B.ptowers || (B.towers || []).map(function (p) { return { x: p[0], y: p[1], r: 24.7, top: 178.5 }; }), PF = T.map(function (t) { return PTW.filter(function (p) { return Math.hypot(p.x - t.x, p.y - t.y) < 240; }).map(function (p) { return { use: 'fixed', x: p.x, y: p.y, r: p.r, f: 1, base: p.top - 1 }; }); }), PT = T.map(function (t) { return t.use !== 'housing' ? [] : PTW.filter(function (p) { return Math.hypot(p.x - t.x, p.y - t.y) < 420; }).map(function (p) { return { x: p.x, y: p.y, r: p.r, top: p.top }; }); });
    // (16 Dec 2026, evening) the low blocks: read only. How long each stands in the towers' (and the planting towers', and the other low blocks') shadow is
    //   counted for the panel; it is not in the energy and they cast none on the towers, so the annealing goes exactly as before. Only what stands to the
    //   south can shade a low block, and only as far as its shadow reaches
    var LW = (LO || []).map(function (t) { return { x: t.x, y: t.y, r: Math.sqrt(t.ra * t.rb), top: t.h }; }), nL = LW.length, LT = LW.map(function () { return []; }), LF = LW.map(function () { return []; });
    LW.forEach(function (l, li) { T.forEach(function (t, a) { if (t.y - l.y < 40 && Math.hypot(t.x - l.x, t.y - l.y) < 40 + (t.use === 'office' ? FMAX.office * FO : FMAX.housing * FH) * SUN[0][2]) LT[li].push(a); });
      PTW.forEach(function (q) { if (Math.hypot(q.x - l.x, q.y - l.y) < 420) LF[li].push({ x: q.x, y: q.y, r: q.r, top: q.top }); }); LW.forEach(function (q, qi) { if (qi !== li && Math.hypot(q.x - l.x, q.y - l.y) < 200) LF[li].push(q); }); });
    function shL(li) { var l = LW[li], n = 0, k2, b; for (k2 = 0; k2 < SUN.length; k2++) { var sn = SUN[k2], hit = false; for (b = 0; b < LF[li].length && !hit; b++) hit = shadeAt(l, l.top, LF[li][b].x, LF[li][b].y, LF[li][b].r, LF[li][b].top, sn); for (b = 0; b < LT[li].length && !hit; b++) { var o = T[LT[li][b]]; if (o.on) hit = shadeAt(l, l.top, o.x, o.y, o.r, o.base + hOf(o), sn); } if (hit) n++; } return n / SUN.length; }
    function shade1(t, ox, oy, or, top, sn) { var vx = ox - t.x, vy = oy - t.y, al = vx * sn[0] + vy * sn[1]; if (al <= 0) return false; var lat = Math.abs(vx * sn[1] - vy * sn[0]); return lat < or + 0.5 * t.r && al - or < (top - 0.4 * hOf(t)) * sn[2]; }
    function shadeAt(t, h, ox, oy, or, top, sn) { var vx = ox - t.x, vy = oy - t.y, al = vx * sn[0] + vy * sn[1]; if (al <= 0) return false; var lat = Math.abs(vx * sn[1] - vy * sn[0]); return lat < or + 0.5 * t.r && al - or < (top - 0.4 * h) * sn[2]; }
    // how a slab stands: its long side off facing south (0 within 15 degrees, 1 end-on), and broadside to the prevailing wind (0 end-on, 1 broadside)
    function offSouth(t) { var a = Math.abs(Math.atan2(Math.sin(t.rot), Math.cos(t.rot))); if (a > Math.PI / 2) a = Math.PI - a; return Math.max(0, a - 0.262) / 1.309; }
    function broad(t) { return Math.abs(Math.cos(t.rot) * WY - Math.sin(t.rot) * WX); }
    function funnel(p, q) { if (p.use === 'commercial' || q.use === 'commercial') return 0; var vx = q.x - p.x, vy = q.y - p.y, d = Math.hypot(vx, vy) || 1, gap = d - p.r - q.r; if (gap >= 24) return 0; return (1 - Math.max(0, gap) / 24) * Math.abs(vx * WY - vy * WX) / d * Math.min(1, Math.min(p.base + hOf(p), q.base + hOf(q)) / 50); }
    function kfOf(t) { var K0 = KEY[t.key], kd = K0 && K0.kind, fa = M.formArea && M.formArea[t.use]; if (!kd || !fa) return 1; var as = (KINDS[t.use][kd] && KINDS[t.use][kd].as) || kd; return fa[as] || 1; }
    function gfaOf(t) { return (t.use === 'office' ? Math.PI * t.r * t.r * 0.86 * Math.floor((t.f * FO - M.deckTop) / FO) : t.ga * t.f) * kfOf(t); }   // (16 Dec 2026) as drawn: × the form's share (formArea)
    function formOf(t) { var kd = KEY[t.key].kind; return (KINDS[t.use][kd] && KINDS[t.use][kd].as) || kd; }
    function grp(t, s) { var h = hOf(t); gG[t.g] += s * gfaOf(t); gS[t.g] += s * h; gQ[t.g] += s * h * h; gN[t.g] += s; }
    T.forEach(function (t) { grp(t, 1); }); for (k = 0; k < nG; k++) { gT[k] = gG[k]; if (gT[k] > 0 && k < 2 * nC) used++; } used = used || 1;   // scaled by the towers' groups, as before the shops took part
    function globalE() { var eg = 0, er = 0, em = same / nK * 0.5 + fitSum / nK, a, u, l, kd;
      for (a = 0; a < nG; a++) { if (gT[a] > 0) { var d = Math.max(0, Math.abs(gG[a] - gT[a]) / gT[a] - 0.03) / 0.05; eg += d * d; } if (gN[a] >= 3) { var m = gS[a] / gN[a], sd = Math.sqrt(Math.max(0, gQ[a] / gN[a] - m * m)), v = Math.max(0, 1 - sd / m / 0.22); er += v * v; } }
      for (a = 0; a < 3; a++) { u = USES3[a]; l = on[u]; if (nKu[u]) for (k = 0; k < l.length; k++) { kd = cnt[u][l[k]] / nKu[u] - 1 / l.length; em += kd * kd; } }
      return Wt.gfa * eg / used + Wt.relief * er / used + Wt.mix * em; }
    function skyOf(t) { var fd = field(t.x, t.y), hr = HR[t.use], d = (hOf(t) - (hr[0] + (hr[1] - hr[0]) * fd) * t.rank) / 20; return d * d; }
    function rangeOf(t) { var r = KINDS[t.use][KEY[t.key].kind].fl; return t.f < r[0] ? (r[0] - t.f) * 0.2 : t.f > r[1] ? (t.f - r[1]) * 0.2 : 0; }
    function needOf(p, q) { if (p.use === 'commercial' || q.use === 'commercial') return 0.85 * (p.r + q.r) + 4; return p.r + q.r + Math.max(12, 0.25 * Math.min(hOf(p), hOf(q))); }   // a low shop beside a tower need only not touch it (the street between keeps them apart)
    function one(p, q) { return p.use === 'commercial' && q.use === 'commercial' && p.p === q.p; }   // a parcel's shop masses are one building, joined by bridges
    function gapOf(p, q) { if (one(p, q)) return 0; var d = Math.hypot(p.x - q.x, p.y - q.y), nd = needOf(p, q); return d < nd ? (nd - d) / nd * ((nd - d) / nd) : 0; }
    function shOf(a) { var t = T[a], l = nbS[a], pt = PT[a], n = 0, b, k2; if (!t.on || t.use !== 'housing') return 0;
      for (k2 = 0; k2 < SUN.length; k2++) { var sn = SUN[k2], hit = false; for (b = 0; b < pt.length && !hit; b++) hit = shade1(t, pt[b].x, pt[b].y, pt[b].r, pt[b].top, sn); for (b = 0; b < l.length && !hit; b++) { var o = T[l[b]]; if (o.on) hit = shade1(t, o.x, o.y, o.r, o.base + hOf(o), sn); } if (hit) n++; }
      return n / SUN.length; }
    // a building's orientation: housing slabs face south and stand end-on to the wind; a shop's long side faces south (its terraces and court in the sun);
    //   an office with corners meets the wind with a corner, not a face (less downdraught and buffeting); a round office has no orientation
    function corner(t) { var a = t.rot - Math.atan2(WY, WX); return (1 + Math.cos(4 * a)) / 2; }   // (15 Dec 2026, late) rot and the wind both as angles from east, anticlockwise (it took the compass bearing, right only for 225°)
    // (17 Dec 2026) a point block (housing A, an H: a bar with two wings) faces south by its bar as a slab does, weighed as a slab twice as long as it is wide:
    //   by its own footprint (nearly round) it weighed about half, and at 100,000 steps three of P2's eleven stood 27–44° off south
    function elOf(t) { return formOf(t) === 'A' ? Math.max(t.el, 2) : t.el; }
    function orientE(t) { if (t.use === 'housing') return (Wt.sun * 3 * elOf(t) * offSouth(t) + Wt.wind * 0.5 * t.el * broad(t) * broad(t) * Math.min(1, hOf(t) / 60)) / nH0;
      if (t.use === 'commercial') return Wt.sun * t.el * offSouth(t) / NT; return ROUND[formOf(t)] ? 0 : Wt.wind * corner(t) / NT; }
    // (15 Dec 2026, late) a shop's footprint (its outline at about the first floors, a × b, turned) kept inside its parcel: the share of 16 points round it
    //   that lie within 4 m of the parcel's edge (where engine/build.js cuts it), at a fifth of a gap's weight: more and they no longer turn to the south (P2: cut 24% -> 11%, facing south 24 -> 17 of 46)
    function outOf(t) { if (t.use !== 'commercial') return 0; var S = sdOf(B, U[t.p]), c = Math.cos(t.rot), s2 = Math.sin(t.rot), a = t.ref.a, b = t.ref.b, o = 0; for (var q = 0; q < 16; q++) { var th = q * Math.PI / 8, lx = a * Math.cos(th), ly = b * Math.sin(th), v = samp(S, t.x + lx * c - ly * s2, t.y + lx * s2 + ly * c) - 4; if (v < 0) o += Math.min(1, -v / 6); } return o / 16; }
    function towerE(t) { return t.on ? (Wt.sky * skyOf(t) + Wt.mix * rangeOf(t) + Wt.gap * 2 * outOf(t)) / NT + orientE(t) : 0; }
    function fixedE(a) { var t = T[a], pt = PF[a], g = 0, w = 0, b; if (!t.on) return 0; for (b = 0; b < pt.length; b++) { var o = pt[b]; g += gapOf(t, o); w += funnel(t, o); } return (Wt.gap * 10 * g + Wt.wind * 4 * w) / NT; }
    function local(a) { var t = T[a], l = nb[a], ls = nbS[a], e = towerE(t) + fixedE(a), g = 0, w = 0, s = shOf(a), b; for (b = 0; b < l.length; b++) if (t.on && T[l[b]].on) { g += gapOf(t, T[l[b]]); w += funnel(t, T[l[b]]); } for (b = 0; b < ls.length; b++) s += shOf(ls[b]); return e + (Wt.gap * 10 * g + Wt.wind * 4 * w) / NT + Wt.sun * s / nH0; }
    // (15 Dec 2026, late) an office parcel's towers rank 1 / 0.74 / 0.58 by their order, among those still standing: when one goes the next moves up
    function reRank(p) { var l = []; for (var a2 = 0; a2 < n0; a2++) if (T[a2].use === 'office' && T[a2].p === p && T[a2].on) l.push(T[a2]); l.sort(function (x, y) { return x.i0 - y.i0; }); l.forEach(function (t2, r2) { t2.rank = [1, 0.74, 0.58][Math.min(2, r2)]; }); }
    function parE(p, skip) { var e = 0; for (var a2 = 0; a2 < n0; a2++) if (a2 !== skip && T[a2].use === 'office' && T[a2].p === p) e += towerE(T[a2]); return e; }
    function keyE(q) { var l = KEY[q].tw, e = 0, a; for (a = 0; a < l.length; a++) e += towerE(T[l[a]]); return e; }
    function fullE() { var e = globalE(), a, b; for (a = 0; a < n0; a++) { var t = T[a]; e += towerE(t) + fixedE(a) + Wt.sun * shOf(a) / nH0; if (t.on) for (b = 0; b < nb[a].length; b++) if (nb[a][b] > a && T[nb[a][b]].on) e += (Wt.gap * 10 * gapOf(t, T[nb[a][b]]) + Wt.wind * 4 * funnel(t, T[nb[a][b]])) / NT; } return e; }
    function clearAt(a, x, y) { var t = T[a], l = nb[a], b; for (b = 0; b < l.length; b++) { var o = T[l[b]]; if (o.on && Math.hypot(x - o.x, y - o.y) < t.r + o.r + 4) return false; } return true; }
    function read() { var s = { shopsOut: 0, shopsOutSum: 0, commercial: 0, gfaShop: 0, cornerOn: 0, square: 0, shopsSouth: 0, shopsLong: 0, nearPlant: 0, shaded: 0, shadeHours: 0, slabs: 0, facing: 0, broadside: 0, funnels: 0, close: 0, lack: 0, same: same, office: 0, housing: 0, top: 0, gfaOffice: 0, gfaHousing: 0, kinds: { office: {}, housing: {}, commercial: {} }, kindsUsed: 0, lows: nL, lowShadeHours: 0 }, a, b; for (a = 0; a < nL; a++) s.lowShadeHours += shL(a) * 6;
      for (a = 0; a < n0; a++) { var t = T[a]; if (!t.on) continue; s[t.use]++; if (t.base + hOf(t) > s.top) s.top = t.base + hOf(t); s[t.use === 'office' ? 'gfaOffice' : t.use === 'housing' ? 'gfaHousing' : 'gfaShop'] += gfaOf(t); if (t.use === 'office' && !ROUND[formOf(t)]) { s.square++; if (corner(t) < 0.25) s.cornerOn++; } if (t.use === 'commercial') { var oo = outOf(t); if (oo > 0.05) s.shopsOut++; s.shopsOutSum += oo; } if (t.use === 'commercial' && t.el > 0) { s.shopsLong++; if (offSouth(t) < 0.07) s.shopsSouth++; } for (b = 0; b < PF[a].length; b++) if (gapOf(t, PF[a][b]) > 0) s.nearPlant++; var sf = shOf(a); if (t.use === 'housing') { s.shadeHours += sf * 6; if (t.el > 0) { s.slabs++; if (offSouth(t) < 0.07) s.facing++; if (broad(t) > 0.8) s.broadside++; } } if (sf > 0.3) s.shaded++;
        for (b = 0; b < nb[a].length; b++) { var o = T[nb[a][b]]; if (nb[a][b] > a && o.on && !one(t, o)) { var d = Math.hypot(t.x - o.x, t.y - o.y), nd = needOf(t, o); if (d < nd) { s.close++; s.lack += nd - d; } if (funnel(t, o) > 0.25) s.funnels++; } } }
      KEY.forEach(function (K0) { var m = s.kinds[K0.use]; if (!m[K0.kind]) { m[K0.kind] = 0; s.kindsUsed++; } m[K0.kind]++; }); s.E = fullE(); return s; }
    var seenP = {}; T.forEach(function (t) { if (t.use === 'office' && !seenP[t.p]) { seenP[t.p] = 1; reRank(t.p); } });   // a tower the rule left out (too little room) does not leave a gap in the ranks
    var before = read(), E = before.E, steps = Math.max(0, Math.round(A.steps)), T0 = 0.05, T1 = T0 * Math.pow(10, -3 + 2.5 * Math.max(0, Math.min(1, A.rand))), curve = [[0, E]], every = Math.max(1, Math.round(steps / 150)), kept = 0;
    function take(e0, e1, Tm) { return e1 <= e0 || R() < Math.exp(-(e1 - e0) / Tm); }
    if (n0 || KEY.length) for (var it = 0; it < steps; it++) { var Tm = T0 * Math.pow(T1 / T0, it / steps), mv = R(), a, t, e0, e1, q; if (it && it % every === 0) curve.push([it, E]);
      if (mv < 0.72 && n0) { a = (R() * n0) | 0; t = T[a]; if (!t.on) continue;
        if (mv >= 0.62) { if (t.use === 'housing' && !t.el) continue; var r0 = t.rot; e0 = towerE(t); t.rot = r0 + (R() - 0.5) * (t.use === 'office' ? 1.2 : 0.7); e1 = towerE(t); if (take(e0, e1, Tm)) { E += e1 - e0; kept++; } else t.rot = r0; continue; }
        if (mv < 0.4) { var f0 = t.f, f1 = Math.max(FMIN[t.use], Math.min(FMAX[t.use], f0 + ((R() * 7) | 0) - 3)); if (f1 === f0) continue;
          e0 = local(a) + globalE(); grp(t, -1); t.f = f1; grp(t, 1); e1 = local(a) + globalE(); if (take(e0, e1, Tm)) { E += e1 - e0; kept++; } else { grp(t, -1); t.f = f0; grp(t, 1); } }
        else { var c = cands(t.p), pt = null, tries; if (!c.length) continue; for (tries = 0; tries < 6 && !pt; tries++) { q = c[(R() * c.length) | 0]; if (q[2] >= t.need && Math.hypot(q[0] - t.x, q[1] - t.y) < 30 && clearAt(a, q[0], q[1])) pt = q; } if (!pt) continue;
          var x0 = t.x, y0 = t.y; e0 = local(a); t.x = pt[0]; t.y = pt[1]; e1 = local(a); if (take(e0, e1, Tm)) { E += e1 - e0; kept++; } else { t.x = x0; t.y = y0; } } }
      else if (mv < 0.9 || !n0) { if (!KEY.length) continue; q = (R() * KEY.length) | 0; var l = on[KEY[q].use], kd = l[(R() * l.length) | 0], k0 = KEY[q].kind; if (kd === k0) continue;
        e0 = keyE(q) + globalE(); setKind(q, kd); e1 = keyE(q) + globalE(); if (take(e0, e1, Tm)) { E += e1 - e0; kept++; } else setKind(q, k0); }
      else if (mv < 0.96) { q = (R() * KEY.length) | 0; var q2 = (R() * KEY.length) | 0, ka = KEY[q].kind, kb = KEY[q2].kind; if (KEY[q].use !== KEY[q2].use || ka === kb) continue;
        e0 = keyE(q) + keyE(q2) + globalE(); setKind(q, kb); setKind(q2, ka); e1 = keyE(q) + keyE(q2) + globalE(); if (take(e0, e1, Tm)) { E += e1 - e0; kept++; } else { setKind(q, ka); setKind(q2, kb); } }
      else { if (!A.count) continue; a = (R() * n0) | 0; t = T[a]; if (t.use === 'commercial') continue; if (t.on ? pc[t.p] < 2 : !clearAt(a, t.x, t.y)) continue;   // a parcel keeps one; the shops of a parcel keep their number (one for every 2,600 m²)
        var isO = t.use === 'office'; e0 = local(a) + globalE() + (isO ? parE(t.p, a) : 0); if (t.on) { grp(t, -1); t.on = 0; pc[t.p]--; } else { t.on = 1; pc[t.p]++; grp(t, 1); } if (isO) reRank(t.p); e1 = local(a) + globalE() + (isO ? parE(t.p, a) : 0);
        if (take(e0, e1, Tm)) { E += e1 - e0; kept++; } else { if (t.on) { grp(t, -1); t.on = 0; pc[t.p]--; } else { t.on = 1; pc[t.p]++; grp(t, 1); } if (isO) reRank(t.p); } }
      }
    // (17 Dec 2026) the gaps the annealing leaves: of two towers still nearer each other than they need (needOf), the smaller moves to the point of its own parcel,
    //   within 40 m, that clears every neighbour at the least cost; where there is none it stays as it is (Station P2: six pairs, four on one parcel, before)
    var spread = 0;
    for (var sp0 = 0; sp0 < 3 && steps; sp0++) { var mvd = 0;
      for (a = 0; a < n0; a++) { t = T[a]; if (!t.on || t.use === 'commercial') continue; var bad = false, b1;
        for (b1 = 0; b1 < nb[a].length && !bad; b1++) { var j1 = nb[a][b1], o1 = T[j1]; if (o1.on && o1.use !== 'commercial' && gapOf(t, o1) > 0 && (t.r < o1.r || (t.r === o1.r && a > j1))) bad = true; }
        if (!bad) continue; var c2 = cands(t.p), x0 = t.x, y0 = t.y, eb = Infinity, best2 = null; e0 = local(a);
        for (var ci = 0; ci < c2.length; ci++) { var qq = c2[ci]; if (qq[2] < t.need || Math.hypot(qq[0] - x0, qq[1] - y0) > 40) continue; t.x = qq[0]; t.y = qq[1]; var ok2 = true;
          for (b1 = 0; b1 < nb[a].length && ok2; b1++) { var o2 = T[nb[a][b1]]; if (o2.on && gapOf(t, o2) > 0) ok2 = false; } if (ok2) { var e2 = local(a); if (e2 < eb) { eb = e2; best2 = qq; } } }
        if (best2) { t.x = best2[0]; t.y = best2[1]; E += eb - e0; mvd++; spread++; } else { t.x = x0; t.y = y0; } }
      if (!mvd) break; }
    // (18 Dec 2026) what the moves leave: of two towers still too near, the lower comes down floor by floor until the gap is enough (it needs 12 m at least
    //   between the faces, and a quarter of the lower one's height); where 12 m is not there, it goes, if its parcel keeps another tower
    var lowered = 0, dropped = 0;
    for (a = 0; a < n0 && steps && A.quench !== false; a++) { t = T[a]; if (!t.on || t.use === 'commercial' || t.use === 'fixed') continue;
      for (b1 = 0; b1 < nb[a].length && t.on; b1++) { var j3 = nb[a][b1], o3 = T[j3]; if (!o3.on || o3.use === 'commercial' || o3.use === 'fixed' || gapOf(t, o3) <= 0) continue;
        if (hOf(t) > hOf(o3) || (hOf(t) === hOf(o3) && a < j3)) continue;   // the lower of the two gives way
        var face = Math.hypot(t.x - o3.x, t.y - o3.y) - t.r - o3.r, f0 = t.f;
        grp(t, -1); if (face >= 12) { while (t.f > 4 && gapOf(t, o3) > 0) t.f--; if (gapOf(t, o3) > 0) t.f = f0; else lowered++; } grp(t, 1);
        if (A.count && gapOf(t, o3) > 0 && pc[t.p] >= 2) { grp(t, -1); t.on = 0; pc[t.p]--; dropped++; }
        if (t.use === 'office') reRank(t.p); } }
    if (steps) curve.push([steps, E]);
    var after = read(), kinds = { office: {}, housing: {}, commercial: {} };
    KEY.forEach(function (K0) { kinds[K0.use][K0.id.slice(1)] = K0.kind; });
    T.forEach(function (t) { t.ref.rot = t.rot; if (t.use === 'commercial') t.ref.n = t.f; t.ref.x = t.x; t.ref.y = t.y; t.ref.h = t.f * FL[t.use]; t.ref.off = !t.on; if (t.use === 'office') t.ref.rank = t.rank; });
    return { kinds: kinds, stats: { steps: steps, kept: kept, spread: spread, lowered: lowered, dropped: dropped, rand: A.rand, drift: Math.abs(E - after.E), curve: curve, before: before, after: after, on: on } }; }

  function massing(B, Pk, Min, reuse) { var M = merge(DEF.mass, Min), U = B.parcels, z = Pk.z, cent = Pk.cent, W = B.W, H = B.H, N = W * H, out = {}, R = rng(M.seed), i, k;
    var st = { slabs: 0, office: 0, housing: 0, commercial: 0, bridgeOffice: 0, bridgeHousing: 0, walkLinks: 0, hOffice: 0, hHousing: 0, hHousingMin: Infinity, hShop: 0, lowBridge: Infinity, walkA: 0, bridgeLongest: 0, bridgeTooLong: 0 };
    var gfa = cent.map(function () { return { office: 0, housing: 0, commercial: 0 }; }), towersO = [], towersH = [], spans = [];
    function field(x, y) { var m = 0; for (var c = 0; c < cent.length; c++) { var d = Math.hypot(x - cent[c].p[0], y - cent[c].p[1]), v = (cent[c].tower ? 1 : 0.75) * Math.exp(-(d / M.sigma) * (d / M.sigma)); if (v > m) m = v; } return m; }
    function gi(x, y) { var ix = Math.floor((x - B.ox) / G), iy = Math.floor((y - B.oy) / G); return ix < 0 || iy < 0 || ix >= W || iy >= H ? -1 : iy * W + ix; }
    var tmpF = null;
    function win(S, fn) { if (!tmpF || tmpF.length < S.w * S.h) tmpF = new Float32Array(S.w * S.h); for (var j = 0; j < S.h; j++) for (var q = 0; q < S.w; q++) tmpF[j * S.w + q] = fn(S.x0 + q * G, S.y0 + j * G, j * S.w + q, (S.j0 + j) * W + S.i0 + q); return tmpF; }
    function deckOut(g) { return B.deck[g] ? -1 : B.dDeck[g] - G / 2; }
    function meet(S, v, k, g) { if (!M.meet) return v; return Math.min(Math.max(v, Math.min(M.apron + S.f[k], M.apron - B.dDeck[g])), deckOut(g), B.road[g] ? -1 : B.dRoad[g] - G / 2); }   // the strip toward the deck, up to its edge, and never onto a street
    // commercial: terraces stepping back toward the centre, green roofs on the upper two, a court in the large ones
    U.forEach(function (u, ui) { if (z[ui] !== 'commercial') return; var S = sdOf(B, u), c = cent[Pk.own[ui]].p, dx = c[0] - u.x, dy = c[1] - u.y, dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      var wid = S.max, n = Math.max(2, Math.min(6, Math.round(2 + 4 * field(u.x, u.y) + u.a / 2500))), step = Math.max(3, Math.min(7, wid * 0.9 / n)), sh = step * 0.75, made = 0, top = 0;
      for (var t = 0; t < n; t++) { var f = win(S, function (x, y, k, g) { var v = Math.min(samp(S, x - dx * sh * t, y - dy * sh * t) - (3 + t * step), S.f[k] - 3);
          if (u.a > 2200 && t < Math.max(1, n - 2)) v = Math.min(v, -(samp(S, x + dx * wid * 0.25, y + dy * wid * 0.25) - wid * 0.62 + 2.5 * t));
          return t === 0 ? meet(S, v, k, g) : v; });
        var zt = M.deckZ + t * M.floorShop, a = raise(out, f, S.w, S.h, S.x0, S.y0, zt, t ? zt - M.floorShop : 0, t > 0 && t >= n - 2 ? 'roof' : 'commercialTop', 'commercial'); if (a < 120) break; made++; top = zt; gfa[Pk.own[ui]].commercial += a * (t ? 1 : 1.5); }
      if (made) { st.commercial++; if (top > st.hShop) st.hShop = top; } });
    // office: three terraces at the structure's three levels, then one to three drums, the tallest nearest the centre
    U.forEach(function (u, ui) { if (z[ui] !== 'office') return; var S = sdOf(B, u), wid = S.max, c = cent[Pk.own[ui]].p, lv = [M.deckZ, (M.deckZ + M.deckTop) / 2, M.deckTop], offs = [0, Math.min(6, wid * 0.18), Math.min(12, wid * 0.36)], ok = 0;
      for (var t = 0; t < 3; t++) { var f = win(S, function (x, y, k, g) { var v = S.f[k] - 4 - offs[t]; return t === 0 ? meet(S, v, k, g) : v; }), a = raise(out, f, S.w, S.h, S.x0, S.y0, lv[t], t ? lv[t - 1] : 0, t === 2 ? 'roof' : 'officeTop', 'office'); if (a < 150) break; ok++; gfa[Pk.own[ui]].office += a * (t ? 1 : 1.5); }
      if (ok < 3 || wid < 12) return;
      var sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0, m = u.cells.length; for (k = 0; k < m; k++) { var cx = u.cells[k] % W, cy = (u.cells[k] / W) | 0; sx += cx; sy += cy; } sx /= m; sy /= m;
      for (k = 0; k < m; k++) { cx = u.cells[k] % W - sx; cy = ((u.cells[k] / W) | 0) - sy; sxx += cx * cx; sxy += cx * cy; syy += cy * cy; }
      var th = 0.5 * Math.atan2(2 * sxy, sxx - syy), ax = Math.cos(th), ay = Math.sin(th), lo = Infinity, hi = -Infinity; for (k = 0; k < m; k += 5) { var pr = (u.cells[k] % W - sx) * ax + (((u.cells[k] / W) | 0) - sy) * ay; if (pr < lo) lo = pr; if (pr > hi) hi = pr; }
      var L = (hi - lo) * G, ox = B.ox + (sx + 0.5) * G, oy = B.oy + (sy + 0.5) * G, n = u.a < 3600 ? 1 : u.a < 6000 ? 2 : 3, lay = [[[0, 0]], [[-0.24, 1], [0.24, -1]], [[-0.3, 1], [0, -1.4], [0.3, 1]]][n - 1];
      var pos = lay.map(function (l) { return [ox + ax * L * l[0] - ay * wid * 0.12 * l[1], oy + ay * L * l[0] + ax * wid * 0.12 * l[1]]; }).sort(function (a, b) { return Math.hypot(a[0] - c[0], a[1] - c[1]) - Math.hypot(b[0] - c[0], b[1] - c[1]); });
      pos.forEach(function (p, t) { var rr = [17, 14.5, 12.5][t], room = samp(S, p[0], p[1]) - 4; if (room < rr * 0.8) { if (t === 0) { p = [S.ax, S.ay]; room = S.max - 4; } rr = Math.min(rr, room / 0.8); } if (rr < 8) return;
        var h = (46 + 74 * field(p[0], p[1])) * [1, 0.74, 0.58][t];
        towersO.push({ x: p[0], y: p[1], h: h, r: rr, parcel: ui, cluster: Pk.own[ui], rank: [1, 0.74, 0.58][t], rot: th + t * 0.44 }); }); });
    // housing: oval drums of three kinds in a garden, lower to the south
    U.forEach(function (u, ui) { if (z[ui] !== 'housing') return; var S = sdOf(B, u), cand = [], sp = M.housingGrid, row = 0;
      for (var y = S.y0; y < S.y0 + S.h * G; y += sp * 0.87, row++) for (var x = S.x0 + (row % 2 ? sp / 2 : 0); x < S.x0 + S.w * G; x += sp) if (samp(S, x, y) >= M.housingEdge) cand.push([x, y]);
      if (!cand.length && S.max >= 13) cand.push([S.ax, S.ay]);
      // (16 Dec 2026) a parcel too narrow for a tower (under 26 m) takes a low slab along its length, 4–6 floors (it was left a courtyard): its axis the
      //   parcel's own, as long as it stays 1.5 m more than its half-width inside the parcel, at most M.slabMax long; a short parcel takes a small block as long as it is wide
      if (!cand.length) { if (!M.slabs || S.max < 5) return; var mx = 0, my = 0, sxx = 0, sxy = 0, syy = 0, m = u.cells.length, k2; for (k2 = 0; k2 < m; k2++) { mx += u.cells[k2] % B.W; my += (u.cells[k2] / B.W) | 0; } mx /= m; my /= m;
        for (k2 = 0; k2 < m; k2++) { var ddx = u.cells[k2] % B.W - mx, ddy = ((u.cells[k2] / B.W) | 0) - my; sxx += ddx * ddx; sxy += ddx * ddy; syy += ddy * ddy; }
        var th2 = 0.5 * Math.atan2(2 * sxy, sxx - syy), cx2 = Math.cos(th2), sy2 = Math.sin(th2), rb2 = Math.min(S.max * 0.7, 7), a0 = 0, a1 = 0;
        while (a1 < M.slabMax && samp(S, S.ax + cx2 * (a1 + 2), S.ay + sy2 * (a1 + 2)) >= rb2 + 1.5) a1 += 2; while (a1 - a0 < M.slabMax && samp(S, S.ax - cx2 * (-a0 + 2), S.ay - sy2 * (-a0 + 2)) >= rb2 + 1.5) a0 -= 2;
        var len2 = Math.max(a1 - a0, 2 * rb2); if (rb2 < 3.5) return; var mid = (a0 + a1) / 2, h2 = (4 + Math.round(2 * field(S.ax, S.ay))) * M.floorHousing;
        towersH.push({ x: S.ax + cx2 * mid, y: S.ay + sy2 * mid, h: h2, ra: len2 / 2, rb: rb2, rot: th2, parcel: ui, cluster: Pk.own[ui], low: true }); return; }
      cand = cand.slice(0, M.housingMax);
      var ylo = Infinity, yhi = -Infinity; cand.forEach(function (c) { if (c[1] < ylo) ylo = c[1]; if (c[1] > yhi) yhi = c[1]; });
      cand.forEach(function (c) { var nth = yhi - ylo < 1 ? 0.5 : (c[1] - ylo) / (yhi - ylo), h = (21.6 + 36 * field(c[0], c[1])) * (0.72 + 0.5 * nth) * (0.88 + 0.24 * R()), q = R(), kind = q < 0.4 ? 0 : q < 0.75 ? 1 : 2;
        var ra = [9 + 2 * R(), 12 + 3 * R(), 9.5 + 2 * R()][kind], rb = ra * [0.85 + 0.15 * R(), 0.6 + 0.2 * R(), 1][kind], len = kind === 2 ? 9 + 6 * R() : 0, rot = (R() - 0.5) * 1.2, room = samp(S, c[0], c[1]);
        if (room < ra + len + 2) { ra = Math.min(10, room - 2); rb = ra * 0.9; len = 0; kind = 0; } if (ra < 6) return;
        h = Math.max(6, Math.round(h * [1.2, 0.8, 0.95][kind] / M.floorHousing)) * M.floorHousing;   // (15 Dec 2026, late) six floors at least, as engine/build.js draws them (it was 3 here)
        towersH.push({ x: c[0], y: c[1], h: h, ra: ra + len, rb: rb, rot: rot, parcel: ui, cluster: Pk.own[ui] }); }); });
    // (15 Dec 2026) the towers above are where the rule puts them; the annealing moves them, sets their floors and gives every settlement and parcel its kind,
    //   then they are raised. With no steps the rule's towers stand as they are and engine/build.js takes its kinds in turn, as before.
    // the shops' masses (moved here from engine/build.js, 15 Dec 2026 night, so the annealing can move them): pebbles where the parcel has most room, apart from
    //   each other, a pebble for every 2,600 m² up to five; their floors fall from nine near the settlement's centre
    var towersC = [], hsh = function (n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    U.forEach(function (u, ui) { if (z[ui] !== 'commercial' || u.a < 700) return; var S = sdOf(B, u); if (S.max < 9) return; var cen = cent[Pk.own[ui]].p, dC = Math.hypot(cen[0] - u.x, cen[1] - u.y), nmax = Math.max(4, Math.min(9, Math.round(9 - dC / 70))), want = Math.max(1, Math.min(5, Math.round(u.a / 2600))), cd = [], pb = [[S.ax, S.ay, S.max]], q;
      for (q = 0; q < u.cells.length; q += 5) { var cx = B.ox + (u.cells[q] % W + 0.5) * G, cy = B.oy + (((u.cells[q] / W) | 0) + 0.5) * G; cd.push([cx, cy, samp(S, cx, cy)]); }
      while (pb.length < want) { var best = null, bs = 9; cd.forEach(function (p) { var m = p[2]; pb.forEach(function (b) { m = Math.min(m, Math.hypot(p[0] - b[0], p[1] - b[1]) * 0.45); }); if (m > bs) { bs = m; best = p; } }); if (!best) break; pb.push(best); }
      pb.forEach(function (p, i) { var a = Math.max(11, Math.min(46, p[2] * 1.25)); towersC.push({ x: p[0], y: p[1], a: a, b: a * (0.62 + 0.16 * hsh(ui * 3 + i)), rot: hsh(ui * 11 + i) * Math.PI, n: Math.max(3, Math.round(nmax * Math.max(0.5, Math.min(1, a / 34)))), dx: (hsh(ui + i * 5) - 0.5) * 12, dy: (hsh(ui * 2 + i * 7) - 0.5) * 12, ph: hsh(ui * 13 + i) * 6.283, parcel: ui, cluster: Pk.own[ui] }); }); });
    // (16 Dec 2026) step 4 (bridges, their span and clear height, the terrace meeting the structure) does not change what the annealing does: given the last
    //   result (reuse, CS.massing's annealState) for the same parcels, uses and step-3 settings, its towers are set as they were instead of annealed again
    var TH2 = towersH.filter(function (t) { return !t.low; }), AN = null, AK = null;   // the low slabs (under 22 m) stay as the rule puts them
    if (M.anneal && M.anneal.steps > 0) { AK = annealKey(B, Pk, M);
      if (reuse && reuse.key === AK && reuse.O.length === towersO.length && reuse.H.length === TH2.length && reuse.C.length === towersC.length) {
        var put = function (l, v) { l.forEach(function (t, i) { var q = v[i]; t.x = q[0]; t.y = q[1]; t.h = q[2]; t.rot = q[3]; t.off = !!q[4]; if (q[5] != null) t.rank = q[5]; if (q[6] != null) t.n = q[6]; }); };
        put(towersO, reuse.O); put(TH2, reuse.H); put(towersC, reuse.C); AN = { kinds: reuse.kinds, stats: reuse.stats, reused: true }; }
      else AN = anneal(B, Pk, M, towersO, TH2, towersC, field, R, towersH.filter(function (t) { return t.low; })); }
    var snap = function (l) { return l.map(function (t) { return [t.x, t.y, t.h, t.rot, t.off ? 1 : 0, t.rank == null ? null : t.rank, t.n == null ? null : t.n]; }); };
    var annealState = AN ? { key: AK, O: snap(towersO), H: snap(TH2), C: snap(towersC), kinds: AN.kinds, stats: AN.stats } : null;
    if (AN) { towersH = towersH.filter(function (t) { return !t.off; }); towersO = towersO.filter(function (t) { return !t.off; }); towersC = towersC.filter(function (t) { return !t.off; }); }
    st.shops = towersC.length; st.hShopTop = towersC.reduce(function (m, t) { return Math.max(m, t.n * M.floorShop); }, 0);   // (15 Dec 2026, late) the shops' masses as drawn (engine/build.js), for the panel: st.commercial and st.hShop are the plan's slabs
    towersO.forEach(function (t) { var c = cent[t.cluster].p; drum(out, 'office', t.x, t.y, t.r, t.r * 0.86, t.rot, M.deckTop - 0.1, t.h, 0.93, c[0] - t.x, c[1] - t.y, 5);
      st.office++; if (t.h > st.hOffice) st.hOffice = t.h; gfa[t.cluster].office += Math.PI * t.r * t.r * 0.86 * Math.floor((t.h - M.deckTop) / M.floorOffice); });
    towersH.forEach(function (t) { drum(out, 'housing', t.x, t.y, t.ra, t.rb, t.rot, 0, t.h, 0.97, 0.3, -1, 5);
      st.housing++; if (!t.low && t.h > st.hHousing) st.hHousing = t.h; if (!t.low && t.h < st.hHousingMin) st.hHousingMin = t.h; gfa[t.cluster].housing += (t.low ? 3.6 : Math.PI) * t.ra * t.rb * Math.round(t.h / M.floorHousing); if (t.low) st.slabs = (st.slabs || 0) + 1; });   // a slab is a rounded box, not an oval
    // bridges: office to office, housing to housing; the shortest set that joins each group
    // (18 Dec 2026) the towers as the bridges see them, and the sun and wind of the annealing
    var BA = M.bridgeAnneal !== false, AW = (M.anneal && M.anneal.w) || DEF.mass.anneal.w, AL = (M.anneal && M.anneal.lat) || 51.5, ABr = (M.anneal && M.anneal.bearing) || 225,
      ENV = { WX: Math.sin(ABr * Math.PI / 180), WY: Math.cos(ABr * Math.PI / 180), SUN: [-3, -1.5, 0, 1.5, 3].map(function (hh) { var L = AL * Math.PI / 180, ha = hh * 15 * Math.PI / 180, alt = Math.asin(Math.cos(L) * Math.cos(ha)), az = Math.atan2(-Math.sin(ha), -Math.sin(L) * Math.cos(ha)); return [Math.sin(az), Math.cos(az), 1 / Math.tan(alt)]; }), cols: true },
      BWu = M.bridgeW || DEF.mass.bridgeW, BW = { wind: BWu.wind, sun: 0.1 * BWu.sun, join: 4, level: 0.3 * BWu.level, gsun: 0.1 * BWu.sun / 100 }, ALL = towersO.map(function (t) { return { x: t.x, y: t.y, r: t.r, top: t.h }; }).concat(towersH.map(function (t) { return { x: t.x, y: t.y, r: Math.sqrt(t.ra * t.rb), top: t.h, fl: Math.round(t.h / M.floorHousing) }; })), nO = towersO.length;
    // (18 Dec 2026) the parks, farmland and productive landscape, where a bridge's shadow counts (100 m² of it weigh as one housing floor)
    { var gm = new Uint8Array(N); U.forEach(function (u, ui) { if (z[ui] === 'farm' || z[ui] === 'agripark' || z[ui] === 'public') for (var q = 0; q < u.cells.length; q++) gm[u.cells[q]] = 1; }); ENV.gnd = { m: gm, ox: B.ox, oy: B.oy, W: W, H: H, G: G }; }
    // (18 Dec 2026) a second, higher bridge between two tall towers: worth it when it saves the upper floors' lift ride (in floor-metres) more than it costs
    function hiBand(c, a, b, lo, flH) { var mh = Math.min(a.h, b.h), z0 = Math.max(lo + 18, 0.55 * mh), z1 = Math.min(0.85 * mh, mh - 7.2), Z = []; if (z1 < z0) return null; for (var q = 0; q < 3; q++) Z.push(Math.round((z0 + (z1 - z0) * q / 2) / flH) * flH); var h = Object.assign({}, c, { hi: true, lo: null }); return { c: h, Z: Z }; }
    function rideOf(C, T, flH, base) { return function (on, hz) { var n = T.length, top = new Float64Array(n), hi = [], pen = 0, ben = 0, e; for (e = 0; e < n; e++) top[e] = base;
      for (e = 0; e < C.length; e++) if (on[e] && !C[e].hi) { var zz = C[e].z[hz[e]]; if (zz > top[C[e].i]) top[C[e].i] = zz; if (zz > top[C[e].k]) top[C[e].k] = zz; }
      for (e = 0; e < C.length; e++) if (on[e] && C[e].hi) { var zh = C[e].z[hz[e]], lo = C[e].lo; if (lo == null || !on[lo] || Math.abs(zh - C[lo].z[hz[lo]]) < 18) pen += 50; (hi[C[e].i] || (hi[C[e].i] = [])).push(zh); (hi[C[e].k] || (hi[C[e].k] = [])).push(zh); }
      for (var t = 0; t < n; t++) if (hi[t]) for (var zf = top[t] + flH; zf < T[t].h; zf += flH) { var d0 = zf - top[t], d1 = d0; hi[t].forEach(function (zh) { d1 = Math.min(d1, Math.abs(zf - zh)); }); ben += d0 - d1; }
      return pen - (M.rideW == null ? DEF.mass.rideW : M.rideW) * ben / 400; }; }
    st.bridgeHigh = 0; st.bridgeAnneal = null; st.bridgeGlass = 0; var bA = { office: null, housing: null }, GLAZE = M.glaze >= 1.5 ? Infinity : M.glaze;   // a bridge in the wind (exposure over 0.8: broadside, high, unsheltered) is glazed; one in the lee or along the wind open
    function bSum(C, edges) { var r = { n: edges.length, wind: 0, sun: 0, broadside: 0, span: 0, z: 0, glass: 0 }; edges.forEach(function (e) { var c = C[e[0]]; r.wind += c.expo[e[1]]; r.sun += c.sun[e[1]]; r.span += c.span; r.z += c.z[e[1]]; r.gsun = (r.gsun || 0) + (c.gsun[e[1]] || 0); if (c.cross > 0.7) r.broadside++; if (c.expo[e[1]] > GLAZE) r.glass++; }); return r; }
    // the wind on a bridge the rule placed (bridgeAnneal off), so that the glazing still follows the wind
    function expoOf(a, b, z, wd) { var c = { a: a, b: b, span: 0, w: wd, dep: 2, zr: z }; if (bridgeCosts(c, [z], ALL, ENV, BW, M.spanMax)) return c.expo[0]; var L = Math.hypot(b.x - a.x, b.y - a.y) || 1; return Math.abs((b.x - a.x) / L * ENV.WY - (b.y - a.y) / L * ENV.WX) * Math.pow(z / 10, 0.22); }
    function nearest(c, z0) { var b = 0; for (var q = 1; q < c.z.length; q++) if (Math.abs(c.z[q] - z0) < Math.abs(c.z[b] - z0)) b = q; return b; }
    if (M.bridges) { var E = []; for (i = 0; i < towersO.length; i++) for (k = i + 1; k < towersO.length; k++) { var d = Math.hypot(towersO[i].x - towersO[k].x, towersO[i].y - towersO[k].y); if (d < M.officeSpan && d - towersO[i].r - towersO[k].r <= M.spanMax) E.push([i, k, d]); }
      var zRule = function (a, b, n) { return Math.max(M.clear + 8, [0.6, 0.42, 0.5][n % 3] * Math.min(a.h, b.h) * 0.86); }, FO2 = forest(towersO.length, E), OB;
      if (BA) { var CO = [], start = [], idx = {}, ruleN = {}; FO2.forEach(function (e, n) { ruleN[e[0] + ',' + e[1]] = n; }); E.forEach(function (e) { var a = towersO[e[0]], b = towersO[e[1]], sp = Math.max(0, e[2] - a.r - b.r), lo = M.clear + 8, hi = Math.max(lo, 0.6 * Math.min(a.h, b.h) * 0.86), Z = [];
          for (var zz = lo; zz <= hi + 1e-6; zz += Math.max(M.floorOffice, (hi - lo) / 4)) Z.push(zz); if (!Z.length) Z.push(lo);
          var c = { i: e[0], k: e[1], a: ALL[e[0]], b: ALL[e[1]], span: sp, w: 7, dep: Math.max(2, Math.min(4.3, sp / 14)), e: e, zr: zRule(a, b, ruleN[e[0] + ',' + e[1]] === undefined ? 2 : ruleN[e[0] + ',' + e[1]]) }; if (bridgeCosts(c, Z, ALL, ENV, BW, M.spanMax)) { idx[e[0] + ',' + e[1]] = CO.length; CO.push(c);
            var hb = M.bridgeHigh && hiBand(c, a, b, hi, M.floorOffice); if (hb) { hb.c.lo = CO.length - 1; hb.c.zr = hb.Z[1]; if (bridgeCosts(hb.c, hb.Z, ALL, ENV, BW, M.spanMax)) CO.push(hb.c); } } });
        FO2.forEach(function (e, n) { var q = idx[e[0] + ',' + e[1]]; if (q !== undefined) start.push([q, nearest(CO[q], zRule(towersO[e[0]], towersO[e[1]], n))]); });
        var rO = bridgeAnneal(CO, towersO.length, BW, { start: start, steps: 40 * CO.length + 2000, extra: M.bridgeHigh ? rideOf(CO, towersO, M.floorOffice, M.deckTop) : null }, rng(M.seed * 31 + 7)); bA.office = { cands: CO.length, before: bSum(CO, start), after: bSum(CO, rO.edges), E0: rO.E0, E: rO.E, pieces: rO.pieces };
        OB = rO.edges.map(function (h) { var c = CO[h[0]]; return [c.e, c.z[h[1]], c.expo[h[1]], !!c.hi]; });
      } else OB = FO2.map(function (e, n) { var z = zRule(towersO[e[0]], towersO[e[1]], n); return [e, z, expoOf(ALL[e[0]], ALL[e[1]], z, 7)]; });
      OB.forEach(function (eh) { var e = eh[0], a = towersO[e[0]], b = towersO[e[1]], zt = eh[1], sp = Math.max(0, e[2] - a.r - b.r), low = bridge(out, 'bridgeOffice', [a.x, a.y], [b.x, b.y], zt, 7, Math.max(2, Math.min(4.3, sp / 14)), 0.12, 2.5, M.clear); if (eh[2] > GLAZE) { bridge(out, 'bridgeGlazing', [a.x, a.y], [b.x, b.y], zt + 3.2, 6.2, 3.2, 0.12, 2.5, 0); bridge(out, 'bridgeRoof', [a.x, a.y], [b.x, b.y], zt + 3.5, 6.6, 0.3, 0.12, 2.5, 0); mullions(out, 'bridgeFrame', [a.x, a.y], [b.x, b.y], zt, 6.2, 3.3, 0.12, 2.5, 3); st.bridgeGlass++; } if (eh[3]) st.bridgeHigh++;   // the glass gallery: 3.2 m of glass, a thin roof
        st.bridgeOffice++; if (low < st.lowBridge) st.lowBridge = low; if (sp > st.bridgeLongest) st.bridgeLongest = sp; spans.push({ use: 'office', a: [a.x, a.y], b: [b.x, b.y], z: zt, span: sp, expo: eh[2] == null ? null : eh[2], glass: eh[2] > GLAZE, high: !!eh[3] }); }); }
    if (M.bridges) { var rs = 0, rn = 0; towersO.forEach(function (t) { var lv = [M.deckTop]; spans.forEach(function (b) { if (b.use === 'office' && (Math.hypot(b.a[0] - t.x, b.a[1] - t.y) < 1 || Math.hypot(b.b[0] - t.x, b.b[1] - t.y) < 1)) lv.push(b.z); });
      for (var zf = M.deckTop + M.floorOffice; zf < t.h; zf += M.floorOffice) { rs += Math.min.apply(null, lv.map(function (v) { return Math.abs(zf - v); })); rn++; } }); st.rideOffice = rn ? rs / rn : null; }
    var E2 = []; for (i = 0; i < towersH.length; i++) for (k = i + 1; k < towersH.length; k++) { if (towersH[i].low || towersH[k].low) continue;   // no sky bridge to a low block (under the bridges' clear height)
      d = Math.hypot(towersH[i].x - towersH[k].x, towersH[i].y - towersH[k].y); if (d < M.housingSpan) E2.push([i, k, d * (towersH[i].parcel === towersH[k].parcel ? 1 : 1.6)]); }
    var HF = forest(towersH.length, E2);
    // the walkway branches out: a collar round each housing tower, a branch to the nearest edge of the deck, the towers of one parcel joined
    var topM = new Uint8Array(N), hp = new Uint8Array(N);
    U.forEach(function (u, ui) { if (z[ui] === 'housing') for (var q = 0; q < u.cells.length; q++) hp[u.cells[q]] = 1; });
    function disc(x, y, r) { var cx = (x - B.ox) / G, cy = (y - B.oy) / G, rr = r / G; for (var yy = Math.max(0, Math.floor(cy - rr)); yy <= Math.min(H - 1, cy + rr); yy++) for (var xx = Math.max(0, Math.floor(cx - rr)); xx <= Math.min(W - 1, cx + rr); xx++) if (Math.hypot(xx + 0.5 - cx, yy + 0.5 - cy) <= rr) topM[yy * W + xx] = 1; }
    function ribbon(p, q, w0, w1, bulge) { var dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 0.5) return; var nx = -dy / L, ny = dx / L, pts = bez(p, [p[0] + dx * 0.35 + nx * bulge * L, p[1] + dy * 0.35 + ny * bulge * L], [p[0] + dx * 0.65 + nx * bulge * L, p[1] + dy * 0.65 + ny * bulge * L], q, Math.max(8, Math.ceil(L / 3)));
      pts.forEach(function (pt, n) { disc(pt[0], pt[1], (w0 + (w1 - w0) * n / (pts.length - 1)) / 2); }); }
    towersH.forEach(function (t, n) { var c = Math.cos(t.rot), s = Math.sin(t.rot); for (var a = -1; a <= 1; a += 0.5) disc(t.x + c * (t.ra - t.rb) * a, t.y + s * (t.ra - t.rb) * a, t.rb + 5);
      var g0 = gi(t.x, t.y), best = -1, bd = 90 / G, cx = g0 % W, cy = (g0 / W) | 0, rr = Math.ceil(bd); if (g0 < 0) return;
      for (var yy = Math.max(0, cy - rr); yy <= Math.min(H - 1, cy + rr); yy++) for (var xx = Math.max(0, cx - rr); xx <= Math.min(W - 1, cx + rr); xx++) if (B.deck[yy * W + xx]) { var dd = Math.hypot(xx - cx, yy - cy); if (dd < bd) { bd = dd; best = yy * W + xx; } }
      if (best >= 0 && bd * G > 1) { var qx = B.ox + (best % W + 0.5) * G, qy = B.oy + (((best / W) | 0) + 0.5) * G, vl = Math.hypot(qx - t.x, qy - t.y) || 1; ribbon([t.x, t.y], [qx + (qx - t.x) / vl * 5, qy + (qy - t.y) / vl * 5], 7, 13, 0.16 * (n % 2 ? 1 : -1)); } });
    HF.forEach(function (e) { var a = towersH[e[0]], b = towersH[e[1]]; if (a.parcel === b.parcel) { ribbon([a.x, a.y], [b.x, b.y], 6, 6, 0.18); st.walkLinks++; } });
    // the housing bridges: the rule's own (the tree of the walks above, at 0.62 of the lower tower) or, since 18 Dec 2026, annealed with the wind and the sun
    if (M.bridges) { var zH = function (a, b) { return Math.max(M.clear + 3.6, Math.round(0.62 * Math.min(a.h, b.h) / M.floorHousing) * M.floorHousing); }, HB = [];
      var okH = function (a, b) { return Math.max(0, Math.hypot(a.x - b.x, a.y - b.y) - Math.sqrt(a.ra * a.rb) - Math.sqrt(b.ra * b.rb)); };
      if (BA) { var CH = [], startH = [], idxH = {}; E2.forEach(function (e) { var a = towersH[e[0]], b = towersH[e[1]], sp = okH(a, b); if (sp > M.spanMax) return; var lo = M.clear + 3.6, hi = Math.min(a.h, b.h) - 3.6, Z = [];
          if (hi < lo) return; var stp = Math.max(1, Math.round((hi - lo) / M.floorHousing / 4)) * M.floorHousing; for (var zz = Math.ceil(lo / M.floorHousing) * M.floorHousing; zz <= Math.min(hi, 0.8 * Math.min(a.h, b.h)) + 1e-6; zz += stp) Z.push(zz); if (!Z.length) Z.push(Math.ceil(lo / M.floorHousing) * M.floorHousing);
          var c = { i: e[0], k: e[1], a: ALL[nO + e[0]], b: ALL[nO + e[1]], span: sp, w: 5.5, dep: Math.max(1.6, Math.min(4, sp / 15)), e: e, zr: zH(a, b) }; if (bridgeCosts(c, Z, ALL, ENV, BW, M.spanMax)) { idxH[e[0] + ',' + e[1]] = CH.length; CH.push(c);
            var hb = M.bridgeHigh && hiBand(c, a, b, zH(a, b), M.floorHousing); if (hb) { hb.c.lo = CH.length - 1; hb.c.zr = hb.Z[1]; if (bridgeCosts(hb.c, hb.Z, ALL, ENV, BW, M.spanMax)) CH.push(hb.c); } } });
        HF.forEach(function (e) { var q = idxH[e[0] + ',' + e[1]], a = towersH[e[0]], b = towersH[e[1]]; if (q !== undefined && Math.min(a.h, b.h) >= zH(a, b) + 3.6) startH.push([q, nearest(CH[q], zH(a, b))]); });
        var rH = bridgeAnneal(CH, towersH.length, BW, { start: startH, steps: 40 * CH.length + 2000, extra: M.bridgeHigh ? rideOf(CH, towersH, M.floorHousing, M.deckTop) : null }, rng(M.seed * 31 + 11)); bA.housing = { cands: CH.length, before: bSum(CH, startH), after: bSum(CH, rH.edges), E0: rH.E0, E: rH.E, pieces: rH.pieces };
        HB = rH.edges.map(function (h) { var c = CH[h[0]]; return [c.e, c.z[h[1]], c.expo[h[1]], !!c.hi]; });
      } else HF.forEach(function (e) { var a = towersH[e[0]], b = towersH[e[1]], zt = zH(a, b); if (Math.min(a.h, b.h) < zt + 3.6) return; if (okH(a, b) > M.spanMax) { st.bridgeTooLong++; return; } HB.push([e, zt, expoOf(ALL[nO + e[0]], ALL[nO + e[1]], zt, 5.5)]); });
      HB.forEach(function (eh) { var e = eh[0], a = towersH[e[0]], b = towersH[e[1]], zt = eh[1], sp = okH(a, b);
        var low = bridge(out, 'bridgeHousing', [a.x, a.y], [b.x, b.y], zt, 5.5, Math.max(1.6, Math.min(4, sp / 15)), -0.14, 2, M.clear); if (eh[2] > GLAZE) { bridge(out, 'bridgeGlazing', [a.x, a.y], [b.x, b.y], zt + 3.0, 4.9, 3.0, -0.14, 2, 0); bridge(out, 'bridgeRoof', [a.x, a.y], [b.x, b.y], zt + 3.3, 5.3, 0.3, -0.14, 2, 0); mullions(out, 'bridgeFrame', [a.x, a.y], [b.x, b.y], zt, 4.9, 3.1, -0.14, 2, 3); st.bridgeGlass++; } if (eh[3]) st.bridgeHigh++; if (sp > st.bridgeLongest) st.bridgeLongest = sp; st.bridgeHousing++; if (low < st.lowBridge) st.lowBridge = low; spans.push({ use: 'housing', a: [a.x, a.y], b: [b.x, b.y], z: zt, span: sp, expo: eh[2] == null ? null : eh[2], glass: eh[2] > GLAZE, high: !!eh[3] }); }); }
    if (BA && M.bridges) st.bridgeAnneal = bA;
    if (towersH.length) { var d0 = edt(topM, W, H), dHP = edt(hp, W, H), dRoad = edt(B.road, W, H), f = new Float32Array(N);
      if (M.meet) { for (k = 0; k < N; k++) if (!B.deck[k] && dHP[k] < M.apron && B.dDeck[k] < M.apron && d0[k] < 26) topM[k] = 1; d0 = edt(topM, W, H); }
      blur(d0, W, H, 2);
      for (k = 0; k < N; k++) f[k] = Math.min(1.2 - d0[k], deckOut(k)); st.walkA = raise(out, f, W, H, B.ox + G / 2, B.oy + G / 2, M.deckZ, M.deckZ - 1, 'walk', 'walk');
      [[5.4, 5], [3.6, 11], [1.8, 18]].forEach(function (tz, n) { for (k = 0; k < N; k++) f[k] = Math.min(tz[1] - d0[k], deckOut(k), B.road[k] ? -1 : dRoad[k] - G / 2, 3 - dHP[k]); raise(out, f, W, H, B.ox + G / 2, B.oy + G / 2, tz[0], 0, 'terrace' + (n + 1), 'terrace' + (n + 1)); }); }
    if (!isFinite(st.hHousingMin)) st.hHousingMin = 0; if (!isFinite(st.lowBridge)) st.lowBridge = 0;
    var layers = {}; for (var name in out) layers[name] = new Float32Array(out[name]);
    // courts: a parcel of offices, housing or shops too small or too narrow for one of their buildings carries none. It keeps its use (the shares are as set) and is
    //   the planted court of the buildings of its kind beside it: lawn and trees, open to them, no floor area.
    var hasO = {}, hasH = {}, court = []; towersO.forEach(function (t) { hasO[t.parcel] = 1; }); towersH.forEach(function (t) { hasH[t.parcel] = 1; });
    U.forEach(function (u, ui) { var zz = z[ui]; if ((zz === 'office' && !hasO[ui]) || (zz === 'housing' && !hasH[ui]) || (zz === 'commercial' && (u.a < 700 || sdOf(B, u).max < 9))) court.push(ui); });
    st.court = court.length; st.courtA = court.reduce(function (a, k) { return a + U[k].a; }, 0);
    return { layers: layers, stats: st, gfa: gfa, office: towersO, housing: towersH, bridges: spans, court: court, shops: towersC, params: M, kinds: AN ? AN.kinds : null, anneal: AN ? AN.stats : null, annealState: annealState, reused: !!(AN && AN.reused) }; }
  // what the annealing depends on: the parcels, their uses and settlements, and every step-3 setting (not step 4's)
  function annealKey(B, Pk, M) { var m = {}, k; for (k in M) if (['bridges', 'bridgeAnneal', 'bridgeW', 'glaze', 'bridgeHigh', 'rideW', 'meet', 'clear', 'spanMax', 'apron', 'officeSpan', 'housingSpan'].indexOf(k) < 0) m[k] = M[k];
    var a = 0; B.parcels.forEach(function (u) { a += u.a * (1 + u.x * 1e-4); }); return JSON.stringify([B.parcels.length, Math.round(a), Pk.z.join(''), Pk.own, Pk.cent.map(function (c) { return [Math.round(c.p[0]), Math.round(c.p[1])]; }), m]); }

  // ---- step 5: the clusters ----------------------------------------------------------------------------------
  // (16 Dec 2026) drawn: the floor area of the forms as engine/build.js draws them, by settlement (CSBuild.build(…).stats.gfa); without it, the massing's estimate
  function account(B, Pk, Ms, Ain, drawn, grown) { var A = merge(DEF.account, Ain), by = drawn && drawn.length === Pk.cent.length ? 'drawn' : 'massing', U = B.parcels, rows = Pk.cent.map(function (c, ci) { return { id: ci, tower: !!c.tower, p: c.p, land: { farm: 0, agripark: 0, public: 0, housing: 0, commercial: 0, office: 0 }, a: 0 }; });
    U.forEach(function (u, k) { var r = rows[Pk.own[k]]; r.land[Pk.z[k]] += u.a; r.a += u.a; });
    rows.forEach(function (r, ci) { var g = by === 'drawn' ? drawn[ci] : Ms.gfa[ci]; r.gfa = g; r.gfaMassing = Ms.gfa[ci]; r.residents = Math.round(g.housing * A.net / A.m2Resident); r.jobs = Math.round(g.office * A.net / A.m2JobOffice + g.commercial * A.net / A.m2JobShop); r.farm = r.a ? (r.land.farm + r.land.agripark) / r.a : 0; r.parkPer = r.residents ? r.land.public / r.residents : 0; r.greenPer = r.residents ? (r.land.public + r.land.agripark) / r.residents : 0; });
    var T = { residents: 0, jobs: 0, office: 0, housing: 0, commercial: 0 }; rows.forEach(function (r) { T.residents += r.residents; T.jobs += r.jobs; T.office += r.gfa.office; T.housing += r.gfa.housing; T.commercial += r.gfa.commercial; });
    T.gfa = T.office + T.housing + T.commercial; T.far = T.gfa / B.siteA; T.farLand = T.gfa / B.landA; T.density = T.residents / (B.siteA / 1e6); T.densityLand = T.residents / (B.landA / 1e6); T.greenPer = T.residents ? (Pk.shares.area.public + Pk.shares.area.agripark) / T.residents : 0; T.jobsPerResident = T.residents ? T.jobs / T.residents : 0; T.farm = Pk.shares.farm + Pk.shares.agripark; T.parkPer = T.residents ? Pk.shares.area.public / T.residents : 0;
    // (18 Dec 2026) what the farmland and the planted floors grow, a year (kg/m²: A.yield): fields, the productive landscape (half of it cultivated), the
    //   glasshouses (their glass only), the trays along the walkways; the planting towers' floors grow leaf crops, counted apart. Against A.yield.eat kg of fruit
    //   and vegetables a resident a year. grown: { glassA, glassLand, trayA, floorA } from the forms drawn; without it the fields alone
    var Y = merge(DEF.account.yield, A.yield), g0 = grown || {}, fieldA = Math.max(0, Pk.shares.area.farm - (g0.glassLand || 0)), out0 = { field: fieldA * Y.field, agripark: Pk.shares.area.agripark * Y.agripark, glass: (g0.glassA || 0) * Y.glass, tray: (g0.trayA || 0) * Y.tray };
    T.food = { t: (out0.field + out0.agripark + out0.glass + out0.tray) / 1000, by: { field: out0.field / 1000, agripark: out0.agripark / 1000, glass: out0.glass / 1000, tray: out0.tray / 1000 }, leaf: (g0.floorA || 0) * Y.tower / 1000, yield: Y };
    // (18 Dec 2026) parks within a walk, as Fields in Trust measures them: for each home, the parks within A.reach.within (710 m, between parcel centres)
    //   over the residents within the same reach; the share of the residents with A.reach.per (8 m²) or more. It needs the housing drawn parcel by parcel (grown.forms)
    var RR = merge(DEF.account.reach, A.reach); T.reach = null; if (g0.forms) { var rp = new Float64Array(U.length); g0.forms.forEach(function (r) { if (r.use === 'housing' && r.parcel != null) rp[r.parcel] += r.floor * A.net / A.m2Resident; });
      var okR = 0, allR = 0, R2 = RR.within * RR.within; U.forEach(function (u, k) { if (!rp[k]) return; var sup = 0, dem = 0; U.forEach(function (v, j) { var dx = u.x - v.x, dy = u.y - v.y; if (dx * dx + dy * dy > R2) return; if (Pk.z[j] === 'public') sup += v.a; dem += rp[j]; }); allR += rp[k]; if (dem && sup / dem >= RR.per) okR += rp[k]; });
      T.reach = { share: allR ? okR / allR : 0, within: RR.within, per: RR.per }; }
    T.food.fed = T.food.t * 1000 / Y.eat; T.food.share = T.residents ? T.food.fed / T.residents : 0;
    T.by = by; T.massing = { office: 0, housing: 0, commercial: 0 }; Ms.gfa.forEach(function (g) { T.massing.office += g.office; T.massing.housing += g.housing; T.massing.commercial += g.commercial; });
    return { clusters: rows, total: T, params: A }; }

  var API = { VERSION: '0.8.0', G: G, DEFAULTS: DEF, limits: limits, tolOf: tolOf, loopPlace: loopPlace, base: base, zone: zone, trunkAuto: trunkAuto, parks: parks, context: context, ground: ground, massing: massing, account: account, KINDS: KINDS, kindsOn: kindsOn, FOLLOW: FOLLOW, _edt: edt, _raise: raise, _sd: sdOf, _samp: samp, _forest: forest };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CS = API;
})(typeof self !== 'undefined' ? self : this);
