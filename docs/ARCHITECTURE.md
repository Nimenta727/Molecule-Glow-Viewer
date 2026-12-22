# 架构与约定

第 2–7 节和第 10 节的编号与旧文件 `CONTRACT_4.3.0.md` 一致。代码注释里若仍写着 `CONTRACT_4.3.0 §N`，就是指本页第 N 节。

## 1. 总览

```text
经典版   src/ ──tools/build.mjs──▶ web/index.html ──▶ 桌面默认入口、Skill 资产
新平台   apps/viewer-web  apps/studio-web
            │
            ▼
         packages/（文档、格式、插件宿主、渲染、编辑）
            │
            ▼
         plugins/（结构、运动、模拟、机制、工坊、数据源）
桌面     desktop/  用 Electron 装下以上三个入口
```

| 目录 | 职责 |
|---|---|
| `src/`、`web/` | 经典版源码与生成的单文件网页。只改 `src/` |
| `apps/viewer-web/` | 新 Viewer：载入、界面、命令、播放器接线 |
| `apps/studio-web/` | Studio：制作界面、AI 命令接口 |
| `packages/core/` | 场景文档、可撤销的命令、时间线、生命周期 |
| `packages/schema/` | 场景、工程、资源、复合体的格式与校验，打包与升级 |
| `packages/plugin-host/` | 插件注册、工具描述、Studio 面板规矩 |
| `packages/render-three/` | Three.js 视口、墨线与光影、实例化、剖切 |
| `packages/studio-editor/` | 编辑会话、工程读写、草稿恢复 |
| `packages/legacy-compat/` | 旧版 `.glow` v1 的迁移 |
| `plugins/` | 官方插件与工具，见 [PLUGINS](PLUGINS.md) |
| `workshop/` | 工坊的场景包、目录和校验脚本 |
| `skill/` | 给人和 AI 的制作指南，附经典版网页 |

### 四种东西，不要混

| | 是什么 | 例子 |
|---|---|---|
| 资源 | 原始材料，带来源、哈希、授权，内容不可改 | 6ZPO 的 mmCIF |
| 插件/工具 | 可复用的功能，是受信代码 | 两态构象工具 |
| 作品 | 资源 + 工具配置 + 讲解，纯数据 | 呼吸链 |
| 主体 | 装载、编辑、播放、保存以上内容 | Viewer、Studio |

需要新画面时，先用现有工具配置；只有缺少算法时才新增工具，不为某个蛋白写专用插件。

### 文件格式

| 文件 | 内容 |
|---|---|
| `.glow` v1 | 经典版场景，单个 JSON，见 [SCHEMA](../workshop/SCHEMA.md) |
| `.glow` v2/v3 | 新平台场景，ZIP：`manifest.json`、`scene.json`、`assets/` |
| `.glow-project` | Studio 工程，可含多个场景，内嵌资源 |
| `.glowtpl` | 蛋白质模板：原文件加来源与授权 |

容量上限：整包 128 MB，单个资源 32 MiB，场景 JSON 2 MB，256 个条目。

## 2. 资源

实现：`packages/schema/resource.mjs`、`export-policy.mjs`。

- 用 `{ id, version, sha256 }` 引用。同一 ID 内容变了必须升版本。
- 变换、分析、播放都不得改写资源字节。
- 哈希不符就拒绝打开并说明，不自动修复。
- 类型有结构、预测结构（必须标“预测”）、密度图等。
- 授权不明的资源只能引用，不能嵌入发布的包。导出发布包时，可公开取得的资源改成带哈希的引用；没有来源的会阻止导出。

## 3. 工具

实现：`packages/plugin-host/tool-descriptor.mjs`、`tool-model.mjs`。插件激活时调用 `context.registerTool(id, descriptor)`。

| 描述符字段 | 作用 |
|---|---|
| `version`、`title`、`audience` | 精确版本；`view` 给 Viewer，`author` 给 Studio |
| `runtime` | `layer-v1`：画在结构上的一层；`player-v1`：自带时钟的播放器 |
| `parameters` | 运行时控件，带类型、范围、默认值 |
| `author` | 默认配置、字段列表、校验函数、预设 |
| `inputs` | 适用条件与需要绑定的对象角色 |
| `outputs`、`dependencies` | 产出与依赖 |
| `model.assumptions` | 模型假设，会显示在证据里 |
| `aliases` | 旧 ID |

规则：
- 工具里不写死 PDB 编号、链名、残基范围和讲解文字，这些属于作品配置。
- 校验失败要指出是哪一处，不能静默丢弃。
- 停用或缺少工具时，保留配置并说明，不降级成静态画面。

工具按功能族放在 `plugins/structure`、`plugins/motion`、`plugins/simulation` 里。

## 4. 作品

作品就是场景文档（`schemaVersion: 3`），没有单独的格式。

```jsonc
"tools": [{
  "id": "inst.1",
  "tool": { "id": "org.glow.tool.conformation-pair", "version": "1.0.0" },
  "config": { },                      // 由该工具自己校验
  "bindings": { "protein": ["node-id"] },
  "state": { }                        // 工具保存的运行状态
}],
"resources": [ ]
```

- 绑定用节点 ID。没有绑定时工具可以按名称给建议，并把结果写回作品。
- 已保存的 `presentation.navigation` 优先于工具配置里的步骤文字。
- 颜色、样式、表面、标注、光影等查看规则存在结构文件的 `provenance.viewerState`，用命令写，不要手造。
- `publication` 保存作者、授权、版本和派生来源。

## 5. 状态归谁管

| 状态 | 归属 | 保存 |
|---|---|---|
| 资源字节 | 资源 | 是，不可变 |
| 节点、变换、关键帧 | Core 文档 | 是，可撤销 |
| 工具配置 | `tools[].config` | 是，可撤销 |
| 播放时间、种子、参数历史 | `tools[].state` | 是，可重放 |
| 网格、粒子位置 | 渲染层 | 否 |

单位：场景坐标是米，分子坐标和测量是 Å，换算要写明。演示时间和模拟时间分开记录。同一种子和同一参数历史必须得到同样的结果。

## 6. 生命周期与失败

顺序：准备 → 创建 → 播放/跳转 → 保存 → 释放。准备阶段先暂存，全部就绪后一次写入场景；取消或失败不能留下一半。

| 情形 | 要求 |
|---|---|
| 资源缺失或离线 | 作品照常打开，标出缺了什么 |
| 哈希不符 | 拒绝该资源，保留原文件 |
| 工具缺失或版本不符 | 保留配置，说明缺哪个工具 |
| 结构不适用 | 报出具体原因，不污染作品 |
| 参数越界 | 拒绝，状态不变 |
| 取消、停用、换场景 | 释放全部资源和监听器 |

## 7. 旧包与旧播放器

- `plugins/mechanism-catalog.mjs` 把旧包的过程名映射到工具，并在打开时补上默认配置。
- `org.glow.legacy-process.*` 是旧 ID，作为别名保留；新作品写 `org.glow.tool.*`。
- ATP 合酶、KcsA、腺苷酸激酶三个播放器仍是 `player-v1`。结构编号、残基范围、文案已移进各自的 `config.mjs`，算法留在代码里。
- 场景 v2 打开时自动升级到 v3，只增不删；v2 软件打不开 v3。

## 8. 构象状态机

实现：`plugins/motion/conformation-machine.mjs`（时间）和 `conformation-set.mjs`（形状）。ATP 合酶和腺苷酸激酶使用它。

状态机回答“循环走到哪一步、结构在哪两个状态之间、走了多远、数了几圈”。它由一个相位时钟和一种剖面组成。改变速度等控制量会记入日程，并作废之后的记录，所以回放总能得到同一段历史。

| 剖面 | 用于 | 主要参数 |
|---|---|---|
| `rotary` | 周期转动，如 F1Fo | `speed`、`stageAt`（4 个递增分界）、`morph {start, span}`、`stepPhases`（5 个） |
| `oscillating` | 两态往复，如腺苷酸激酶 | `rate`、`lo`、`span`、`stages {low, high}` |

构象集给出每个状态的残基坐标：`cyclicStates` 用于几个相同亚基轮流换形状，`twoStateTargets` 用于一条链的开和合。再由 `displaceVertices` 移动画面。

接入新机制：选剖面并写常数 → 说明哪些链、怎么编号、哪部分作参考 → 把快照与几何合在一起。

限制：一台状态机只有一个相位；最长 120 示意秒，日程最多 1000 条。

## 9. 两套实现并存

迁移期间经典版是行为基线。改某个功能前，先找到两边的位置，不要写第三份。

| 功能 | 经典 | 新平台 |
|---|---|---|
| 下载与解析 | `src/data/` | `plugins/rcsb`、`plugins/structure/parser.mjs` |
| 选择语言 | `src/derived/selection-language.js` | `plugins/structure/selection.mjs` |
| 表示与表面 | `src/repr/` | `plugins/structure/representation.mjs`、`cartoon-mesh.mjs` |
| 渲染 | `src/view/` | `packages/render-three/` |
| 粒子与路径 | `src/sim/motion-kit.js` | `plugins/motion/` |
| 数据动画、动力学 | `src/sim/data-anim.js`、`cell-kinetics.js` | `plugins/simulation/` |
| 机制过程 | `src/sim/processes/` | `plugins/{atp-synthase,kcsa,adenylate-kinase}`、`plugins/simulation/works` |
| 场景包 | `src/pack/` | `packages/schema`、`packages/legacy-compat` |
| 命令接口 | `src/api/` | `apps/viewer-web/command-api.mjs`、`viewer-commands.mjs` |
| 嵌入授权 | `src/api/embed-permissions.js`（两边共用） | 同左 |

是否等价看 [feature-parity.json](feature-parity.json) 和 [parity](parity/README.md)，不要凭印象判断。

## 10. 前端分工

- Studio 负责制作，工具面板由描述符生成；Viewer 只挂 `view` 类工具。
- 分析功能做成面板（`packages/plugin-host/panels.mjs`）。面板只读结构，只能通过 `applyLook`、`annotate`、`addEvidence`、`placePart`、`setData` 写回。面板记录的证据只能是“推导”或“建模”，并写明方法。
- 默认画风是白底墨线。光影包只改外观，不改坐标和结论。

## 11. 安全边界

- 场景包和工坊内容不执行代码。显示包里的文字一律转义。
- 插件是随应用发布的受信代码，没有沙箱。
- 桌面版开启上下文隔离和沙箱，关闭 Node 集成；导航只允许自己的页面，外链交给系统浏览器。
- 网页嵌入要用户授权，见 [VIEWER_COMMAND_API](VIEWER_COMMAND_API.md)。
- 尚缺内容安全策略和完整的网络白名单，见 [STATUS](STATUS.md)。

## 12. 改代码时

1. `web/`、`skill/assets/`、`desktop/app/`、工坊各 `index.json` 是生成物，不要手改。
2. 迁移经典功能：先写纯逻辑，再写 `tools/<名>-parity.mjs` 让经典代码原样运行并逐项比较，最后接界面。
3. 有意与经典不同的地方写进模块 README。
4. 被 `docs/parity/numerical-baseline.json` 记录哈希的源码，改动后（包括注释）要用真实结构重跑基线。
5. 大数组用循环，不用展开参数。
