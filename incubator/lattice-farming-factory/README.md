# Lattice Farming Factory · 格构农场工厂

The next step after Structure Studio and Cluster Studio: **what happens inside the raised structure**. The decks become farm floors behind glass, the roof becomes a public high line, and three hubs carry farming towers on a shared base.

结构工作室和组团工作室之后的一步：**架空结构里面发生什么**。平台成为玻璃后的农场层，屋顶成为公共高线公园，三个枢纽在同一个塔基上托起种植塔。

Open it from the catalogue, or run a local server in the repository root and open `incubator/lattice-farming-factory/`. A double-click on `index.html` works too. Best on a computer with a graphics card; Chrome or Edge.

从目录打开，或在仓库根目录启动本地服务器后打开 `incubator/lattice-farming-factory/`；直接双击 `index.html` 也可以。建议用带显卡的电脑，Chrome 或 Edge。

---

## 1. What you see · 看到什么

**The introduction (about 55 seconds, drawn live by the model itself, no film file).** Eight steps: the site → three decks and their ramps → the levels pulled apart → rows that follow the edges → ways through → closed behind glass → the high line → three hubs, nine towers. `Skip` or Esc closes it; `▶ Play the introduction` in the right panel plays it again. Off with `#nointro`, `?embed=1`, or the system's "reduce motion".

**开场（约 55 秒，由模型实时绘制，不是视频文件）。** 八步：场地 → 三层平台与坡道 → 把各层拉开 → 沿边缘排布的种植行 → 动线 → 装上玻璃 → 高线公园 → 三个枢纽九座塔。`Skip` 或 Esc 跳过；右侧面板的 `▶ Play the introduction` 可重播。`#nointro`、`?embed=1` 或系统"减少动态效果"时不播放。

**Then the app.** Dark by default; `Light` and `Clay` are at the top of the right panel.

| Do this · 操作 | You get · 得到 |
|---|---|
| `Jump to` (right) · 右侧跳转 | 32 kinds of place: hubs, section, base floor by floor, towers, every kind of junction, the high line, walks · 32 种位置 |
| Double-click a part, a base or a tower · 双击 | Go into it. Esc steps back · 进入，Esc 返回 |
| `Floors` · 楼层 | Basement, ground, floor 1, floor 2, roof · 地下、地面、一层、二层、屋顶 |
| Click anything · 单击 | A card says what it is and how big · 说明卡片 |
| Double-click a rack · 双击种植架 | The rack on its own, in full detail · 单独查看 |
| Left panel · 左侧面板 | Change what grows where; the racks change at once · 调整作物比例 |
| Left-drag, right-drag, wheel, Q / E | Turn, move, zoom, turn 45° · 旋转、平移、缩放、转 45° |

---

## 2. How it is put together · 怎么生成的

All heights are the structure's own: decks at +7.2, +14.4 and +21.6 m, 6.2 m clear below each.

1. **Structure.** Decks, ramps, parapets and funnel columns come from Structure Studio's rules for this site (2.4 × 1.8 km). They are not redrawn. *结构来自结构工作室的规则，没有重画。*
2. **Parts.** The net is cut into 61 junctions (plates over 30 m wide and 2,000 m²) and 326 corridor pieces. *切成 61 个节点和 326 段走廊。*
3. **Rows.** Everything inside is an offset of the deck edge: covered walk 2 m, glass, aisle 1.2 m, then rows 2.4 m and aisles 1.2 m, and a central walk of 3 m. Rows within 8 m of the glass get daylight; behind them a light-tight wall and dark racks. *一切都是平台边缘的偏移线；离玻璃 8 米内用日光，更深处是暗架。*
4. **Junctions.** Rows bend into rings round one core. On the ground an enclosed room holds fish, insects and mushrooms, with a 4 m walk round it and one filtered shaft to the roof. *节点里种植行绕着核心筒成环，地面层有封闭房间。*
5. **What grows.** The crops share each space in proportion to what residents need, and only where the crop research allows: daylight or dark, deck load, height. *作物按居民需求的比例分配，并符合光照、荷载和高度条件。*
6. **Facade.** A band at the sill (0.9 m) and at the head (0.7 m), slim glass between, doors where a walk arrives. *上下实带、细框玻璃、步道到达处开门。*
7. **High line.** Promenade, meadow beds, lawns, orchards and a cycle lane on the roof decks. *散步道、草甸、草坪、果园和自行车道。*
8. **Hubs.** In three junctions the farm floors run on into a retail base: food hub at −9 m, open ground, market hall at +7.2, farm floor at +14.4, high line over it, and three towers of farming floors and homes (240, 199 and 166 m). *三个枢纽：地下食品中心、开放地面、市集大厅、农场层、高线公园，以及三座塔。*

**Columns, for you to check · 请核对的柱子.** The structure's columns came down in the middle of many walks. In this app 69 columns at corridor forks stand inside closed round rooms, 46 more slide to the nearest place clear of walks, roads and water (60 m at most), and 61 had no such place: 27 merge into the nearest junction's core and 34 into the closed round room at the nearest fork. The app's own check went from 239 pieces of walk crossing a column to 7; those we looked at are loose ends 2 to 4 m long on floor 2. Where a column merged, the next support can be up to 155 m away; the usual spacing before was about 55 m. Structure Studio's own model is not changed. If a span is too long, tell us which one: `LF.LAY.cols26.columns` lists every move.

*结构的许多柱子正好落在步道中间。本应用中：69 根在走廊分叉处立在封闭的圆形房间里；46 根移到最近的、避开步道、道路和水面的位置（最多 60 m）；61 根没有合适位置：27 根并入最近节点的核心筒，34 根并入最近分叉处的封闭圆形房间。自检中，穿过柱子的步道段从 239 段降到 7 段；我们看过的几处是二层 2–4 m 长的断头小段。并入之处，到下一个支撑最远 155 m，原来的柱距一般约 55 m。结构工作室的模型没有改动。如果哪一跨太大，请告诉我们；`LF.LAY.cols26.columns` 列出每一次移动。*

Sizes in this folder are design assumptions unless they come from the structure. *除结构本身的尺寸外，其余为设计假设。*

---

## 3. Files · 文件

| File · 文件 | What · 内容 |
|---|---|
| `index.html` | Page, styles, title card, and the loader that fetches the files below · 页面、样式、开场标题和加载器 |
| `app/app_view.js` | The whole app: scene, layout drawing, hubs, introduction, panels · 整个应用 |
| `app/iso_view.js`, `app/families.js` | A rack opened on its own, and the parts racks are made from · 单个种植架视图及其构件 |
| `app/plants.js` | Low-poly plants, trees and people, built from rules · 按规则生成的低面植物、树和人 |
| `app/three.min.js` | three.js r160 |
| `data/lattice.js` | The structure's mesh, the ground, the parts · 结构网格、地面、分段 |
| `data/farm-layout.js` | Rows, floors, walls, walks, cores, high line, moved columns · 农场布局 |
| `data/hubs.js` | The farm floors, walks and high line round the three hubs; the food hub · 三个枢纽 |
| `data/towers.js`, `data/towers-near.js` | Towers and base: a light version, and the full one fetched after the introduction · 塔与塔基：轻量版和完整版 |
| `data/modules.js` | Crop and system data behind the mix · 作物与系统数据 |
| `fonts/` | DM Sans |

Nothing here reads or changes another app, and no other app reads this folder. No network calls except its own files. Your browser keeps your settings (`lf-v26-look`, `lf-v26-mix`, `lf-v26-look_views` in localStorage).

本文件夹不读取也不修改其他应用，除自身文件外没有网络请求；设置只保存在浏览器的 localStorage。

---

## 4. For Claude · 给 Claude

Read this section before changing anything. If it disagrees with the code, trust the code and say so.

- **It is one closure.** `app/app_view.js` unpacks the data (`inflate`: base64 + deflate), builds the scene once, then rebuilds only the part that changed. Units are metres, z up, the site is 0 to 2400 by 0 to 1800.
- **Start here**, in this order: `LOOK` (the switches), `STATE` (where you are), `buildLayout()` (everything inside the structure), `hubMats()` and `buildHubs()` (towers and base), `STOPS` and `goStop()` (the jump list), `TUR` (the introduction).
- **Every drawn piece knows what it is.** `rec(key, info, fn)` collects triangles by colour and remembers which row, wall or walk each belongs to; a click looks that up.
- **Floors** are 0, 7.2, 14.4 m (`FLZ`), roof 21.6 m. Cutting is done with clipping planes (`setClip()`), not by rebuilding.
- **A hub's outline** is a table of 240 radii. Inside it the shader leaves the old lattice out (`HUBM`, `PLUG`), so the base and the lattice never overlap.
- **The introduction rebuilds nothing.** It sets a few numbers each frame: `tZ` (how far each level is lifted), `tVis` (how much of each level shows), `tRv` per material (how much is still hidden). At 0 the picture is exactly the app's own. To change the steps, edit `T_`, `CAP` and `steps(t)`; the camera keys are in `prepare()`.
- **From the console**, `LF` has what you need: `LF.goStop(4)`, `LF.goInto(id)`, `LF.setFloor('F1')`, `LF.look({ mode: 'light' })`, `LF.V` (camera) with `LF.placeCam()`, `LF.LAY` (layout data and its checks).
- **The data files are results.** They were worked out in Python from the structure's mesh (offsets and unions with shapely); those scripts are not in this folder. To change a row or a walk for good, ask for a new export and don't edit the packed data by hand.
- **Please keep:** towers and base exactly as modelled; no column in a walk; rows never outside the deck edge.

给 Claude：整个应用是一个闭包；先读 `LOOK`、`STATE`、`buildLayout()`、`buildHubs()`、`STOPS`、`TUR`。单位为米，z 向上。`data/` 里的是计算结果，请不要手改打包数据。塔和塔基保持原样；步道上不放柱子；种植行不越出平台边缘。

---

## 5. Known limits · 已知的限制

- **One site.** The layout is worked out for this site only; it does not yet take a site from Structure Studio or Cluster Studio. *目前只有这一片场地，还不能读入其他场地。*
- **The food hub has no drawn lifts, cores or vehicle ramp yet.** *地下食品中心还没有画电梯、核心筒和车行坡道。*
- **In places the glass stands in front of crops that grow in the dark**, and 12 small roof pieces cannot be reached on foot. *部分玻璃后面是暗处作物；12 小块屋顶步行不可达。*
- **The interface is in English**; the introduction follows the catalogue's language. *界面为英文；开场跟随目录语言。*
- **On a phone it opens, plays the introduction and jumps between places**, but the crop panel is left out and there is no pinch zoom. *手机上可以打开、播放开场并跳转，但没有作物面板，也不能双指缩放。*
- **Checked** on 24 December 2026 in Chrome on Windows with a graphics card, from a local server: the introduction in real time (60 frames a second), Skip, Enter, Esc and replay, all 32 jumps, the three looks, Chinese, `?embed=1`, pixel ratios 1 and 1.5, and a phone-sized window. **Not checked**: Edge, Safari, Firefox, a real phone, or a computer without a graphics card. *已检查：Windows 上带显卡的 Chrome，本地服务器：开场实时播放（60 帧/秒）、跳过、进入、Esc、重播、全部 32 个跳转、三种外观、中文、`?embed=1`、像素比 1 和 1.5、手机大小的窗口。未检查：Edge、Safari、Firefox、真实手机、没有独立显卡的电脑。*

See `SOURCE.md` for where each part comes from. 来源见 `SOURCE.md`。
