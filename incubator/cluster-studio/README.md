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
| `cluster.test.mjs` | 内置场地上的规则检查，以及页面从结构工作室读了什么。 |
| `docs/RULES.md` | 规则表（定稿的和待定的）。 |

## 它从结构工作室读什么（只读）

组团工作室不复制结构工作室的代码或数据，直接用它的：

- 引擎 `../structure-studio/engine/structure.js`：`SS.prepareSite`、`SS.buildStructure`，结果里的 `cellPolys`、`towers`、`nodeP`、`edges`。
- 默认参数：`../structure-studio/index.html` 里的 `const P = {…};`。
- 范例：`../structure-studio/assets/station-p2.snapshot.json`。
- 正在用的场地：localStorage `structureStudio.session` 的 `.cur`（内置范例的参数在 `.builtinP`），
  其余在 IndexedDB `structureStudio`（`inputs` / `snaps`，按 `id`）。

这些名字改了，这里要一起改；`cluster.test.mjs` 的第一条测试会先报出来。别的 app 都没有改动。

## 已知的限制（0.1.0）

- 结构只画成 7.2 m 的一块板，是结构工作室三层步道的示意，不是它的模型。
- 轮廓来自 2 m 网格，放大看边缘有细小的台阶。
- 住宅塔之间的日照遮挡还没有检查；办公面积偏大，岗位远多于居民（第 5 步会显示）。
- 导出的 JSON 里地块只有中心点、面积和用途，没有轮廓多边形。
