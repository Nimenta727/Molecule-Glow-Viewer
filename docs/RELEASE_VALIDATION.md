# 测试

需要 Node.js 20 或更高版本。命令都在仓库根目录运行。

## 1. 日常检查

```bash
npm ci
npm test                                  # 全部单元测试
node tools/check-docs.mjs                 # 文档链接
node tools/check-feature-parity.mjs       # 功能清单与证据
node tools/build.mjs --check              # web/ 与 src/ 一致
node tools/check-copies.mjs               # 各副本一致
node workshop/tools/validate.mjs          # 工坊场景包
```

`npm test` 里的 Skill 打包测试需要 git 仓库。

| 改了什么 | 另外要跑 |
|---|---|
| `src/` | `node tools/sync-copies.mjs`，再跑 `node tools/classic-regress.mjs`（要联网） |
| 机制或数值代码 | 对应的 `tools/*-parity.mjs`；被锁定的源码还要重跑基线，见 [parity](parity/README.md) |
| 界面 | 对应的 `tools/*-check.cjs`，并看 1440 和 560 像素宽的截图 |
| 插件清单 | `node workshop/tools/build-plugins.mjs` |
| 工坊内容 | `node workshop/tools/build-index.mjs` |

浏览器检查需要 Playwright（`npm install --no-save playwright` 和 `npx playwright install chromium`）。除下一节列出的以外都不在 CI 里，要手动跑。软件渲染的帧率不能代表显卡。

## 2. CI 里的浏览器检查

`platform.yml` 在单元测试之后运行：

```bash
node tools/fetch-smoke-structures.mjs --dir fixtures/structures   # 测试用的真实结构，不进 git
node tools/parity-numerics.mjs --fixtures fixtures/structures --output dist/parity-numerics.json
node tools/security-check.cjs            # 恶意坐标文件、新旧两版的嵌入授权
node tools/studio-smoke.cjs              # Studio 制作、保存、导出，再用新 Viewer 播放
node tools/original-view-check.cjs fixtures/structures dist/original-view
node tools/package-skill.mjs             # 打包并核对 Skill ZIP
```

- 用本机的 Chrome 代替 Playwright 自带的浏览器：设环境变量 `CHANNEL=chrome`。
- 测试用的结构有固定哈希。RCSB 改了文件就会失败，要人工确认，不能直接更新哈希。
- 输出都写到 `dist/`，不进 git。

## 3. 发布

合并到 `main` 后，`pages.yml` 自动更新在线版（经典版和工坊）。新 Viewer 和 Studio 没有在线版。Skill ZIP 由 `package-skill.mjs` 生成，版本号取自根目录的 `package.json`。

## 4. 结果怎么说

- 单元测试和真实浏览器里的检查是两件事，分别说明。
- 场景包校验通过只说明数据合法，不说明机制正确。
- 软件渲染通过不等于显卡验收通过。
- 同一种子能重放不等于科学上有效。
