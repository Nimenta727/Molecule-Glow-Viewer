# 新平台

新平台由新 Viewer、Studio 和插件组成，在仓库的 `apps/`、`packages/`、`plugins/`。本 Skill 只带经典 Viewer，要用新平台请取得[仓库](https://github.com/Nimenta727/molecule-glow-viewer)或桌面版。

仓库里的 `docs/STATUS.md` 写当前能力和限制，`docs/ARCHITECTURE.md` 写结构与规则，`docs/PLUGINS.md` 列出全部插件。与本文不一致时，以仓库为准。

## 概念

| 名称 | 是什么 |
|---|---|
| 资源 | 结构文件，带来源、授权和哈希 |
| 插件、工具 | 可复用的功能：动画、模拟、分析 |
| 作品 | 资源 + 工具配置 + 镜头 + 讲解，只有数据 |
| 模板 | 工坊里的静态作品，不带动画 |

呼吸链、线粒体这类是作品，不是插件。

## 文件

| 文件 | 用途 |
|---|---|
| `.glow` v1 | 经典场景包，JSON，见 [scene_packs](scene_packs.md) |
| `.glow` v2、v3 | ZIP，含原始坐标和哈希；由软件导出，不要手写 |
| `.glow-project` | Studio 工程，继续编辑用 |
| `.glowtpl` | 自己的结构模板 |

经典版打不开 v2、v3。新 Viewer 能打开 v1，但其中的经典过程只有找到对应播放器才会动。

## 从制作到发布

1. 在 Studio 导入结构，或从工坊资源新建。
2. 设外观，做分析，添加并配置工具，写讲解。随时可存成工程；编辑中会自动留草稿。
3. 在“发布”页填作者、授权、主题、简介、版本。
4. 运行发布检查。“问题”会挡住发布，“注意”和“说明”不会。
5. 导出场景包，用新 Viewer 重新打开核对。
6. 投稿：放进 `workshop/community/packs/<编号>.glow`，运行 `node workshop/tools/validate.mjs`。

更新时保持编号，版本加 1。改编别人的作品时填“派生自”，可选的授权会随来源收窄。

打开的作品缺少某个工具时，只有那部分不运行，原因写在诊断里。

## 命令接口

- 新 Viewer：`window.glow`。先运行 `glow.help()`，它列出命令和已启用的工具。完整说明在仓库的 `docs/VIEWER_COMMAND_API.md`。
- Studio：`window.studio`，见 [studio_authoring](studio_authoring.md)。
- 经典的 `style`（画风）在新版里没有，会报错。新版用 `lookPack`。
- 被其他网页嵌入时要加 `?embed=1`，并由用户授权。截图、导出、日志等是单独的权限；换场景后授权失效。

## 在仓库里开发

| 位置 | 内容 |
|---|---|
| `apps/` | 界面和接线 |
| `packages/` | 核心状态、格式、插件宿主、渲染、编辑器 |
| `plugins/` | 结构、数据源、动画、模拟 |
| `plugins/packages/*.json` | 插件清单，写明能力和限制 |
| `plugins/mechanism-catalog.mjs` | 受信任的工具列表 |

- 新分析做成 Studio 面板（`plugins/structure/panels/`），通过宿主给的接口写回。
- 新动画功能做成工具，步骤见 [tools](tools.md#新增一个工具)。
- 不要再写一套解析、时钟或状态管理。
- 带科学模型的机制要有科学卡 `scientific-card.json`：结构来源、假设、参数和单位、证据等级、限制、文献。

## 检查

```bash
npm test
node tools/check-feature-parity.mjs
node tools/check-docs.mjs
node tools/build.mjs --check
node tools/check-copies.mjs
node workshop/tools/validate.mjs
```

界面改动另跑对应的 `tools/*-check.cjs`，并看截图。桌面版要用打包出来的 EXE 验证。测试用带来源的真实坐标，不用编造的数据代替。
