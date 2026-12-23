# plugins/motion

结构变形、旋转、粒子和路径的算法。只有计算，不画图，不访问网络。

| 模块 | 内容 |
|---|---|
| `conformation-machine.mjs` | 构象状态机：循环走到哪一步，见 [ARCHITECTURE §8](../../docs/ARCHITECTURE.md#8-构象状态机) |
| `conformation-set.mjs` | 各状态的残基坐标、结构域运动 |
| `conformation.mjs` | 按残基位移移动画面顶点 |
| `state-pair.mjs` | 任意两个结构之间的变形 |
| `rotation.mjs` | 选转轴、转动部件 |
| `path.mjs`、`vectors.mjs` | 沿折线取点、向量运算 |
| `particles.mjs` | 粒子池、避开蛋白的随机路径、粒子流 |
| `journey.mjs` | 一个粒子的行程、事件日志、过膜 |
| `solution.mjs`、`solution-tool.mjs` | “溶液粒子”工具 |

`index.mjs` 注册工具 `org.glow.tool.solution-particles`，配置写法见 [tools.md](../../skill/references/tools.md)。叠合算法在 `plugins/structure/alignment.mjs`。

## 约定

- 每个粒子池和粒子流都必须有名字。
- 随机数由调用方给，分模拟和画面两条流；步长固定 1/30 秒，结果与帧率无关。
- 停用插件只隐藏画面，配置保留。

## 与经典版有意的不同

- 只有两个点的路径画成直线。经典版因外推点的缺陷会鼓出去。
- 翻滚按秒计算，经典版按帧计算；60 帧时相同。
- 多个行程同时进行时，取随机数的顺序不同；单个行程逐位一致。

`conformation.mjs` 里保留了两种距离平方写法，用来让三个播放器的结果逐位不变，不要合并。

对照：`tools/particles-parity.mjs`、`rotation-parity.mjs`、`state-pair-parity.mjs`、`domain-motion-parity.mjs`。
