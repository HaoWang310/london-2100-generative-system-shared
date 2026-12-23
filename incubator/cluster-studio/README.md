# 组团工作室 · Cluster Studio

结构工作室之后的一步：步道网围出的「室」里放什么。五步：功能分区 → 城市公园 → 建筑体量 → 廊桥与结构 → 组团核算。
规则全文见 [docs/RULES.md](docs/RULES.md)。

The step after Structure Studio: what goes into the cells its walkways enclose. Five steps: uses → parks → masses →
bridges and the structure → clusters. The rules are in [docs/RULES.md](docs/RULES.md).

## 文件

| 文件 | 内容 |
|---|---|
| `index.html` | 界面：左边流程（0 场地 + 五步），右边显示（视图、图例开关、导出）。three.js r128 画体量。 |
| `engine/cluster.js` | 引擎。无依赖，浏览器和 Node 都能跑。一张 2 m 网格上的掩膜、距离场和等高线。 |
| `engine/site.js` | 第 0 步的细节：用结构工作室的引擎建三层步道和种植塔，再加塔的楼板、步道里的种植工厂和道路细节。 |
| `site.test.mjs` | 第 0 步的规则检查。 |
| `engine/build.js` | 第 3、4 步的建筑形体：按规划体量给出的位置、高度和廊桥，逐层生成白色楼板和功能色玻璃。 |
| `engine/climate.js` | 日照和风的读图（3 月 21 日的日照小时数，西南风下的迎风程度）。只读分区和体量的结果，不改它们。 |
| `build.test.mjs` | 建筑形体的规则检查。 |
| `cluster.test.mjs` | 内置场地上的规则检查，以及页面从结构工作室读了什么。 |
| `play.js` | 逐步演示（2026-12-23）：「▶ 逐步生成」把六步连着播一遍（约 44 秒），「▶ 播放这一步」只播一步。用页面自己的模型，只改材质显示多少，不重新计算、不改结果；每一步播完就是页面这一步的画面。 |
| `play.test.mjs` | 演示的检查：每步结束时和页面一致、只增不减、镜头不跳、第 1 步的顺序和引擎一致。 |
| `docs/RULES.md` | 规则表（定稿的和待定的），按执行顺序；门槛、环线和改动记录在附录。 |
| 主公园、车站片区 | 2026-12-12 晚起：每块场地一座主公园（公园配额 40% 给最好的水边），车站 800 m 内办公、商业集中到车站旁；各自只在达到目的时用（规则表 1.2）。 |
| 所有建筑参与退火 | 2026-12-15 深夜起（引擎 0.6.0）：办公塔的朝向、座数，商业体量的位置、层数、朝向都由退火定；种植塔算进间距和风口。规则见 `docs/RULES.md` 3d |
| 日照、风、廊桥跨度 | 2026-12-15 夜起（引擎 0.5.0）：退火的日照按春分日 9–15 点的影子和板楼朝南算，新增风一项（西南主导风），板楼可以转；廊桥净跨不超过 60 m（第 4 步的滑杆），厚度跟着跨度。规则见 `docs/RULES.md` 3d 和第 4 节 |
| 建筑库和退火 | 2026-12-15 起（引擎 0.4.0）：第 3 步先在底部的建筑库里选建筑（每类五种），退火算法再定每块地的种类、塔的位置、层数和住宅塔的去留；六项权重、随机性、种子、步数在面板里；`anneal.test.mjs` 检查。规则见 `docs/RULES.md` 3d |
| 道路和路口 | 2026-12-15 起（引擎 0.3.7）：张量场的折线街道改成贝兹曲线的道路线形（路口和端点不动，最多挪约 7 m）；路口转角按夹角定半径（锐角 8 m、钝角 9 / 15 m）；丁字口路端平头；街道接主干路处平齐收口、4 m 转角，主干路白线改短虚线；有街道汇入的主干路两侧有 1.5 m 人行道；种植托盘只放在两层步道之间（规则表 0a、0c）。 |
| 主干路 | 2026-12-14 夜起（引擎 0.3.6）：主干路画成双向分隔道路（每向车道和硬路肩、草地分隔带和护栏、分隔带上一排双臂路灯，没有斑马线）；车道里的柱子移到分隔带；坡道入口只落在地块上（结构工作室 v0.9.58）；路灯不立在步道底下（规则表 0c）。 |
| 第 2 步的步道目标 | 2026-12-14 晚起（引擎 0.3.5）：记分牌里「最大的一张公园网」换成「公园离坡道口 100 m 以内」（规则表 2a）。 |
| 第 2 步的目标和控制 | 2026-12-14 傍晚起（引擎 0.3.4）：「城市公园」多三个滑杆（连接距离、开放农田的上限、水边开放的目标）和六个目标的记分牌；默认结果不变（规则表 2、2a）。 |
| 近路口、地方公园、水边 | 2026-12-14 下午起（引擎 0.3.3）：相距不到 40 m 的路口当成一个路口，中间不画斑马线；聚落的公园差一点到 2 ha 时补到 2 ha；不到 0.3 ha 的单独农田并掉；水边不到一半是公园或生产性景观时，沿水的农田改成生产性景观（规则表 0a、1.2、1.4、2）。 |
| 地块边、坡道口、斑马线 | 2026-12-14 起：地块边按室的真实边线和人行道外沿画；坡道落地的口敞开，坡脚有落地平台；两个路口离得近的斑马线只留一道，方向和路垂直，不压别的路（规则表 0a）。 |
| `loop.html`、`loop-worker.js` | 环线视图（2026-12-12）：环线 17 个车站旁的场地放在一张平面上，在后台线程里逐块分区，合计用地。 |
| `assets/loop-stations.json` | Loop City 的 17 个车站（`tools/loop-stations.mjs` 从 Loop City 第 1 步抽出）。 |
| `assets/loop/` | `tools/loop-batch.py` 按研究线生成的环线场地快照和 `index.json`（各 app 的默认参数，不是设计过的场地）。 |

## 它从结构工作室读什么（只读）

组团工作室不复制结构工作室的代码或数据，直接用它的：

- 引擎 `../structure-studio/engine/structure.js`：`SS.prepareSite`、`SS.buildStructure`、`SS.meshes`，结果里的 `cellPolys`、`towers`、`nodeP`、`edges`、`columns`。
- 引擎 `../structure-studio/engine/deck.js`（`SS.deck.buildDeck`、`deckMesh`、`columnsFit`、`LV`、`DEF`）和 `tower.js`（`SS.tower.xf`、`keepOutside`）。
- 种植塔模型 `../structure-studio/assets/tower-model.json`；步道设置 localStorage `structureStudio.deck`。
- 默认参数：`../structure-studio/index.html` 里的 `const P = {…};`。
- 范例：`../structure-studio/assets/station-p2.snapshot.json`。
- 正在用的场地：localStorage `structureStudio.session` 的 `.cur`（内置范例的参数在 `.builtinP`），
  其余在 IndexedDB `structureStudio`（`inputs` / `snaps`，按 `id`）。

这些名字改了，这里要一起改；`cluster.test.mjs` 的第一条测试会先报出来。别的 app 都没有改动。

另外读 Loop City 第 1 步（`../loop-city-mould-growth/index.html`）的车站，但不直接读那个 1.7 MB 的页面：`node tools/loop-stations.mjs`
把 17 个车站抽成 `assets/loop-stations.json`，`cluster.test.mjs` 核对两边一致，车站改了要重跑。环线场地由
`python3 tools/loop-batch.py`（先在仓库根目录 `python3 -m http.server 8777`）按研究线生成：它只操作各 app 的页面，不改它们，也不改交接格式。
每块场地都是研究线交给张量场的那一整块（一个轮廓），带着毛线的 M 级道路（`loop.trunk`），组团工作室把它们当主干路（`CSSite.cutTrunk`、`CSSite.trunk`，规则表 0c）；`index.json` 里记着每个文件的哈希，环线视图按它存结果。

## 已知的限制（0.1.0）

- 第 0 步的模型约 230 万个三角形（手机上约 100 万：步道细分降一级、细节网格放粗、不画板底），打开要多等几秒。
- 第 3、4 步的体量和「接到结构」仍按 7.2 m 的平板算，还没有跟着真步道的三层走。
- 轮廓来自 2 m 网格，放大看边缘有细小的台阶。
- 住宅塔之间的日照遮挡还没有检查；办公面积偏大，岗位远多于居民（第 5 步会显示）。
- 导出的 JSON 里地块只有中心点、面积和用途，没有轮廓多边形。
