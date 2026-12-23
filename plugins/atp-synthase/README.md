# ATP 合酶播放器

工具 ID：`org.glow.tool.rotary-atpase`，旧 ID `org.glow.legacy-process.*` 仍可用。

转子转动，三个 β 亚基依次变换构象，H⁺ 流过 c 环，ATP 生成并计数。

| 预设 | 结构 | 每圈 |
|---|---|---|
| 牛线粒体（默认） | 6ZPO，c8 环 | 8 H⁺，3 ATP |
| 芽孢杆菌 PS3 | 6N2Y，c10 环 | 10 H⁺，3 ATP |

每圈的 H⁺ 数由结构里的 c 亚基数得出。PS3 的化学计量没有另外与实验核对。

## 适用条件

需要一个 c 环、三个催化 β 亚基和转子部件。不满足时会报出原因。

## 文件

| 文件 | 内容 |
|---|---|
| `config.mjs` | 作品配置：部件名称、步骤、文字、证据 |
| `templates.mjs` | PS3 预设 |
| `index.mjs`、`tool.mjs` | 几何与计数、工具描述 |

时间和阶段由[构象状态机](../../docs/ARCHITECTURE.md#8-构象状态机)决定，同一种子和日程可以精确重放。

## 边界

这是教学计数，不是热力学或分子动力学模型。β 的三种形状取自同一条目的三个位点，中间过程是插值。依据见 [scientific-card.json](scientific-card.json)，对照见 [parity](../../docs/parity/README.md)。
