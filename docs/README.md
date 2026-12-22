# 文档

| 想知道 | 看这里 |
|---|---|
| 现在能做什么、有哪些限制 | [STATUS](STATUS.md) |
| 接下来做什么 | [ROADMAP](ROADMAP.md) |
| 代码怎么组织、数据格式和接口约定 | [ARCHITECTURE](ARCHITECTURE.md) |
| 有哪些插件和工具、怎么新增 | [PLUGINS](PLUGINS.md) |
| `window.glow` 命令和网页嵌入 | [VIEWER_COMMAND_API](VIEWER_COMMAND_API.md) |
| 怎么测试、打包、发布 | [RELEASE_VALIDATION](RELEASE_VALIDATION.md) |
| 在有独立显卡的电脑上验收 | [ACCEPTANCE_GPU_PROMPT](ACCEPTANCE_GPU_PROMPT.md) |
| 与经典版的数值对照 | [parity](parity/README.md) |
| 机制的科学依据 | [science](science/README.md) |
| 过去发生了什么 | [HISTORY](HISTORY.md) |

场景包格式见 [workshop/SCHEMA](../workshop/SCHEMA.md)，制作指南见 [skill](../skill/SKILL.md)。

## 写文档的规则

1. 每件事只写在一个地方，别处用链接。
2. 现状写进 STATUS，计划写进 ROADMAP，做完的事追加到 HISTORY。不再新建逐步记录、交接或审计文件。
3. 数字会变的（测试数、插件数）只写在 STATUS。
4. 没验证过的写“未验证”，算出来的不写成测出来的。
5. 改完运行 `node tools/check-docs.mjs`，它检查全项目的文档链接。

`feature-parity.json`、`parity/`、`science/`、`validation/` 里的 JSON 和报告是测试要读的数据，不要手改。`releases/` 只放当前版本的发行说明，发布流程会读它。
