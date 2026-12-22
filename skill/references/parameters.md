# 经典 Viewer 的参数

新平台的命令见 [studio_authoring](studio_authoring.md)。

## 面板控件

| 控件 | 默认 | 范围 | 说明 |
|---|---|---|---|
| 转子转速 | 0.6 | 0–3 | 动画跟随转角；调到 1.5 以上自动切到快放 |
| 时间尺度 | 慢放 | 慢放、快放 | 看单个分子，或看粒子流 |
| 构象变化 | 自动往返 | 0–1 | 需要预设有 `states` |
| 热运动 | 0.25 | 0–1 | 团块抖动，示意 |
| 小分子画法 | 球棍 | 球棍、价键、空间填充 | |
| 小分子大小 | 2.6 | 0.8–4 | 1 是真实比例；放大只为看清 |
| 位点闪光 | 0.6 | 0–1.5 | 配体附近的残基发光 |
| 画风 | 插画 | 插画、视频光影 | |
| 插画线条、远处淡出 | 1、0.5 | 0–1.5、0–1 | 只在插画下有效 |
| 显示模式 | 团块 | 团块、结构示意 | |
| 配色 | 按蛋白种类 | 种类、链、彩虹 | |
| 色板 | 霓虹 | 霓虹、粉彩、古德塞尔 | 预设的颜色只在霓虹下生效 |
| 团块大小 | 4.6 | 1.5–8 | |
| 辉光、边缘光、自发光 | 0.35、0.55、0.05 | | 见 [style_guide](style_guide.md) |
| 曝光、饱和度、对比度 | 0.88、1.3、1.12 | | |
| 画质 | 按显卡选 | 高、中、低 | |
| 膜的位置、半径 | 按预设 | | |
| 剖切 | 不切 | 只切膜、全部 | |
| 默认简化 | 按功能 | 按功能、全部、不简化 | 机制部位保留细节 |
| 简化样式、分辨率 | 示意图、12 Å | 8–20 Å | |
| 主轴 | 最长轴 | 最长、对称、最短、原始 | |
| 组装体 | 开 | | |

“组成”里每个部件可以单独显示、转动、剖开、简化。快捷键：`H` 面板，空格暂停，`Q` 序列条，`Esc` 取消选择。

## 地址参数

`?pdb=`、`?preset=`、`?ws=`、`?seed=`、`?q=low|medium|high`、`?lowmem=1`（先清旧场景再下载）、`?embed=1`（嵌入）。

## 预设

| 键 | 结构 | 过程 |
|---|---|---|
| `atp-synthase` | 6ZPO | ✓ |
| `kcsa` | 1K4C | ✓ |
| `adenylate-kinase` | 4AKE ⇄ 1AKE | 构象变形 |
| `respiratory-chain` | 5GUP + 6ZPO + 1HRC | ✓ |
| `chloroplast-light` | 3JCU + 6RQF + 5L8R + 6FKF + 1PLC + 1A70 + 1FNB | ✓ |
| `flagellar-motor` | 7CGO + 8YJT + 6YKM + 1UCU | ✓ |
| `translation` | 4V6F | ✓ |
| `cell-corner`、`whole-cell` | 4V6F + 1K4C | ✓ |
| `groel`、`nucleosome`、`proteasome-20s`、`spike` | 1AON、1KX5、5LE5、6VXX | 静态 |

## 预设字段

预设在 `src/data/presets.js`。场景包里可用的字段见 [scene_packs](scene_packs.md#场景-scene)，下面是其余的。

**朝向和构图**

| 字段 | 作用 |
|---|---|
| `axisFrom: ['A', 'B']` | 转轴从部件 A 指向 B；旋转机器必用 |
| `axisFit: [部件]` | 用跨膜亚基定膜的法线 |
| `up`、`down` | 让某部件朝上、朝下 |
| `horizontal` | 主轴横放 |
| `frameAll` | 镜头框住全部内容 |
| `camera.broadside` | 从一整排机器的侧面看 |
| `rowFlip` | 反转排列方向 |

**外观**

| 字段 | 作用 |
|---|---|
| `blob`、`colorMode` | 团块大小、配色方式 |
| `spin` | 会转的部件 |
| `ghost` | 默认剖开的部件 |
| `keepDetail` | 不简化的部件 |
| `solid` | 永不画成半透明的部件 |
| `lobes` | 强制画成球状 |
| `domains` | 结构域范围：`[['CORE', [[1, 29], [60, 121]]], ...]`，用 label 编号 |
| `core` | 额外的功能核心残基 |
| `coreLigands` | 只用这些小分子判断功能核心 |
| `groupParts` | 把多个亚基合并成一个部件：`[['复合体 I', 关键词...], ...]` |
| `energyHL` | 能量条每步高亮的结构，用作者编号 |
| `energyStage` | `'morph'`：能量条跟随构象变化 |
| `assembly` | 布尔：是否展开组装体；数组：拆装模式的组装顺序 |

**拼入的结构 `components`**

| 字段 | 作用 |
|---|---|
| `id`、`label`、`chains` | 结构编号、名称、只取这些链 |
| `axis`、`flip`、`axisFrom` | 朝向 |
| `anchor`、`side`、`gap`、`dy` | 相对某部件的上下位置 |
| `alignTo: { own, anchor }` | 与主结构某部件同高，如同一层膜 |
| `beside: { part, gap }` 或 `{ dir: 'row', gap }` | 放在旁边，或排成一排 |
| `at: { part, dy, along }` | 放在某部件处 |
| `arrange` | `{kind:'ring', n, radius}`、`{kind:'helix', n, rise, twist}` |
| `split`、`pivot`、`spin` | 每个亚基单独成部件、转轴、是否转动 |

拼接的位置是示意，不代表真实的原位结构。

## 部件名匹配

- 部件名来自 RCSB 的实体描述，先查再写。
- 默认是“包含”，先写的先匹配。`'subunit a'` 会同时匹配 `subunit alpha`；精确匹配写 `'/subunit a$/'`。
- `''` 匹配全部。

## 例子

```js
'ATP 合酶（合成 ATP）': {
  id: '6ZPO', axisFrom: ['subunit C1', 'subunit beta'], blob: 4.4,
  spin: ['subunit gamma', 'subunit delta', 'subunit epsilon', 'subunit C1'],
  ghost: ['subunit alpha', 'subunit beta'],
  membranes: [{ at: 'subunit C1', offset: 0 }],
  process: 'atpSynthase',
  colors: { 'subunit alpha': '#e64fc8', 'subunit beta': '#5b9dff', '/subunit a$/': '#2448e8' },
}
```
