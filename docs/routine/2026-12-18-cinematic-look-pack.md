# 2026-12-18 · 电影感·紫幕光影包接进新版 Viewer（原子填充表示 + 按原子部分上色）

## 起因
上一步的独立试验页（`demos/cinematic-dna/`）证明了参考图的画风能做；用户要求把它接进新版 Viewer，做成光影包。

## 做了什么
新版 Viewer 原来只能“一个残基一个球”、按残基上色，画不出“主链红、碱基米白”。所以这次分三层做：

1. **新表示“原子填充”（`spacefill`）**（`plugins/structure/representation.mjs`）
   - 每个重原子一个球，半径为范德华半径（Bondi 1964：C 1.7、N 1.55、O 1.52、P/S 1.8 Å）；去氢、去水，离子也画（1.8 Å）。
   - 一种颜色一层，每个球单独半径（`radii`），沿用现有的实例化球体绘制，Viewer 和 Studio 的“结构表示”菜单、部件表示菜单、`represent("spacefill")` 都能选。
   - 作者设为“隐藏”的残基不画。选择语言看不到的残基（例如没有磷酸的 5′ 端核苷酸）借用相邻同类残基的颜色，不会冒出一块异色。
2. **按原子部分上色**（新文件 `plugins/structure/atom-parts.mjs`，`apps/viewer-web/color-scheme.mjs`，`plugins/structure/look.mjs`）
   - 上色规则可加 `part`：`backbone`（核酸＝磷酸＋糖；蛋白＝N、CA、C、O）、`base`（碱基）、`sidechain`（侧链），按原子名判断。
   - 命令：`glow.color({target:"nucleic", part:"base", color:"#ead9b6"})`；随作品保存，校验不合法的 part。
   - 只有“原子填充”画得出；卡通、团块等按残基的表示不会因为 part 规则把整个残基染色。
3. **光影包“电影感·紫幕”**（`glow.cinematic-plum`，`plugins/structure/look-packs.mjs`）
   - 暗紫渐变幕布、粉色轮廓光、强环境遮蔽、景深、暗角，不描边。
   - 配色：其余金黄、蛋白紫 `#8f3fc4`、核酸主链红 `#c41f14`、碱基米白 `#ead9b6`。
   - 包里写明它是为 `spacefill` 做的（`style` 字段）：
     - Viewer“查看”页点这个包 → 光影、配色、表示一起换；
     - 命令 `glow.lookPack("glow.cinematic-plum", {recolor:true, restyle:true})`，不带选项时和以前一样只换光影；
     - Studio `studio.lookPack(...)` 默认连配色和表示一起换（`{restyle:false}` 不换表示）；
     - 作品存了这个包、又没存自己的表示时，Viewer 打开就用原子填充。
- 插件清单 `look-packs` 升到 1.1.0 并重建工坊插件索引；命令帮助、Skill 参考（`skill/references/studio_authoring.md`）同步。
- 新工具 `tools/look-pack-shot.cjs`：在真实 Viewer 里打开一个结构、套用光影包并截图（`SHOT_ZOOM` 拉近）。
- 截图：`docs/images/look-cinematic-plum.png`（全貌）、`docs/images/look-cinematic-plum-close.png`（近景），结构为 1KX5 核小体。

## 验证
- `npm test` 762 项全过（新增 `plugins/structure/test/spacefill.test.mjs` 6 项：原子部分判定、范德华半径、part 上色、隐藏、颜色规则校验、光影包内容）；`tools/check-feature-parity.mjs`、`tools/build.mjs --check`、`tools/check-copies.mjs`、`workshop/tools/validate.mjs` 通过。
- `representation.mjs` 改了，所以按 docs/parity/README.md 重跑了数值基线：只有源码哈希变了，数值结果完全一样。
- 真实浏览器（Chromium + SwiftShader 软件渲染）：Viewer 打开 1KX5 → 套用包 → 表示变成 spacefill、配色正确、无页面错误；Studio 同样通过。1KX5 的原子填充构建约 70 ms（Node）。
- 原有的一处单测把 `spacefill` 当成“不支持的表示”来测，现在改成用一个真的不存在的名字。

## 没做到的（如实）
- 光影是屏幕空间的近似（深度差估算的环境遮蔽、景深），比独立试验页里的 GTAO 略平；参考图那种离线渲染的通透感做不到。
- 离子没有被任何规则选中时，用链的默认色（截图里的青色小球）；选择语言目前选不到离子。
- 没在真实显卡上测性能：每个原子约 200 个三角形（墨线风格下再加一层外壳），核糖体级别（十几万原子）可能会卡。
- 面板上的光影按钮只在点击时高亮；用命令套用包时，面板里仍高亮“默认墨线”，直到下次打开面板（以前就是这样）。

## 下一步
1. 在有独显的电脑上看帧率；大结构给原子填充做细节分级（远处用更少面的球）。
2. 让选择语言能选离子 / 配体（`ions`），好给它们单独上色。
3. 做“多份拷贝摆放”，拼一段染色质纤维的镜头，更接近参考图。
