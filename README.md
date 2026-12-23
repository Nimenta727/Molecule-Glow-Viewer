# 分子光影 · Molecule Glow Viewer

用真实结构数据讲清楚分子怎么工作：看蛋白质结构，播放分子机制，制作并分享教学作品。

![呼吸链](docs/images/readme/viewer-respiratory-chain.png)

## 能做什么

- **看结构**：输入 PDB 编号，或打开本地 PDB/mmCIF。支持卡通、主链、团块、价键、表面等画法。
- **看细节**：选择、测量、拆装亚基、剖开；查看结合位点、氢键、界面接触。
- **看过程**：ATP 合酶转动、离子通过钾通道、呼吸链传递电子、核糖体翻译。
- **做作品**：在 Studio 里导入结构、配置动画、写讲解，导出为 `.glow` 文件。
- **交给 AI 做**：每一步都有命令接口，附制作指南。

画面里的内容标明是实验、推导、建模还是示意。这是教学和展示工具，不是分子动力学软件，科学内容尚未经专业审阅。

| ATP 合酶 | KcsA 钾通道 | 细胞一角 |
|---|---|---|
| ![ATP 合酶](docs/images/readme/viewer-atp-synthase.png) | ![KcsA](docs/images/readme/viewer-kcsa.png) | ![细胞一角](docs/images/readme/viewer-cell-corner.png) |

## 开始使用

**Windows**：从[发行页](https://github.com/Nimenta727/molecule-glow-viewer/releases/latest)下载 EXE，双击运行，无需安装。程序没有签名，系统可能提示风险。
默认打开经典版；从「工作区」菜单切换到新版 Viewer 或 Studio。

**浏览器**：下载源码后，在仓库根目录运行

```bash
npm ci
python -m http.server --bind 127.0.0.1 8000
```

| 入口 | 地址 |
|---|---|
| 新 Viewer | http://localhost:8000/apps/viewer-web/ |
| Studio | http://localhost:8000/apps/studio-web/ |
| 经典版 | http://localhost:8000/web/ |

改代码时用 `npm run dev` 代替上面第二条命令：保存文件后网页自动刷新，并恢复打开的内容和视角，见[新 Viewer 说明](apps/viewer-web/README.md#边改边看)。

第一次打开结构需要联网。在新 Viewer 里看分子，要先在“结构”页启用“官方结构插件”。

## 项目现状

最新发行是 0.13.0。新 Viewer 和 Studio 仍是迁移预览，经典版的部分功能还没有搬过来；所有画面只在软件渲染下检查过。详见[现状](docs/STATUS.md)和[路线图](docs/ROADMAP.md)。

## 目录

| 目录 | 内容 |
|---|---|
| [`apps/`](apps/viewer-web/README.md) | 新 Viewer 和 [Studio](apps/studio-web/README.md) |
| [`packages/`](packages/core/README.md) | 文档、格式、插件宿主、渲染等基础模块 |
| [`plugins/`](docs/PLUGINS.md) | 官方插件与工具 |
| [`src/`](src/README.md)、[`web/`](web/README.md) | 经典版的源码与构建结果 |
| [`desktop/`](desktop/README.md) | Windows 桌面版 |
| [`workshop/`](workshop/README.md) | 创意工坊 |
| [`skill/`](skill/README.md) | 给人和 AI 的制作指南 |
| [`docs/`](docs/README.md) | 全部文档 |

## 参与

- 投稿作品：见[工坊说明](workshop/README.md)。
- 改代码：先读[架构与约定](docs/ARCHITECTURE.md)，改完按[测试与发布](docs/RELEASE_VALIDATION.md)检查。

## 许可

代码采用 [Apache-2.0](LICENSE)，声明见 [NOTICE](NOTICE)。作品的许可写在各自的文件里；结构数据来自 RCSB PDB 等来源，请引用原始文献。
