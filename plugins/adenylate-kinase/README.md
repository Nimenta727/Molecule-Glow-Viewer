# 两态构象播放器（腺苷酸激酶）

工具 ID：`org.glow.tool.conformation-pair`，旧 ID `org.glow.legacy-process.adenylate-kinase` 仍可用。

一条蛋白链在两个实验结构之间开合，并给出各结构域的转角和位移。

| 预设 | 开 / 闭 | 参考域 |
|---|---|---|
| 腺苷酸激酶（默认） | 4AKE / 1AKE，A 链 | CORE |
| 麦芽糖结合蛋白 | 1OMP / 1ANF | N 域 |

换成别的蛋白只改配置：结构编号、链、参考域、各域残基范围。各域应覆盖整条链；没写到的残基按参考域上色。

## 默认预设的数据

- 结构域：CORE 1–29、60–121、160–214；NMP 30–59；LID 122–159。
- 214 个 Cα 配对，以 CORE 叠合，RMSD 1.975 Å。
- 闭合端相对 CORE：NMP 转 44.82°、移 9.79 Å；LID 转 52.16°、移 14.38 Å。
- 紫红色的 Ap5A 是 1AKE 里的抑制剂，只在闭合端显示。

## 控制

| 参数 | 含义 |
|---|---|
| `morph` | 0 到 1 的闭合程度 |
| `auto` | 是否自动往复 |
| `ap5` | 是否显示参考配体 |

```js
await glow.animate({ morph: 0.5 });
await glow.animate({ morph: 'auto', pause: false });
```

第二个结构由程序准备，全部成功才写入场景。保存后可以离线重开，状态不变。

## 边界

中间形状是插值，不是实测过渡过程。这里没有反应、速率和 ADP 产量；反应示例是工坊里的 `official.adk-reaction-data`，用数据动画工具播放。

依据见 [scientific-card.json](scientific-card.json)，对照见 [parity](../../docs/parity/README.md)。
