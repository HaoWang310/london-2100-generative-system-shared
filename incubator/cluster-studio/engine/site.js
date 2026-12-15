/* Cluster Studio · the site in detail (8 Dec 2026). Step 0 shows Structure Studio's own result, not a stand-in:
   its three walkway levels, ramps, columns, the towers' terraces and the planting towers come from its engines
   (SS.buildStructure, SS.meshes, SS.deck, SS.tower) and its tower model. This file only adds what those do not hold:

     the towers' floors     a plate every 3.6 m, its outline the shell's own section set 0.45 m in, so the skin stays
                            smooth; the open side bows outward; planting on every plate; three platforms join the petals
     the streets            carriageways by grade; a green median and lamps on main streets; a centre line on through
                            streets; at junctions a zebra crossing at the mouth of each street, a stop line and signals
     the trunk road         a dual carriageway: lanes and hard strips each way, a grass central reserve with a barrier and a
                            row of lamps, no crossings; the columns that stood in its lanes moved to the reserve
     the planting factory   a parapet along every deck edge; a planting strip on the deck, set in from its edge, so its
                            lines follow the structure; under each flat run a web and four tiers of trays, kept clear
                            of the ramps and, under the first level, of the streets; only between two levels, where a
                            lower level runs beneath (none hung under the first level, over the ground)

   CSSite.build(SS, CS, snapshot, F, P, { tower, deck, sub, cell }) -> { layers, stats }     EPSG:27700 metres, z up */
(function (root) {
  'use strict';
  var FLOOR = 3.6, PLATE_IN = 0.45, BOW = 0.14, EDGE = 3.2, RING = 4.6, TRAY_IN = 2.4, TRAY_DEEP = 12, RAMP_CLEAR = 9, PARAPET = 1.2, RAMP_OPEN = 0.3, LAND_BACK = 1.5, LAND_REACH = 15, LAND_LEN = 6, LAND_Z = 0.02, LAND_EDGE = 0.5, ZEBRA_GAP = 15, TRAY_MIN = 6, MOUTH_R = 4, MOUTH_CLEAR = 8, CORNER_DEG = [75, 105, 140], CORNER_R = { acute: 8, wide: 9, obtuse: 15 }, ALIGN_R = { local: 25, through: 40, main: 65 }, ALIGN_SHIFT = { local: 2, through: 2.5, main: 3 }, BZ_EPS = { local: 1.2, through: 1.5, main: 1.8 }, BZ_T = { local: 20, through: 30, main: 45 }, BZ_SHIFT = { local: 3, through: 3.5, main: 4 }, BZ_K = 0.6, BZ_STUB = 15, BZ_STUB_SHIFT = 4, ALIGN_TOUCH = 1, TR_MED = 3, TR_STRIP = 0.5, TR_VERGE = 3, TR_LAMP = 40, TR_POLE = 10, TR_ARM = 2.5, TR_LANE_MIN = 3.25, TR_BARRIER = 0.8, TR_FW = 1.5, ZEBRA_GROUP = 40, ZEBRA_LEN = 4.65, ZEBRA_SEEK = 30, ZEBRA_NEAR = 40, STRIP_RAMP = 4, STRIP_MIN = 1, TRAY_GAP = 0.5, TRAY_OUT = 3.8, WEB_DEEP = 3.2, WEB_RAMP = 4, SLIT = 600, FILLET = 4;

  // ---- small geometry -------------------------------------------------------------------------------------------
  function hull(P) { P = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); var n = P.length, H = [], k = 0, i;
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    for (i = 0; i < n; i++) { while (k >= 2 && cr(H[k - 2], H[k - 1], P[i]) <= 0) k--; H[k++] = P[i]; }
    for (i = n - 2, n = k + 1; i >= 0; i--) { while (k >= n && cr(H[k - 2], H[k - 1], P[i]) <= 0) k--; H[k++] = P[i]; }
    H.length = k - 1; return H; }                                                    // counter-clockwise
  function area(P) { var a = 0; for (var i = 0; i < P.length; i++) { var p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
  function centroid(P) { var x = 0, y = 0; for (var i = 0; i < P.length; i++) { x += P[i][0]; y += P[i][1]; } return [x / P.length, y / P.length]; }
  // a convex polygon cut by the half-plane to the left of a -> b
  function clip(P, a, b) { var out = [], n = P.length, dx = b[0] - a[0], dy = b[1] - a[1]; for (var i = 0; i < n; i++) { var p = P[i], q = P[(i + 1) % n], sp = dx * (p[1] - a[1]) - dy * (p[0] - a[0]), sq = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
      if (sp >= 0) out.push(p); if ((sp >= 0) !== (sq >= 0)) { var t = sp / (sp - sq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } } return out; }
  function straight(P) { var n = P.length, bi = -1, bj = -1, bl = 0, i, j, k;                                                // the chord across the opening may be cut into a few pieces lying on one line:
    for (i = 0; i < n; i++) for (j = 1; j < n - 1; j++) { var a = P[i], b = P[(i + j) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ok = true; // the longest run of corners within 0.15 m of
      for (k = 1; k < j && ok; k++) { var c = P[(i + k) % n]; ok = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (l || 1) < 0.15; }        // the line from its first to its last corner
      if (!ok) break; if (l > bl) { bl = l; bi = i; bj = j; } }
    if (bj < 2) return P; var Q = []; for (k = 0; k < n; k++) { var d = (k - bi + n) % n; if (d === 0 || d >= bj) Q.push(P[k]); } return Q; }   // becomes one edge, so the whole of it bows
  function inset(P, d) { var Q = P; for (var i = 0; i < P.length && Q.length >= 3; i++) { var a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; var nx = -(b[1] - a[1]) / l * d, ny = (b[0] - a[0]) / l * d; Q = clip(Q, [a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]); } return Q.length >= 3 ? Q : null; }
  function overlap(A, B) { var Q = A; for (var i = 0; i < B.length && Q.length >= 3; i++) Q = clip(Q, B[i], B[(i + 1) % B.length]); return Q.length >= 3 ? Math.abs(area(Q)) : 0; }
  function push(A, a, b, c) { A.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
  function quad(A, a, b, c, d) { push(A, a, b, c); push(A, a, c, d); }
  function fan(A, P, z) { for (var i = 1; i + 1 < P.length; i++) push(A, [P[0][0], P[0][1], z], [P[i][0], P[i][1], z], [P[i + 1][0], P[i + 1][1], z]); }
  function wall(A, P, z0, z1) { for (var i = 0; i < P.length; i++) { var p = P[i], q = P[(i + 1) % P.length]; quad(A, [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]); } }
  function box(A, c, t, n, l, w, z0, z1) { var q = [[c[0] - t[0] * l / 2 - n[0] * w / 2, c[1] - t[1] * l / 2 - n[1] * w / 2], [c[0] + t[0] * l / 2 - n[0] * w / 2, c[1] + t[1] * l / 2 - n[1] * w / 2], [c[0] + t[0] * l / 2 + n[0] * w / 2, c[1] + t[1] * l / 2 + n[1] * w / 2], [c[0] - t[0] * l / 2 + n[0] * w / 2, c[1] - t[1] * l / 2 + n[1] * w / 2]];
    fan(A, q, z1); if (z1 - z0 > 0.2) wall(A, q, z0, z1); return q; }
  // a street as a line: lengths along it, a point and its direction at s, the nearest s to a point
  function line(pts) { var L = [0]; for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { p: pts, L: L, len: L[L.length - 1] }; }
  function at(l, s) { s = Math.max(0, Math.min(l.len, s)); var i = 1; while (i < l.L.length - 1 && l.L[i] < s) i++; var a = l.p[i - 1], b = l.p[i], d = l.L[i] - l.L[i - 1] || 1, t = (s - l.L[i - 1]) / d; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], t: [(b[0] - a[0]) / d, (b[1] - a[1]) / d] }; }
  function near(l, p) { var bd = Infinity, bs = 0; for (var i = 1; i < l.p.length; i++) { var a = l.p[i - 1], b = l.p[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)), d = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); if (d < bd) { bd = d; bs = l.L[i - 1] + t * Math.sqrt(L2); } } return { d: bd, s: bs }; }
  function ribbon(A, l, s0, s1, hw, z, caps) { var n = Math.max(1, Math.ceil((s1 - s0) / 3)), prev = null; for (var i = 0; i <= n; i++) { var q = at(l, s0 + (s1 - s0) * i / n), nx = -q.t[1] * hw, ny = q.t[0] * hw, cur = [[q.p[0] + nx, q.p[1] + ny, z], [q.p[0] - nx, q.p[1] - ny, z], q];
      if (prev) quad(A, prev[0], prev[1], cur[1], cur[0]); prev = cur;
      if (caps && (i === 0 || i === n) && (caps === true || caps[i === 0 ? 0 : 1])) { var sg = i === 0 ? -1 : 1, m = 8, ring = []; for (var k = 0; k <= m; k++) { var a = -Math.PI / 2 + Math.PI * k / m, cx = Math.cos(a) * hw, sy = Math.sin(a) * hw; ring.push([q.p[0] + sg * q.t[0] * cx - q.t[1] * sy, q.p[1] + sg * q.t[1] * cx + q.t[0] * sy]); } fan(A, [q.p].concat(ring), z); } } }

  // ---- grid tools: exact distance to the deck's own outline, contours pushed up (CS._raise) -------------------------
  function edt(on, W, H, g) { var INF = 1e20, n = Math.max(W, H), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), out = new Float32Array(W * H), x, y, q, k, s;
    function pass(len) { k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (q = 1; q < len; q++) { do { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
      k = 0; for (q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; } }
    for (x = 0; x < W; x++) { for (y = 0; y < H; y++) f[y] = on[y * W + x] ? 0 : INF; pass(H); for (y = 0; y < H; y++) out[y * W + x] = d[y]; }
    for (y = 0; y < H; y++) { for (x = 0; x < W; x++) f[x] = out[y * W + x]; pass(W); for (x = 0; x < W; x++) out[y * W + x] = Math.min(1e6, Math.sqrt(d[x])) * g; } return out; }
  function maxFilter(f, W, H, r) { var t = new Float32Array(W * H), x, y, k, m; for (y = 0; y < H; y++) for (x = 0; x < W; x++) { m = 0; for (k = Math.max(0, x - r); k <= Math.min(W - 1, x + r); k++) if (f[y * W + k] > m) m = f[y * W + k]; t[y * W + x] = m; }
    var o = new Float32Array(W * H); for (x = 0; x < W; x++) for (y = 0; y < H; y++) { m = 0; for (k = Math.max(0, y - r); k <= Math.min(H - 1, y + r); k++) if (t[k * W + x] > m) m = t[k * W + x]; o[y * W + x] = m; } return o; }

  function decodeTower(j) { function b64(s, T) { var u; if (typeof atob === 'function') { var b = atob(s); u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); } else { var B = Buffer.from(s, 'base64'); u = new Uint8Array(B.length); u.set(B); } return new T(u.buffer); }
    return { petals: j.towers.map(function (t) { var m = t.mesh || t.shell; return { id: t.id, v: b64(m.v, Int16Array), i: b64(m.i, Uint16Array) }; }) }; }

  // ---- the planting towers: shells, floors, planting, the three platforms ------------------------------------------------
  function towers(SS, F, model, out, st) { var shell = out.shell = [], plate = out.plate = [], green = out.plateGreen = [], link = out.link = []; st.floors = 0; st.floorA = 0; st.greenMin = 1; st.links = 0; st.linkZ = [];
    F.towers.forEach(function (t) { if (!t[5] || !model) return; var base = t[7] || 16.4, f = SS.tower.xf(t, -1), hulls = [];
      model.petals.forEach(function (pt) { var n = pt.v.length / 3, V = new Array(n), i, zmax = 0; for (i = 0; i < n; i++) { V[i] = f(pt.v[3 * i] / 100, pt.v[3 * i + 1] / 100, pt.v[3 * i + 2] / 100, null); if (V[i][2] > zmax) zmax = V[i][2]; }
        for (i = 0; i < pt.i.length; i += 3) push(shell, V[pt.i[i]], V[pt.i[i + 1]], V[pt.i[i + 2]]);
        var levels = {}, K = Math.floor((zmax - 2 - base) / FLOOR), cuts = []; for (var k = 1; k <= K; k++) cuts.push([]);
        for (i = 0; i < pt.i.length; i += 3) { var a = V[pt.i[i]], b = V[pt.i[i + 1]], c = V[pt.i[i + 2]], lo = Math.min(a[2], b[2], c[2]), hi = Math.max(a[2], b[2], c[2]);
          for (k = Math.max(1, Math.ceil((lo + 0.2 - base) / FLOOR)); k <= K && base + k * FLOOR - 0.2 < hi; k++) { var z = base + k * FLOOR - 0.2, E = [[a, b], [b, c], [c, a]];
            for (var e = 0; e < 3; e++) { var p = E[e][0], q = E[e][1]; if ((p[2] - z) * (q[2] - z) < 0) { var s = (z - p[2]) / (q[2] - p[2]); cuts[k - 1].push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]); } } } }
        for (k = 1; k <= K; k++) { if (cuts[k - 1].length < 6) continue; var H = hull(cuts[k - 1]); if (H.length < 3 || Math.abs(area(H)) < 25) continue; var z1 = base + k * FLOOR, P = inset(H, PLATE_IN); if (!P) continue;
          // the open side: the hull's longest edge is the chord across the shell's opening; the plate bows out over it
          P = straight(P);
          var bi = 0, bl = 0; for (i = 0; i < P.length; i++) { var l = Math.hypot(P[(i + 1) % P.length][0] - P[i][0], P[(i + 1) % P.length][1] - P[i][1]); if (l > bl) { bl = l; bi = i; } }
          if (bl > 6) { var A = P[bi], B = P[(bi + 1) % P.length], nx = (B[1] - A[1]) / bl, ny = -(B[0] - A[0]) / bl, arc = []; for (i = 1; i < 16; i++) { var u = i / 16, sag = BOW * bl * 4 * u * (1 - u); arc.push([A[0] + (B[0] - A[0]) * u + nx * sag, A[1] + (B[1] - A[1]) * u + ny * sag]); } P = hull(P.slice(0, bi + 1).concat(arc, P.slice(bi + 1))); }   // kept convex: the planting is set in from every edge
          fan(plate, P, z1); wall(plate, P, z1 - 0.5, z1); var Gp = inset(P, 0.9); if (Gp) fan(green, Gp, z1 + 0.04); var pa = Math.abs(area(P)); if (pa > 50) st.greenMin = Math.min(st.greenMin, Gp ? Math.abs(area(Gp)) / pa : 0);
          levels[k] = H; st.floors++; st.floorA += Math.abs(area(P)); }
        hulls.push(levels); });
      // three platforms where all three petals have a floor: a star with a triangular well, an arm to each petal
      if (hulls.length < 3) return; var common = Object.keys(hulls[0]).map(Number).filter(function (k) { return hulls[1][k] && hulls[2][k]; }).sort(function (a, b) { return a - b; }); if (common.length < 6) return;
      [0.22, 0.5, 0.78].forEach(function (fr) { var k = common[Math.floor(common.length * fr)], z = base + k * FLOOR, H3 = [hulls[0][k], hulls[1][k], hulls[2][k]], cs = H3.map(centroid), c = [(cs[0][0] + cs[1][0] + cs[2][0]) / 3, (cs[0][1] + cs[1][1] + cs[2][1]) / 3];
        var arms = H3.map(function (H) { var bd = Infinity, bp = null; for (var i = 0; i < H.length; i++) { var a = H[i], b = H[(i + 1) % H.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), p = [a[0] + t * dx, a[1] + t * dy], d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < bd) { bd = d; bp = p; } } return { a: Math.atan2(bp[1] - c[1], bp[0] - c[0]), l: bd + 4 }; });
        var N = 96, outer = [], inner = [], ph = arms[0].a + Math.PI / 3;
        for (var i = 0; i < N; i++) { var th = i / N * Math.PI * 2, r = 7; arms.forEach(function (m) { var d = Math.atan2(Math.sin(th - m.a), Math.cos(th - m.a)), w = Math.exp(-(d / (4.2 / m.l + 0.16)) * (d / (4.2 / m.l + 0.16))); r = Math.max(r, 7 + (m.l - 7) * w); });
          var d3 = ((th - ph) % (Math.PI * 2 / 3) + Math.PI * 2 / 3) % (Math.PI * 2 / 3) - Math.PI / 3, rh = Math.min(4.6, 2.3 / Math.cos(d3));
          outer.push([c[0] + r * Math.cos(th), c[1] + r * Math.sin(th)]); inner.push([c[0] + rh * Math.cos(th), c[1] + rh * Math.sin(th)]); }
        for (i = 0; i < N; i++) { var j = (i + 1) % N; quad(link, [outer[i][0], outer[i][1], z], [outer[j][0], outer[j][1], z], [inner[j][0], inner[j][1], z], [inner[i][0], inner[i][1], z]); quad(link, [outer[i][0], outer[i][1], z - 1], [outer[j][0], outer[j][1], z - 1], [inner[j][0], inner[j][1], z - 1], [inner[i][0], inner[i][1], z - 1]); }
        wall(link, outer, z - 1, z); wall(link, inner, z - 1, z); st.links++; if (st.linkZ.length < 3) st.linkZ.push(Math.round(z * 10) / 10); }); }); }

  // ---- the streets ---------------------------------------------------------------------------------------------------
  // ---- the trunk road ------------------------------------------------------------------------------------------------
  // The site file holds no line for it: at the scale above (the loops) a trunk road runs between the pieces of the site, and
  // here it is only the gap they leave. Where two different pieces lie within TRUNK_GAP of each other the road runs midway,
  // as wide as the gap (a gap that is water is not a road). It is a street of the grade above 'main'; the site's own streets stop at the edge of their piece.
  var TRUNK_GAP = 46, TRUNK_MIN = 80, TRUNK_BRIDGE = 120, TRUNK_WIDEN = 70, TRUNK_JOIN = 70, TRUNK_TRIM = 25;
  // A site made at a Loop City station (tools/loop-batch.py) carries the trunk roads of the scale above as lines, loop.trunk (12 Dec 2026): the research line
  //   sends Tensor Studio one outline, so they run through the site. Before anything else they are cut out of it, TRUNK_CUT wide, on a grid of CUT_PX: the
  //   pieces are drawn, the road taken off, the outlines traced again and smoothed (to CUT_TOL); a piece left under CUT_MIN goes. The road is then the gap between
  //   the pieces, as above, so its parcels end on both sides of it and the corridor rule follows it. A site with no such lines is left as it is.
  var TRUNK_CUT = 30, CUT_PX = 2, CUT_TOL = 1.6, CUT_MIN = 10000;
  function ringArea(r) { var a = 0; for (var i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return -a / 2; }
  function bboxOf(r) { var b = [Infinity, Infinity, -Infinity, -Infinity]; r.forEach(function (p) { if (p[0] < b[0]) b[0] = p[0]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[1] > b[3]) b[3] = p[1]; }); return b; }
  function inRing(p, r) { var c = false; for (var i = 0, j = r.length - 1; i < r.length; j = i++) { var a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function simplify(r, tol) { if (r.length < 8) return r; var far = 0, fi = 0; for (var i = 1; i < r.length; i++) { var d = Math.hypot(r[i][0] - r[0][0], r[i][1] - r[0][1]); if (d > far) { far = d; fi = i; } }
    function dp(P) { var keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; var st = [[0, P.length - 1]]; while (st.length) { var q = st.pop(), a = P[q[0]], b = P[q[1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9, md = -1, mi = -1;
        for (var k = q[0] + 1; k < q[1]; k++) { var d = Math.abs(dx * (P[k][1] - a[1]) - dy * (P[k][0] - a[0])) / L; if (d > md) { md = d; mi = k; } } if (md > tol) { keep[mi] = 1; st.push([q[0], mi], [mi, q[1]]); } }
      return P.filter(function (_, k) { return keep[k]; }); }
    var A = dp(r.slice(0, fi + 1)), B2 = dp(r.slice(fi).concat([r[0]])); return A.concat(B2.slice(1, -1)); }
  function cutTrunk(snap) { var T = ((snap.loop && snap.loop.trunk) || []).filter(function (l) { return l && l.length > 1; }), PC = snap.pieces || []; if (!T.length || !PC.length) return snap;
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; PC.forEach(function (pc) { (pc.outer || []).forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); });
    var px = CUT_PX; x0 -= 2 * px; y0 -= 2 * px; var W = Math.ceil((x1 - x0) / px) + 2, H = Math.ceil((y1 - y0) / px) + 2, M = new Uint8Array(W * H);
    function fill(r, v) { if (!r || r.length < 3) return; for (var j = 0; j < H; j++) { var y = y0 + (j + 0.5) * px, xs = []; for (var i = 0, k = r.length - 1; i < r.length; k = i++) { var a = r[i], b = r[k]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
        xs.sort(function (a, b) { return a - b; }); for (var q = 0; q + 1 < xs.length; q += 2) { var i0 = Math.max(0, Math.ceil((xs[q] - x0) / px - 0.5)), i1 = Math.min(W - 1, Math.floor((xs[q + 1] - x0) / px - 0.5)); for (var ii = i0; ii <= i1; ii++) M[j * W + ii] = v; } } }
    PC.forEach(function (pc) { fill(pc.outer, 1); (pc.holes || []).forEach(function (h) { fill(h, 0); }); });
    var hw = TRUNK_CUT / 2, cut = 0, land0 = 0; for (var c0 = 0; c0 < M.length; c0++) land0 += M[c0];
    T.forEach(function (l) { for (var s0 = 0; s0 + 1 < l.length; s0++) { var a = l[s0], b = l[s0 + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9;
        var ia = Math.max(0, Math.floor((Math.min(a[0], b[0]) - hw - x0) / px)), ib = Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) + hw - x0) / px)), ja = Math.max(0, Math.floor((Math.min(a[1], b[1]) - hw - y0) / px)), jb = Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + hw - y0) / px));
        for (var j = ja; j <= jb; j++) for (var i = ia; i <= ib; i++) { var k = j * W + i; if (!M[k]) continue; var x = x0 + (i + 0.5) * px, y = y0 + (j + 0.5) * px, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)), ex = a[0] + t * dx - x, ey = a[1] + t * dy - y;
          if (ex * ex + ey * ey <= hw * hw) { M[k] = 0; cut++; } } } });
    if (!cut) return snap;
    // the outlines again: each edge of a cell beside an empty one, the land on its left; at a corner two pieces only touch at, they stay apart
    var f = function (i, j) { return i >= 0 && j >= 0 && i < W && j < H && M[j * W + i] === 1; }, E = [], out = new Map(), VW = W + 1;
    function add(ax, ay, bx, by) { var e = { a: ay * VW + ax, b: by * VW + bx, dx: bx - ax, dy: by - ay, u: 0 }; E.push(e); var o = out.get(e.a); if (o) o.push(e); else out.set(e.a, [e]); }
    for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) if (M[j * W + i]) { if (!f(i, j - 1)) add(i, j, i + 1, j); if (!f(i + 1, j)) add(i + 1, j, i + 1, j + 1); if (!f(i, j + 1)) add(i + 1, j + 1, i, j + 1); if (!f(i - 1, j)) add(i, j + 1, i, j); }
    var rings = []; E.forEach(function (e0) { if (e0.u) return; var r = [], e = e0; while (e && !e.u) { e.u = 1; r.push(e.a); var o = (out.get(e.b) || []).filter(function (q) { return !q.u; });
        e = o.length < 2 ? o[0] : o.sort(function (p, q) { return (e.dx * q.dy - e.dy * q.dx) - (e.dx * p.dy - e.dy * p.dx); })[0]; }   // two ways on: the left turn
      var P = r.map(function (v) { return [Math.round((x0 + (v % VW) * px) * 10) / 10, Math.round((y0 + Math.floor(v / VW) * px) * 10) / 10]; }), Q = []; for (var k = 0; k < P.length; k++) { var pa = P[(k + P.length - 1) % P.length], pb = P[k], pc = P[(k + 1) % P.length]; if ((pb[0] - pa[0]) * (pc[1] - pb[1]) - (pb[1] - pa[1]) * (pc[0] - pb[0]) !== 0) Q.push(pb); }
      if (Q.length > 2) rings.push(simplify(Q, CUT_TOL)); });
    var outs = [], holes = []; rings.forEach(function (r) { var a = ringArea(r); if (a > 0) outs.push({ outer: r, holes: [], a: a }); else holes.push(r); });
    holes.forEach(function (h) { var m = h[0].slice(), best = null; for (var q = 0; q < h.length; q++) if (h[q][1] < m[1] || (h[q][1] === m[1] && h[q][0] < m[0])) m = h[q]; var pt = [m[0] + 0.01, m[1] + 0.01];
      outs.forEach(function (o) { if ((!best || o.a < best.a) && inRing(pt, o.outer)) best = o; }); if (best) { best.holes.push(h); best.a += ringArea(h); } });
    var dropped = 0, pieces = outs.filter(function (o) { if (o.a < CUT_MIN) { dropped += o.a; return false; } return true; }).sort(function (p, q) { return q.a - p.a; }).map(function (o) { return { outer: o.outer, holes: o.holes }; });
    var copy = {}; Object.keys(snap).forEach(function (k) { copy[k] = snap[k]; }); copy.pieces = pieces;
    copy.trunkCut = { lines: T.length, width: TRUNK_CUT, road_m2: Math.round(cut * px * px), dropped_m2: Math.round(dropped), pieces: [PC.length, pieces.length], land_m2: [Math.round(land0 * px * px), Math.round((land0 - cut) * px * px - dropped)] };
    return copy; }
  // With loop.trunk the trunk road is the line itself (the gap of a cut is where it runs): the stretches of it within TRUNK_NEAR of the site, inside or out. The
  //   wool's parcels end at its roads, so beside a site made at a station the trunk road mostly runs along its edge, 40 to 60 m out, rather than through it.
  var TRUNK_NEAR = 80;
  function trunkLines(snap, LT) { var R = [], runs = []; (snap.pieces || []).forEach(function (pc) { R.push(pc.outer || []); (pc.holes || []).forEach(function (h) { R.push(h); }); });
    var out = (snap.pieces || []).map(function (pc) { return pc.outer || []; });
    function dist(p) { for (var o = 0; o < out.length; o++) if (inRing(p, out[o])) return 0; var d = Infinity; R.forEach(function (r) { for (var i = 0, j = r.length - 1; i < r.length; j = i++) { var a = r[j], b = r[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)), ex = a[0] + t * dx - p[0], ey = a[1] + t * dy - p[1], q = ex * ex + ey * ey; if (q < d) d = q; } }); return Math.sqrt(d); }
    LT.forEach(function (l) { var P = []; for (var i = 0; i + 1 < l.length; i++) { var a = l[i], b = l[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (var t = 0; t < n; t++) P.push([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]); } P.push(l[l.length - 1].slice());
      var run = [], rd = []; function end() { if (run.length > 1 && line(run).len >= TRUNK_MIN) { var pts = run.filter(function (_, k) { return k % 3 === 0 || k === run.length - 1; }), ds = rd.slice().sort(function (x, y) { return x - y; });
          runs.push({ pts: pts, width: TRUNK_CUT, grade: 'trunk', id: 'trunk' + runs.length, verge: Math.round(Math.max(0, ds[ds.length >> 1] - TRUNK_CUT / 2)) }); } run = []; rd = []; }   // verge: the strip between the road and the site's edge
      P.forEach(function (p) { var d = dist(p); if (d <= TRUNK_NEAR) { run.push(p); rd.push(d); } else end(); }); end(); });
    return runs; }
  function trunk(snap) { var LT = ((snap.loop && snap.loop.trunk) || []).filter(function (l) { return l && l.length > 1; }); if (LT.length) return trunkLines(snap, LT);
    var P = (snap.pieces || []).map(function (pc) { var r = pc.outer || [], o = []; for (var i = 0; i < r.length; i++) { var a = r[i], b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (var t = 0; t < n; t++) o.push([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]); } return o; }), runs = [];
    var WAT = (snap.water || []).map(function (w) { var r = typeof w[0][0] === 'number' ? w : w[0], x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; r.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }); return { r: r, b: [x0, y0, x1, y1] }; });
    function wet(p) { for (var w = 0; w < WAT.length; w++) { var b = WAT[w].b; if (p[0] < b[0] || p[0] > b[2] || p[1] < b[1] || p[1] > b[3]) continue; var r = WAT[w].r, c = false; for (var i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; if (c) return true; } return false; }
    var bridged = [];
    for (var A = 0; A < P.length; A++) for (var B = A + 1; B < P.length; B++) { var pa = P[A], pb = P[B], n = pa.length, mid = new Array(n), wid = new Float32Array(n), on = new Uint8Array(n), i, j, any = 0;
      var near2 = new Float32Array(n), mm = new Array(n), wt = new Uint8Array(n);
      for (i = 0; i < n; i++) { var bd = Infinity, bq = null; for (j = 0; j < pb.length; j++) { var d = (pa[i][0] - pb[j][0]) * (pa[i][0] - pb[j][0]) + (pa[i][1] - pb[j][1]) * (pa[i][1] - pb[j][1]); if (d < bd) { bd = d; bq = pb[j]; } } bd = Math.sqrt(bd); near2[i] = bd; mm[i] = [(pa[i][0] + bq[0]) / 2, (pa[i][1] + bq[1]) / 2];
        if (bd <= TRUNK_GAP) { wt[i] = wet(mm[i]) ? 1 : 0; if (!wt[i]) { on[i] = 1; any++; mid[i] = mm[i]; wid[i] = bd; } } }   // a gap that is water is the water's, not a road
      // (15 Dec 2026, night) a short break is no end of the road: where a stream crosses the gap (up to TRUNK_BRIDGE m) or the gap widens a little (up to
      //   TRUNK_WIDEN) for a short way, the trunk road runs on, over a bridge or across the wider gap. Before, it stopped there and the two ends were joined
      //   by a hook to the nearest point (the jog under the walkway, the road that ends at the stream)
      if (any && any < n) { for (i = 0; i < n; i++) { if (on[i] || !on[(i + n - 1) % n]) continue; var len = 0, ok2 = true, j2 = i; while (!on[j2] && len < n) { if (near2[j2] > TRUNK_WIDEN) ok2 = false; len++; j2 = (j2 + 1) % n; } if (!ok2 || len * 4 > TRUNK_BRIDGE || len >= n) continue;
          for (j2 = i, k = 0; k < len; k++, j2 = (j2 + 1) % n) { on[j2] = 1; any++; mid[j2] = mm[j2]; wid[j2] = Math.min(near2[j2], TRUNK_GAP); if (wt[j2]) bridged.push(mm[j2]); } } }
      if (!any || any === n) continue; var start = 0; while (on[start]) start++;
      for (var k = 1; k <= n; k++) { i = (start + k) % n; if (!on[i]) continue; var run = []; while (on[i] && run.length < n) { run.push(i); k++; i = (start + k) % n; }
        if (run.length * 4 < TRUNK_MIN) continue; var pts = [], ws = []; for (j = 0; j < run.length; j++) { var x = 0, y = 0, c = 0; for (var q = Math.max(0, j - 3); q <= Math.min(run.length - 1, j + 3); q++) { x += mid[run[q]][0]; y += mid[run[q]][1]; c++; } if (j % 3 === 0 || j === run.length - 1) pts.push([x / c, y / c]); ws.push(wid[run[j]]); }
        if (line(pts).len < TRUNK_MIN) continue; ws.sort(function (a, b) { return a - b; }); runs.push({ pts: pts, width: Math.max(12, Math.min(40, ws[ws.length >> 1])), grade: 'trunk', id: 'trunk' + runs.length }); } }
    // where one trunk road ends beside another, it runs on into it. (15 Dec 2026, night) Two ends that meet are one road: the runs are joined end to end,
    //   each cut back TRUNK_TRIM m and the two met by a curve tangent to both (a cubic), so no hook and no jog. An end that meets the other road along its
    //   length turns into it the same way, by a curve. Before, the end was pulled straight to the nearest point of the other: a hook of a metre or two, a
    //   kink of 80 or 180 degrees
    function trimEnd(P, end, d) { var Q = end ? P.slice().reverse() : P.slice(), acc = 0; while (Q.length > 2) { var l = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]); if (acc + l > d) break; acc += l; Q.shift(); } return end ? Q.reverse() : Q; }
    function dirAt(P, end) { var a = end ? P[P.length - 1] : P[0], b = end ? P[Math.max(0, P.length - 4)] : P[Math.min(P.length - 1, 3)], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; }
    function curve(a, ta, b, tb) { var L = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.45, o = []; for (var q = 1; q < 12; q++) { var t = q / 12, u = 1 - t, A1 = [a[0] + ta[0] * L, a[1] + ta[1] * L], B1 = [b[0] - tb[0] * L, b[1] - tb[1] * L]; o.push([u * u * u * a[0] + 3 * u * u * t * A1[0] + 3 * u * t * t * B1[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * A1[1] + 3 * u * t * t * B1[1] + t * t * t * b[1]]); } return o; }
    for (var pass = 0; pass < 8; pass++) { var done = false;
      for (var r1 = 0; r1 < runs.length && !done; r1++) for (var e1 = 0; e1 < 2 && !done; e1++) for (var r2 = 0; r2 < runs.length && !done; r2++) for (var e2 = 0; e2 < 2 && !done; e2++) { if (r1 === r2) continue; var A0 = runs[r1].pts, B0 = runs[r2].pts, pa1 = e1 ? A0[A0.length - 1] : A0[0], pb1 = e2 ? B0[B0.length - 1] : B0[0]; if (Math.hypot(pa1[0] - pb1[0], pa1[1] - pb1[1]) > TRUNK_JOIN) continue;
        var A1 = trimEnd(A0, e1, TRUNK_TRIM), B1 = trimEnd(B0, e2, TRUNK_TRIM), ta = dirAt(A1, e1), tb = dirAt(B1, e2), pa2 = e1 ? A1[A1.length - 1] : A1[0], pb2 = e2 ? B1[B1.length - 1] : B1[0];
        if (ta[0] * -tb[0] + ta[1] * -tb[1] < 0.2) continue;   // they must head toward each other
        var Aord = e1 ? A1 : A1.slice().reverse(), Bord = e2 ? B1.slice().reverse() : B1, pts = Aord.concat(curve(pa2, ta, pb2, [-tb[0], -tb[1]]), Bord);
        runs[r1] = { pts: pts, width: Math.max(runs[r1].width, runs[r2].width), grade: 'trunk', id: runs[r1].id, joined: true }; runs.splice(r2, 1); done = true; }
      if (!done) break; }
    // two ends that meet but do not head toward each other (a fork, where three pieces of the site meet): both end at the point between them, a Y
    var forked = {}; runs.forEach(function (r, ri) { [0, 1].forEach(function (end) { runs.forEach(function (o, oi) { if (oi <= ri) return; [0, 1].forEach(function (e2) { var a = end ? r.pts[r.pts.length - 1] : r.pts[0], b = e2 ? o.pts[o.pts.length - 1] : o.pts[0]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > TRUNK_JOIN) return;
      var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], A1 = trimEnd(r.pts, end, 10), B1 = trimEnd(o.pts, e2, 10); r.pts = end ? A1.concat([m]) : [m].concat(A1); o.pts = e2 ? B1.concat([m]) : [m].concat(B1); forked[ri + ':' + end] = forked[oi + ':' + e2] = 1; }); }); }); });
    runs.forEach(function (r, ri) { [0, 1].forEach(function (end) { if (forked[ri + ':' + end]) return; var e = end ? r.pts[r.pts.length - 1] : r.pts[0], bd = TRUNK_JOIN, bs = 0, bo = null; runs.forEach(function (o, oi) { if (oi === ri) return; var l = line(o.pts), nr = near(l, e); if (nr.d < bd && nr.s > 20 && nr.s < l.len - 20) { bd = nr.d; bs = nr.s; bo = l; } }); if (!bo) return;
      var P1 = trimEnd(r.pts, end, TRUNK_TRIM), te = dirAt(P1, end), pe = end ? P1[P1.length - 1] : P1[0], q = at(bo, bs), tt = q.t, sg = te[0] * tt[0] + te[1] * tt[1] >= 0 ? 1 : -1, tq = [tt[0] * sg, tt[1] * sg], tgt = at(bo, Math.max(0, Math.min(bo.len, bs + sg * 25))).p, c = curve(pe, te, tgt, tq);
      r.pts = end ? P1.concat(c, [tgt]) : [tgt].concat(c.reverse(), P1); }); });
    // then every run is resampled every 4 m, a point that turns back on the way is dropped, and the line is smoothed (a window of 7): where two runs were
    //   joined or a stream bridged, the pieces' two edges gave the middle line a step or a doubling-back of a metre or two
    runs.forEach(function (r) { var l = line(r.pts), Q = []; for (var s4 = 0; s4 <= l.len; s4 += 4) Q.push(at(l, s4).p); Q.push(at(l, l.len).p);
      var keep = [Q[0]]; for (var q = 1; q < Q.length; q++) { var a = keep[keep.length - 1], b = Q[q]; if (keep.length > 1) { var z = keep[keep.length - 2], u = [a[0] - z[0], a[1] - z[1]], v = [b[0] - a[0], b[1] - a[1]]; if (u[0] * v[0] + u[1] * v[1] < 0) { keep.pop(); q--; continue; } } if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5) keep.push(b); }
      for (var it2 = 0; it2 < 3; it2++) { var o = keep.map(function (p, i) { if (i < 3 || i > keep.length - 4) return p; var x = 0, y = 0; for (var k2 = -3; k2 <= 3; k2++) { x += keep[i + k2][0]; y += keep[i + k2][1]; } return [x / 7, y / 7]; }); keep = o; }
      r.pts = keep; });
    runs.bridged = bridged;
    return runs; }
  function offset(l, d, s0, s1) { var o = []; for (var s = s0; s < s1 + 2; s += 4) { var q = at(l, Math.min(s, s1)); o.push([q.p[0] - q.t[1] * d, q.p[1] + q.t[0] * d]); } return line(o); }

  // (14 Dec 2026) where a walkway passes overhead: the deck's own triangles, indexed on a grid of 8 m; a point within 1.5 m of one is under it
  function deckGrid(out) { var C = 8, idx = new Map(), T = []; ['deck1', 'deck2', 'deck3'].forEach(function (k) { var A = out[k] || []; for (var i = 0; i + 8 < A.length; i += 9) { var t = [A[i], A[i + 1], A[i + 3], A[i + 4], A[i + 6], A[i + 7]], ti = T.length; T.push(t);
        for (var gx = Math.floor((Math.min(t[0], t[2], t[4]) - 1.5) / C); gx <= Math.floor((Math.max(t[0], t[2], t[4]) + 1.5) / C); gx++) for (var gy = Math.floor((Math.min(t[1], t[3], t[5]) - 1.5) / C); gy <= Math.floor((Math.max(t[1], t[3], t[5]) + 1.5) / C); gy++) { var key = gx + ',' + gy, L = idx.get(key); if (L) L.push(ti); else idx.set(key, [ti]); } } });
    function dSeg(p, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-12, u = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L2)); return Math.hypot(ax + u * dx - p[0], ay + u * dy - p[1]); }
    return function (p) { var L = idx.get(Math.floor(p[0] / C) + ',' + Math.floor(p[1] / C)) || []; for (var q = 0; q < L.length; q++) { var t = T[L[q]], d1 = (p[0] - t[2]) * (t[1] - t[3]) - (t[0] - t[2]) * (p[1] - t[3]), d2 = (p[0] - t[4]) * (t[3] - t[5]) - (t[2] - t[4]) * (p[1] - t[5]), d3 = (p[0] - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (p[1] - t[1]);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true; if (Math.min(dSeg(p, t[0], t[1], t[2], t[3]), dSeg(p, t[2], t[3], t[4], t[5]), dSeg(p, t[4], t[5], t[0], t[1])) < 1.5) return true; } return false; }; }
  // (15 Dec 2026) where a street joins the trunk road: the mouth. The street's kerbs turn on to the carriageway's edge with a radius (MOUTH_R, as at
  //   the other junctions), the corner between them laid with asphalt (the dark strip between the pieces and the carriageway was left bare, a black wedge at each
  //   kerb), the footway turned round the corner and on along the trunk (both drawn by CS.base's street edge); the street runs square to the carriageway's edge, not in a round end over its edge line; the trunk's
  //   outer edge line runs as short dashes across the mouth (no give-way line or triangle on the street). The central barrier is unbroken:
  //   these are left in, left out.
  // the trunk runs that streets join (and so have a footway): found before the walkways' landings are laid, which may run on to it
  function mouthRuns(snap) { var rl = (snap.roads || []).filter(function (r) { return r.pts && r.pts.length > 1; }).map(function (r) { return { l: line(r.pts.slice()), w: r.width || 6.5, g: r.grade || 'local', id: r.id }; }), ids = {}; mouths(rl, {}).forEach(function (m) { ids[m.T.id] = 1; }); return ids; }
  function trunkCe(hw) { var mh = TR_MED / 2, room = hw - mh - 2 * TR_STRIP, nL = Math.max(1, Math.min(3, Math.floor(room / TR_LANE_MIN + 1e-6))), lw = Math.min(3.65, room / nL); return mh + TR_STRIP + nL * lw + TR_STRIP; }
  function mouths(roads, st) { var T = roads.filter(function (r) { return r.g === 'trunk' && r.l.len > 12; }), M = []; st.mouths = 0;
    roads.forEach(function (r) { if (r.g === 'trunk') return; [0, 1].forEach(function (end) { var P = r.l.p.slice(), e = end ? P[P.length - 1] : P[0], prev = end ? P[P.length - 2] : P[1];
      for (var k = 0; k < T.length; k++) { var t = T[k], hw = t.w / 2, nr = near(t.l, e); if (nr.d > hw + 2.5 || nr.d < hw - 4 || nr.s < 8 || nr.s > t.l.len - 8) continue;
        var ce = trunkCe(hw), c = at(t.l, nr.s), nn = [e[0] - c.p[0], e[1] - c.p[1]], nl = Math.hypot(nn[0], nn[1]) || 1; nn = [nn[0] / nl, nn[1] / nl];
        var sd = (c.t[0] * nn[1] - c.t[1] * nn[0]) > 0 ? 1 : -1, u = [e[0] - prev[0], e[1] - prev[1]], ul = Math.hypot(u[0], u[1]) || 1; u = [u[0] / ul, u[1] / ul];
        if (u[0] * -nn[0] + u[1] * -nn[1] < 0.35) continue;   // a street that runs along the trunk is not a mouth
        // the street's end on the carriageway's edge (0.2 m under it), along its own way
        var a0 = e[0] - c.p[0], a1 = e[1] - c.p[1], dn = a0 * nn[0] + a1 * nn[1], un = u[0] * nn[0] + u[1] * nn[1], tq = (ce - 0.2 - dn) / un, q = [e[0] + u[0] * tq, e[1] + u[1] * tq];
        if (end) P[P.length - 1] = q; else P[0] = q; r.l = line(P); r.mouth = r.mouth || [false, false]; r.mouth[end] = true;
        var R = MOUTH_R, h = r.w / 2, left = [-u[1], u[0]], side = [], s0 = Infinity, s1 = -Infinity;
        [1, -1].forEach(function (sg) { var kp = [q[0] + left[0] * h * sg, q[1] + left[1] * h * sg], ko = [left[0] * sg, left[1] * sg];   // a kerb line, and its outside
          // the fillet's centre: R off the kerb line (outside the street) and R off the carriageway's edge (outside the road)
          var A = [kp[0] + ko[0] * R, kp[1] + ko[1] * R], E = [c.p[0] + nn[0] * (ce + R), c.p[1] + nn[1] * (ce + R)], den = u[0] * c.t[1] - u[1] * c.t[0]; if (Math.abs(den) < 0.2) return;
          var w0 = ((E[0] - A[0]) * c.t[1] - (E[1] - A[1]) * c.t[0]) / den, O = [A[0] + u[0] * w0, A[1] + u[1] * w0], TA = [O[0] - ko[0] * R, O[1] - ko[1] * R], TB = [O[0] - nn[0] * R, O[1] - nn[1] * R];
          var Qc = (function () { var d2 = u[0] * c.t[1] - u[1] * c.t[0], E2 = [c.p[0] + nn[0] * ce, c.p[1] + nn[1] * ce], w = ((E2[0] - kp[0]) * c.t[1] - (E2[1] - kp[1]) * c.t[0]) / d2; return [kp[0] + u[0] * w, kp[1] + u[1] * w]; })();
          var sB = near(t.l, TB).s; s0 = Math.min(s0, sB); s1 = Math.max(s1, sB); side.push({ O: O, TA: TA, TB: TB, Qc: Qc, R: R }); });
        if (side.length < 2) continue; M.push({ r: r, end: end, T: t, sd: sd, q: q, u: u, left: left, h: h, side: side, s0: s0, s1: s1, ce: ce, z: 0.2 }); st.mouths++; break; } }); });
    return M; }
  function arcPts(O, A, B, R) { var a0 = Math.atan2(A[1] - O[1], A[0] - O[0]), a1 = Math.atan2(B[1] - O[1], B[0] - O[0]), da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    var n = Math.max(3, Math.ceil(Math.abs(da) / 0.12)), P = []; for (var i = 0; i <= n; i++) { var a = a0 + da * i / n; P.push([O[0] + Math.cos(a) * R, O[1] + Math.sin(a) * R]); } return P; }
  function drawMouths(M, asph, mark, out, st) {
    // the corners, their asphalt and the footway round them: CS.base's street edge, which takes the trunk's carriageway in (st.trunkEdge) and follows
    //   the street's own line into the mouth
    st.mouthCorners = M.length * 2; st.mouthAt = M.map(function (m) { return { trunk: m.T.id, sd: m.sd, w: m.r.w, end: m.end, s0: +m.s0.toFixed(1), s1: +m.s1.toFixed(1), g: m.r.g, q: m.q.map(Math.round) }; }); }
  // (15 Dec 2026) a junction's corners by their angle: the kerb's radius was 4 m at every corner (CS.base's street edge); between two streets that
  //   meet at a wide angle that left a kink in the kerb. Each corner between two neighbouring streets at a junction gets a radius by its angle
  //   (CORNER_R: under CORNER_DEG[0] the acute radius, over CORNER_DEG[1] / [2] the wide and obtuse ones; between them the street edge's own 4 m), the
  //   corner laid with asphalt and the footway turned round it. The corners go to CS.base too (snap.cornerPolys), so the parcels stand back from them;
  //   a crossing is set beyond them and a signal is not left standing on their asphalt.
  function junctionCorners(snap, roads, asph, out, st) { st.cornersBig = 0;
    (snap.junctions || []).forEach(function (j) { var p = [j.x, j.y], arms = [];
      roads.forEach(function (r) { if (r.g === 'trunk') return; var q = near(r.l, p); if (q.d > 1.5) return; [1, -1].forEach(function (sg) { var room = sg > 0 ? r.l.len - q.s : q.s; if (room < 10) return; var a = at(r.l, q.s + sg * Math.min(10, room)).p, d = [a[0] - p[0], a[1] - p[1]], dl = Math.hypot(d[0], d[1]) || 1; arms.push({ d: [d[0] / dl, d[1] / dl], h: r.w / 2, a: Math.atan2(d[1], d[0]), room: room }); }); });
      if (arms.length < 2) return; arms.sort(function (x, y) { return x.a - y.a; });
      arms.forEach(function (A, i) { var B = arms[(i + 1) % arms.length], phi = B.a - A.a; if (phi <= 0) phi += 2 * Math.PI; if (phi > Math.PI * 0.97) return; var deg = phi * 180 / Math.PI, R = deg >= CORNER_DEG[2] ? CORNER_R.obtuse : deg >= CORNER_DEG[1] ? CORNER_R.wide : deg < CORNER_DEG[0] ? CORNER_R.acute : 0; if (!R) return;
        var nA = [-A.d[1], A.d[0]], nB = [B.d[1], -B.d[0]], kA = [p[0] + nA[0] * A.h, p[1] + nA[1] * A.h], kB = [p[0] + nB[0] * B.h, p[1] + nB[1] * B.h];   // A's kerb on B's side, B's kerb on A's side
        var oA = [kA[0] + nA[0] * R, kA[1] + nA[1] * R], oB = [kB[0] + nB[0] * R, kB[1] + nB[1] * R], den = A.d[0] * B.d[1] - A.d[1] * B.d[0]; if (Math.abs(den) < 0.05) return;
        var w0 = ((oB[0] - oA[0]) * B.d[1] - (oB[1] - oA[1]) * B.d[0]) / den, O = [oA[0] + A.d[0] * w0, oA[1] + A.d[1] * w0], TA = [O[0] - nA[0] * R, O[1] - nA[1] * R], TB = [O[0] - nB[0] * R, O[1] - nB[1] * R];
        var sA = (TA[0] - p[0]) * A.d[0] + (TA[1] - p[1]) * A.d[1], sB = (TB[0] - p[0]) * B.d[0] + (TB[1] - p[1]) * B.d[1]; if (sA < 0 || sB < 0 || sA > A.room - 2 || sB > B.room - 2) return;
        var w1 = ((kB[0] - kA[0]) * B.d[1] - (kB[1] - kA[1]) * B.d[0]) / den, Qc = [kA[0] + A.d[0] * w1, kA[1] + A.d[1] * w1], arc = arcPts(O, TA, TB, R);
        fan(asph, [Qc].concat(arc), 0.205); st.cornerPolys.push([Qc].concat(arc)); st.cornersBig++; }); }); }
  function streets(snap, out, st) { var overDeck = deckGrid(out); var asph = out.asphalt = [], mark = out.marking = [], med = out.median = [], pole = out.pole = [], head = out.signal = [], R = out.sigRed = [], Am = out.sigAmber = [], Gn = out.sigGreen = [];
    var ZG = { trunk: 0.25, main: 0.24, through: 0.22, local: 0.2 }, roads = (snap.roads || []).filter(function (r) { return r.pts && r.pts.length > 1; }).map(function (r) { return { l: line(r.pts), w: r.width || 6.5, g: r.grade || 'local', id: r.id }; });
    var MO = mouths(roads, st); st.cornerPolys = [];
    roads.forEach(function (r) { ribbon(asph, r.l, 0, r.l.len, r.w / 2, ZG[r.g] || 0.2, r.mouth ? [!r.mouth[0], !r.mouth[1]] : true); });
    drawMouths(MO, asph, mark, out, st); junctionCorners(snap, roads, asph, out, st);
    var CP = st.cornerPolys.map(function (r) { return { r: r, b: bboxOf(r) }; }), inCorner = function (p) { return CP.some(function (c) { return p[0] >= c.b[0] && p[0] <= c.b[2] && p[1] >= c.b[1] && p[1] <= c.b[3] && inRing(p, c.r); }); };
    // junctions that get crossings: a main or a through street, three ways or more
    var J = []; (snap.junctions || []).forEach(function (j) { var p = [j.x, j.y], arms = []; roads.forEach(function (r) { var q = near(r.l, p); if (q.d >= 4) return; if (r.l.len - q.s > 14) arms.push({ r: r, s: q.s, sg: 1 }); if (q.s > 14) arms.push({ r: r, s: q.s, sg: -1 }); });
      if (arms.length >= 3 && arms.some(function (a) { return a.r.g === 'main' || a.r.g === 'through'; })) J.push({ p: p, arms: arms, w: Math.max.apply(null, arms.map(function (a) { return a.r.w; })) }); });
    // (14 Dec 2026) where each street's crossing goes. Out along the street from the junction until its middle and both its kerbs are 1 m clear of
    //   every other street within ZEBRA_NEAR of the junction (not only those that join it: a street ending a little way off counts too); a street
    //   that runs on the same line (its centre within 2 m, parallel) is the same street, not one to keep clear of. No room within ZEBRA_SEEK: none.
    //   Its way is the street's over the crossing's whole length (ZEBRA_LEN), not over the first metre, which a bend in the line can turn.
    // (14 Dec 2026, engine 0.3.3) junctions close together are one junction. Where the next junction with crossings along a street is less than
    //   ZEBRA_GROUP away, the stretch between the two is inside the one large junction: no crossing, stop line or signal on it; the streets that
    //   leave the group keep theirs. Before, three or four junctions 20–40 m apart each drew all their crossings: one every 20–30 m along a street.
    roads.forEach(function (r) { r.js = []; }); J.forEach(function (j, ji) { var seen = []; j.arms.forEach(function (a) { if (seen.indexOf(a.r) < 0) { seen.push(a.r); a.r.js.push([a.s, ji]); } }); });
    function inside(a, ji) { var best = Infinity; a.r.js.forEach(function (e) { if (e[1] === ji) return; var d = a.sg * (e[0] - a.s); if (d > 1 && d < best) best = d; }); return best < ZEBRA_GROUP; }
    st.zebraInside = 0; st.zebraTrunk = 0;   // (14 Dec 2026) the trunk road gets no crossing, stop line or signal: people cross it on the walkways
    var cand = []; st.zebraNoRoom = 0; J.forEach(function (j, ji) { var near40 = roads.filter(function (o) { return near(o.l, j.p).d < ZEBRA_NEAR; });
      j.arms.forEach(function (a) { if (a.r.g === 'trunk') { st.zebraTrunk++; return; } if (inside(a, ji)) { st.zebraInside++; return; } var others = near40.filter(function (o) { return o !== a.r; }), hw = a.r.w / 2, d0 = 0, ok = false;
        for (d0 = 0; !ok && d0 < ZEBRA_SEEK; d0 += 0.5) { var Q = at(a.r.l, a.s + a.sg * d0), pt = Q.p, nn = [-Q.t[1], Q.t[0]], pts = [pt, [pt[0] + nn[0] * hw, pt[1] + nn[1] * hw], [pt[0] - nn[0] * hw, pt[1] - nn[1] * hw]];
          var Qz = at(a.r.l, a.s + a.sg * (d0 + ZEBRA_LEN)).p, tz = [Qz[0] - pt[0], Qz[1] - pt[1]], tzl = Math.hypot(tz[0], tz[1]) || 1; tz = [tz[0] / tzl, tz[1] / tzl]; var nz = [-tz[1], tz[0]], hm = hw + 0.6, Qf = [pt[0] + tz[0] * 4.65, pt[1] + tz[1] * 4.65];   // the crossing as it will be drawn, 0.6 m beyond its ends: not a corner's widened asphalt
          ok = ![[pt[0] + nz[0] * hm, pt[1] + nz[1] * hm], [pt[0] - nz[0] * hm, pt[1] - nz[1] * hm], [Qf[0] + nz[0] * hm, Qf[1] + nz[1] * hm], [Qf[0] - nz[0] * hm, Qf[1] - nz[1] * hm]].some(inCorner) && !others.some(function (o) { var nr = near(o.l, pt); if (nr.d < 2) { var ot = at(o.l, nr.s).t; if (Math.abs(ot[0] * Q.t[0] + ot[1] * Q.t[1]) > 0.97) return false; } return pts.some(function (p) { return near(o.l, p).d < o.w / 2 + 1; }); }); if (ok) break; }
        if (!ok) { st.zebraNoRoom++; return; }
        var q = at(a.r.l, a.s + a.sg * d0), q2 = at(a.r.l, a.s + a.sg * (d0 + ZEBRA_LEN)), t = [q2.p[0] - q.p[0], q2.p[1] - q.p[1]], tl = Math.hypot(t[0], t[1]) || 1; t = [t[0] / tl, t[1] / tl]; var n = [-t[1], t[0]], w = a.r.w;
        cand.push({ q: q.p, t: t, n: n, w: w, g: a.r.g, r: a.r, j: ji, jw: j.w, arms: j.arms.length, s: a.s, sg: a.sg, sq: a.s + a.sg * d0, poly: [[q.p[0] - n[0] * hw, q.p[1] - n[1] * hw], [q.p[0] + t[0] * 4.65 - n[0] * hw, q.p[1] + t[1] * 4.65 - n[1] * hw], [q.p[0] + t[0] * 4.65 + n[0] * hw, q.p[1] + t[1] * 4.65 + n[1] * hw], [q.p[0] + n[0] * hw, q.p[1] + n[1] * hw]] }); }); });
    cand.sort(function (a, b) { return b.w - a.w; }); var kept = []; st.zebraDropped = 0; st.zebraTwice = 0; st.zebraFacing = 0; st.zebraOnStreet = 0;
    cand.forEach(function (z) { var az = Math.abs(area(z.poly)); for (var i = 0; i < kept.length; i++) { var k = kept[i]; if (Math.abs(k.q[0] - z.q[0]) > 30 || Math.abs(k.q[1] - z.q[1]) > 30) continue; var P = area(k.poly) > 0 ? k.poly : k.poly.slice().reverse(), Q = area(z.poly) > 0 ? z.poly : z.poly.slice().reverse();
        if (overlap(Q, P) > 0.2 * Math.min(az, Math.abs(area(k.poly)))) { st.zebraDropped++; return; } } kept.push(z); });   // two crossings on one spot: the wider street's stays
    // (14 Dec 2026) one street drawn twice where two run on one line: one crossing (their middles within 4 m, the same way)
    var mid = function (z) { return [z.q[0] + z.t[0] * ZEBRA_LEN / 2, z.q[1] + z.t[1] * ZEBRA_LEN / 2]; };
    kept = kept.filter(function (z, i) { var c = mid(z); for (var k = 0; k < i; k++) { var o = kept[k]; if (o.gone) continue; var e = mid(o); if (Math.hypot(c[0] - e[0], c[1] - e[1]) < 4 && Math.abs(o.t[0] * z.t[0] + o.t[1] * z.t[1]) > 0.9) { z.gone = true; st.zebraTwice++; return false; } } return true; });
    // (14 Dec 2026) two junctions close together: on the street between them each gave it a crossing, back to back. Where two face each other with
    //   less than ZEBRA_GAP between them (stop lines included) one stays: the junction's whose widest street is wider, else the one with more streets
    var pairs = []; for (var ia = 0; ia < kept.length; ia++) for (var ib = ia + 1; ib < kept.length; ib++) { var A = kept[ia], Bz = kept[ib]; if (A.r !== Bz.r || A.j === Bz.j || A.sg === Bz.sg || Math.abs(A.s - Bz.s) > 80) continue;
      var lo = A.sg > 0 ? A : Bz, hi = A.sg > 0 ? Bz : A; if (!(lo.sq < hi.sq)) continue; var gap = (hi.sq - ZEBRA_LEN) - (lo.sq + ZEBRA_LEN); if (gap < ZEBRA_GAP) pairs.push([gap, A, Bz]); }
    pairs.sort(function (x, y) { return x[0] - y[0]; }).forEach(function (pr) { var A = pr[1], Bz = pr[2]; if (A.gone || Bz.gone) return; var keepA = A.jw > Bz.jw || (A.jw === Bz.jw && A.arms >= Bz.arms); (keepA ? Bz : A).gone = true; st.zebraFacing++; });
    // and none left lying across another street (the same street on the same line aside)
    kept = kept.filter(function (z) { if (z.gone) return false; var c = mid(z); var on = roads.some(function (o) { if (o === z.r) return false; var nr = near(o.l, c); if (nr.d >= o.w / 2 - 0.5) return false; var ot = at(o.l, nr.s).t; return !(nr.d < 2 && Math.abs(ot[0] * z.t[0] + ot[1] * z.t[1]) > 0.97); }); if (on) st.zebraOnStreet++; return !on; });
    kept.forEach(function (z) { var q = z.q, t = z.t, n = z.n, w = z.w, zz = (ZG[z.g] || 0.2) + 0.05;
      for (var k = -w / 2 + 0.9; k < w / 2 - 0.6; k += 1.1) box(mark, [q[0] + n[0] * k + t[0] * 1.75, q[1] + n[1] * k + t[1] * 1.75], t, n, 3.5, 0.55, 0, zz);
      box(mark, [q[0] + t[0] * 4.6, q[1] + t[1] * 4.6], t, n, 0.35, w - 0.8, 0, zz);
      var pp = [q[0] + t[0] * 5.2 - n[0] * (w / 2 + 0.9), q[1] + t[1] * 5.2 - n[1] * (w / 2 + 0.9)]; var onC = function (c) { return [[0.15, 0.15], [0.15, -0.15], [-0.15, 0.15], [-0.15, -0.15]].some(function (o) { return inCorner([c[0] + t[0] * o[0] + n[0] * o[1], c[1] + t[1] * o[0] + n[1] * o[1]]); }); }; for (var po = 0; po < 12 && onC(pp); po++) { pp = [pp[0] + t[0] * 0.5, pp[1] + t[1] * 0.5]; st.signalsMoved = (st.signalsMoved || 0) + (po ? 0 : 1); }   // (15 Dec 2026) not on a corner's asphalt
      var fr = [pp[0] - t[0] * 0.27, pp[1] - t[1] * 0.27];     // traffic keeps left: the signal stands on the left of the approach
      box(pole, pp, t, n, 0.22, 0.22, 0, 4.2); box(head, pp, t, n, 0.5, 0.45, 4.2, 5.4); box(R, fr, t, n, 0.06, 0.26, 4.96, 5.14); box(Am, fr, t, n, 0.06, 0.26, 4.71, 4.89); box(Gn, fr, t, n, 0.06, 0.26, 4.46, 4.64); });
    st.junctions = J.length; st.zebras = kept.length; st.crossings = kept.map(function (z) { return z.poly; }); st.zebraAt = kept.map(function (z) { return { road: roads.indexOf(z.r), j: z.j, sg: z.sg, s: z.sq, js: z.s, q: z.q, t: z.t, w: z.w }; }); st.medians = 0; st.lamps = 0;
    roads.forEach(function (r) { var near_ = J.filter(function (j) { return near(r.l, j.p).d < 4; }).map(function (j) { return { s: near(r.l, j.p).s, r: j.w / 2 + 9.5 }; }).concat(r.mouth ? [r.mouth[0] ? { s: 0, r: MOUTH_CLEAR } : null, r.mouth[1] ? { s: r.l.len, r: MOUTH_CLEAR } : null].filter(Boolean) : []), clear = function (s) { return !near_.some(function (j) { return Math.abs(j.s - s) < j.r; }); };
      if (r.g === 'main') { var s0 = -1; for (var s = 0; s <= r.l.len + 1; s += 1) { var ok = s <= r.l.len && clear(s) && s > 2 && s < r.l.len - 2; if (ok && s0 < 0) s0 = s; if (!ok && s0 >= 0) { if (s - 1 - s0 >= 8) { ribbon(mark, r.l, s0, s - 1, 1.34, 0.33, true); ribbon(med, r.l, s0, s - 1, 1.2, 0.36, true); st.medians++; } s0 = -1; } }
        for (var i = 0, sl = 20; sl < r.l.len - 20; sl += 42, i++) { if (!clear(sl)) continue; var q = at(r.l, sl); if (overDeck(q.p)) { st.lampsUnderDeck = (st.lampsUnderDeck || 0) + 1; continue; } var sd = i % 2 ? 1 : -1, n = [-q.t[1] * sd, q.t[0] * sd], pp = [q.p[0] + n[0] * (r.w / 2 + 0.8), q.p[1] + n[1] * (r.w / 2 + 0.8)]; box(pole, pp, q.t, n, 0.2, 0.2, 0, 6.5); box(pole, [pp[0] - n[0] * 0.9, pp[1] - n[1] * 0.9], q.t, n, 0.25, 1.8, 6.4, 6.6); st.lamps++; } }
      if (r.g === 'trunk' && r.l.len > 12) { var hw = r.w / 2, zt = ZG.trunk, L = r.l.len; st.trunks = (st.trunks || 0) + 1; st.trunkLen = (st.trunkLen || 0) + L;
        // (14 Dec 2026) a dual carriageway: a grass central reserve TR_MED wide with a steel barrier TR_BARRIER high along its middle; on each side a hard
        //   strip TR_STRIP, as many lanes as fit at TR_LANE_MIN (at most 3, at most 3.65 m each), a hard strip, and an edge line on both sides of each
        //   carriageway. No asphalt beyond the outer hard strip (it was 5 m of it); where the trunk was cut into the pieces (r.verge) a grass verge TR_VERGE.
        var mh = TR_MED / 2, room = hw - mh - 2 * TR_STRIP, nL = Math.max(1, Math.min(3, Math.floor(room / TR_LANE_MIN + 1e-6))), lw = Math.min(3.65, room / nL), ce = mh + TR_STRIP + nL * lw + TR_STRIP;
        st.trunkLanes = nL; st.trunkLane = Math.round(lw * 100) / 100; var hasMouth = MO.some(function (m) { return m.T === r; }); if (hasMouth) (st.trunkEdge = st.trunkEdge || []).push({ pts: r.l.p, width: 2 * ce, grade: 'trunkEdge' });
        ribbon(med, r.l, 0, L, hw + (r.verge ? TR_VERGE : 0), 0.17, true);                                                       // the verge, under the carriageway
        ribbon(out.trunkVerge = out.trunkVerge || [], r.l, 0, L, hw + 6, 0.01, true);                                            // (15 Dec 2026) grass out under the pieces' edge: no black seam between the carriageway and the land
        ribbon(asph, r.l, 0, L, ce, 0.19, true);
        ribbon(med, r.l, 0, L, mh, zt + 0.12, true); st.medians++;                                                                 // the central reserve, grass, with a steel barrier along its middle
        for (var sb = 0; sb < L - 0.5; sb += 4) { var b0 = at(r.l, sb), b1 = at(r.l, Math.min(L, sb + 4)), bm = [(b0.p[0] + b1.p[0]) / 2, (b0.p[1] + b1.p[1]) / 2], bl = Math.hypot(b1.p[0] - b0.p[0], b1.p[1] - b0.p[1]); if (bl < 0.2) continue; var bt = [(b1.p[0] - b0.p[0]) / bl, (b1.p[1] - b0.p[1]) / bl]; box(pole, bm, bt, [-bt[1], bt[0]], bl, 0.3, zt + 0.12, zt + 0.12 + TR_BARRIER); }
        [1, -1].forEach(function (sd) { [mh + TR_STRIP, mh + TR_STRIP + nL * lw].forEach(function (o, oi) { var edge = offset(r.l, sd * o, 0, L), gaps = oi ? MO.filter(function (m) { return m.T === r && m.sd === sd; }).map(function (m) { var a = m.side.map(function (sx) { return near(edge, sx.TB).s; }); return [Math.min(a[0], a[1]), Math.max(a[0], a[1])]; }) : [];   // an edge line on both sides of each carriageway
            var cut = [0]; gaps.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (g) { cut.push(g[0], g[1]); }); cut.push(edge.len);
            for (var ci = 0; ci + 1 < cut.length; ci += 2) if (cut[ci + 1] - cut[ci] > 0.3) ribbon(mark, edge, cut[ci], cut[ci + 1], 0.1, zt + 0.02, false);
            gaps.forEach(function (g) { for (var sx = g[0]; sx < g[1] - 0.2; sx += 2) ribbon(mark, edge, sx, Math.min(g[1], sx + 1), 0.1, zt + 0.02, false); }); });
          // (15 Dec 2026) a footway along each side, TR_FW wide out from the carriageway's edge, broken where a street joins (its corners turn on to it);
          //   only on a trunk road that streets join (none on the loop sites, whose streets stop at the site's edge: a footway there would lead nowhere).
          //   CS.base draws it, with the streets' footways (st.trunkEdge); here only its length
          if (!hasMouth) return; var fwl = offset(r.l, sd * (ce + TR_FW / 2), 0, L), cut2 = [0]; MO.filter(function (m) { return m.T === r && m.sd === sd; }).map(function (m) { var a = m.side.map(function (sx) { return near(fwl, sx.TB).s; }); return [Math.min(a[0], a[1]), Math.max(a[0], a[1])]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (g) { cut2.push(g[0], g[1]); }); cut2.push(fwl.len);
          for (var c2 = 0; c2 + 1 < cut2.length; c2 += 2) if (cut2[c2 + 1] - cut2[c2] > 0.5) st.trunkFootway = (st.trunkFootway || 0) + cut2[c2 + 1] - cut2[c2];   // (15 Dec 2026) across a mouth: short dashes, a street joins here
          for (var k = 1; k < nL; k++) { var lane = offset(r.l, sd * (mh + TR_STRIP + k * lw), 0, L); for (var sl2 = 4; sl2 < lane.len - 7; sl2 += 9) ribbon(mark, lane, sl2, sl2 + 4, 0.1, zt + 0.02, false); } });
        // the lamps: one row in the central reserve, a column with an arm over each carriageway, every TR_LAMP m; none under the walkways or at a junction
        for (var sp = 20; sp < L - 20; sp += TR_LAMP) { if (!clear(sp)) continue; var q2 = at(r.l, sp), n2 = [-q2.t[1], q2.t[0]]; if (overDeck(q2.p)) { st.lampsUnderDeck = (st.lampsUnderDeck || 0) + 1; continue; }
          box(pole, q2.p, q2.t, n2, 0.25, 0.25, 0, TR_POLE); box(pole, q2.p, q2.t, n2, 0.25, 2 * (mh + TR_ARM), TR_POLE - 0.1, TR_POLE + 0.1); st.lamps++; st.trunkLamps = (st.trunkLamps || 0) + 1; } }
      if (r.g === 'through') for (s = 4; s < r.l.len - 7; s += 9) if (clear(s) && clear(s + 3)) ribbon(mark, r.l, s, s + 3, 0.09, 0.26, false); }); }

  // ---- the structure as Structure Studio makes it, and the planting factory in it -----------------------------------------
  // (14 Dec 2026) the landings: where a ramp comes down to the ground, a paved landing as wide as the ramp, from LAND_BACK under its foot onward.
  //   It runs on to the footway of a street within LAND_REACH ahead; with none that near it is LAND_LEN long. It is laid on the ground under the
  //   walkways only: it stops before a room (the parcels, the planting towers' rooms), the water and the site's edge, so it takes no land. A ramp
  //   lies along its walkway's edge, within LAND_EDGE of the room beside it: its sides are tested that far in, and the landing is laid just under
  //   the parcels (LAND_Z), so the little of it beside a room is under the parcel's ground.
  function landings(CS, snap, F, deck, lowV, out, st) { var A = out.landing = [], FW = (CS && CS.DEFAULTS && CS.DEFAULTS.street && CS.DEFAULTS.street.footway) || 1.5;
    // (14 Dec 2026) st.rampAt: where the walkways reach the ground, one point a ramp's foot; Cluster Studio's step 2 measures its parks from here
    st.landings = 0; st.landingsToStreet = 0; st.rampFeet = 0; st.rampAt = [];
    function bbox(r) { var b = [Infinity, Infinity, -Infinity, -Infinity]; r.forEach(function (p) { if (p[0] < b[0]) b[0] = p[0]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[1] > b[3]) b[3] = p[1]; }); return b; }
    var rooms = (F.cellPolys || []).map(function (cp) { return { r: cp.poly, b: bbox(cp.poly) }; }), wet = [], land = [];
    (snap.water || []).forEach(function (w) { (typeof w[0][0] === 'number' ? [w] : w).forEach(function (r) { wet.push({ r: r, b: bbox(r) }); }); });
    (snap.pieces || []).forEach(function (pc) { if (pc.outer && pc.outer.length > 2) land.push({ r: pc.outer, b: bbox(pc.outer) }); });
    // (15 Dec 2026) a trunk road with a footway (one that streets join) counts too
    var segs = []; (snap.roads || []).forEach(function (r) { if (r.grade === 'trunk' && !(st.footwayRuns && st.footwayRuns[r.id])) return; var P = r.pts || [], h = r.grade === 'trunk' ? trunkCe((r.width || 18) / 2) : (r.width || 6.5) / 2; for (var i = 0; i + 1 < P.length; i++) segs.push([P[i], P[i + 1], h]); });
    function inAny(L, p) { for (var i = 0; i < L.length; i++) { var b = L[i].b; if (p[0] < b[0] || p[0] > b[2] || p[1] < b[1] || p[1] > b[3]) continue; if (inRing(p, L[i].r)) return true; } return false; }
    function street(p) { var m = Infinity; for (var i = 0; i < segs.length; i++) { var a = segs[i][0], b = segs[i][1], dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.min(a[0], b[0]) - 40 > p[0] || Math.max(a[0], b[0]) + 40 < p[0] || Math.min(a[1], b[1]) - 40 > p[1] || Math.max(a[1], b[1]) + 40 < p[1]) continue;
        var L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)), d = Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) - segs[i][2]; if (d < m) m = d; } return m; }
    function blocked(p) { return !inAny(land, p) || inAny(wet, p) || inAny(rooms, p); }
    (deck.ramps || []).forEach(function (r) { if (!r.kind || r.kind[0] !== 0 || !r.a || !r.b) return; var ax = r.a[0], ay = r.a[1], dx = ax - r.b[0], dy = ay - r.b[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L], n = [-u[1], u[0]];
      var tip = -Infinity, lo = Infinity, hi = -Infinity, k = 0; lowV.forEach(function (v) { if (Math.hypot(v[0] - ax, v[1] - ay) > 20) return; var pu = (v[0] - ax) * u[0] + (v[1] - ay) * u[1], pn = (v[0] - ax) * n[0] + (v[1] - ay) * n[1]; k++; if (pu > tip) tip = pu; if (pn < lo) lo = pn; if (pn > hi) hi = pn; });
      if (k < 2 || hi - lo < 2) return; st.rampFeet++; st.rampAt.push([+ax.toFixed(1), +ay.toFixed(1)]); var hw = (hi - lo) / 2, c0 = (hi + lo) / 2;
      function P(s, o) { return [ax + u[0] * (tip + s) + n[0] * (c0 + o), ay + u[1] * (tip + s) + n[1] * (c0 + o)]; }
      var len = -1, reach = -1; for (var s = 0; s <= LAND_REACH + 1e-9; s += 0.5) { if (street(P(s, 0)) <= FW) { reach = s; break; } if (blocked(P(s, 0)) || blocked(P(s, LAND_EDGE - hw)) || blocked(P(s, hw - LAND_EDGE))) break; len = s; }
      var end = reach >= 0 ? reach + 0.5 : Math.min(len, LAND_LEN); if (end < 1) return;
      var a = P(-LAND_BACK, -hw), b = P(end, -hw), c = P(end, hw), d = P(-LAND_BACK, hw), q = [a, b, c, d].map(function (p) { return [p[0], p[1], LAND_Z]; }); if (area([a, b, c, d]) < 0) q.reverse();
      quad(A, q[0], q[1], q[2], q[3]); st.landings++; if (reach >= 0) st.landingsToStreet++; }); }
  // (14 Dec 2026) Structure Studio sets a pair of columns under a walkway that spans ground that is not land; where that ground is the trunk road, they
  //   stood in its lanes. A column on the trunk's carriageway goes to its central reserve, at the nearest point of the centre line, where the walkway is
  //   overhead there; where it is not, none: the walkway spans the road from the land on either side (18 m to 30 m). Two piers within 3 m are one.
  function trunkPiers(snap, out, cols, st) { var T = (snap.roads || []).filter(function (r) { return r.grade === 'trunk' && r.pts && r.pts.length > 1; }).map(function (r) { return { l: line(r.pts), hw: (r.width || 18) / 2 }; });
    st.piersMoved = 0; st.piersDropped = 0; if (!T.length) return cols; var overDeck = deckGrid(out), kept = [];
    cols.forEach(function (c) { var best = null; T.forEach(function (t) { var q = near(t.l, [c[0], c[1]]); if (q.d < t.hw && (!best || q.d < best.d)) best = { d: q.d, p: at(t.l, q.s).p }; });
      if (!best || best.d <= TR_MED / 2 - 0.8) { kept.push(c); return; }
      if (!overDeck(best.p)) { st.piersDropped++; return; } var np = [best.p[0], best.p[1]].concat(c.slice(2));
      if (kept.some(function (k) { return Math.hypot(k[0] - np[0], k[1] - np[1]) < 3; })) { st.piersDropped++; return; } kept.push(np); st.piersMoved++; });
    return kept; }
  function structure(SS, CS, snap, F, P, opt, out, st) { var M = SS.meshes(F, P), DK = Object.assign({}, SS.deck.DEF, opt.deck || {}), deck = SS.deck.buildDeck(F, DK), dm = SS.deck.deckMesh(deck, opt.sub || DK.sub);
    function keep(arr) { var k = SS.tower.keepOutside(arr, F.towers), o = new Float32Array(k.length * 9); for (var i = 0; i < k.length; i++) o.set(arr.subarray(k[i] * 9, k[i] * 9 + 9), i * 9); return { a: o, k: k }; }
    var T = keep(dm.top), top = T.a, lv = new Uint8Array(top.length / 9), i, k; for (i = 0; i < lv.length; i++) lv[i] = dm.lvl[3 * T.k[i]];
    out.deckSide = Array.from(keep(dm.side).a); out.deckBottom = opt.noBottom ? [] : Array.from(keep(dm.bottom).a); var LZ = SS.deck.LV, byL = [[], [], [], []];
    for (i = 0; i < lv.length; i++) { var L = Math.min(3, lv[i]), A = byL[L]; for (k = 0; k < 9; k++) A.push(top[9 * i + k]); }
    if (M.plaza && M.plaza.top.length) { for (i = 0; i < M.plaza.top.length / 9; i++) { A = byL[Math.min(3, M.plaza.lvl[i])]; for (k = 0; k < 9; k++) A.push(M.plaza.top[9 * i + k]); } out.deckSide = out.deckSide.concat(Array.from(M.plaza.side)); if (!opt.noBottom) out.deckBottom = out.deckBottom.concat(Array.from(M.plaza.bottom)); }
    out.deck1 = byL[1].concat(byL[0]); out.deck2 = byL[2]; out.deck3 = byL[3];
    var cols = SS.deck.columnsFit(dm.top, F.columns, DK.thick || 1).cols.concat(M.plaza ? M.plaza.cols : []), C = out.column = [];
    cols = trunkPiers(snap, out, cols, st);
    cols.forEach(function (c) { box(C, [c[0], c[1]], [1, 0], [0, 1], 1.6, 1.6, c[3] || 0, c[2] != null ? c[2] : LZ[1] - 0.2); }); st.columns = cols.length; st.deck = deck.stats;
    // the parapet: every open edge of the deck's top
    var n = top.length / 9, map = new Map(), V = [], idx = new Int32Array(n * 3), vi; for (i = 0; i < n * 3; i++) { var key = Math.round(top[3 * i] * 50) + ',' + Math.round(top[3 * i + 1] * 50) + ',' + Math.round(top[3 * i + 2] * 20); vi = map.get(key); if (vi === undefined) { vi = V.length; V.push([top[3 * i], top[3 * i + 1], top[3 * i + 2]]); map.set(key, vi); } idx[i] = vi; }
    var ec = new Map(); function ek(a, b) { return a < b ? a * 4194304 + b : b * 4194304 + a; }
    for (i = 0; i < n; i++) for (k = 0; k < 3; k++) { var e = ek(idx[3 * i + k], idx[3 * i + (k + 1) % 3]); ec.set(e, (ec.get(e) || 0) + 1); }
    //   (14 Dec 2026) but not where a ramp meets the ground: an edge with both ends lower than RAMP_OPEN is the ramp's mouth, left open; its sides start there
    var par = out.parapet = [], lowV = []; st.parapetOpen = 0; ec.forEach(function (c, e) { if (c !== 1) return; var a = V[Math.floor(e / 4194304)], b = V[e % 4194304];
      if (a[2] < RAMP_OPEN && b[2] < RAMP_OPEN) { lowV.push(a, b); st.parapetOpen += Math.hypot(a[0] - b[0], a[1] - b[1]); return; } quad(par, a, b, [b[0], b[1], b[2] + PARAPET], [a[0], a[1], a[2] + PARAPET]); });
    landings(CS, snap, F, deck, lowV, out, st);
    // one grid over the deck; per level: the flat plate, the exact distance of every cell from the plate's own outline
    var g = opt.cell || 2, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (i = 0; i < top.length; i += 3) { if (top[i] < x0) x0 = top[i]; if (top[i] > x1) x1 = top[i]; if (top[i + 1] < y0) y0 = top[i + 1]; if (top[i + 1] > y1) y1 = top[i + 1]; }
    x0 = Math.floor(x0) - 4; y0 = Math.floor(y0) - 4; var W = Math.ceil((x1 - x0) / g) + 5, H = Math.ceil((y1 - y0) / g) + 5, N = W * H;
    var flat = new Uint8Array(n), ramp = new Uint8Array(N); for (i = 0; i < n; i++) { L = lv[i]; var ok = L >= 1 && L <= 3; for (k = 0; ok && k < 3; k++) if (Math.abs(top[9 * i + 3 * k + 2] - LZ[L]) > 0.3) ok = false; flat[i] = ok ? L : 0; }
    function raster(buf, tri, val) { var ax = (top[tri] - x0) / g, ay = (top[tri + 1] - y0) / g, bx = (top[tri + 3] - x0) / g, by = (top[tri + 4] - y0) / g, cx = (top[tri + 6] - x0) / g, cy = (top[tri + 7] - y0) / g, d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) return;
      for (var y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(H - 1, Math.floor(Math.max(ay, by, cy))); y++) for (var x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(W - 1, Math.floor(Math.max(ax, bx, cx))); x++) { var px = x + 0.5, py = y + 0.5, w0 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d, w1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d; if (w0 >= -0.02 && w1 >= -0.02 && w0 + w1 <= 1.02) buf[y * W + x] = val; } }
    for (i = 0; i < n; i++) if (!flat[i]) raster(ramp, 9 * i, 1);
    var road = new Uint8Array(N); (snap.roads || []).forEach(function (r) { var p = r.pts || [], rad = Math.max(8, (r.width || 0) / 2 + 3) / g; for (var s = 0; s + 1 < p.length; s++) { var a = [(p[s][0] - x0) / g, (p[s][1] - y0) / g], b = [(p[s + 1][0] - x0) / g, (p[s + 1][1] - y0) / g], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9;
        for (var y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - rad)); y <= Math.min(H - 1, Math.ceil(Math.max(a[1], b[1]) + rad)); y++) for (var x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - rad)); x <= Math.min(W - 1, Math.ceil(Math.max(a[0], b[0]) + rad)); x++) { var t = Math.max(0, Math.min(1, ((x + 0.5 - a[0]) * dx + (y + 0.5 - a[1]) * dy) / L2)); if (Math.hypot(x + 0.5 - a[0] - t * dx, y + 0.5 - a[1] - t * dy) <= rad) road[y * W + x] = 1; } } });
    var dRamp = edt(ramp, W, H, g), dRoad = edt(road, W, H, g), mask = new Uint8Array(N), d = new Float32Array(N), f = new Float32Array(N), CAP = 14; st.stripA = 0; st.trayA = 0;
    // under the deck: a web along the mid-line of every walkway, four tiers of trays on each side of it. The mid-line is the line
    // equally far from the two outlines of the walkway, so the web and the tray edges run parallel to the structure's own lines.
    var all = new Uint8Array(N), fl = new Uint8Array(N); for (i = 0; i < n; i++) { raster(all, 9 * i, 1); if (flat[i]) raster(fl, 9 * i, flat[i]); }
    // (15 Dec 2026) each level's own footprint: the planting factory is inside the structure, its trays between two levels, so a tray goes only where a
    //   lower level runs beneath (under L1 there is only the ground, and the trays hung in the air)
    var under = [null, new Uint8Array(N), new Uint8Array(N)]; for (i = 0; i < n; i++) if (lv[i] === 1 || lv[i] === 2) raster(under[lv[i]], 9 * i, 1);
    var held = function (c, lev) { return (lev === 2 && under[1][c] === 1) || (lev === 3 && (under[2][c] === 1 || under[1][c] === 1)); }; st.trayHeld = 0; st.trayFree = 0;
    var lab = new Int32Array(N), nl = 0, size = [0], stack = [], q, c;
    for (q = 0; q < N; q++) if (!all[q] && !lab[q]) { nl++; var cn = 0; lab[q] = nl; stack.push(q); while (stack.length) { c = stack.pop(); cn++; var cx = c % W, cy = (c - cx) / W;
        if (cx > 0 && !all[c - 1] && !lab[c - 1]) { lab[c - 1] = nl; stack.push(c - 1); } if (cx < W - 1 && !all[c + 1] && !lab[c + 1]) { lab[c + 1] = nl; stack.push(c + 1); }
        if (cy > 0 && !all[c - W] && !lab[c - W]) { lab[c - W] = nl; stack.push(c - W); } if (cy < H - 1 && !all[c + W] && !lab[c + W]) { lab[c + W] = nl; stack.push(c + W); } } size.push(cn); }
    for (q = 0; q < N; q++) if (lab[q] && size[lab[q]] * g * g < SLIT) { lab[q] = 0; all[q] = 1; }                       // the slit where a ramp leaves the plate is not a side of the walkway
    var R2 = 16, d1 = new Float32Array(N).fill(R2), d2 = new Float32Array(N).fill(R2), l1 = new Int32Array(N), l2 = new Int32Array(N);
    function labAt(x, y) { var gx = Math.floor((x - x0) / g), gy = Math.floor((y - y0) / g); return gx < 0 || gy < 0 || gx >= W || gy >= H ? 0 : lab[gy * W + gx]; }
    ec.forEach(function (cnt, e) { if (cnt !== 1) return; var a = V[Math.floor(e / 4194304)], b = V[e % 4194304], ex = b[0] - a[0], ey = b[1] - a[1], el = Math.hypot(ex, ey) || 1e-9, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = -ey / el, ny = ex / el, lb = 0;
      for (var m = 1.2; m < 3 && !lb; m += 1.2) lb = labAt(mx + nx * g * m, my + ny * g * m) || labAt(mx - nx * g * m, my - ny * g * m); if (!lb) return;
      var ax = (a[0] - x0) / g, ay = (a[1] - y0) / g, bx = (b[0] - x0) / g, by = (b[1] - y0) / g, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, r = R2 / g;
      for (var y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by) + r)); y++) for (var x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx) + r)); x++) { var q = y * W + x; if (!all[q]) continue;
        var t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / L2)), dd = Math.hypot(x + 0.5 - ax - t * dx, y + 0.5 - ay - t * dy) * g;
        if (lb === l1[q]) { if (dd < d1[q]) d1[q] = dd; } else if (dd < d1[q]) { if (l1[q]) { d2[q] = d1[q]; l2[q] = l1[q]; } d1[q] = dd; l1[q] = lb; } else if (lb === l2[q]) { if (dd < d2[q]) d2[q] = dd; } else if (dd < d2[q]) { d2[q] = dd; l2[q] = lb; } } });
    // where two neighbouring cells are nearest to different outlines, the mid-line passes between them
    var PT = new Map(), ADJ = new Map(); function link(u, v) { (ADJ.get(u) || ADJ.set(u, []).get(u)).push(v); (ADJ.get(v) || ADJ.set(v, []).get(v)).push(u); }
    function cross(q, r) { if (!all[q] || !all[r] || !l1[q] || !l1[r] || l1[q] === l1[r]) return -1; var hp = d1[q] - (l2[q] === l1[r] ? d2[q] : d1[q] + g), hq = (l2[r] === l1[q] ? d2[r] : d1[r] + g) - d1[r]; return hp < 0 && hq > 0 ? hp / (hp - hq) : 0.5; }
    for (var y = 0; y < H - 1; y++) for (var x = 0; x < W - 1; x++) { q = y * W + x; var t = cross(q, q + 1); if (t >= 0) PT.set(2 * q, [x0 + (x + 0.5 + t) * g, y0 + (y + 0.5) * g]); t = cross(q, q + W); if (t >= 0) PT.set(2 * q + 1, [x0 + (x + 0.5) * g, y0 + (y + 0.5 + t) * g]); }
    for (y = 0; y < H - 1; y++) for (x = 0; x < W - 1; x++) { q = y * W + x; var ids = [2 * q, 2 * (q + W), 2 * q + 1, 2 * (q + 1) + 1].filter(function (k) { return PT.has(k); });
      if (ids.length === 2) link(ids[0], ids[1]); else if (ids.length > 2) { var nid = -(q + 1), sx = 0, sy = 0; ids.forEach(function (k) { sx += PT.get(k)[0]; sy += PT.get(k)[1]; link(k, nid); }); PT.set(nid, [sx / ids.length, sy / ids.length]); } }
    var used = new Set(), lines = []; function ekk(u, v) { return u < v ? u + '|' + v : v + '|' + u; }
    function walk(u, v) { var pts = [PT.get(u)], u0 = u; for (;;) { used.add(ekk(u, v)); pts.push(PT.get(v)); var nb = ADJ.get(v); if (nb.length !== 2) break; var w = nb[0] === u ? nb[1] : nb[0]; if (used.has(ekk(v, w))) break; u = v; v = w; } return { pts: pts, a: u0, b: v }; }
    ADJ.forEach(function (nb, u) { if (nb.length !== 2) nb.forEach(function (v) { if (!used.has(ekk(u, v))) lines.push(walk(u, v)); }); });
    ADJ.forEach(function (nb, u) { nb.forEach(function (v) { if (!used.has(ekk(u, v))) lines.push(walk(u, v)); }); });
    var tray = out.tray = [], web = out.web = []; st.trayA = 0; st.webKm = 0; st.midKm = 0;
    function cell(p) { var gx = Math.floor((p[0] - x0) / g), gy = Math.floor((p[1] - y0) / g); return gx < 0 || gy < 0 || gx >= W || gy >= H ? -1 : gy * W + gx; }
    var ST = [], ARM = new Map();
    lines.forEach(function (ln) { var pts = ln.pts; for (var pass = 0; pass < 4; pass++) { var o = pts.map(function (p, i) { return i === 0 || i === pts.length - 1 ? p : [(pts[i - 1][0] + 2 * p[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * p[1] + pts[i + 1][1]) / 4]; }); pts = o; }
      var l = line(pts); if (l.len < 8) return; st.midKm += l.len / 1000; var STEP = 2.5, ns = Math.max(1, Math.round(l.len / STEP)), S = [];
      for (var i = 0; i <= ns; i++) { var s = l.len * i / ns, p = at(l, s).p, a = at(l, s - 1.5).p, b = at(l, s + 1.5).p, tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, c = cell(p), lev = c < 0 ? 0 : fl[c];
        var okW = lev > 0 && dRamp[c] >= WEB_RAMP && d1[c] >= 2.5 && !(lev === 1 && dRoad[c] < 1.5), okT = okW && dRamp[c] >= RAMP_CLEAR && d1[c] >= TRAY_OUT + TRAY_IN; if (okT) { if (held(c, lev)) st.trayHeld++; else { okT = false; st.trayFree++; } }
        S.push({ p: p, n: [-(b[1] - a[1]) / tl, (b[0] - a[0]) / tl], lev: lev, w: okW, t: okT }); ST.push([p[0], p[1], c]); }
      [[ln.a, 0, 1], [ln.b, ns, -1]].forEach(function (e) { var k = e[1], far = Math.max(0, Math.min(ns, k + e[2] * 3)); if (!S[k].t || !S[far].t || far === k) return; var dx = S[far].p[0] - S[k].p[0], dy = S[far].p[1] - S[k].p[1], dl = Math.hypot(dx, dy) || 1;
        (ARM.get(e[0]) || ARM.set(e[0], []).get(e[0])).push({ p: S[k].p, u: [dx / dl, dy / dl], lev: S[k].lev }); });
      function runs(key, fn) { var i0 = -1; for (var i = 0; i <= S.length; i++) { var ok = i < S.length && S[i][key] && (i0 < 0 || S[i].lev === S[i0].lev); if (ok && i0 < 0) i0 = i; if (!ok && i0 >= 0) { if ((i - 1 - i0) * l.len / ns >= TRAY_MIN) fn(i0, i - 1); i0 = S[i] && S[i][key] ? i : -1; } } }
      function pt(k, off, z) { return [S[k].p[0] + S[k].n[0] * off, S[k].p[1] + S[k].n[1] * off, z]; }
      runs('t', function (i0, i1) { var zb = LZ[S[i0].lev] - 1, z0 = zb - WEB_DEEP; st.webKm += (i1 - i0) * l.len / ns / 1000;
        for (var k = i0; k < i1; k++) { quad(web, pt(k, 0.2, z0), pt(k + 1, 0.2, z0), pt(k + 1, 0.2, zb), pt(k, 0.2, zb)); quad(web, pt(k, -0.2, z0), pt(k + 1, -0.2, z0), pt(k + 1, -0.2, zb), pt(k, -0.2, zb)); quad(web, pt(k, -0.2, z0), pt(k + 1, -0.2, z0), pt(k + 1, 0.2, z0), pt(k, 0.2, z0)); }
        [i0, i1].forEach(function (k) { quad(web, pt(k, -0.2, z0), pt(k, 0.2, z0), pt(k, 0.2, zb), pt(k, -0.2, zb)); }); });
      runs('t', function (i0, i1) { var zb = LZ[S[i0].lev] - 1; st.trayA += (i1 - i0) * l.len / ns * (TRAY_OUT - TRAY_GAP) * 2 * 4; (st.trayRuns = st.trayRuns || []).push({ len: +((i1 - i0) * l.len / ns).toFixed(1), at: S[(i0 + i1) >> 1].p.map(Math.round), lev: S[i0].lev, line: +l.len.toFixed(0) });
        for (var tier = 0; tier < 4; tier++) { var z = zb - 0.55 - 0.72 * tier; [1, -1].forEach(function (sd) { for (var k = i0; k < i1; k++) { quad(tray, pt(k, sd * TRAY_GAP, z), pt(k + 1, sd * TRAY_GAP, z), pt(k + 1, sd * TRAY_OUT, z), pt(k, sd * TRAY_OUT, z)); quad(tray, pt(k, sd * TRAY_OUT, z), pt(k + 1, sd * TRAY_OUT, z), pt(k + 1, sd * TRAY_OUT, z - 0.12), pt(k, sd * TRAY_OUT, z - 0.12)); } }); } }); });
    // where the trays of two arms meet at a node, the inner corner is rounded
    ARM.forEach(function (arms) { if (arms.length < 2) return; arms.sort(function (a, b) { return Math.atan2(a.u[1], a.u[0]) - Math.atan2(b.u[1], b.u[0]); });
      for (var i = 0; i < arms.length; i++) { var A = arms[i], B = arms[(i + 1) % arms.length]; if (A === B || A.lev !== B.lev || (arms.length === 2 && i === 1)) continue;
        var th = Math.atan2(A.u[0] * B.u[1] - A.u[1] * B.u[0], A.u[0] * B.u[0] + A.u[1] * B.u[1]); if (th < 0) th += 2 * Math.PI; if (th < 0.5 || th > 2.7) continue;
        var bx = A.u[0] + B.u[0], by = A.u[1] + B.u[1], bl = Math.hypot(bx, by) || 1, sn = Math.sin(th / 2), C = [A.p[0] + bx / bl * TRAY_OUT / sn, A.p[1] + by / bl * TRAY_OUT / sn], r = FILLET, tl = r / Math.tan(th / 2),
          O = [C[0] + bx / bl * r / sn, C[1] + by / bl * r / sn], T1 = [C[0] + A.u[0] * tl, C[1] + A.u[1] * tl], T2 = [C[0] + B.u[0] * tl, C[1] + B.u[1] * tl], a1 = Math.atan2(T1[1] - O[1], T1[0] - O[0]), a2 = Math.atan2(T2[1] - O[1], T2[0] - O[0]), da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        var poly = [C]; for (var k = 0; k <= 8; k++) poly.push([O[0] + r * Math.cos(a1 + da * k / 8), O[1] + r * Math.sin(a1 + da * k / 8)]);
        for (var tier = 0; tier < 4; tier++) { var z = LZ[A.lev] - 1 - 0.55 - 0.72 * tier; fan(tray, poly, z); for (k = 1; k < poly.length - 1; k++) quad(tray, [poly[k][0], poly[k][1], z], [poly[k + 1][0], poly[k + 1][1], z], [poly[k + 1][0], poly[k + 1][1], z - 0.12], [poly[k][0], poly[k][1], z - 0.12]); } } });
    // stations of the mid-lines in buckets: a strip ends square to its walkway, at the distance its mid-line is from the ramp
    var BK = 8, bkt = new Map(); ST.forEach(function (s, k) { var key = Math.floor(s[0] / BK) * 65536 + Math.floor(s[1] / BK); (bkt.get(key) || bkt.set(key, []).get(key)).push(k); });
    function nearST(x, y) { var bx = Math.floor(x / BK), by = Math.floor(y / BK), best = -1, bd = 100; for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { var a = bkt.get((bx + dx) * 65536 + by + dy); if (a) for (var k = 0; k < a.length; k++) { var s = ST[a[k]], d = (s[0] - x) * (s[0] - x) + (s[1] - y) * (s[1] - y); if (d < bd) { bd = d; best = a[k]; } } } return best; }

    for (L = 1; L <= 3; L++) { mask.fill(0); var any = false; for (i = 0; i < n; i++) if (flat[i] === L) { raster(mask, 9 * i, 1); any = true; } if (!any) continue;
      for (i = 0; i < N; i++) d[i] = mask[i] ? CAP : 0;
      var cnt = new Map(); for (i = 0; i < n; i++) if (flat[i] === L) for (k = 0; k < 3; k++) { e = ek(idx[3 * i + k], idx[3 * i + (k + 1) % 3]); cnt.set(e, (cnt.get(e) || 0) + 1); }
      cnt.forEach(function (c, e) { if (c !== 1 || ec.get(e) !== 1) return; var a = V[Math.floor(e / 4194304)], b = V[e % 4194304], ax = (a[0] - x0) / g, ay = (a[1] - y0) / g, bx = (b[0] - x0) / g, by = (b[1] - y0) / g, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, r = CAP / g;
        for (var y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by) + r)); y++) for (var x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx) + r)); x++) { var q = y * W + x; if (!mask[q]) continue; var t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / L2)), dd = Math.hypot(x + 0.5 - ax - t * dx, y + 0.5 - ay - t * dy) * g; if (dd < d[q]) d[q] = dd; } });
      var zt = LZ[L], zb = zt - 1, X = x0 + g / 2, Y = y0 + g / 2;
      var onL = new Uint8Array(V.length), rl = new Uint8Array(N); for (i = 0; i < n; i++) if (flat[i] === L) onL[idx[3 * i]] = onL[idx[3 * i + 1]] = onL[idx[3 * i + 2]] = 1;   // this level's own ramps: the sloping triangles that touch its plate (a ramp of another level passing over does not count)
      for (i = 0; i < n; i++) if (!flat[i] && (onL[idx[3 * i]] || onL[idx[3 * i + 1]] || onL[idx[3 * i + 2]])) raster(rl, 9 * i, 1);
      var dl = smooth(edt(rl, W, H, g), W, H, Math.max(1, Math.round(3 / g)));
      for (i = 0; i < N; i++) { if (!mask[i]) { f[i] = -1; continue; } var dr = dl[i]; if (dr < 14) { var k = nearST(x0 + (i % W + 0.5) * g, y0 + (Math.floor(i / W) + 0.5) * g); if (k >= 0 && ST[k][2] >= 0) dr = dl[ST[k][2]]; } f[i] = Math.min(d[i] - EDGE, EDGE + RING - d[i], dr - STRIP_RAMP); }   // the planting strip: set in from the deck's outline, so its lines run with the structure; it stops short of a ramp
      var core = new Uint8Array(N); for (i = 0; i < N; i++) core[i] = f[i] >= STRIP_MIN ? 1 : 0;                             // no slivers: a strip is kept only where it is at least 2 m wide, and it ends round
      var dc = edt(core, W, H, g); for (i = 0; i < N; i++) if (f[i] > -1) f[i] = Math.min(f[i], STRIP_MIN + g - dc[i]);
      st.stripA += CS._raise(out, f, W, H, X, Y, zt + 0.06, zt + 0.06, 'strip', null, g);
    }
  }

  function smooth(a, W, H, r) { var b = new Float32Array(a.length), x, y, k, s, c;                                             // a box mean, twice: takes the triangle teeth out of a distance field
    for (var pass = 0; pass < 2; pass++) { for (y = 0; y < H; y++) for (x = 0; x < W; x++) { s = 0; c = 0; for (k = Math.max(0, x - r); k <= Math.min(W - 1, x + r); k++) { s += a[y * W + k]; c++; } b[y * W + x] = s / c; }
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) { s = 0; c = 0; for (k = Math.max(0, y - r); k <= Math.min(H - 1, y + r); k++) { s += b[k * W + x]; c++; } a[y * W + x] = s / c; } } return a; }

  function build(SS, CS, snap, F, P, opt) { opt = opt || {}; var out = {}, st = {}, tr = trunk(snap); st.trunk = tr; st.trunkJoins = 0;
    if (tr.length) { var TL = tr.map(function (r) { return line(r.pts); });   // a street of the site that ends at the edge of its piece beside the trunk road runs on to the road's shoulder
      var own = (snap.roads || []).map(function (r) { var pts = (r.pts || []).slice(); if (pts.length < 2) return r; [0, 1].forEach(function (end) { var e = end ? pts[pts.length - 1] : pts[0]; for (var k = 0; k < tr.length; k++) { var nr = near(TL[k], e), hw = tr[k].width / 2; if (nr.d > hw + 18 || nr.d < hw + 1.5 || nr.s < 4 || nr.s > TL[k].len - 4) continue; var c = at(TL[k], nr.s).p, f = (hw + 1) / nr.d, q = [c[0] + (e[0] - c[0]) * f, c[1] + (e[1] - c[1]) * f]; if (end) pts.push(q); else pts.unshift(q); st.trunkJoins++; break; } }); return Object.assign({}, r, { pts: pts }); });
      snap = Object.assign({}, snap, { roads: own.concat(tr) }); st.footwayRuns = mouthRuns(snap); } structure(SS, CS, snap, F, P, opt, out, st); towers(SS, F, opt.tower, out, st); streets(snap, out, st);
    var layers = {}; for (var k in out) if (out[k] && out[k].length) layers[k] = out[k] instanceof Float32Array ? out[k] : new Float32Array(out[k]); return { layers: layers, stats: st }; }

  // (15 Dec 2026) the streets' line made a road's: the tensor field's streets are polylines (a point every 5 m) that turn at single points, up to 45°
  //   and more. A real street turns on a curve no tighter than its grade allows (ALIGN_R, from the minimum radii of low-speed urban streets: about
  //   20 / 25 / 30 mph for local / through / main). Each street is smoothed where it turns tighter than that, a little at a time, its ends and the
  //   points at its junctions fixed (a street that turns at a junction turns there), no point moved more than ALIGN_SHIFT (so a street keeps to
  //   its parcels; where that limit is reached the bend stays tighter than the radius, as a sharp bend in a real street does).
  function curv(a, b, c) { var ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ac = Math.hypot(c[0] - a[0], c[1] - a[1]); if (ab < 1e-6 || bc < 1e-6 || ac < 1e-6) return 0; var cr = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); return 2 * cr / (ab * bc * ac); }
  function alignRoads(snap, opt) { if (opt && opt.mode === 'arc') return arcAlign(snap, opt); if (opt && opt.mode === 'none') return snap;
    var bz = alignBezier(snap), tu = arcAlign(bz, { capAbs: ALIGN_TOUCH }); tu.roads = tu.roads.map(function (r, i) { var o = (snap.roads || [])[i]; return o && o.pts && r.pts ? Object.assign({}, r, { pts0: o.pts }) : r; }); tu.align = Object.assign({}, bz.align, { touch: tu.align }); return tu; }
  function arcAlign(snap, opt) { var J = (snap.junctions || []).map(function (j) { return [j.x, j.y]; }), ends = []; (snap.roads || []).forEach(function (r) { var P = r.pts || []; if (P.length > 1) ends.push(P[0], P[P.length - 1]); });
    var st = { mode: 'arc', roads: 0, moved: 0, maxShift: 0, tight0: 0, tight1: 0, capped: 0 };
    var roads = (snap.roads || []).map(function (r) { var P0 = r.pts || []; if (P0.length < 3) return r; var R = ALIGN_R[r.grade] || ALIGN_R.local, K = 1 / R, cap = opt && opt.capAbs ? opt.capAbs : ALIGN_SHIFT[r.grade] || ALIGN_SHIFT.local, n = P0.length;
      var fix = P0.map(function (p, i) { return i === 0 || i === n - 1 || J.some(function (j) { return Math.hypot(j[0] - p[0], j[1] - p[1]) < 3; }) || ends.some(function (e) { return e !== P0[0] && e !== P0[n - 1] && Math.hypot(e[0] - p[0], e[1] - p[1]) < 3; }); });
      var P = P0.map(function (p) { return [p[0], p[1]]; }), any = false;
      for (var i = 1; i + 1 < n; i++) if (!fix[i] && curv(P[i - 1], P[i], P[i + 1]) > K * 1.05) st.tight0++;
      for (var it = 0; it < 400; it++) { var hit = false; for (i = 1; i + 1 < n; i++) { if (fix[i]) continue; var k = curv(P[i - 1], P[i], P[i + 1]); if (k <= K) continue;
          var m = [(P[i - 1][0] + P[i + 1][0]) / 2, (P[i - 1][1] + P[i + 1][1]) / 2], q = [P[i][0] + (m[0] - P[i][0]) * 0.5, P[i][1] + (m[1] - P[i][1]) * 0.5], d = Math.hypot(q[0] - P0[i][0], q[1] - P0[i][1]);
          if (d > cap) { var f = cap / d; q = [P0[i][0] + (q[0] - P0[i][0]) * f, P0[i][1] + (q[1] - P0[i][1]) * f]; } if (Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) < 1e-4) continue; P[i] = q; hit = any = true; }
        if (!hit) break; }
      var t1 = 0, sh = 0; for (i = 1; i + 1 < n; i++) { if (!fix[i] && curv(P[i - 1], P[i], P[i + 1]) > K * 1.05) t1++; var dd = Math.hypot(P[i][0] - P0[i][0], P[i][1] - P0[i][1]); sh = Math.max(sh, dd); if (dd > cap - 0.01) st.capped++; }
      st.tight1 += t1; st.maxShift = Math.max(st.maxShift, sh); st.roads++; if (any) st.moved++;
      return Object.assign({}, r, { pts: P.map(function (p) { return [+p[0].toFixed(2), +p[1].toFixed(2)]; }), pts0: P0 }); });
    st.maxShift = +st.maxShift.toFixed(2); return Object.assign({}, snap, { roads: roads, align: st }); }
  // (15 Dec 2026, option 乙) the street as a chain of Bézier curves: each run between fixed points simplified to its straights and turns
  //   (Douglas-Peucker, BZ_EPS), every turn a cubic Bézier whose handles reach halfway along the straights either side (at most BZ_T by grade), so the
  //   curves meet tangent in the middle of each straight; a turn that would take the street more than BZ_SHIFT from its old line is drawn shorter.
  function dp(P, eps) { if (P.length < 3) return P.slice(); var keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; (function rec(a, b) { var bi = -1, bd = eps; for (var i = a + 1; i < b; i++) { var d = segD(P[i], P[a], P[b]); if (d > bd) { bd = d; bi = i; } } if (bi > 0) { keep[bi] = 1; rec(a, bi); rec(bi, b); } })(0, P.length - 1); return P.filter(function (p, i) { return keep[i]; }); }
  function segD(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)); return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]); }
  function polyD(p, P) { var d = Infinity; for (var i = 0; i + 1 < P.length; i++) d = Math.min(d, segD(p, P[i], P[i + 1])); return d; }
  function bez(P0, P1, P2, P3, t) { var u = 1 - t; return [u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1]]; }
  function bezRun(P0, g, st, jEnds) { var Q = dp(P0, BZ_EPS[g] || BZ_EPS.local);
    // (15 Dec 2026, option 乙) a short straight stub at a junction, then a sharp turn: the street joins the junction on its own way instead
    if (jEnds) { [0, 1].forEach(function (e) { if (!jEnds[e] || Q.length < 3) return; var a = e ? Q[Q.length - 1] : Q[0], b = e ? Q[Q.length - 2] : Q[1], c = e ? Q[Q.length - 3] : Q[2], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
      var th = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (lu * lv || 1)))) * 180 / Math.PI; if (lu < BZ_STUB && th > 20) { if (e) Q.splice(Q.length - 2, 1); else Q.splice(1, 1); st.stubs = (st.stubs || 0) + 1; } }); }
    var Tm = BZ_T[g] || BZ_T.local, cap = BZ_SHIFT[g] || BZ_SHIFT.local, m = Q.length; if (m < 3) return P0.slice();
    var L = []; for (var i = 0; i + 1 < m; i++) L.push(Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]));
    var C = []; for (i = 1; i + 1 < m; i++) { var u1 = [(Q[i][0] - Q[i - 1][0]) / L[i - 1], (Q[i][1] - Q[i - 1][1]) / L[i - 1]], u2 = [(Q[i + 1][0] - Q[i][0]) / L[i], (Q[i + 1][1] - Q[i][1]) / L[i]];
      var t1 = Math.min(Tm, (i === 1 ? 0.9 : 0.5) * L[i - 1]), t2 = Math.min(Tm, (i === m - 2 ? 0.9 : 0.5) * L[i]), seg = null;
      for (var k = 0; k < 12; k++) { var A = [Q[i][0] - u1[0] * t1, Q[i][1] - u1[1] * t1], B = [Q[i][0] + u2[0] * t2, Q[i][1] + u2[1] * t2], A1 = [A[0] + u1[0] * t1 * BZ_K, A[1] + u1[1] * t1 * BZ_K], B1 = [B[0] - u2[0] * t2 * BZ_K, B[1] - u2[1] * t2 * BZ_K], pts = [];
        for (var j = 0; j <= 16; j++) pts.push(bez(A, A1, B1, B, j / 16)); var dev = 0; for (j = 0; j < pts.length; j += 2) dev = Math.max(dev, polyD(pts[j], P0)); seg = pts; if (dev <= cap + (st.stubCap && (i === 1 || i === m - 2) ? st.stubCap : 0)) break; t1 *= 0.8; t2 *= 0.8; if (k === 11) st.capped++; }
      C.push(seg); }
    var out = [Q[0]]; C.forEach(function (seg) { seg.forEach(function (p) { out.push(p); }); }); out.push(Q[m - 1]);
    var R = [out[0]]; for (i = 1; i < out.length; i++) { var a = R[R.length - 1], b = out[i], dd = Math.hypot(b[0] - a[0], b[1] - a[1]); if (dd < 0.3) continue; var n = Math.ceil(dd / 4); for (k = 1; k <= n; k++) R.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    return R; }
  function alignBezier(snap) { var J = (snap.junctions || []).map(function (j) { return [j.x, j.y]; }), ends = []; (snap.roads || []).forEach(function (r) { var P = r.pts || []; if (P.length > 1) ends.push(P[0], P[P.length - 1]); });
    var st = { stubCap: BZ_STUB_SHIFT, mode: 'bezier', roads: 0, moved: 0, maxShift: 0, capped: 0, tight0: 0, tight1: 0 };
    var roads = (snap.roads || []).map(function (r) { var P0 = r.pts || []; if (P0.length < 3) return r; var n = P0.length, K = 1 / (ALIGN_R[r.grade] || ALIGN_R.local);
      var P = P0.filter(function (p, i) { if (i === 0 || i === n - 1) return true; var a = P0[i - 1], c = P0[i + 1], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]]; return u[0] * v[0] + u[1] * v[1] > -0.5 * Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]); });   // spikes out
      var fixI = []; P.forEach(function (p, i) { if (i === 0 || i === P.length - 1 || J.some(function (j) { return Math.hypot(j[0] - p[0], j[1] - p[1]) < 3; }) || ends.some(function (e) { return e !== P0[0] && e !== P0[n - 1] && Math.hypot(e[0] - p[0], e[1] - p[1]) < 3; })) fixI.push(i); });
      var out = []; for (var f = 0; f + 1 < fixI.length; f++) { var run = P.slice(fixI[f], fixI[f + 1] + 1), jE = [fixI[f] !== 0 || J.some(function (j) { return Math.hypot(j[0] - P[0][0], j[1] - P[0][1]) < 3; }), fixI[f + 1] !== P.length - 1 || J.some(function (j) { return Math.hypot(j[0] - P[P.length - 1][0], j[1] - P[P.length - 1][1]) < 3; })], sm = run.length > 2 ? bezRun(run, r.grade, st, jE) : run; if (out.length) sm = sm.slice(1); out = out.concat(sm); }
      for (var i = 1; i + 1 < n; i++) if (curv(P0[i - 1], P0[i], P0[i + 1]) > K * 1.05) st.tight0++;
      for (i = 1; i + 1 < out.length; i++) { var o3 = [out[Math.max(0, i - 1)], out[i], out[Math.min(out.length - 1, i + 1)]]; if (curv(o3[0], o3[1], o3[2]) > K * 1.05) st.tight1++; var dv = polyD(out[i], P0); st.maxShift = Math.max(st.maxShift, dv); }
      st.roads++; st.moved++; return Object.assign({}, r, { pts: out.map(function (p) { return [+p[0].toFixed(2), +p[1].toFixed(2)]; }), pts0: P0 }); });
    st.maxShift = +st.maxShift.toFixed(2); return Object.assign({}, snap, { roads: roads, align: st }); }
  var API = { build: build, trunk: trunk, alignRoads: alignRoads, cutTrunk: cutTrunk, decodeTower: decodeTower, RULES: { floor: FLOOR, plateIn: PLATE_IN, bow: BOW, edge: EDGE, ring: RING, trayIn: TRAY_IN, rampClear: RAMP_CLEAR, stripRamp: STRIP_RAMP, stripMin: STRIP_MIN, parapet: PARAPET, rampOpen: RAMP_OPEN, landBack: LAND_BACK, landReach: LAND_REACH, landLen: LAND_LEN, zebraGap: ZEBRA_GAP, zebraGroup: ZEBRA_GROUP, zebraLen: ZEBRA_LEN, zebraSeek: ZEBRA_SEEK, zebraNear: ZEBRA_NEAR, cornerR: CORNER_R, cornerDeg: CORNER_DEG, mouthR: MOUTH_R, alignR: ALIGN_R, trFw: TR_FW, trMed: TR_MED, trStrip: TR_STRIP, trVerge: TR_VERGE, trLaneMin: TR_LANE_MIN, trLamp: TR_LAMP, trPole: TR_POLE, trArm: TR_ARM, trBarrier: TR_BARRIER }, _hull: hull, _inset: inset, _straight: straight, _overlap: overlap, _area: area };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CSSite = API;
})(typeof self !== 'undefined' ? self : this);
