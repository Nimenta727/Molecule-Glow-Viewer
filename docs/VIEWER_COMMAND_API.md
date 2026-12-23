# Viewer 命令接口

新 Viewer 的页面里有 `window.glow`（版本 2.0.0）。命令返回 Promise，按顺序排队执行；一条失败不影响后面的。

```js
await glow.load({ pdb: '4HHB', assembly: true });
await glow.select('chain A and resi 8');
await glow.represent('cartoon');
const png = await glow.snapshot({ width: 1200 });
const pack = await glow.exportPack();
```

`glow.help()` 列出全部命令、已注册工具和它们的参数，**以它为准**。命令表的源码在 `apps/viewer-web/command-api.mjs`。经典版另有一套 `window.glow`，参数不完全相同。Studio 的接口叫 `window.studio`，见 [studio_authoring](../skill/references/studio_authoring.md)。

## 1. 命令

**载入与导出**

| 命令 | 用法 |
|---|---|
| `load` | `{pdb, assembly?}`、`{url}`、`{packText}` 或 `exportPack` 的结果 |
| `info` | 场景、插件、镜头、选择、播放状态 |
| `snapshot` | `{width}`，64–4096，返回 PNG |
| `exportPack` / `validatePack` | 导出场景包 / 检查场景包 |
| `source` | 从白名单数据源取数据：`{source, accession}` |

**选择与外观**

| 命令 | 用法 |
|---|---|
| `select` | 选择语言字符串，或 `{chainId, residueId}`；`"none"` 取消 |
| `represent` | `original`（按文件显示每个原子，单个结构的默认）、`cartoon`、`backbone`、`blob`、`functional`、`surface`、`spacefill` |
| `show` | `show("chain B", "backbone")`；还可用 `original`、`blob`、`ballstick`、`sticks`、`hidden`；`"reset"` 清除 |
| `color` | `color("chain")`、`color("chain A", "#e05a4a")`、`color("chain A", "hydrophobicity")` |
| `surface` | `surface("chain A", "electrostatic")`；还可用 `plain`、`hydrophobicity` |
| `lookPack` | `lookPack("paper.clean-white")`；`"none"` 恢复默认 |
| `label` | `label("chain A and resi 57", "催化残基")` |
| `clip` | `{enabled, depth, scope, aim}`，深度 -1 到 1 |
| `camera` | `"reset"`、`"orbit 90"`、`{focus: "chain A"}`、`{az, el, dist}`、`{position, target}` |

按原子部分上色只在 `spacefill` 下可见：`color({target: "nucleic", part: "base", color: "#ead9b6"})`。

**分析**

| 命令 | 用法 |
|---|---|
| `measure` | 两个选择得距离，三个得角度；`"clear"` 清除 |
| `sequence` | 返回各链序列；`{show}` 开关序列条 |
| `composition` | 残基组成与性质 |
| `contacts` | `{a, b, cutoff?}`，两部分的接触 |
| `neighborhood` | `{center, radius?}`，显示周围残基 |
| `hbonds` | `{part, kinds?}`，画氢键、盐桥、疏水作用 |
| `interactions` | 哪些成员互相接触 |

分析结果都是推导，不是实验结论。回包里的 `limits` 要一起转述。

**搭建与模拟**

`complex`、`assemble`、`membrane`、`embed`、`compose`、`instances`、`volume`、`binding`、`benchmark`。用途和限制见 [PLUGINS](PLUGINS.md)，参数见 `glow.help()`。

**播放**

```js
await glow.animate('play');
await glow.animate({ seed: 19, time: 0, step: 1 / 30, steps: 180 });  // 定步推进后暂停
await glow.animate({ parameters: { pH: 4 } });                         // 当前工具的参数
await glow.animate({ morph: 0.5 });                                    // 两态作品
```

同一种子和同样的步数得到同样的结果。

**日志**：`glow.log` 是最近 200 条命令；`glow.replay(log)` 重放。

没有迁移的经典命令：`style`（画风），以及 `sequence` 的功能位点参数。不支持的写法会报错，不会静默忽略。

## 2. 选择语言

```text
all  none  protein  nucleic  ligands  sele
chain A,B      resi 10-50,60     resn HIS
entity "名字"   entity "/正则/"   ligand HEM
within 5 of ligands
and  or  not  ( )
```

`chain` 和 `resi` 用作者编号；要用文件内部编号，写 `label_asym`、`label_seq`。目前不能单独选离子。

## 3. 嵌入网页

地址加 `?embed=1` 打开消息桥；开发时用 `?dev=1`，另外允许同源父页面。这只是启用，不等于授权。

```js
frame.contentWindow.postMessage({ glow: 'cmd', id: '1', cmd: 'camera', args: 'reset' }, viewerOrigin);
// 回应 { glow: 'reply', id: '1', ok: true, result } 或 { ..., ok: false, error }
```

| 权限 | 包含 | 规则 |
|---|---|---|
| 公开 | `help` 和就绪通知 | 不含场景信息 |
| 敏感读取 | `info`、`snapshot`、`exportPack`、`log`、`sequence`、`measure` | 用户单独允许 |
| 场景控制 | 其余命令 | 用户允许；只返回 `{accepted: true}` |
| 重放 | `replay` | 两种权限都要 |

- 新 Viewer 只接受 `https://nimenta727.github.io` 或开发模式的同源页面。经典版允许其他 HTTPS 页面在用户同意后控制，但不能读取。
- 授权绑定来源、窗口和当前场景。换场景、撤销或关闭页面后失效。
- 一次请求最多 256 KiB。
- 同源页面本来就能访问彼此内容，这个授权不是同源隔离。

代码：`src/api/embed-permissions.js`，两代 Viewer 共用。
