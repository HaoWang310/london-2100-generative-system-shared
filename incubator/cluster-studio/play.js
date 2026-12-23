/* Cluster Studio · the steps played one after another (23 Dec 2026)
 *
 * Every step is shown as it happens, not as a change of slide: a front of light goes over what the step makes, and what it has passed is the step's own
 * result. Nothing is computed again and nothing of the model is changed: the page's own meshes are drawn, and only their materials are told how much of
 * them to show. At the end of each step everything is as the page draws that step, so the film stops on the page's own picture.
 *
 *   CSPlay.STEPS                 the six steps: seconds, name, the words said while each runs
 *   CSPlay.look(step, u, name, S) how the mesh called name is drawn u seconds into a step (null: as the page has it)
 *   CSPlay.path(step, u)         where the camera is between the whole site (0) and the two close views (1, 2)
 *   CSPlay.mount(env)            the buttons, the bar and the player, on the page's own objects
 *
 * look and path are plain functions of time (play.test.mjs checks them).
 */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.CSPlay = m; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const END = 1e9, MAXP = 24, STREETS = { footway: 1, asphalt: 1, verge: 1 };
  const LIME = '#C6FF00', WHITE = '#FFFFFF', CYAN = '#5FF2FF', BARE = '#173822';
  const STEPS = [
    { d: 8, colour: '#FFFFFF', zh: '场地', en: 'Site', say: [[0, '道路从种植塔往外铺开', 'The streets spread from the planting towers'], [2.4, '三层步道跟着铺，越高的越晚', 'The three walkway levels follow, the higher the later'], [5.2, '种植塔从地面长起来', 'The planting towers rise from the ground']] },
    { d: 9, colour: '#FF6A00', zh: '功能分区', en: 'Uses', say: [[0, '先看吸引点能影响多远', 'First, how far the attractors reach'], [1.2, '聚落中心依次落下', 'The settlement centres land one by one'], [2.9, '从中心向外取地：公园先定，再是住宅、商业、办公', 'Land is taken outward from the centres: parks first, then housing, commerce, offices'], [7, '没有取走的是农田', 'What is left is farmland']] },
    { d: 6, colour: '#C6FF00', zh: '城市公园', en: 'Parks', say: [[0, '第 1 步定好的公园先亮起', 'The parks set in step 1 light up'], [1.6, '沿农田一块块开放，把公园连起来', 'Farmland is opened parcel by parcel to join them'], [3.8, '检查：每户 {reach} m 内有没有公园', 'The check: a park within {reach} m of every home']] },
    { d: 10, colour: '#5FF2FF', zh: '建筑体量', en: 'Masses', say: [[0, '光柱先标出每栋楼多高', 'Lines of light mark how high each building goes'], [2.4, '一层一层往上长，颜色是功能', 'Floor by floor, the colour is the use'], [7, '农田和公园跟着立起来', 'The farmland and the parks take their form']] },
    { d: 5, colour: '#FFFFFF', zh: '廊桥与结构', en: 'Bridges', say: [[0, '廊桥从一座塔伸到另一座塔', 'Each bridge reaches from one tower to the other'], [2.4, '步道和台地把建筑接到结构上', 'Walks and terraces join the buildings to the structure']] },
    { d: 6, colour: '#FF2D95', zh: '组团核算', en: 'Clusters', say: [[0, '回到整个场地', 'Back to the whole site'], [1, '组团一个一个亮，数字跟着加', 'Cluster by cluster, the numbers add up'], [4.8, '全部组团', 'All the clusters']] }
  ];
  const TOTAL = STEPS.reduce((a, s) => a + s.d, 0);
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, E = (u, a, b) => { const t = clamp((u - a) / (b - a)); return t * t * (3 - 2 * t); }, Q = (u, a, b) => clamp((u - a) / (b - a));
  const OPEN = u => E(u, 1.5, 5.2);   // step 2: the farmland opened; each parcel stays bright for a while after it
  const scale = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  // ---- how a mesh is drawn, u seconds into a step ------------------------------------------------------------------
  // key of a point = a × distance to the nearest of pts + b × height + c × the mesh's own number (aK); what has key ≤ t is there, the last w of it glows
  // keep: what is not there yet is drawn in the colour `before` (else it is not drawn); x: 0 all in `before`, 1 its own colour; dim: how bright
  const T = (full, k) => k >= 1 ? END : full * k;
  const ROAD = /^(asphalt|trunkVerge|marking|median|pole|signal|sigRed|sigAmber|sigGreen)$/, TOWER = /^(shell|plate|link|plateGreen)$/, DECK = /^(deck|column|parapet|landing|web|strip|tray)/;
  const LAND = /^(ridge|glasshouse|fieldStep|parkLake|parkPath|tree)/, BRIDGE = /^bridge/, WALK = /^(walk|terrace)/, BUILT = /^(office|housing|commercial)(Slab|Glass|Roof)$/;
  function look(step, u, name, S) {
    const d = STEPS[step].d, low = v => 1 - (1 - v) * E(u, 0, 0.7) * (1 - E(u, d - 0.8, d)), g = /^([ZKC])g_(court_)?(\w+)$/.exec(name), use = g ? g[3] : '', road = ROAD.test(name) || !!STREETS[use];
    if (name === 'ground') return step === 0 ? { dim: E(u, 0, 0.9) } : null;
    if (name === 'water') return step === 0 ? { dim: E(u, 0, 0.9) } : { dim: low(0.6) };
    if (step === 0) {
      if (road) return { a: 1, pts: 'tower', t: T(S.R + 60, E(u, 0.4, 3.8)), w: 45, glow: CYAN };
      if (g) return { dim: E(u, 0, 0.9) };
      if (DECK.test(name)) return { a: 1, b: 14, pts: 'tower', t: T(S.R + 320, E(u, 2.2, 6)), w: 45, glow: WHITE };
      if (TOWER.test(name)) return { b: 1, t: T(S.towerH + 1, E(u, 5, 7.6)), w: 5, glow: LIME };
      return null;
    }
    if (road || TOWER.test(name)) return { dim: low(step === 4 ? 0.4 : 0.5) };
    if (DECK.test(name) && !/^deckFill/.test(name)) return { dim: low(step === 4 ? 0.4 : 0.5) };
    if (step === 1) {
      if (name === 'markAttr') return { c: 1, t: T(S.attr, Q(u, 0.1, 1.3)), w: 0 };
      if (name === 'markCent') return { c: 1, t: T(S.cent, Q(u, 1.2, 2.8)), w: 0 };
      const w = { public: [2.9, 4.9], housing: [3.7, 6], commercial: [4.5, 6.5], office: [5.1, 7], farm: [7, 8.3], agripark: [7, 8.3] }[use];
      if (w) return { a: 1, pts: 'cent', t: T(S.RC + 80, E(u, w[0], w[1])), w: 24, glow: WHITE, keep: 1, before: BARE };
      return null;
    }
    if (step === 2) {
      if (/^mark/.test(name)) return { dim: low(0.25) };
      if (use === 'public') return { a: 1, pts: 'cent', keep: 1, before: S.ground.public, t: T(S.RC + 80, E(u, 0.2, 1.8)), w: 70, glow: '#F0FFD0' };
      if (use === 'agripark') return { c: 1, keep: 1, before: scale(S.ground.farm, low(0.3)), t: T(1.7, OPEN(u)), w: 0.6, glow: LIME };
      if (use === 'housing') return { c: 1, keep: 1, before: scale(S.ground.housing, low(0.3)), t: u >= d - 0.8 ? END : S.reach * E(u, 3.8, 5.1), w: 40, glow: '#FFE7C2' };
      return g ? { dim: low(0.3) } : null;
    }
    if (step === 3) {
      if (g) return { keep: 1, before: S.ground[use] || BARE, x: E(u, 0, 1.2) };
      const b = BUILT.exec(name);
      if (b) { const w = { office: [2.2, 6.8, '#9FF3FF'], housing: [2.8, 6.9, '#FFE0A8'], commercial: [3.6, 6.4, '#FFB0D8'] }[b[1]]; return { b: 1, a: 0.04, pts: 'cent', t: T(S.high[b[1]] + S.RC * 0.04 + 2, Q(u, w[0], w[1])), w: 3, glow: w[2] }; }
      if (/^deckFill/.test(name)) return { a: 1, pts: 'cent', t: T(S.RC + 200, E(u, 1, 2.6)), w: 20, glow: WHITE };
      if (LAND.test(name)) return { a: 1, pts: 'cent', t: T(S.RC + 200, E(u, 7, 8.9)), w: 26, glow: '#D8FF7A' };
      return null;
    }
    if (step === 4) {
      if (BRIDGE.test(name)) return { c: 1, t: T(1.03, Q(u, 0.5, 3.1)), w: 0.03, glow: WHITE };
      if (WALK.test(name)) return { a: 1, pts: 'cent', t: T(S.RC + 200, E(u, 2.4, 4.2)), w: 22, glow: WHITE };
      return { dim: low(BUILT.test(name) ? 0.55 : 0.4) };
    }
    const c = /^Ag_c(\d+)/.exec(name);
    if (c) { const a = clusterAt(+c[1], S.cent); return { a: 1, pts: 'c' + c[1], keep: 1, before: scale(BARE, 0.5), t: T(S.own[+c[1]] || S.RC + 200, E(u, a, a + 1.1)), w: 30, glow: WHITE }; }
    const b = BUILT.exec(name);
    if (b && b[2] === 'Glass') return { keep: 1, before: S.glass[b[1]], x: E(u, 0, 1), dim: low(0.7) };
    return { dim: low(0.7) };
  }
  const clusterAt = (i, n) => 0.9 + i * 3 / Math.max(1, n);   // when cluster i of n lights in step 5
  // the camera: how far it is from the whole site to the close view of step 3 (p3) and of step 4 (p4), and how far it has turned
  function path(step, u) { if (step < 3) return { p3: 0, p4: 0, turn: 0 };
    if (step === 3) return { p3: E(u, 0.2, 2.2), p4: E(u, 8.2, 10), turn: 0.7 * E(u, 0.6, 10) };
    if (step === 4) return { p3: 1, p4: 1, turn: 0.7 + 0.3 * E(u, 0, 5) };
    const k = 1 - E(u, 0, 1.9); return { p3: k, p4: 1, turn: k }; }
  const sayAt = (step, u) => { let s = STEPS[step].say[0]; for (const q of STEPS[step].say) if (u >= q[0]) s = q; return s; };

  // ---- the page -------------------------------------------------------------------------------------------------------
  // env: the page's own objects, read when they are needed (index.html, "the steps played")
  function mount(env) {
    const THREE = env.THREE, L = env.L, $ = id => document.getElementById(id), P = { on: false, paused: false, wait: false, step: 0, u: 0, speed: 1, each: false, only: false, free: false, last: 0, from: null, since: 0 };
    let S = null, POST = null, RIPPLE = [], raf = 0, back = 0;
    try { P.each = localStorage.getItem('clusterStudio.playEach') === '1'; } catch (e) { }
    const still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

    // the buttons: Play over the steps, one in each step's card, the bar and the words over the model
    const row = document.createElement('div'); row.className = 'pl-row'; row.innerHTML = '<button type="button" class="cs-btn" id="playBtn"></button><button type="button" class="pl-each" id="playEach" role="switch"><i></i><span></span></button>'; $('csHead').after(row);
    document.querySelectorAll('.cs-step').forEach(s => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-one'; b.dataset.play = s.dataset.step; s.querySelector('.cs-note').after(b); });
    const cap = document.createElement('div'); cap.id = 'plCap'; cap.hidden = true; cap.innerHTML = '<b></b><div><strong></strong><p></p><dl></dl></div>'; document.body.appendChild(cap);
    const bar = document.createElement('div'); bar.id = 'plBar'; bar.hidden = true; bar.innerHTML = '<button type="button" data-a="go"></button><div class="pl-seg">' + STEPS.map((s, i) => `<button type="button" data-seg="${i}" style="flex:${s.d}"><i><u style="background:${s.colour}"></u></i></button>`).join('') + '</div><button type="button" data-a="speed"></button><button type="button" data-a="now"></button><button type="button" data-a="full"></button><button type="button" data-a="close">✕</button>'; document.body.appendChild(bar);
    const btn = a => bar.querySelector(`[data-a="${a}"]`);

    // ---- what the playback needs to know of the model: found once a play, from the page's own results
    function gather() { const B = env.B, Z = env.Z, K = env.K, M = env.M, A = env.A, ox = env.CX, oy = env.CY, near = pts => (x, y) => { let d = 1e9; for (const q of pts) d = Math.min(d, Math.hypot(x - q[0], y - q[1])); return d; };
      const cent = Z.cent.map(c => [c.p[0] - ox, c.p[1] - oy]), tower = B.towers.length ? B.towers.map(t => [t[0] - ox, t[1] - oy]) : cent, far = (pts, list) => { const n = near(pts); return list.reduce((a, u) => Math.max(a, n(u.x - ox, u.y - oy)), 0); };
      const top = k => { const m = env.MESH[k]; if (!m) return 0; m.geometry.computeBoundingBox(); return m.geometry.boundingBox.max.z; }, own = A.clusters.map((c, i) => 200 + far([[c.p[0] - ox, c.p[1] - oy]], B.parcels.filter((u, k) => K.own[k] === i)));
      const pts = { tower, cent }; A.clusters.forEach((c, i) => { pts['c' + i] = [[c.p[0] - ox, c.p[1] - oy]]; });
      const W = B.W * B.G / 2, H = B.H * B.G / 2, nt = near(tower), corner = Math.max(nt(-W, -H), nt(W, -H), nt(-W, H), nt(W, H));
      S = { R: Math.min(corner, far(tower, B.parcels) + 260), RC: far(cent, B.parcels), towerH: Math.max(top('shell'), top('plate'), top('plateGreen')), high: { office: top('officeRoof'), housing: top('housingRoof'), commercial: top('commercialRoof') }, attr: Z.attractors.length, cent: cent.length, own, pts, ground: env.GROUND, glass: env.COL, reach: env.reach, near };
      S.sum = { work: K.z.filter(z => z === 'agripark').length };
      // the two close views: the settlement with the most building round it, and the one with the most bridges
      const best = f => { let b = cent[0] || [0, 0], v = -1; for (const c of cent) { const q = f(c); if (q > v) { v = q; b = c; } } return b; }, within = (list, c, r, xy, w) => list.reduce((a, t) => { const p = xy(t); return a + (Math.hypot(p[0] - ox - c[0], p[1] - oy - c[1]) < r ? w(t) : 0); }, 0), xy = t => [t.x, t.y], mid = b => [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2];
      const uses = c => ['office', 'housing', 'shops'].filter(k => within(M[k], c, 300, xy, () => 1) > 1).length;
      S.f3 = best(c => (within(M.office, c, 300, xy, t => t.h) + within(M.housing, c, 300, xy, t => t.h) + within(M.shops, c, 300, xy, () => 60)) * uses(c)); S.f4 = M.bridges.length ? best(c => within(M.bridges, c, 260, mid, b => b.use === 'office' ? 2 : 1))  : S.f3;
      const inward = f => { const l = Math.hypot(f[0], f[1]) || 1, k = Math.min(90, l * 0.2) / l; return [f[0] * (1 - k), f[1] * (1 - k)]; }; S.f4 = inward(S.f4); }   // a little toward the middle of the site: a settlement at its edge has nothing behind it
    // a number for each triangle of a mesh (aK), for what does not simply spread from a point
    function number(name, f) { const m = env.MESH[name]; if (!m || m.geometry.attributes.aK) return; const p = m.geometry.attributes.position.array, n = p.length / 3, a = new Float32Array(n), each = f.vertex;
      for (let i = 0; i < n; i += 3) { if (each) for (let j = 0; j < 3; j++) a[i + j] = each(p[3 * (i + j)], p[3 * (i + j) + 1], p[3 * (i + j) + 2]); else { const v = f((p[3 * i] + p[3 * i + 3] + p[3 * i + 6]) / 3, (p[3 * i + 1] + p[3 * i + 4] + p[3 * i + 7]) / 3); a[i] = a[i + 1] = a[i + 2] = v; } }
      m.geometry.setAttribute('aK', new THREE.BufferAttribute(a, 1)); }
    function numbers() { const B = env.B, Z = env.Z, K = env.K, M = env.M, ox = env.CX, oy = env.CY, nearest = pts => (x, y) => { let d = 1e9, k = 0; for (let i = 0; i < pts.length; i++) { const q = Math.hypot(x - pts[i][0], y - pts[i][1]); if (q < d) { d = q; k = i; } } return k; };
      const parcel = (x, y) => { const c = Math.floor((x + ox - B.ox) / B.G), r = Math.floor((y + oy - B.oy) / B.G), k = c >= 0 && r >= 0 && c < B.W && r < B.H ? B.label[r * B.W + c] : -1; return k >= 0 && k < B.parcels.length ? k : at(x, y); }, at = nearest(B.parcels.map(u => [u.x - ox, u.y - oy]));
      const rank = (list, size) => { const o = list.map((c, i) => i).sort((a, b) => size(list[b]) - size(list[a])), r = []; o.forEach((i, k) => { r[i] = k + 0.5; }); return r; };
      { const n = nearest(Z.attractors.map(a => [a.x - ox, a.y - oy])), r = rank(Z.attractors, a => (a.kind === 'main' ? 1e6 : 0) + (a.reach || 0));   /* the dashes of a wide reach may lie nearer another attractor: taken by the ring they are on */
        number('markAttr', (x, y) => { let b = -1, e = 6; Z.attractors.forEach((a, i) => { const q = Math.hypot(x - a.x + ox, y - a.y + oy), v = Math.min(Math.abs(q - (a.reach || 200) + 3.5), q < 44 ? 0 : 99); if (v < e) { e = v; b = i; } }); return r[b < 0 ? n(x, y) : b]; }); }
      S.centRank = rank(Z.cent, c => c.city); { const n = nearest(S.pts.cent); number('markCent', (x, y) => S.centRank[n(x, y)]); }
      // step 2: the farmland opened, in the order it joins on from the parks; the homes, by how far their nearest park is (the engine's own measure: parcel centre to parcel centre)
      const parks = B.parcels.filter((u, k) => K.z[k] === 'public'), open = B.parcels.map((u, k) => k).filter(k => K.z[k] === 'agripark'), left = new Set(open), order = [], dist = (a, b) => Math.hypot(B.parcels[a].x - B.parcels[b].x, B.parcels[a].y - B.parcels[b].y), pd = u => parks.reduce((d, q) => Math.min(d, Math.hypot(u.x - q.x, u.y - q.y)), 1e9);
      while (left.size) { let k = [...left].reduce((a, b) => pd(B.parcels[a]) <= pd(B.parcels[b]) ? a : b); for (;;) { left.delete(k); order.push(k); const nx = [...left].filter(j => dist(k, j) < 260).sort((a, b) => dist(k, a) - dist(k, b))[0]; if (nx === undefined) break; k = nx; } }
      const rk = {}; order.forEach((k, i) => { rk[k] = (i + 0.5) / order.length; }); number('Kg_agripark', (x, y) => { const k = parcel(x, y); return rk[k] === undefined ? rk[open.reduce((a, b) => Math.hypot(B.parcels[a].x - ox - x, B.parcels[a].y - oy - y) < Math.hypot(B.parcels[b].x - ox - x, B.parcels[b].y - oy - y) ? a : b, open[0])] : rk[k]; });
      const hd = B.parcels.map(pd); number('Kg_housing', (x, y) => hd[parcel(x, y)]);
      // step 4: each bridge from one end to the other, the nearest to a centre first
      const nc = S.near(S.pts.cent), br = M.bridges.map(b => ({ a: [b.a[0] - ox, b.a[1] - oy], b: [b.b[0] - ox, b.b[1] - oy], z: b.z })).sort((p, q) => nc(p.a[0], p.a[1]) - nc(q.a[0], q.a[1])), n = Math.max(1, br.length);
      const along = (x, y, z) => { let e = 1e9, v = 0; for (let i = 0; i < br.length; i++) { const q = br[i], dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], l = dx * dx + dy * dy || 1, s = clamp(((x - q.a[0]) * dx + (y - q.a[1]) * dy) / l), k = Math.hypot(x - q.a[0] - s * dx, y - q.a[1] - s * dy) + Math.abs(z - q.z) * 0.6; if (k < e) { e = k; v = i / n * 0.75 + s * 0.25; } } return v; };
      if (br.length) for (const k in env.MESH) if (BRIDGE.test(k)) number(k, { vertex: along }); }

    // ---- the materials: the page's own, with the front of light written into them while a play is on (and taken out after it)
    const HEADV = 'attribute float aK;\nvarying vec3 plP;\nvarying float plK;\n', HEADF = `uniform float uA,uB,uC,uT,uW,uKeep,uX,uDim;uniform int uN;uniform vec2 uPts[${MAXP}];uniform vec3 uBefore,uGlow;varying vec3 plP;varying float plK;float plQ;\n`;
    const patch = function (sh) { Object.assign(sh.uniforms, this.userData.pl); sh.vertexShader = HEADV + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nplP = position; plK = aK;');
      sh.fragmentShader = HEADF + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nplQ = uB * plP.z + uC * plK; if (uA > 0.0) { float m = 1e9; for (int i = 0; i < ${MAXP}; i++) { if (i >= uN) break; m = min(m, distance(plP.xy, uPts[i])); } plQ += uA * m; }\nif (uKeep > 0.5) { diffuseColor.rgb = mix(uBefore, diffuseColor.rgb, plQ > uT ? 0.0 : uX); } else if (plQ > uT) discard;`)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb *= uDim; if (uW > 0.0 && plQ <= uT) { float g = clamp(1.0 - (uT - plQ) / uW, 0.0, 1.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, uGlow, g); gl_FragColor.a = max(gl_FragColor.a, g); }'); };
    const fresh = () => ({ uA: { value: 0 }, uB: { value: 0 }, uC: { value: 0 }, uT: { value: END }, uW: { value: 0 }, uKeep: { value: 0 }, uX: { value: 1 }, uDim: { value: 1 }, uN: { value: 0 }, uPts: { value: Array.from({ length: MAXP }, () => new THREE.Vector2()) }, uBefore: { value: new THREE.Color(0) }, uGlow: { value: new THREE.Color(1, 1, 1) } });
    function dress() { for (const k in env.MESH) { const m = env.MESH[k].material; if (m.userData.pl) continue; m.userData.pl = fresh(); m.onBeforeCompile = patch; m.needsUpdate = true; } }
    function undress() { for (const k in env.MESH) { const m = env.MESH[k].material; if (!m.userData.pl) continue; delete m.userData.pl; delete m.onBeforeCompile; m.needsUpdate = true; } }
    function put(name, s) { const q = env.MESH[name].material.userData.pl; if (!q) return; s = s || {}; const t = s.t === undefined ? END : s.t; q.uA.value = t >= END ? 0 : s.a || 0; q.uB.value = s.b || 0; q.uC.value = s.c || 0; q.uT.value = t; q.uW.value = t >= END ? 0 : s.w || 0; q.uKeep.value = s.keep ? 1 : 0; q.uX.value = s.x === undefined ? 1 : s.x; q.uDim.value = s.dim === undefined ? 1 : s.dim;
      if (s.before) q.uBefore.value.set(s.before); if (s.glow) q.uGlow.value.set(s.glow); if (q.uA.value && q.uPts.key !== s.pts) { const l = S.pts[s.pts] || []; q.uPts.key = s.pts; q.uN.value = Math.min(MAXP, l.length); l.slice(0, MAXP).forEach((p, i) => q.uPts.value[i].set(p[0], p[1])); } }

    // step 3's lines of light and step 1's rings: the only things drawn that are not the page's
    function extras() { const M = env.M, ox = env.CX, oy = env.CY, pos = [], col = [], c = new THREE.Color(), box = (x, y, h, r, hex) => { c.set(hex); const q = [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; pos.push(a[0], a[1], 0, b[0], b[1], 0, b[0], b[1], h, a[0], a[1], 0, b[0], b[1], h, a[0], a[1], h); for (let j = 0; j < 6; j++) col.push(c.r, c.g, c.b); } };
      for (const [k, u] of [['office', 'office'], ['housing', 'housing'], ['shops', 'commercial']]) for (const t of M[k]) box(t.x - ox, t.y - oy, t.h, 1.6, env.COL[u]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); POST = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false })); POST.visible = false; POST.frustumCulled = false; env.scene.add(POST);
      RIPPLE = S.pts.cent.map((p, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(p[0], p[1], 20); m.visible = false; m.userData.rank = S.centRank[i]; env.scene.add(m); return m; }); }
    function clearExtras() { for (const m of [POST, ...RIPPLE]) if (m) { env.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } POST = null; RIPPLE = []; }

    // ---- the camera
    const pose = () => ({ t: env.cam.t.clone(), az: env.cam.az, el: env.cam.el, zoom: env.cam.zoom });
    const between = (a, b, k) => ({ t: a.t.clone().lerp(b.t, k), az: a.az + (b.az - a.az) * k, el: a.el + (b.el - a.el) * k, zoom: Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * k) });
    const set = p => { env.cam.t.copy(p.t); env.cam.az = p.az; env.cam.el = p.el; env.cam.zoom = p.zoom; };
    const home = () => { const w = env.wide(); return { t: new THREE.Vector3(w.x, w.y, 0), az: env.HOME.az, el: env.HOME.el, zoom: w.zoom }; };
    function look3(f, r) { const h = home(); return { t: new THREE.Vector3(f[0], f[1], 20), az: h.az, el: 34 * Math.PI / 180, zoom: Math.max(h.zoom * 1.4, env.cam.span / r * (h.zoom < 1 ? Math.max(0.62, h.zoom) : 1)) }; }
    function shoot() { if (P.free || still) return; const q = path(P.step, P.u), h = home(); let p = between(between(h, look3(S.f3, 520), q.p3), look3(S.f4, 460), q.p4 * q.p3); if (q.p3 > 0 && P.step === 5) p = between(h, look3(S.f4, 460), q.p3); p.az += 0.3 * q.turn;
      if (P.from && P.since < 1.4) p = between(P.from, p, E(P.since, 0, 1.4)); set(p); }

    // ---- one moment of the play
    const count = (v, k) => v * k, N = (v, d) => env.fmt(v, d);
    function readouts(step, u) { const B = env.B, Z = env.Z, K = env.K, M = env.M.stats, A = env.A, st = env.SITE.stats, pc = v => N(v * 100, 1) + '%';
      if (step === 0) return [[L('地块', 'Parcels'), N(count(B.parcels.length, E(u, 0.4, 3.8)))], [L('步道', 'Walkways'), N(count((st.deck || {}).lenKm || 0, E(u, 2.2, 6)), 1) + ' km'], [L('种植塔', 'Towers'), N(B.towers.length * (u >= 5.2 ? 1 : 0))]];
      if (step === 1) { const s = Z.shares, w = { public: [2.9, 4.9], housing: [3.7, 6], commercial: [4.5, 6.5], office: [5.1, 7] }; return [[L('中心', 'Centres'), N(Math.round(Z.cent.length * Q(u, 1.2, 2.8)))]].concat([['public', '公园', 'Parks'], ['housing', '住宅', 'Housing'], ['commercial', '商业', 'Commerce'], ['office', '办公', 'Office']].map(k => [L(k[1], k[2]), pc(s[k[0]] * E(u, w[k[0]][0], w[k[0]][1]))])); }
      if (step === 2) return [[L('连接', 'Links'), N(Math.round(K.park.links * clamp(1.7 * OPEN(u))))], [L('开放的农田', 'Farmland opened'), N(Math.round(S.sum.work * clamp(1.7 * OPEN(u)))) + L(' 块', '')], [L(`${S.reach} m 内有公园的住宅`, `Homes with a park in ${S.reach} m`), u < 3.8 ? '–' : pc((1 - K.park.unmet.parks) * E(u, 3.8, 5.1))]];
      if (step === 3) return [[L('办公', 'Office'), N(count(M.office, Q(u, 0.8, 2.4)))], [L('住宅', 'Housing'), N(count(M.housing, Q(u, 0.8, 2.4)))], [L('商业', 'Commerce'), N(count(M.shops || M.commercial, Q(u, 0.8, 2.4)))], [L('最高', 'Highest'), N(count(Math.max(M.hOffice || 0, M.hHousing || 0), Q(u, 2.2, 6.8))) + ' m']];
      if (step === 4) return [[L('廊桥', 'Bridges'), N(Math.round((M.bridgeOffice + M.bridgeHousing) * Q(u, 0.5, 3.1)))], [L('最长', 'Longest'), N(M.bridgeLongest || 0) + ' m'], [L('接到结构', 'Joined to the structure'), N(Math.round((M.walkLinks || 0) * E(u, 2.4, 4.2)))]];
      const n = A.clusters.length, T0 = A.total, all = u >= 5, sum = k => all ? T0[k] : A.clusters.reduce((a, c, i) => a + c[k] * E(u, clusterAt(i, n), clusterAt(i, n) + 1.1), 0);
      return [[L('居民', 'Residents'), N(sum('residents'))], [L('岗位', 'Jobs'), N(sum('jobs'))], [L('粮食（全部）', 'Food (all)'), u < 4.2 ? '–' : N(T0.food.t * E(u, 4.2, 5)) + L(' 吨/年', ' t a year')]]; }   // the food is counted for the whole site only
    function draw() { const step = P.step, u = P.u; for (const k in env.MESH) if (env.MESH[k].visible) put(k, look(step, u, k, S));
      if (POST) { POST.visible = step === 3 && u > 0.5 && u < 7.4; if (POST.visible) { const k = E(u, 0.6, 2.4); POST.scale.z = Math.max(0.001, k); POST.material.opacity = 0.9 * (1 - E(u, 5.8, 7.4)); } }
      for (const m of RIPPLE) { const a = 1.2 + 1.6 * m.userData.rank / RIPPLE.length, k = Q(u, a, a + 1.3); m.visible = step === 1 && k > 0 && k < 1; if (m.visible) { const r = 20 + 150 * (1 - Math.pow(1 - k, 2)); m.scale.set(r, r, 1); m.material.opacity = 1 - k; } }
      if (step === 5) document.querySelectorAll('#cl5 button').forEach(b => { b.style.opacity = E(u, clusterAt(+b.dataset.c, S.cent), clusterAt(+b.dataset.c, S.cent) + 0.4); });
      shoot(); words(); env.paint(); }
    let said = '';
    function words() { const d = STEPS[P.step], s = sayAt(P.step, P.u), r = readouts(P.step, Math.min(P.u, d.d)), t = [P.step, L(d.zh, d.en), L(s[1], s[2]).replace('{reach}', S.reach), r.map(q => q.join('|')).join('/')].join('\n');
      if (t !== said) { said = t; cap.querySelector('b').textContent = '0' + P.step; cap.querySelector('strong').textContent = L(d.zh, d.en); cap.querySelector('p').textContent = L(s[1], s[2]).replace('{reach}', S.reach); cap.querySelector('dl').innerHTML = r.map(q => `<div><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join(''); }
      bar.querySelectorAll('.pl-seg u').forEach((e, i) => { e.style.width = (i < P.step ? (P.only ? 0 : 100) : i > P.step ? 0 : 100 * clamp(P.u / d.d)) + '%'; }); }
    function labels() { const go = btn('go'), run = P.on && !P.paused && !P.wait; go.textContent = run ? '❚❚' : P.wait ? L('下一步 ▶', 'Next ▶') : '▶'; go.classList.toggle('wide', P.wait); go.setAttribute('aria-label', run ? L('暂停', 'Pause') : L('继续', 'Go on')); btn('speed').textContent = P.speed + '×'; btn('speed').setAttribute('aria-label', L('速度', 'Speed')); btn('now').textContent = L('立即完成', 'Finish now'); btn('now').disabled = P.wait; btn('full').textContent = L('全屏', 'Full screen'); btn('close').setAttribute('aria-label', L('退出演示', 'Close'));
      bar.querySelectorAll('[data-seg]').forEach((b, i) => b.setAttribute('aria-label', L(`第 ${i} 步 ${STEPS[i].zh}`, `Step ${i} ${STEPS[i].en}`))); $('playBtn').textContent = P.on ? L('■ 停止演示', '■ Stop') : L('▶ 逐步生成', '▶ Play the steps');
      const e = $('playEach'); e.setAttribute('aria-checked', P.each); e.classList.toggle('on', P.each); e.lastChild.textContent = L('每步停一下', 'Stop after each step'); document.querySelectorAll('.pl-one').forEach(b => { b.textContent = L('▶ 播放这一步', '▶ Play this step'); }); }

    // ---- playing
    function goto(n, u) { P.step = n; P.u = u || 0; P.wait = false; if (env.STEP !== n) env.setStep(n); dress(); const s = document.querySelector(`.cs-step[data-step="${n}"]`), box = $('steps'); if (s && box.contains(s)) box.scrollTop = s.offsetTop - box.offsetTop - 6; labels(); }
    function start(n, only) { if (!env.ready()) return; cancelAnimationFrame(back); if (P.on) stop(true); env.flat(); P.on = true; P.only = !!only; P.paused = P.wait = false; P.free = false; P.home = pose(); P.from = pose(); P.since = 0; document.documentElement.classList.add('cs-play');
      if (narrow()) full(true, true); env.prepare(); gather(); numbers(); dress(); extras(); said = ''; cap.hidden = bar.hidden = false; goto(n, 0); draw(); env.compile(); P.last = performance.now(); raf = requestAnimationFrame(tick); }
    function tick(now) { if (!P.on) return; raf = requestAnimationFrame(tick); const dt = Math.min(0.1, Math.max(0, (now - P.last) / 1000)) * P.speed; P.last = now; if (P.paused || P.wait) return; advance(dt); }
    function advance(dt) { P.u += dt; P.since += dt; if (P.u >= STEPS[P.step].d) { const end = P.only || P.step === 5; if (end) { P.u = STEPS[P.step].d; draw(); return stop(); } if (P.each) { P.u = STEPS[P.step].d; draw(); P.wait = true; labels(); return; } goto(P.step + 1, P.u - STEPS[P.step].d); } draw(); }
    // quiet: something else is about to change the page (a slider, another step): no camera move after it
    function stop(quiet) { if (!P.on) return; P.on = false; cancelAnimationFrame(raf); full(false); clearExtras(); undress(); document.querySelectorAll('#cl5 button').forEach(b => { b.style.opacity = ''; }); cap.hidden = bar.hidden = true; document.documentElement.classList.remove('cs-play'); labels(); env.after(); env.paint();
      if (quiet || P.free || still) return; const a = pose(), b = home(), t0 = performance.now(); if (Math.abs(a.zoom - b.zoom) < 0.01 && Math.abs(a.az - b.az) < 0.01 && a.t.distanceTo(b.t) < 1) { set(b); return; }   // a step played by itself: back to the whole site
      (function ease() { const k = E((performance.now() - t0) / 1000, 0, 1.2); set(between(a, b, k)); env.paint(); if (k < 1 && !P.on) back = requestAnimationFrame(ease); })(); }
    // between the two panels there is no room for the model on an upright tablet: they step aside while it plays
    const narrow = () => { const h = document.documentElement; return !h.classList.contains('l2phone') && innerWidth - $('panel').offsetWidth - $('display').offsetWidth < 420; };
    function full(on, quiet) { const h = document.documentElement; if (on === h.classList.contains('cs-show')) return; h.classList.toggle('cs-show', on); try { if (quiet) { env.paint(); return; } if (on && h.requestFullscreen) h.requestFullscreen().catch(() => { }); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => { }); } catch (e) { } env.paint(); }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.documentElement.classList.contains('cs-show')) { document.documentElement.classList.remove('cs-show'); env.paint(); } });
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !P.on) return; if (b.dataset.seg) { P.only = false; P.from = pose(); P.since = 0; P.paused = false; goto(+b.dataset.seg, 0); draw(); return; }
      switch (b.dataset.a) { case 'go': if (P.wait) goto(P.step + 1, 0); else P.paused = !P.paused; break; case 'speed': P.speed = { 1: 1.5, 1.5: 2, 2: 0.5, 0.5: 1 }[P.speed]; break; case 'full': full(!document.documentElement.classList.contains('cs-show')); break; case 'close': stop(); return;
        case 'now': P.since = 9; P.u = STEPS[P.step].d; draw(); if (P.only || P.step === 5) { stop(); return; } P.wait = true; P.paused = false; } labels(); });   // Finish now: this step's own result, and there it waits (as Structure Studio does)
    $('playBtn').addEventListener('click', () => P.on ? stop() : start(0)); $('playEach').addEventListener('click', () => { P.each = !P.each; try { localStorage.setItem('clusterStudio.playEach', P.each ? '1' : '0'); } catch (e) { } labels(); });
    $('steps').addEventListener('click', e => { const b = e.target.closest('.pl-one'); if (b) start(+b.dataset.play, true); });
    for (const t of ['pointerdown', 'wheel']) env.canvas.addEventListener(t, () => { P.free = true; cancelAnimationFrame(back); }, { passive: true });   // a hand on the model: the view is theirs until the next play
    labels();
    return { start, stop, labels: () => { labels(); if (P.on) { said = ''; words(); } }, ready: on => { $('playBtn').disabled = !on; document.querySelectorAll('.pl-one').forEach(b => { b.disabled = !on; }); }, get on() { return P.on; },
      at: (n, u) => { cancelAnimationFrame(raf); P.since = 9; if (P.step !== n) goto(n, u); P.u = u; draw(); } };   // at: one moment, for a film or a check
  }
  return { STEPS, TOTAL, END, look, path, sayAt, clusterAt, mount };
});
