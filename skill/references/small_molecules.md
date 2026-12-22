# 小分子

包括配体、辅因子、核苷酸、离子、脂质和药物。

## 查代码，不要猜

```bash
# 某条目里有哪些小分子
curl -s -X POST https://data.rcsb.org/graphql -H "Content-Type: application/json" \
  -d "{\"query\":\"{entry(entry_id:\\\"6ZPO\\\"){nonpolymer_entities{nonpolymer_comp{chem_comp{id name formula}}rcsb_nonpolymer_entity_container_identifiers{entity_id asym_ids}}}}\"}"
# 确认某个代码的理想构型能下载
curl -s https://files.rcsb.org/ligands/view/ATP_ideal.sdf | head -4
```

常见：ATP、ADP、AMP、ANP（不水解的 ATP 类似物）、GTP、GDP、PO4、MG、K、NA、CA、ZN、HEM（血红素）、FAD、NAD、NAP、CLA（叶绿素 a）、CDL（心磷脂）。

## 两种来源

| | 结构里本来有的 | 动画里移动的 |
|---|---|---|
| 坐标 | PDB 条目里的实验坐标 | RCSB 化学组分字典的理想构型 |
| 证据 | 实验 | 示意 |

抑制剂、类似物不等于真正的底物，要写明。例如 1AKE 里的 Ap5A 是抑制剂。

## 位点从哪来

1. 最好用结构里的配体位置。
2. 只有部分位点有配体时，按对称或局部叠合搬过去，并说明是建模。
3. 没有配体时，用论文给的残基取中心。

## 大小和颜色

- 真实比例下，小分子会被残基团块淹没。经典版默认放大 2.6 倍，形状不变；用户问到要说明。
- 同一机制里的不同分子，用碳原子颜色区分：ATP 金、ADP 青。
- 离子画成一个球。氢不画。

## 让它动起来

| 动作 | 做法 |
|---|---|
| 进入 | 从溶液出发，绕开蛋白，走到位点 |
| 停留 | 位置固定，位点发光 |
| 反应 | 反应物到位后换成产物，用文字标出反应 |
| 离开 | 产物沿路径回到溶液 |
| 过通道 | 沿真实孔道，在每个位点停一下 |

- 新平台用数据动画的 `flows` 和 `reactions`，见 [tools](tools.md)。
- 经典代码用粒子池和路径函数，见 [processes](processes.md#粒子的规矩)。
- 与旋转有关的计数跟转角走，不跟时间走，化学计量才不会错。

## 检查

- 拉近截图：能分清、没被挡、不发黑。
- 计数与看到的事件一致。
