# 机制的科学依据

每个机制有一张科学卡，写明结构来源与哈希、物种、方程、参数单位、时钟、假设、限制和文献。卡随插件发布，正文只在插件目录里。

| 机制 | 科学卡 | 依据与边界 |
|---|---|---|
| ATP 合酶 | [卡](../../plugins/atp-synthase/scientific-card.json) | 6ZPO，牛线粒体，c8 环。每圈 8 H⁺ / 3 ATP 是教学计数 |
| KcsA 通道 | [卡](../../plugins/kcsa/scientific-card.json) | 1K4C、5VK6、5VKE、2HVK、2ITD。开放态坐标是 E71A 突变体；速率是教学参数 |
| 腺苷酸激酶 | [卡](../../plugins/adenylate-kinase/scientific-card.json) | 4AKE 开放、1AKE 闭合。只演示开合，不是催化动力学 |
| 呼吸链 | [卡](../../plugins/simulation/works/respiratory-chain.card.json) | 5GUP + 6ZPO + 1HRC 拼合，相对位置是示意 |
| 叶绿体光反应 | [卡](../../plugins/simulation/works/chloroplast.card.json) | 3JCU 等多个条目拼合，相对位置是示意 |

**目前都是经过软件测试的教学模型，没有经过专业人员审阅。**

主要结构文献：[ATP 合酶，2020](https://doi.org/10.1073/pnas.2013998117)、[KcsA 门控构象，2017](https://doi.org/10.7554/eLife.28032)、[腺苷酸激酶开放态，1996](https://doi.org/10.1016/S0969-2126(96)00018-4)、[腺苷酸激酶与 Ap5A，1992](https://doi.org/10.1016/0022-2836(92)90582-5)。

[structures.json](structures.json) 是登记结构的来源摘要，工坊资源区由它生成。

## 证据等级

| 等级 | 意思 | 例子 |
|---|---|---|
| 实验 | 沉积的坐标 | PDB 里的原子位置 |
| 推导 | 由坐标算出 | 距离、叠合、接触 |
| 建模 | 有模型假设 | 构象插值、动力学 |
| 示意 | 为讲解而画 | 粒子路径、细胞布局 |

## 新增科学卡

机制播放器必须有与插件 ID、版本一致的卡，校验器会检查。注意：

- 核对实体。KcsA 条目的实体 1 是 Fab 抗体，通道是实体 3。
- 突变体照条目标题写。
- 文献证明结构来源，不自动证明参数正确。
- 没有案例和数据，不能写“通过”。
