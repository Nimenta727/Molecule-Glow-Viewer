---
name: molecule-glow-viewer
description: Create and edit molecular teaching scenes and trusted plugins in Molecule Glow Viewer, or use its bundled classic viewer for protein and mechanism demonstrations. Distinguish classic capabilities from the migrating Core-plus-plugin platform.
---

# 分子光影制作 Skill

用 Molecule Glow Viewer 制作分子结构场景、机制动画和可分享的作品，或为它开发插件。

## 先分清两套软件

| | 经典 Viewer | 新平台（新 Viewer + Studio） |
|---|---|---|
| 在哪里 | 本 Skill 的 [assets/index.html](assets/index.html) | 仓库或桌面版 |
| 适合 | 单文件演示、手写 v1 场景包、已有的经典机制 | 制作新作品、结构分析、新功能 |
| 命令 | `window.glow` | `window.glow`、`window.studio` |

两边功能不同，不能把一边有的当作另一边也有。新作品优先用 Studio。

## 选路径

| 任务 | 阅读 |
|---|---|
| 用 Studio 做作品 | [studio_authoring](references/studio_authoring.md) |
| 配置动画工具、新增工具 | [tools](references/tools.md) |
| 了解新平台的概念、发布、开发位置 | [platform](references/platform.md) |
| 手写经典场景包 | [scene_packs](references/scene_packs.md) |
| 把论文做成演示 | [paper_to_animation](references/paper_to_animation.md) |
| 查结构、小分子 | [structures](references/structures.md)、[small_molecules](references/small_molecules.md) |
| 调画面 | [style_guide](references/style_guide.md)、[parameters](references/parameters.md) |
| 改经典源码、写经典过程 | [architecture](references/architecture.md)、[processes](references/processes.md) |
| 环境、报错 | [setup](references/setup.md)、[troubleshooting](references/troubleshooting.md) |

## 先判断要做什么

- **只想让人看清结构**：做静态作品。结构、命名、配色、讲解、证据，不带任何动画。
- **要演示过程**：做动态作品，用已有的动画工具加配置。
- **缺少一种可复用的算法**：才新增工具。不要为单个蛋白写插件。

## 制作原则

1. **不编造。** 链名、残基号、小分子代码、PDB 编号都要查，不凭记忆写。不确定的写“待确认”。
2. **分清证据。** 实验坐标、推导、建模、示意要分开说明。分析结果是推导，要带上回包里的 `limits`。
3. **参数有单位，时间有说明，粒子有名字。**
4. **中间构象是插值，** 不能说成实测过程。重放一致不等于科学上正确。
5. **一个画面讲一件事。** 颜色只用来区分类别或表示数值，并说明含义。
6. **作品只有数据。** 包里不能带脚本。
7. **不手改生成文件：** `web/`、`skill/assets/`、工坊的 `index.json`。

## 交付前

1. 在真实浏览器里打开，看截图：分子可见、没有遮挡、标签不重叠。宽窗口和窄窗口都看。
2. 动画要确认计数在走、参数能调。没有报错不代表动画正确。
3. 导出，重新打开，确认颜色、镜头、讲解和参数都在。
4. 用脚本从原始坐标独立重算叠合、距离等几何结果。
5. 改了仓库代码，就运行 `npm test` 和对应检查。
6. 告诉用户：用了哪些结构、表达了什么、哪些是示意、哪些没验证。

发布、投稿、推送只在用户同意后做。
