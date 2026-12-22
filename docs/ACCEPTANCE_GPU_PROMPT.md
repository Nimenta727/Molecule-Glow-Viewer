# 真实显卡验收

项目至今没有在真实显卡上验收过。在一台有独立显卡的 Windows 电脑上打开 Claude Code（或其他能执行命令的 AI），把下面整段提示词发给它。它会安装、测试、测帧率并写报告。大约需要 10–30 分钟。

画面好不好看、动画顺不顺，要你自己看；提示词最后有清单。

```text
你是验收助手。目标：在这台有独立显卡的电脑上检查 molecule-glow-viewer，写一份如实的报告。你不负责修 bug。

【规则】
1. 不改仓库里的任何文件，不提交，不推送。某步失败就记下命令、退出码和关键输出，继续做后面能做的。
2. 不判断画面是否正确、流畅、好看，这些留给我。
3. WebGL 渲染器名字里有 SwiftShader、llvmpipe、Microsoft Basic Render 或 Software，就不是显卡验收，写在报告最前面。
4. 要装软件、改系统设置或需要管理员权限时，先问我。
5. 报告里不写账号、令牌和个人信息，不上传任何东西。
6. 用中文汇报；命令和报错保持原文。

【1. 机器】
记录系统、CPU、内存、显卡和驱动版本：Get-CimInstance Win32_VideoController | Select Name,DriverVersion
有两块显卡时记下来。确认 Node.js 20 以上和 git，缺了告诉我。

【2. 桌面版】（PowerShell）
$v = '0.13.0'; $base = "https://github.com/Nimenta727/molecule-glow-viewer/releases/download/desktop-v$v"
New-Item -ItemType Directory -Force desktop-release | Out-Null; Set-Location desktop-release
foreach ($f in "MoleculeGlow-$v-win-x64.exe", 'SHA256SUMS.txt', 'release-manifest.json') { Invoke-WebRequest "$base/$f" -OutFile $f }
Get-FileHash "MoleculeGlow-$v-win-x64.exe" -Algorithm SHA256
哈希与 SHA256SUMS.txt 不一致就停下告诉我，不要运行。
程序没有签名，系统拦截时让我自己点“仍要运行”。启动：
$env:GLOW_DEVTOOLS = '1'; Start-Process ".\MoleculeGlow-$v-win-x64.exe"
确认：
a) “帮助 → 版本与构建”的版本是 0.13.0，提交号等于 release-manifest.json 的 sourceCommit；
b) “工作区”菜单能切到新 Viewer 和 Studio；
c) 工坊的“插件区”有 26 个插件；
d) 在新 Viewer 打开任意结构，控制台运行 await glow.benchmark()，抄下 renderer、software、fps、budget、tier；
e) 关闭后能再次打开。

【3. 源码和单元测试】（回到上一级目录）
git clone https://github.com/Nimenta727/molecule-glow-viewer.git
cd molecule-glow-viewer
npm ci
npm ci --prefix desktop
npm install --no-save playwright@1.63.0
npx playwright install chromium
npm test
记录提交号（git rev-parse HEAD）、通过数和失败数，失败的贴出名字和报错。

【4. 显卡测试】
node tools/fetch-smoke-structures.mjs --dir desktop/dist/smoke-structures
node tools/gpu-acceptance.cjs --out gpu-acceptance-out
会弹出浏览器窗口，不要最小化或遮挡。结束后先看 gpu-acceptance-out/report.md 第一行：
- PASS：继续。
- FAIL：列出未通过的项、原因和截图，不要替它解释。
- NOT A GPU RUN：依次检查 chrome://gpu、显卡驱动、双显卡设置（给 Playwright 的 chrome.exe 选“高性能”）、是否在远程桌面里。改设置前先问我，每改一项重跑一次。

【5. 给我准备人工检查】
运行 npx --yes http-server . -p 8765 -c-1 并保持运行，告诉我这些地址：
http://localhost:8765/apps/viewer-web/index.html?startup=skip
http://localhost:8765/apps/viewer-web/index.html?startup=skip&work=official.atp-synthase.work
http://localhost:8765/apps/viewer-web/index.html?startup=skip&work=official.translation.work
http://localhost:8765/apps/viewer-web/index.html?startup=skip&work=official.respiratory-chain.work
http://localhost:8765/apps/studio-web/index.html

【6. 人工清单】原样放进报告，让我填“好 / 有问题 / 看不出来”
1. ATP 合酶：播放时中央柄和 c 环转动，ATP 和 H⁺ 计数增加，是否顺畅。
2. 翻译：核糖体剖开，tRNA 在位点间移动，肽链变长。
3. 呼吸链：能量步骤依次点亮，计数在走。
4. 打开 4HHB，在“查看”页逐个试卡通、主链、团块、价键，以及每个光影包。
5. 打开 1KX5，套用“电影感·紫幕”，转动是否流畅（0.13.0 桌面版没有这个包，用浏览器版）。
6. 打开 6N2Y，控制台运行 await glow.instances({copies: 2000})，转动和缩放是否流畅。
7. 打开 1K4C（勾选生物组装体），运行 await glow.embed({shape:{kind:'sphere',radius:1600},copies:400,seed:3})，通道朝向是否一致。
8. Studio：导入 4AKE，对 chain A 画静电表面，转动是否流畅；存两个镜头关键帧，播放是否平滑。
9. Studio 导出的作品，在 Viewer 里打开后是否一致。
10. 打开“整个细胞”，用了多久，能否打开。
11. 全程有没有闪烁、黑块、白屏或崩溃。

【7. 报告】写到 gpu-acceptance-out/ACCEPTANCE_REPORT.md：
结论一句话；机器；各步骤结果表；每个场景的帧率、三角形数和预算（取自 report.json）；人工清单；问题清单（现象、哪一步、证据文件）。
```

## 说明

- 帧率阈值（血红蛋白、ATP 合酶、呼吸链 30 fps，其余低于 15 fps 提醒）是经验值，不是标准。
- 结构按哈希校验。RCSB 更新了文件时作品会拒绝打开，这是设计行为，照实记录。
- 拿到报告后，把结论写进 [STATUS](STATUS.md)。
