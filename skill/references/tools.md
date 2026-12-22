# 动画工具：配置与新增

作品 = 结构 + 工具配置。工具负责算法，配置只有数据。静态作品（模板）不带任何工具。

## 工具一览

| 工具 ID | 做什么 | 配置要点 |
|---|---|---|
| `org.glow.tool.solution-particles` | 溶液里的粒子和粒子流 | `{ seed, scale, pools: [{species, n}], flows: [{species, from, to, cps}] }`；`from`、`to` 是选择语言 |
| `org.glow.tool.data-animation` | 隔室、流、反应、接力、转子 | `{ animation, axis, membranes, seed, scale, kinetics?, energy? }` |
| `org.glow.tool.stochastic-process` | 按速率随机变化的状态 | `{ process, schedule: [{time, ...}], seed, display }` |
| `org.glow.tool.translation` | 核糖体翻译 | `{ template: 'ubq' \| 'ermcl' \| 'polyu' \| 'custom', sequence, schedule, seed }` |
| `org.glow.tool.multi-process` | 几个过程并排 | `{ members: [{id, label?, kind: 'translation' \| 'process', timeScale?, ...}], controls }` |
| `org.glow.tool.conformation-pair` | 两个结构之间开合 | 结构编号、链、各结构域的残基范围、参考配体 |
| `org.glow.tool.rotary-atpase` | 旋转 ATP 合酶 | 部件名称、步骤、文字 |
| `org.glow.tool.channel-gating` | KcsA 通道门控与渗透 | 各状态的结构、参数、文字 |

前五个是画在结构上的图层，后三个是自带时钟的播放器。

- 配置存在 `scene.tools[].config`，运行状态存在同一项的 `state`。
- Studio 会自动生成配置面板。有些工具带预设，如两态构象的“麦芽糖结合蛋白”，先看预设再改字段。
- 两态构象的各结构域要覆盖整条链；没写到的残基按参考域上色。
- `scale` 是 `slow`（看单个分子）或 `fast`（看粒子流）。
- 每个粒子都要有名字。

## 数据动画

隔室、粒子池、流、反应、基本锚点的写法与经典包相同，见 [scene_packs](scene_packs.md#数据动画-animation)。`conserved` 可以声明守恒量，违反时会报告。下面是新平台增加的部分。

### 能量条 `energy`

```json
"energy": {
  "steps": [
    { "label": "NADH 交出电子", "text": "讲解", "select": "entity \"/^复合体 I$/\"" },
    { "label": "泛醌池", "text": "没有 select 就只显示讲解" }
  ],
  "stage": { "mode": "cycle", "period": 28 }
}
```

- 1–12 步，`label` 最多 40 字，`text` 最多 1600 字。
- `entity "名字"` 是包含匹配，会同时选中“复合体 I / II / III”；要精确就写 `/^…$/`。
- `mode`：`manual` 由读者点；`cycle` 按时间轮流，`period` 2–120 秒；`relay` 跟随接力的步骤。
- 轮流点亮只是示意顺序，不表示分子走到了那一步。

### 命名锚点 `anchors`

```json
"anchors": {
  "feI": { "ligands": "SF4", "part": "/NADH|Acyl carrier/", "chain": "down" },
  "N2":  { "ligands": "SF4", "part": "/NADH|Acyl carrier/", "chain": "down", "take": "last" },
  "qI":  { "ref": "N2", "onMembrane": { "index": 0, "dy": 0, "blend": 0.6 } }
}
```

| 写法 | 作用 |
|---|---|
| `{ "ref": 名字 }` | 引用命名锚点，不能引用自己 |
| `ligands`、`part` | 按小分子代码（可多个，用逗号）和所在部件筛选 |
| `pick` | `top`、`bottom`、`nearest`（配 `to`）、`paired`、`unpaired`、`cycle`（第 n 轮取第 n 个）；`rank` 取第几个 |
| `chain`、`take` | 沿这些辅因子的最短电子路径（每跳 ≤ 20 Å），`take` 取首或尾 |
| `above`、`below`、`margin` | 按高度筛选 |
| `near: { to, min, max }` | 按到某锚点的距离筛选 |
| `ring: true` | 取叶绿素、血红素环的中心 |
| `{ "between": [A, B], "t": 0.45 }` | 两点之间 |
| `{ "along": { from, to, distance } }` | 从一点朝另一点走固定距离 |
| `{ "mirror": { point, about } }` | 对称点 |
| `{ "pairMid": 锚点, "maxGap": 12 }` | 最近一对的中点 |
| `{ "arm": 部件, "fractions": [0.2] }` | 部件长轴上的点 |
| `onMembrane: { index, dy, blend }` | 把高度移向某层膜 |
| `else`、`optional: true` | 找不到时换一个，或跳过 |

### 接力 `relays`

让一轮循环里的电子、质子按顺序走。

```json
"relays": [{ "name": "一个 NADH", "rate": 0.12, "gate": "flux", "phases": [
  [ { "species": "NADH", "from": "top", "via": [{ "ref": "nadh" }], "counter": "NADH", "stage": 0 } ],
  [ { "species": "e⁻", "via": [{ "ref": "nadh" }, { "ref": "feI" }], "hop": 0.45, "stage": 1 },
    { "species": "H⁺", "from": "top", "to": "bot", "via": [], "wait": false, "delay": 0.5 } ]
] }]
```

- 一轮由几个阶段组成。阶段里的动作同时开始；所有 `wait` 不为 false 的动作结束后，进入下一阶段。
- 动作写法与“流”相同，另有：

| 字段 | 作用 |
|---|---|
| `hop` | 电子每跳 20 Å 用的秒数 |
| `brown` | 走绕开蛋白的随机路径，可配 `inside`、`clear`、`free` |
| `delay`、`every` | 延迟；每 n 轮做一次 |
| `stage`、`text` | 开始时点亮能量条的某步、显示文字 |
| `then` | 结束后接着做的动作，最多 2 层 |
| `{ "pause": 秒, "text", "at" }` | 停顿，可在某处显示文字 |

- `rate` 是每秒启动几轮，`max` 是同时几轮。`gate: "flux"` 表示动力学通量接近 0 时不再启动。

### 转子与派生计数

```json
"rotor": { "parts": ["subunit gamma", "subunit C1"], "mode": "sym", "turnsPerSecond": 0.25, "by": "rotor", "stock": "H⁺ 膜间隙存量" },
"derived": [{ "name": "ATP（合酶产出）", "terms": { "H⁺ 回流（ATP 合酶）": 1 }, "scale": 0.375, "floor": true }]
```

- `mode` 是求转轴的方法：`sym`、`long`、`short`、`x`、`y`、`z`。
- `by` 让速度跟随动力学通量；`stock` 指定的计数器小于 1 时转子停下。
- 流里写 `"perTurn": 8, "phase": 0`，表示转子每转 1/8 圈发出一个粒子。
- 派生计数由其他计数器加权求和，`per` 再除以另一个，`round` 保留小数位。

### 回退与干预

数据动画可以拖动时间回到过去，用同一种子重放。在某一刻改开关或滑块，会记成一条干预。倒回后再改，之后的记录作废。

```json
"state": { "version": 1, "step": 90, "interventions": [
  { "step": 30, "kind": "control", "id": "oligo", "value": true },
  { "step": 60, "kind": "pace", "value": 2 } ] }
```

- 每步 1/30 秒。`kind`：`control`、`pace`（0.3–3）、`scale`。
- 最多 200 条，可回退 30 分钟。无效的条目会丢弃。
- 其他工具没有这个功能。

## 随机过程

```
constants / parameters / variables / numbers / tables / derived / transitions / counters / clocks
转移：{ id, when?, rate, set?, inc?, assign?, count?, outcomes? }
```

- 用精确的 Gillespie 抽样。改参数是从头用同一种子重放。
- 速率公式用安全表达式：数字、名称、`+ - * / ^`、比较、`&& || !`、`a ? b : c`，函数 `exp log log10 sqrt abs min max pow floor ceil round clamp sign`，查表写 `表名(序号)`。
- `display` 设定曲线：计数、时钟、电流等。

## 播放器的状态机 `machine`

```json
{ "speed": { "min": 0.05, "max": 3, "default": 0.25 }, "stageAt": [0.1, 0.25, 0.8, 0.93],
  "morph": { "start": 0.25, "span": 0.6 }, "stepPhases": [0, 0.17, 0.5, 0.86, 0.96] }
```

上面用于旋转 ATP 合酶：`stageAt` 把 1/3 圈分成 5 段，`morph` 是形状变化发生在哪一段，`stepPhases` 是点每个步骤跳到的位置。

两态构象用 `{ "rate": 0.35, "lo": 0.1, "span": 0.8, "stages": { "low": 0.15, "high": 0.85 } }`：`rate` 是摆动速度，`lo` 和 `span` 决定两端停多久，`stages` 是“打开”“闭合”的分界。

分界必须递增，`lo + span` 不能超过 1。原理见仓库 `docs/ARCHITECTURE.md` 第 8 节。

## 新增一个工具

先确认现有工具加配置做不到。

1. 写纯计算模块，放在 `plugins/`，不碰界面、下载和渲染。
2. 如果经典版有同样功能，写 `tools/<名>-parity.mjs`：同结构、同种子，两边逐位比较，报告放进 `docs/parity/`，并登记 `cases.json` 和 `docs/feature-parity.json`。有意的差别写进模块 README。
3. 写工具描述：输入、参数和单位、输出、限制、`author.fields`、`author.validate`。校验失败要指出是哪一处。
4. 在 `plugins/mechanism-catalog.mjs` 注册，在 `plugins/packages/` 写清单。
5. 在新 Viewer 接上运行面板，做好载入、保存、关闭时清理。
6. 用固定步长 1/30 秒和指定种子，保证结果可重放。
7. 在浏览器里验证：保存、关闭、重开后数值一致；Studio 能编辑。

证据说明由工具自动生成，作品里不要重复写。

已发布的作品配置在 `plugins/simulation/works/`，可以当例子。`plugins/simulation/test/` 里的模型是测试用例，不是作品。

## 结构分析函数

写脚本时可以直接调用，都是纯计算：

| 文件 | 内容 |
|---|---|
| `plugins/structure/selection.mjs` | 选择语言 |
| `plugins/structure/site-analysis.mjs` | 相互作用、口袋、通道 |
| `plugins/structure/measure.mjs` | 距离、角度 |
| `plugins/structure/membrane-placement.mjs` | 自动定膜 |
| `plugins/structure/alignment.mjs` | 叠合 |
