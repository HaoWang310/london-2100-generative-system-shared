# London 2100 — Multi-Scale Generative Urban System
# 伦敦 2100 · 多尺度参数化城市生成系统

> **共享副本 · Shared copy（2026-12-03）**：这一版截至 2026-11-25；去掉了「Loop City · 3 张量场底图」、「Loop City 真实地图（底图）」和「VR · Quest 3S」三个 app。毛线带第 17 步选好地块后保存为地块文件、GeoJSON 或 DXF。
> This copy is the version of 25 Nov 2026 without three apps: Loop City step 3 (base for the tensor field), Loop City on the real map, and VR. The wool's step 17 ends by saving the parcels (parcel file, GeoJSON, DXF).
>
> **另加 · Added（2026-12-03）**：`incubator/special-parcel-test/` 是 FORM / ASSEMBLY（原库 Special-Parcel-Test 截至 2026-11-20 的 `84491af`，原库已于 2026-12-03 删除）的文件，不带提交记录；目录里有它的卡片。
> `incubator/special-parcel-test/` holds the files of FORM / ASSEMBLY (Special-Parcel-Test at `84491af`, 20 Nov 2026; that repository was deleted on 3 Dec 2026), without its history; it has a card in the catalogue.
>
> **另加 · Added（2026-12-03）**：`incubator/stepback-tower-studio/` 是 原库 stepback-tower-studio（已于 2026-12-03 删除） 截至 2026-11-27（`15eff61`）的文件，不带提交记录；里面有三个 app，目录里两张卡片：STEPBACK 多塔生长工作室，和极小曲面目录（从它进入单体塔楼生成器）。
> `incubator/stepback-tower-studio/` holds the files of stepback-tower-studio (deleted on 3 Dec 2026) at `15eff61` (27 Nov 2026), without its history: three apps, two catalogue cards (STEPBACK, and the minimal surface catalogue, which leads to the unit tower generator).
>
> **另加 · Added（2026-12-03，测试版）**：`incubator/annealing-first-year-test/` 是 原库 Annealing-Algorithm-Initial-Testing-in-the-First-Year-（已于 2026-12-03 删除） 截至 2026-09-26（`dad19e0`）的文件，不带提交记录；第一年的退火算法初始测试，目录最后一张卡片，标为测试版。
> `incubator/annealing-first-year-test/` holds the files of the first-year annealing test (repository deleted on 3 Dec 2026; `dad19e0`, 26 Sep 2026), without its history; the last card in the catalogue, marked as a test build.
>
> **研究主线 · The research line（2026-12-04）**：打开「多尺度城市生成系统」（`#workspace`）就是五个 app 一步接一步：00 伦敦地图 → 01 黏菌与生长 → 02 毛线带 → 03 张量场 → 04 结构工作室。01 里双击一个单元（或 Shift 多选后送去毛线），自动进入 02；02 走到第 17 步点选城市地块，点「下一步」交给 03；03 长出街道后点「下一步」交给 04。各个 app 本身没有改，主线只负责交接（`app/line.js`、`app/line-handover.js`，测试 `tools/tests/line.test.mjs`，端到端检查 `tools/line-e2e.py`）。原来的尺度界面（00 地图、01 Loop City）还在 `#scales`。
> Opening the multi-scale system (`#workspace`) is now the five apps one after another, each handed on to the next by Next; the apps are unchanged, the line only carries what one gives the next. The former scales view is at `#scales`.

一个在统一地图工作空间中，从伦敦全域逐级生成城市路网的设计软件：

```
伦敦真实地理 (00) → 城市生长模拟 (01) → 大区域划分 (02) → Wool 羊毛算法区域主路 (03)
                → Tensor 张量场局部道路 (04) → 路网整合 (05) → 方案输出 (06)
```

- 计算坐标系：**EPSG:27700**（英国国家格网，米），仅在地图显示时转换为 WGS84
- 地图：MapLibre GL + OpenStreetMap / OpenFreeMap，预留 Google Maps 接口
- 界面：中文 / English 一键切换，默认中文
- 无构建步骤：浏览器原生 ES Modules，GitHub Pages 直接发布

**在线预览**：https://haowang310.github.io/london-2100-generative-system-shared/
（各模块独立预览：`/modules/<模块>/preview.html`）

架构、数据接口与分阶段计划见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)；UI 设计参考与 Design / Motion System 草案见 [docs/DESIGN-REFERENCES.md](docs/DESIGN-REFERENCES.md)。

## 仓库结构

| 路径 | 用途 |
|---|---|
| `app/` | 统一 App 外壳：左侧模块导航、中央地图、右侧参数面板、底部时间轴 |
| `modules/00-london-map` … `06-catalogue-export` | 功能模块，每个可独立运行、预览和测试（`01-loop-city` 直连孵化区的 Loop City 第 1 步；`01-growth-simulator` 是它取代的旧版城市生长模拟，代码保留，不在导航中） |
| `shared/geo-core` | EPSG:27700 坐标转换与几何计算 |
| `shared/schemas` | 模块之间的标准数据接口 `ScaleBundle` |
| `shared/state` | 多尺度工作空间状态（逐级进入 / 返回，保留各级结果） |
| `shared/i18n` | 中英文词典与切换 |
| `shared/map-viewer` | 地图视图封装（MapLibre，失败时自动退回离线矢量视图） |
| `shared/ui` | 公共 UI 组件（参数面板、提示等） |
| `incubator/` | 孵化区：独立 app 先放这里各自运行，之后再融合进 `modules/` |
| `tools/` | 工具脚本（模块隔离检查、单 HTML 打包等） |
| `docs/` | 架构与接口文档 |

## 本地运行

任意静态服务器即可，例如：

```sh
python3 -m http.server 8000
# 打开 http://localhost:8000/            统一 App
# 打开 http://localhost:8000/modules/03-wool-network/preview.html   单独预览某个模块
node --test                               # 运行全部测试
```

## 协作

见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 相关仓库

- [google-map-live](https://github.com/HaoWang310/google-map-live)：现有的伦敦地图、水文分析、张量场与 Wool 路网算法（v3.30.0），将逐步通过适配层迁入本仓库，原仓库保持不变。
