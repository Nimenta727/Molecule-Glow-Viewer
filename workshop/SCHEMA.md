# 场景包格式（经典 v1）

一个 `.glow` 文件就是一份 UTF-8 JSON，只有数据，没有代码。经典 Viewer、工坊检查用同一套规则，代码在 `src/pack/rules.js`。

Studio 和新 Viewer 导出的 v2/v3 是 ZIP，由软件生成，不要手写。

## 顶层字段

| 字段 | 必填 | 说明 |
|---|---|---|
| `format` | ✓ | 固定为 `"glow-scene"` |
| `version` | ✓ | 格式版本，固定为 `1` |
| `id` | ✓ | 小写字母、数字、`.`、`_`、`-`，3–64 个字符；文件名是 `<id>.glow`。社区作品建议 `<作者>.<名字>` |
| `title` | ✓ | 最多 80 字 |
| `category` | ✓ | `cell` 细胞、`system` 局部系统、`single` 单个蛋白、`mechanism` 分子机理 |
| `scene` | ✓ | 场景，见下 |
| `author` | 社区必填 | `{ "name": "...", "url": "https://..." }` |
| `license` | 社区必填 | `CC-BY-4.0`、`CC-BY-SA-4.0`、`CC0-1.0` |
| `revision` |  | 作品版本，从 1 开始，每次更新加 1 |
| `description` |  | 卡片上的简介 |
| `tags` |  | 最多 8 个，每个最多 20 字 |
| `citations` |  | `[{ "pdb": "1K4C", "ref": "作者 (年份) 期刊 卷, 页" }]` |
| `cover` |  | `data:image/jpeg;base64,...`，约 450 KB 以内；导出时自动生成 |
| `created`、`updated` |  | `YYYY-MM-DD` |
| `derivedFrom` |  | `{ "id": "official.kcsa", "revision": 1 }` |

`derivedFrom` 的来源必须存在，不能循环，许可要兼容：来源是 BY-SA，只能用 BY-SA；来源是 BY，可用 BY 或 BY-SA；来源是 CC0，三种都行。

## 场景 `scene`

| 字段 | 说明 |
|---|---|
| `id` | 4 位 PDB 编号 |
| `structure` | 没有 PDB 编号时内嵌结构：`{ "name": "model.cif", "text": "..." }`，最多 30 MB。默认算“建模”；若是某条目的实验坐标，加 `"source": { "pdb": "1ABC" }` |
| `chains` | 只显示这些链 |
| `components` | 再放入的其他结构，最多 16 个：`[{ "id": "1HRC", "label": "细胞色素 c" }]` |
| `states` | 两个构象之间变形：`["4AKE", "1AKE"]` |
| `axis` | 朝向：`long`、`sym`、`short`、`native` |
| `colors` | 部件名 → 颜色 |
| `notes` | 部件名 → `[标签, 一句话, 详细讲解]` |
| `siteNotes` | 小分子代码 → 讲解 |
| `energy` | 能量条：`[[步骤名, 解释], ...]` |
| `membranes`、`memR` | 膜的位置 `[{ "at": "部件名", "offset": 0 }]` 和半径 |
| `cut`、`cutWhat` | 剖面 |
| `camera` | `{ "az": 弧度, "el": 弧度, "dist": 倍数 }` |
| `ligOff` | 默认隐藏的小分子 |
| `caption` | 底部说明 |
| `process` | 内置过程名，如 `atpSynthase`。社区作品请用 `animation` |
| `animation` | 数据动画，见下 |
| `mechanism` | 机理的步骤、锚点和证据。只保存和校验，目前没有播放器 |
| `evidence` | 补充证据说明：`{ "experimental": [], "derived": [], "modelled": [], "illustrative": [] }` |
| `seed` | 随机种子；相同种子画面相同 |

部件名的键是“包含匹配”，也可以写 `/正则/`，最多 200 字符。文字会转义，不能插入 HTML。不认识的字段会被删掉。

## 数据动画 `animation`

描述粒子从哪里来、经过哪里、到哪里去。慢放时看到单个分子，快放时看到粒子流。

```json
"animation": {
  "version": 1,
  "orient": { "up": { "ligands": "K" } },
  "compartments": {
    "胞内": { "side": "below", "membrane": 0, "gap": 24 },
    "胞外": { "side": "above", "membrane": 0, "gap": 24 }
  },
  "pools": [{ "species": "K⁺", "in": "胞内", "n": 10 }],
  "flows": [{
    "name": "K⁺ 外流", "species": "K⁺", "from": "胞内", "to": "胞外",
    "via": [[0, -14, 0], { "ligands": "K", "order": "up" }],
    "events": [{ "at": 2, "text": "脱水" }],
    "rate": 0.8, "counter": "K⁺ 外流"
  }],
  "reactions": [{
    "name": "磷酰基转移", "site": { "ligand": "AP5" },
    "in":  [{ "species": "ATP", "from": "溶液" }, { "species": "AMP", "from": "溶液" }],
    "out": [{ "species": "ADP", "to": "溶液" }, { "species": "ADP", "to": "溶液" }],
    "text": "ATP + AMP → 2 ADP", "rate": 0.3, "counter": "ADP 生成"
  }]
}
```

| 部分 | 说明 | 上限 |
|---|---|---|
| `orient.up` | 让这个锚点所在的一侧朝上 | — |
| `species` | 自定义粒子的颜色 `col` 和半径 `r`（0.8–6 Å） | 24 种 |
| `compartments` | 隔室：在第 `membrane` 层膜的上方或下方，离膜 `gap` Å。不写就只有“溶液” | 6 个 |
| `pools` | 隔室里游动的粒子数 `n` | 24 个，n ≤ 40 |
| `flows` | 一条通路：`from` → `via` 各点 → `to`。`rate` 是每秒次数，`counter` 是计数器名，`labelVia` 是途中的名字 | 16 条，40 个点，rate ≤ 30 |
| `reactions` | 反应物走到 `site`，变成产物再离开 | 16 个，每个 ≤ 8 个分子 |

可选时间（秒）：`tIn`、`tVia`、`tOut`、`hold`。`free` 是允许贴近锚点的距离，默认通路 6 Å、反应 10 Å。

内置粒子：H⁺、e⁻、K⁺、Na⁺、O₂、H₂O、NADH、NAD⁺、NADPH、NADP⁺、ATP、ADP、Pi、PQH₂、QH₂、光子 hν、激发能、CO₂。

### 锚点

坐标单位是 Å。每种都可以加 `"offset": [dx, dy, dz]`。

| 写法 | 位置 |
|---|---|
| `[x, y, z]` | 坐标 |
| `{ "ligand": "AP5", "index": 0 }` | 第几个该小分子的中心 |
| `{ "ligands": "K", "order": "up" }` | 所有该小分子，从下到上（`down` 相反） |
| `{ "residue": 77, "part": "kcsa", "chain": "A" }` | 某个残基，用作者编号 |
| `{ "part": "subunit a" }` | 部件中心 |
| `{ "membrane": 0 }` | 膜中心 |
| `{ "centre": true }` | 模型中心 |

## 制作与检查

- [在线工作台](https://nimenta727.github.io/molecule-glow-viewer/dev.html)可以编辑、校验、预览和下载。
- 脚本可用 `glow.validatePack(pack)` 校验，`glow.load({ pack })` 预览，`glow.exportPack({ title })` 导出。
- 例子在 `workshop/official/packs/`：`official.kcsa-data.glow`（通路）、`official.adk-reaction-data.glow`（反应）。
