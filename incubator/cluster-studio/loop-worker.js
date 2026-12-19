/* Cluster Studio · the loop view's worker (12 Dec 2026). One site at a time, off the page's thread: Structure Studio's own
   engine grows the structure, Cluster Studio's engine cuts the parcels and sets the uses and the parks, as the zoning page
   does with its defaults (the trunk road's pull on auto, the shares of the site's station unless the loop view was given
   others). What goes back is a summary and one dot a parcel, not the model: the view only draws plans. */
importScripts('../structure-studio/engine/structure.js', 'engine/cluster.js?v=43', 'engine/site.js?v=12', 'engine/build.js?v=15');
self.onmessage = function (e) {
  var d = e.data, t0 = Date.now();
  try {
    var snap = self.CSSite.cutTrunk(d.snap), SS = self.SS, CS = self.CS, CSSite = self.CSSite, P = Object.assign({}, d.P0, snap.structureParams || {}, d.extra || {});
    var F = SS.buildStructure(SS.prepareSite(snap), P, new Set()); snap = CSSite.alignRoads(snap); var B = CS.base(snap, F);   // (15 Dec 2026) the streets' line made a road's, as on the zoning page B.trunkRuns = CSSite.trunk(snap);
    var place = CS.loopPlace(snap, d.stations, B.landA), Zin = { share: place.share || CS.DEFAULTS.zone.share, station: place.at };
    var ta = CS.trunkAuto(B, Zin); if (ta) Zin.trunk = ta.trunk;
    var Z = CS.zone(B, Zin), K = CS.parks(B, Z), U = B.parcels, area = { farm: 0, agripark: 0, public: 0, housing: 0, commercial: 0, office: 0 }, USE = ['farm', 'agripark', 'public', 'housing', 'commercial', 'office'];
    var dots = [], o = snap.origin || [0, 0], err = 0;
    U.forEach(function (u, k) { area[K.z[k]] += u.a; dots.push([Math.round(o[0] + u.x), Math.round(o[1] + u.y), Math.round(u.a), USE.indexOf(K.z[k])]); });
    ['housing', 'public', 'office', 'commercial'].forEach(function (u) { err = Math.max(err, Math.abs(K.shares[u] - Z.target[u])); });
    // (18 Dec 2026) steps 3 to 5 too, as the zoning page does them with its defaults: the masses, the buildings drawn (a coarser grid: only their floors are
    //   wanted), the accounts. The planted trays and the planting towers' floors come with the site's model, which is not made here: they are left out
    var M = self.CS.massing(B, K), BU = self.CSBuild.build(CS, B, K, M, { cell: 2, every: 2, land: true }), A = CS.account(B, K, M, undefined, BU.stats.gfa, { glassA: BU.stats.land.glassA, glassLand: BU.stats.land.glassLand, forms: BU.stats.forms }), T = A.total;
    var people = { residents: T.residents, jobs: T.jobs, gfa: T.gfa, housing: T.housing, office: T.office, commercial: T.commercial, park: K.shares.area.public, food: T.food.t, fed: T.food.fed, reach: T.reach ? T.reach.share : null, close: M.anneal ? M.anneal.after.close : null };
    self.postMessage({ id: d.id, ok: true, engine: CS.VERSION, ms: Date.now() - t0, place: place, landA: B.landA, siteA: B.siteA, parcels: U.length, centres: Z.cent.length, towers: B.towers.length,
      target: Z.target, tol: CS.tolOf(B), err: err, used: Z.used, biggest: K.park.biggest, area: area, unmet: K.park.unmet, strays: K.park.strays, parks: K.park.n, trunk: Z.trunk, dots: dots, people: people });
  } catch (x) { self.postMessage({ id: d.id, ok: false, error: String((x && x.message) || x) }); }
};
