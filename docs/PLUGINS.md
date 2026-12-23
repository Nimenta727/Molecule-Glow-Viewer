# 插件与工具

- **插件**是随软件发布的功能模块。清单在 `plugins/packages/*.json`，写明作用、用法、验证程度和限制；工坊“插件区”读的就是它。
- **工具**是能写进作品的动态功能，ID 为 `org.glow.tool.*`，配置格式见 [skill/references/tools.md](../skill/references/tools.md)。

编号 A1–E4 沿用旧的插件规划，代码注释里会引用。

## 1. 作品工具（8 个）

| ID（省略 `org.glow.tool.`） | 用途 | 类型 |
|---|---|---|
| `solution-particles` | 溶液里的粒子和定向流 | 图层 |
| `data-animation` | 用数据描述区室、反应、接力、转子，可带 pH 与膜电位 | 图层 |
| `stochastic-process` | 按速率随机发生的过程，如门控 | 图层 |
| `translation` | 由序列驱动的核糖体翻译，可加抗生素 | 图层 |
| `multi-process` | 几个过程并排运行，各有时钟和种子 | 图层 |
| `rotary-atpase` | 旋转 ATP 酶；预设牛 6ZPO、芽孢杆菌 6N2Y | 播放器 |
| `conformation-pair` | 两态开合；预设腺苷酸激酶、麦芽糖结合蛋白 | 播放器 |
| `channel-gating` | 四聚体通道门控（KcsA） | 播放器 |

## 2. 插件（26 个）

验证程度：**逻辑** = 单元测试；**真实数据** = 用真实结构或与解析解核对过；**浏览器** = 在真实浏览器里检查过（软件渲染）。没有一个在真实显卡上验收过。

### 资源

| 编号 | 插件 | 入口 | 验证 | 主要限制 |
|---|---|---|---|---|
| A1 | 预测结构与逐残基着色 `predicted-structures` | `color("confidence")` | 浏览器 | 只用合成置信度测过；没有 PAE |
| A2 | 体积数据 `density-maps` | 打开 `.mrc`/`.map`、`volume` | 浏览器 | 没有用真实 EMDB 文件测过 |
| A3 | 复合体登记 `complex-records` | `complex` | 真实数据 | 只有记录，没有编辑界面 |
| A4 | 外部数据源 `data-sources` | `source` | 真实数据 | 只有 RCSB 对真实服务验证过 |

### 渲染

| 编号 | 插件 | 入口 | 验证 | 主要限制 |
|---|---|---|---|---|
| B1 | 实例化与细节分级 `instancing` | `instances` | 浏览器 | 没有帧率数据；副本不能点选 |
| B2 | 体积叠加与切片 `volume-render` | `volume` | 浏览器 | 只有等值面和一张切片；不随作品保存 |
| B3 | 脂双层 `membrane-builder` | `membrane` | 浏览器 | 默认厚度 40 Å 未核对；没有脂质分子 |
| B4 | 硬件预算 `hardware-budget` | `benchmark` | 浏览器 | 没有任何真实显卡数据 |
| — | 光影包 `look-packs` | 查看页、`lookPack` | 浏览器 | 屏幕空间近似，只改外观 |
| — | 分子表面与静电 `molecular-surface` | Studio 分析页、`surface` | 浏览器 | 高斯近似；简化库仑，不是 APBS |

### 装配

| 编号 | 插件 | 入口 | 验证 | 主要限制 |
|---|---|---|---|---|
| C1 | 装配 `assembly` | `assemble` | 真实数据 | 位置是推导的，不证明该组合存在 |
| C2 | 膜蛋白插膜 `membrane-embedding` | `embed` | 真实数据 | 每份的位置是示意 |
| C3 | 组成规划器 `composition-planner` | `compose` | 逻辑 | 份数和半径由用户给，不是真实细胞数据 |

### 相互作用与分析

| 编号 | 插件 | 入口 | 验证 | 主要限制 |
|---|---|---|---|---|
| D1 | 相互作用证据 `interaction-evidence` | `interactions` | 真实数据 | 只看距离；没接数据库 |
| — | 界面接触 `interface-contacts` | Studio 分析页、`contacts` | 浏览器 | 没有角度判据 |
| — | 氢键与价键 `bond-details` | 查看页、`hbonds` | 浏览器 | 同上；一次最多 200 条线 |
| — | 组成与性质 `residue-composition` | Studio 分析页、`composition` | 浏览器 | 净电荷只是计数，不含 pKa |
| — | 周边残基 `residue-neighborhood` | 查看页、`neighborhood` | 浏览器 | 几何上的“附近”，不代表结合 |
| — | 文字标签 `residue-labels` | 查看页、`label` | 浏览器 | 标签不避让；最多 48 个 |
| — | 序列与二级结构 `sequence-structure` | Studio 分析页 | 浏览器 | 只读文件登记的二级结构 |
| — | 结构叠合 `structure-superposition` | Studio 分析页 | 浏览器 | 只用 Cα；高亮和表面不跟着移动 |

### 过程

| 编号 | 插件 | 入口 | 验证 | 主要限制 |
|---|---|---|---|---|
| D2 | 结合与解离 `binding` | `binding` | 真实数据 | 点粒子、完全吸收，教学级 |
| E1 | 膜转运体 `transporter` | 工具预设 | 真实数据 | 速率是教学数值，没有空间 |
| E2 | 沿轨道的马达 `motor` | 工具预设 | 真实数据 | 单头模型，位置只是计数 |
| E3 | 动态不稳定的丝 `filament` | 工具预设 | 真实数据 | 只有一条丝 |
| E4 | 反应网络 `reaction-networks` | 工具预设 | 真实数据 | 最多 16 个物种、96 个反应 |

E1–E4 是“随机过程”工具的预设，与解析解对照过，不是真实蛋白的参数。

暂缓：E5 空间扩散反应，E6 膜动力学与运输。

## 3. 其他内置模块

`plugins/rcsb`（下载结构）、`plugins/templates`（我的模板）、`plugins/workshop`（工坊客户端）、`plugins/shared`（共用校验）。这些没有单独的清单。

## 4. 新增或修改

**先问**：能不能用现有工具加配置做到？能就不写代码。

新增工具：
1. 写纯逻辑模块和测试；经典版有对应功能的，加对照脚本。
2. 写描述符并在插件的 `index.mjs` 注册，再加进 `plugins/mechanism-catalog.mjs`。
3. 固定步长运行，保证同一种子可以重放。
4. 在浏览器里检查保存、关闭、重开后结果一致。

新增插件清单：
1. 在 `plugins/packages/` 加 JSON，如实写 `status.level` 和 `status.limits`；`docs` 指向本页。
2. 运行 `node workshop/tools/build-plugins.mjs` 重建工坊插件目录。
3. 更新本页表格。

机制播放器还要有科学卡，见 [science](science/README.md)。
