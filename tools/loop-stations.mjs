// The 17 stations of the loop, taken from Loop City step 1 (incubator/loop-city-mould-growth/index.html, the
// station list of its map: id, kind by the first letter, E/N in British National Grid metres) into a file of a few
// KB that Cluster Studio reads (12 Dec 2026): the page itself is 1.7 MB. Run it again when the stations change;
// incubator/cluster-studio/cluster.test.mjs fails until the two agree.
//   node tools/loop-stations.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
export function stationsOf(html) {
  const seen = new Map(), re = /"id":"([PAS]\d+)","t":"([PAS])"[^}]*?"E":(-?[\d.]+),"N":(-?[\d.]+)/g;
  for (let m; (m = re.exec(html));) if (!seen.has(m[1])) seen.set(m[1], { id: m[1], kind: { P: 'primary', A: 'airport', S: 'secondary' }[m[2]], E: Math.round(+m[3] * 10) / 10, N: Math.round(+m[4] * 10) / 10 });
  const order = s => 'PAS'.indexOf(s.id[0]) * 100 + +s.id.slice(1);
  return [...seen.values()].sort((a, b) => order(a) - order(b));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const st = stationsOf(readFileSync(ROOT + 'incubator/loop-city-mould-growth/index.html', 'utf8'));
  const out = { format: 'cluster-studio/loop-stations@1', from: 'incubator/loop-city-mould-growth/index.html (its map stations), by tools/loop-stations.mjs',
    crs: 'EPSG:27700', stations: st };
  writeFileSync(ROOT + 'incubator/cluster-studio/assets/loop-stations.json', JSON.stringify(out, null, 1) + '\n');
  console.log(st.length, 'stations');
}
