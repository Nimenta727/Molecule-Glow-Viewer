# 测试与发布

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
| `src/` | `node tools/sync-copies.mjs`，再跑 `desktop/scripts/regress.mjs` |
| 机制或数值代码 | 对应的 `tools/*-parity.mjs`；被锁定的源码还要重跑基线，见 [parity](parity/README.md) |
| 界面 | 对应的 `tools/*-check.cjs`，并看 1440 和 560 像素宽的截图 |
| 插件清单 | `node workshop/tools/build-plugins.mjs` |
| 工坊内容 | `node workshop/tools/build-index.mjs` |

浏览器检查需要 Playwright（`npm install --no-save playwright` 和 `npx playwright install chromium`）。它们不在 CI 里，要手动跑。软件渲染的帧率不能代表显卡。

## 2. 桌面产物

下面用 PowerShell：

```powershell
npm ci --prefix desktop
node tools/fetch-smoke-structures.mjs --dir desktop/dist/smoke-structures

# 暂存目录
node desktop/scripts/package-platform.cjs --stage-only
node tools/platform-release-smoke.cjs --stage <上一步输出的目录> --fixtures desktop/dist/smoke-structures --output desktop/dist/gate-stage

# 真正的 EXE
node desktop/scripts/package-platform.cjs
$candidate = Get-Content desktop/dist/release/candidate.json | ConvertFrom-Json
$exe = Join-Path 'desktop/dist/release' $candidate.file
node tools/platform-release-smoke.cjs --exe $exe --fixtures desktop/dist/smoke-structures --output desktop/dist/gate-exe
node tools/security-smoke.cjs --exe $exe --live --output desktop/dist/gate-security
```

**六个运行案例**：经典默认入口、Studio 保存与导出、新 Viewer 打开本地结构、ATP 合酶、KcsA、腺苷酸激酶。
**四个安全案例**：恶意坐标文件、新旧两版的嵌入授权、联网缓存。

- 测试用的结构有固定哈希。RCSB 改了文件就会失败，要人工确认，不能直接更新哈希。
- 测试期间不允许联网补数据，也不能从仓库借模块。
- 同一个 EXE 的两套测试要先后运行，不要同时启动。

## 3. 发布

1. 更新 `desktop/package.json` 的版本。
2. 写 `docs/releases/desktop-v<版本>.md`。第一行是发行标题；发布流程必须有这个文件。
3. 上一版的说明要点并入 [HISTORY](HISTORY.md)，然后删除旧文件。
4. 更新 [STATUS](STATUS.md)。
5. 推送标签 `desktop-v<版本>`，或在 Actions 里手动运行 `desktop-release.yml`。

流程先跑完整检查（`platform.yml`），全部通过才建发行页，并附上 EXE、Skill ZIP、验证证据、`release-manifest.json` 和 `SHA256SUMS.txt`。标签必须与版本一致，源码必须没有未提交的改动。

EXE 没有签名，发行说明里要写明。没做到的事也要写。

## 4. 结果怎么说

- 源码测试、暂存目录、真实 EXE 是三件事，分别说明。
- 场景包校验通过只说明数据合法，不说明机制正确。
- 软件渲染通过不等于显卡验收通过。
- 同一种子能重放不等于科学上有效。
