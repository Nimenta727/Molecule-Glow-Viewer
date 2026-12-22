# 桌面版（Windows）

用 Electron 打包的便携程序，当前版本 0.13.0。包含经典 Viewer、新 Viewer、Studio 和开发者工作台。默认打开经典版，从「工作区」菜单切换。

比网页版多出的好处：Three.js 和官方工坊目录已内置；下载过的结构会缓存，断网也能再打开。

## 下载

从[发行页](https://github.com/Nimenta727/molecule-glow-viewer/releases/latest)下载 `MoleculeGlow-0.13.0-win-x64.exe`，双击运行。程序没有签名，系统可能提示风险。第一次打开某个结构仍要联网。

「帮助 → 版本与构建」显示版本、源码提交和内容哈希。

## 从源码运行

```bash
npm ci
npm ci --prefix desktop
npm start --prefix desktop
```

打包：`npm run dist --prefix desktop`，结果在 `desktop/dist/release/`。文件名带 `-worktree` 表示源码有未提交的改动。完整流程见[测试与发布](../docs/RELEASE_VALIDATION.md)。

## 文件

| 文件 | 作用 |
|---|---|
| `main.js` | 窗口、`app://` 协议、网络请求 |
| `platform-shell.cjs` | 入口、菜单、版本信息 |
| `response-cache.cjs` | 结构缓存 |
| `network-policy.cjs` | 导航与外链规则 |
| `preload.js` | 给页面的 `window.glowDesktop` |
| `smoke-runner.cjs` | 自动测试用，平时不启用 |
| `scripts/sync.js` | 复制网页和 Three.js |
| `scripts/package-platform.cjs` | 打包 |
| `scripts/regress.mjs` | 经典版回归测试 |

`licenses/` 是第三方许可原文，会随程序一起打包，不要修改。

## 缓存与网络

- 坐标优先读缓存；名称和注释优先联网，断网时读缓存。
- 单个资源最多 64 MiB，30 秒超时，同时最多写 8 个，总量 2 GiB。
- 写完并校验后才生效；超限、中断或清缓存不会留下坏文件。
- 外链只放行 http/https，用系统浏览器打开。

Electron 33 已停止安全更新，见 [STATUS](../docs/STATUS.md)。

## 经典版回归测试

```bash
cd desktop
node scripts/regress.mjs            # 与 regress/baseline.json 比较
node scripts/regress.mjs --accept   # 确认结果正确后更新基线
```

依次打开 6 个固定场景，检查内容数量、动画计数、资源是否释放，并截图。载入失败、数量变化或泄漏算不通过；帧率下降只警告。

## 调试用的环境变量

| 变量 | 作用 |
|---|---|
| `GLOW_PAGE` | 启动页：`viewer.html`、`studio.html`、`dev.html` |
| `GLOW_QUERY` | 地址参数，如 `?pdb=1K4C` |
| `GLOW_DEVTOOLS=1` | 打开开发者工具 |
| `GLOW_SMOKE=25` | 25 秒后打印报错、截图并退出 |
| `GLOW_SMOKE_JS`、`GLOW_SHOT` | 运行测试脚本、保存封面图 |
