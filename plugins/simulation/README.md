# plugins/simulation

用数据描述的动画、动力学和随机过程，以及细胞尺度的布局。配置写法见 [tools.md](../../skill/references/tools.md)。

## 注册的工具

| 工具 | 文件 | 内容 |
|---|---|---|
| `org.glow.tool.data-animation` | `data-tool.mjs` | 区室、粒子池、流、反应、接力、转子 |
| `org.glow.tool.stochastic-process` | `process-tool.mjs` | 按速率随机发生的状态变化 |
| `org.glow.tool.translation` | `translation-tool.mjs` | 核糖体翻译 |
| `org.glow.tool.multi-process` | `composition-tool.mjs` | 几个过程并排，互不干扰 |

## 模块

**数据动画**

| 模块 | 内容 |
|---|---|
| `data-spec.mjs` | 读取并检查声明，引用错误当场报出 |
| `data-animation.mjs` | 引擎；带物质收支账本 |
| `structure-frame.mjs` | 把结构转到“轴竖直”的坐标系，算完再转回 |
| `kinetic-model.mjs`、`expression.mjs` | 浓度、pH、膜电位的动力学；不用 `eval` 的安全表达式 |
| `replay.mjs`、`energy-strip.mjs` | 回退与干预；能量转化条 |

**随机过程**

| 模块 | 内容 |
|---|---|
| `markov-model.mjs` | 精确 Gillespie 抽样引擎 |
| `observer.mjs` | 采样曲线、速率、由计数估算电流、CSV |
| `translation.mjs` | 由氨基酸序列生成翻译模型 |
| `process-models.mjs` | 转运体、马达、丝、反应网络的预设 |
| `composition.mjs` | 多过程组合 |
| `binding.mjs` | 布朗动力学的结合与解离 |

**核糖体与细胞**

| 模块 | 内容 |
|---|---|
| `ribosome-motion.mjs`、`ribosome-closeup.mjs`、`entry-alignment.mjs` | tRNA/mRNA 运动、原子特写、把其他条目叠合进来 |
| `cell-geometry.mjs`、`cell-parts.mjs`、`membrane-proteins.mjs`、`corner-layout.mjs` | 细胞外形、内容物、膜蛋白、细胞一角 |
| `crowding.mjs`、`placement.mjs`、`scale-ladder.mjs` | 拥挤环境、插膜与按组成摆放、跨尺度缩放 |

`works/` 是随软件发布的作品配置：呼吸链、叶绿体、鞭毛马达、KcsA 门控，以及两张科学卡。

## 约定

- 固定步长 1/30 秒。同一种子和同样的干预得到同样的结果。
- 改参数就是在当前时刻加一条记录；倒回再改，之后的记录作废。
- 声明有错就拒绝运行，并说明哪一处。
- 从经典版搬公式时保持运算顺序，才能逐位一致。

## 与经典版有意的不同

- 有收支账本和守恒检查，不守恒时发出警告事件。
- 路径第一个点上的事件也会触发；经典版从不触发。
- 随机过程的时钟不会被动画停住。
- 速率为 0 的转移不进入候选。

## 限制

- 回退与干预只有数据动画有。
- Studio 只能改模型的常数和初值，不能改结构。
- 多过程的成员只能是翻译和随机过程，成员之间没有相互作用。
- 翻译只记录“读错了”，不记录错成哪个氨基酸。
- 整个细胞的布局是示意，没有与经典版逐点对照。
- 预设里的速率是教学数值。

对照脚本：`tools/{data-anim,kinetics,translation,ribosome,entry-alignment,crowding,cell,corner,relay,chloroplast}-parity.mjs`，报告在 [parity](../../docs/parity/README.md)。
