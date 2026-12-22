# 经典版源码

`src/` 是经典 Viewer 唯一的源。`web/index.html` 和 `web/dev.html` 由它生成，`skill/assets/` 和 `desktop/app/` 是副本，都不要手改。

```bash
node tools/build.mjs            # 生成 web/
node tools/build.mjs --check    # 检查 web/ 是否最新
node tools/sync-copies.mjs      # 生成并复制到 skill/assets/
node tools/check-copies.mjs     # 检查副本是否一致
cd desktop && node scripts/regress.mjs   # 回归测试
```

内部原理见 [architecture](../skill/references/architecture.md)。

## 怎么拼成一个文件

- `index.html.tpl` 里每行 `<!-- @include 路径 -->` 换成对应片段，**模板顺序就是代码顺序**。
- 所有片段共用一个作用域，互相直接可见，不需要 import。多数片段不能单独运行。
- `sim/processes/*.js` 是同一个 `PROCESSES` 对象的连续几段：第一个文件开头，`cell-corner.js` 结尾。
- `data/presets.js` 和 `pack/rules.js` 同时是真正的 ES 模块，工坊脚本会直接导入。
- 构建只做三件事：删掉相对路径的 `import` 行、行首的 `export `、`//!` 开头的注释行。不允许 `export default` 和 `export { … }`。
- 没被模板引用的 `.js` 或 `.css` 会让构建报错。

## 目录

| 目录 | 内容 |
|---|---|
| `core/` | 启动、场景会话、载入与清理 |
| `data/` | 预设、解析、下载 |
| `derived/` | 由坐标算出的内容：几何、分区、选择、孔道、口袋 |
| `repr/` | 表示：团块、示意、小分子、膜、拥挤背景 |
| `view/` | 渲染、镜头、标签、帧循环 |
| `sim/` | 动画、运动工具包、机制过程、区室动力学、数据动画 |
| `pack/` | 场景包规则、导入导出、工坊 |
| `ui/` | 面板、序列条、拆装、证据、图例、能量条 |
| `api/` | `window.glow`、嵌入授权 |
| `styles/` | 样式 |
| `dev.html` | 开发者工作台，原样复制 |

## 改代码

1. 只改 `src/`，运行 `node tools/sync-copies.mjs`，把生成结果一起提交。
2. 新片段放进对应目录，并在模板里按依赖顺序加一行。
3. 移动片段前，确认它的顶层代码不依赖后面才声明的变量。
4. 部分源码的哈希记在数值基线里，改动后要重跑，见 [parity](../docs/parity/README.md)。
5. 新功能优先做在新平台；经典版主要修错。
