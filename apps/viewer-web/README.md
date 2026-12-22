# 新 Viewer

用来看结构和播放作品。使用方法见[根目录说明](../../README.md)，能力与限制见 [STATUS](../../docs/STATUS.md)，命令见 [VIEWER_COMMAND_API](../../docs/VIEWER_COMMAND_API.md)。

## 运行

```bash
npm ci
python -m http.server --bind 127.0.0.1 8000   # 在仓库根目录
```

打开 `http://localhost:8000/apps/viewer-web/`。要看分子，先启用“官方结构插件”。

| 地址参数 | 作用 |
|---|---|
| `?startup=skip` | 跳过启动动画 |
| `?work=<作品 id>` | 打开工坊里的作品 |
| `?embed=1` | 打开嵌入消息桥，仍需用户授权 |

## 主要文件

| 文件 | 职责 |
|---|---|
| `main.mjs` | 载入、界面和各模块的接线 |
| `scene-io.mjs` | 打开与保存场景、旧包迁移 |
| `command-api.mjs`、`viewer-commands.mjs` | 命令队列与命令实现 |
| `mechanism-runtime.mjs` | 播放器接线 |
| `view-panel.mjs` | “查看”和“视角”页 |
| `data-animation.mjs`、`process-panel.mjs`、`composition-panel.mjs`、`particle-flow.mjs` | 作品工具的运行面板 |
| `site-view.mjs`、`take-apart.mjs`、`sequence-bar.mjs`、`state-morph.mjs`、`membrane-view.mjs` | 结构分析与操作 |
| `ribosome-view.mjs`、`cell-view.mjs` | 核糖体与整个细胞的画面 |

`main.mjs` 已经过大，新功能请写成单独的模块再接进来。

## 约定

- 计算放在 `plugins/`，这里只做界面和接线。
- 载入先准备好全部内容再替换当前场景；失败时保留原场景。
- 用户做的外观改动要随场景保存，重开后一致。
- 插件停用后，保留配置和包内预览，并说明缺什么。

测试：`npm test`；界面改动另跑 `tools/viewer-*-check.cjs`。
