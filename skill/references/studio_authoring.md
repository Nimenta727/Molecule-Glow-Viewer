# 用 Studio 做作品

Studio 有一个给 AI 用的接口 `window.studio`。每一步都是带检查、可撤销的命令，和人手工操作的结果一样。人可以在“过程”页看到每一步，随时接手。

## 开始

1. `await studio.help()` 列出全部命令和限制；`studio.help('surface')` 只看一条。
2. `await studio.info()` 看场景，`await studio.structures()` 看结构、链和残基数。
3. 命令返回 Promise，按顺序执行。参数写错会报错并说明怎么改；读报错再改，不要绕过去。

## 命令

| 做什么 | 命令 |
|---|---|
| 新建、加结构 | `import({pdb})`；`addStructure({pdb})`，一个场景最多 4 个。也可用 `{name, text}` 或 `{name, base64}` |
| 选择 | `select('chain A and resi 10-50')`；`select('none')` |
| 表示 | `show(选择, 'cartoon' \| 'backbone' \| 'blob' \| 'sticks' \| 'hidden')`；`show('reset')` |
| 颜色 | `color(选择, '#e05a4a' \| 'hydrophobicity' \| 'bfactor' \| 'charge' \| 'secondary')`；`color('reset')` |
| 表面 | `surface(选择, 'electrostatic' \| 'hydrophobicity' \| 'plain', 颜色?)`；`surface('clear')` |
| 标注 | `measure(a, b[, c])`、`label(选择, 文字)`，每个选择只能是一个残基；`annotations('clear')` |
| 分析 | `contacts({a, b, cutoff?, write?})`、`composition({part, write?})`、`secondary({part, write?})`、`superpose({mobile, reference, ..., write?})` |
| 显示对象 | `parts()`；`part('ligands' \| 'all' \| 'chain X', true / false)` |
| 镜头 | `camera({focus})`、`camera({position, target})`、`cameraKey({time})` |
| 光影 | `lookPack('glow.cell-dark' \| 'glow.membrane-cool' \| 'glow.active-site-warm' \| 'glow.cinematic-plum' \| 'paper.clean-white' \| 'none', {recolor?, restyle?})` |
| 文字、发布信息 | `title(文字)`、`note(文字)`、`publication({author, license, topic, description, tags})` |
| 撤销、交付 | `undo()`、`redo()`、`snapshot({width})`、`exportScene()` |

分析默认只计算。加 `write` 才写进作品：

| 分析 | `write` 可选 |
|---|---|
| `contacts` | `paint`、`draw`、`record` |
| `composition` | `hydrophobicity`、`charge`、`record` |
| `secondary` | `paint`、`record` |
| `superpose` | `place`、`mark`、`record`、`reset` |

`record` 把结果记成“推导”证据，并写明方法和阈值。

## 顺序

1. `import`，用 `structures()` 核对链和残基数。
2. `select` 要讲的部分，确认残基数，再设表示和颜色。
3. 分析先不写入，看数字合理，再用 `write` 写入。
4. 选光影包。大复合体先隐藏无关部分再画表面。
5. `camera({focus})`；要动镜头就在几个时间点 `cameraKey`。
6. 写 `title`、`note`、`publication`。
7. `snapshot({width: 1600})` 看画面，再 `exportScene()`。

## 规范

**诚实**
- 分析结果是推导，不是实测。转述时带上 `limits`。
- 静电是简化库仑，不是 APBS；氢键和盐桥只看距离；叠合只用 Cα；二级结构读自文件。
- 不要说“与 PyMOL 一致”，除非用同样的输入比过。
- 讲解里的每条事实都要能查到来源。

**结构**
- 用 PDB 编号取，不改坐标。多个结构要写明各是哪个条目、什么状态。
- 叠合要说明选了哪些残基、为什么。会开合的蛋白不要用全长叠合。
- 叠合移动链之后，高亮、测量、标签和表面**不会跟着走**。先移动，再重新计算和标注。

**画面**
- 一类东西一种颜色：核酸偏暖，蛋白偏冷。用颜色表示数值时写明含义。
- `glow.*` 深色包适合展示；论文插图用 `paper.clean-white`。
- `glow.cinematic-plum` 会同时换成“原子填充”表示；`restyle: false` 保留原表示。
- 表面很重，一次画一个亚基。

**协作**
- 人可能随时改动作品，每步之前用 `info()` 重读现状。
- 不要连发几十条命令不看回包。结果不对就停下来说明。

## 常见报错

| 报错 | 处理 |
|---|---|
| 没有选中任何残基 | 用 `structures()` 查链名 |
| 应正好选中一个残基 | 测量和标签用 `resi 57`，不要用范围 |
| 结构里没有链 protein | 单独一个词会当成链名；写成 `protein and not nucleic` 这样的表达式 |
| 棍状一次最多 300 个残基 | 缩小选择，如 `within 5 of ligands` |
| 超过表面上限 | 拆成几个亚基 |
| 对应多个对象，不能移动 | 结构有多份拷贝；改用 `asym` 选择，或不展开组装体 |
| 新 Viewer 里看不到分子 | 先启用“官方结构插件” |

## 交付前核对

1. 用仓库的 `packages/schema/archive.mjs` 里的 `readScenePackage` 读回导出的包，检查标题、外观规则、证据和发布信息。
2. 从原始坐标和包里的变换独立重算 RMSD 或距离，与回包比较。
3. 在新 Viewer 打开（可加 `?startup=skip`），确认颜色、表面、光影和镜头一致。

## 修改这个接口

命令在 `apps/studio-web/studio-commands.mjs`，队列在 `apps/viewer-web/command-api.mjs`。写入只能走 `packages/plugin-host/panels.mjs` 的接口。新增分析先做成面板，再由命令调用。
