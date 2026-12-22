# 运行环境

## 需要什么

- 新版 Chrome 或 Edge，支持 WebGL2。
- 能访问 `models.rcsb.org`、`data.rcsb.org`、`files.rcsb.org`（结构）和 `cdn.jsdelivr.net`（Three.js）。自动讲解和功能位点还要 `rest.uniprot.org`。
- 桌面版已内置 Three.js，并会缓存下载过的结构。

## 打开

| 要用 | 做法 |
|---|---|
| 经典 Viewer | 双击 `assets/index.html` |
| 工作台 `dev.html`、嵌入 | 必须用 http：在 `assets/` 里运行 `python -m http.server`，再打开 `http://localhost:8000/dev.html` |
| 新 Viewer、Studio | 用桌面版；或在仓库运行 `npm ci`，在根目录开本地服务器 |

看到分子、状态栏显示“完成”，说明正常。

## 用独立显卡

软件渲染也能看，但会卡，画面效果不能作为最终判断。

1. Windows 设置 → 系统 → 屏幕 → 显示卡，把浏览器设为“高性能”。
2. 浏览器设置里打开图形加速，重启浏览器。
3. 打开 `chrome://gpu`，`GL_RENDERER` 应是你的显卡，不是 Basic Render 或 SwiftShader。

还是卡：降低画质，关掉景深和环境光遮蔽，减少显示的部件。

## 断网使用

最简单的是桌面版：联网打开一次结构，之后断网可用。

经典网页版要自己准备：

1. 下载 `three@0.160.0` 的 `build/` 和 `examples/jsm/`，放到 HTML 旁边的 `three/`。
2. 把 HTML 里 importmap 的两个地址改成本地路径。
3. 用本地服务器打开，结构从面板“导入本地文件”载入。

动画里的小分子模板仍需联网。
