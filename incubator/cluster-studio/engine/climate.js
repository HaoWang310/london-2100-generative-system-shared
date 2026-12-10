/* Cluster Studio · sun and wind on the ground (10 Dec 2026)

   A reading of the plan, not a rule of it: nothing here changes a use, a park or a building. Tried as a weight in the zoning,
   sun and wind moved the result by a point or two and pulled the uses off what they keep near; the shadows come from the
   buildings themselves, the walkways and the planting towers, which the zoning does not place. So the plan is drawn first
   and then read.

   Sun    21 March (the equinox, the day the daylight guidance for open spaces is tested on), 06:30 to 17:30 solar time in
          half-hour steps, the sun above 6 degrees, at the site's latitude. A cell of the ground is lit at a step if nothing
          between it and the sun is taller than the ray. What counts as tall: the walkway structure (its top level, as a
          solid, so its shadow is overstated: it is three thin decks), the planting towers, and the office, housing and
          commerce buildings. The test: a space is well sunlit if half of it gets two hours or more on that day.
   Wind   one direction, the prevailing south-west. A cell is sheltered behind an obstacle for ten times the obstacle's
          height downwind, falling off with distance; 1 is open to the wind, 0 is right behind something. A rule of thumb for
          shelter, not a simulation of the flow: it knows nothing of funnelling, corners or downdraughts.

   The grid is the parcels' grid taken every C cells (C x 2 m).                                                              */
(function (root) {
  'use strict';
  var DECK_H = 16.4, SHOP_H = 14, SHELTER = 10, DAY = { from: 6.5, to: 17.5, step: 0.5, minAlt: 6 };

  function latOf(B, origin) { if (!origin || !(origin[1] > 0)) return 51.5; var N = origin[1] + B.oy + B.H * B.G / 2; return 49 + (N + 100000) / 111200; }   // the snapshot's origin is in British National Grid: northing to latitude, near enough (within 0.1 degree over England) for the sun's height. No origin: London's

  function heights(B, F, K, M, C) { var W = B.W, H = B.H, cw = Math.ceil(W / C), ch = Math.ceil(H / C), cg = B.G * C, h = new Float32Array(cw * ch), i, j;
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) { var k = j * W + i, c = ((j / C) | 0) * cw + ((i / C) | 0); if (B.deck[k] && h[c] < DECK_H) h[c] = DECK_H; if (K && B.label[k] >= 0 && K.z[B.label[k]] === 'commercial' && (!M || !M.court || M.court.indexOf(B.label[k]) < 0) && h[c] < SHOP_H) h[c] = SHOP_H; }
    function disc(x, y, r, hh) { var ci = (x - B.ox) / cg, cj = (y - B.oy) / cg, rr = Math.max(0.7, r / cg); for (var b = Math.floor(cj - rr); b <= cj + rr; b++) for (var a = Math.floor(ci - rr); a <= ci + rr; a++) if (a >= 0 && b >= 0 && a < cw && b < ch && (a + 0.5 - ci) * (a + 0.5 - ci) + (b + 0.5 - cj) * (b + 0.5 - cj) <= rr * rr && h[b * cw + a] < hh) h[b * cw + a] = hh; }
    ((F && F.towers) || []).forEach(function (t) { disc(t[0], t[1], t[2] || 24, t[3] || 170); });
    if (M) { (M.office || []).forEach(function (t) { disc(t.x, t.y, t.r, t.h); }); (M.housing || []).forEach(function (t) { disc(t.x, t.y, Math.sqrt(t.ra * t.rb), t.h); }); }
    return { h: h, cw: cw, ch: ch, cg: cg, C: C }; }

  function sun(Hg, lat, decl) { var h = Hg.h, cw = Hg.cw, ch = Hg.ch, cg = Hg.cg, out = new Float32Array(cw * ch), hmax = 0, pot = 0, q, L = lat * Math.PI / 180; for (q = 0; q < h.length; q++) if (h[q] > hmax) hmax = h[q];
    for (var t = DAY.from; t <= DAY.to + 1e-6; t += DAY.step) { var ha = (t - 12) * 15 * Math.PI / 180, alt = Math.asin(Math.sin(L) * Math.sin(decl) + Math.cos(L) * Math.cos(decl) * Math.cos(ha)); if (alt < DAY.minAlt * Math.PI / 180) continue; pot += DAY.step;
      var az = Math.atan2(-Math.sin(ha) * Math.cos(decl), Math.cos(L) * Math.sin(decl) - Math.sin(L) * Math.cos(decl) * Math.cos(ha)), dx = Math.sin(az), dy = Math.cos(az), ta = Math.tan(alt), S = Math.min(Math.ceil(900 / cg), Math.ceil(hmax / ta / cg));   // toward the sun: east is +x, north is +y
      for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) { var lit = 1; for (var s = 1; s <= S; s++) { var x = Math.round(i + dx * s), y = Math.round(j + dy * s); if (x < 0 || y < 0 || x >= cw || y >= ch) break; if (h[y * cw + x] > s * cg * ta + 1) { lit = 0; break; } } if (lit) out[j * cw + i] += DAY.step; } }
    return { hrs: out, pot: pot }; }

  function wind(Hg, bearing) { var h = Hg.h, cw = Hg.cw, ch = Hg.ch, cg = Hg.cg, a = bearing * Math.PI / 180, ux = Math.sin(a), uy = Math.cos(a), out = new Float32Array(cw * ch), S = Math.ceil(450 / cg);   // the bearing the wind comes from; each cell looks upwind
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) { var sh = 0; for (var s = 1; s <= S; s++) { var x = Math.round(i + ux * s), y = Math.round(j + uy * s); if (x < 0 || y < 0 || x >= cw || y >= ch) break; var hh = h[y * cw + x]; if (hh > 0) { var v = 1 - s * cg / (SHELTER * hh); if (v > sh) sh = v; } } out[j * cw + i] = 1 - sh; }
    return out; }

  // the whole reading: R.hrs (hours of sun, 21 March), R.pot (the most there can be), R.wind (0 sheltered .. 1 open), on the coarse grid
  function run(B, F, K, M, opt) { opt = opt || {}; var Hg = heights(B, F, K, M, opt.C || 3), lat = opt.lat || latOf(B, opt.origin), s = sun(Hg, lat, 0);
    return { cw: Hg.cw, ch: Hg.ch, C: Hg.C, cg: Hg.cg, h: Hg.h, hrs: s.hrs, pot: s.pot, wind: wind(Hg, opt.bearing == null ? 225 : opt.bearing), lat: lat, bearing: opt.bearing == null ? 225 : opt.bearing }; }

  // by use: the share of its ground with two hours of sun, its mean hours and its mean exposure to the wind; and the parcels of park and of housing that fail the test
  function score(B, z, R) { var n = B.parcels.length, C = R.C, cw = R.cw, tot = new Float64Array(n), ok = new Float64Array(n), hs = new Float64Array(n), ws = new Float64Array(n), i, j;
    for (j = 0; j < B.H; j += C) for (i = 0; i < B.W; i += C) { var l = B.label[j * B.W + i]; if (l < 0) continue; var c = ((j / C) | 0) * cw + ((i / C) | 0); tot[l]++; hs[l] += R.hrs[c]; ws[l] += R.wind[c]; if (R.hrs[c] >= 2) ok[l]++; }
    var by = {}, fail = { public: [0, 0], housing: [0, 0] }, list = [];
    for (var k = 0; k < n; k++) { if (!tot[k]) continue; var u = z[k] === 'agripark' ? 'farm' : z[k], o = by[u] || (by[u] = { n: 0, cells: 0, ok: 0, hrs: 0, wind: 0 }); o.n++; o.cells += tot[k]; o.ok += ok[k]; o.hrs += hs[k]; o.wind += ws[k];
      if (fail[u]) { fail[u][1]++; if (ok[k] < 0.5 * tot[k]) { fail[u][0]++; list.push(k); } } }
    for (var u2 in by) { var b = by[u2]; b.sun2h = b.ok / b.cells; b.hours = b.hrs / b.cells; b.exposure = b.wind / b.cells; }
    return { by: by, fail: fail, failing: list, pot: R.pot }; }

  // a picture of one reading, RGBA, the north row first; only the parcels are painted, so the streets and the water show through
  var RAMP = { sun: [[0, 18, 18, 22], [0.19, 70, 36, 12], [0.5, 255, 106, 0], [1, 255, 236, 200]], wind: [[0, 14, 20, 26], [0.5, 0, 110, 150], [1, 120, 230, 255]] };
  function paint(B, R, kind) { var cw = R.cw, ch = R.ch, C = R.C, px = new Uint8ClampedArray(cw * ch * 4), st = RAMP[kind], f = kind === 'sun' ? R.hrs : R.wind, sc = kind === 'sun' ? R.pot : 1;
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) { var gi = Math.min(B.W - 1, i * C), gj = Math.min(B.H - 1, j * C), o = ((ch - 1 - j) * cw + i) * 4; if (B.label[gj * B.W + gi] < 0) continue;
      var v = Math.max(0, Math.min(1, f[j * cw + i] / sc)), a = 0; while (a < st.length - 2 && v > st[a + 1][0]) a++; var t = (v - st[a][0]) / (st[a + 1][0] - st[a][0]);
      px[o] = st[a][1] + (st[a + 1][1] - st[a][1]) * t; px[o + 1] = st[a][2] + (st[a + 1][2] - st[a][2]) * t; px[o + 2] = st[a][3] + (st[a + 1][3] - st[a][3]) * t; px[o + 3] = 255; }
    return { w: cw, h: ch, data: px }; }

  var api = { run: run, score: score, paint: paint, heights: heights, sun: sun, wind: wind, latOf: latOf, RAMP: RAMP, DAY: DAY, DECK_H: DECK_H, SHELTER: SHELTER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; root.CSClimate = api;
})(typeof self !== 'undefined' ? self : this);
