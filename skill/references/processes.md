# 经典过程动画

这里讲经典 Viewer 里用 JavaScript 写的过程，代码在仓库 `src/sim/processes/`。**新作品优先用[动画工具](tools.md)，不用写代码。**

## 基本形式

```js
myProcess: {
  evidence: { illustrative: ['粒子路径是示意'] },   // 必填
  caption: '谁（颜色）→ 做什么 → 结果',
  async setup(ctx) { /* 找位点、下载模板、建物体 */ },
  update(ctx, dt) { /* 每帧调用，dt 是秒 */ },
  dispose() { /* 可选：清理 */ },
},
```

- 预设里写 `process: 'myProcess'` 启用。
- `this` 是本次运行的实例，状态存在它上面。
- `setup` 完成后才会调用 `update`；`setup` 出错只显示提示，结构照常显示。
- 坐标是 Å，主轴是 +Y。转动部件转 `theta` 后，极角 φ 的点到 `φ − θ`。
- 这些文件是同一个对象字面量的片段。新文件要按顺序加进 `src/index.html.tpl`，见仓库 `src/README.md`。

## ctx

| 成员 | 作用 |
|---|---|
| `theta`、`speed`、`pace()` | 转角、转速、动画快慢（跟随模拟通量） |
| `allAtoms` | 残基点 `{ p, part, asym, seq, ent }` |
| `atomsOf(/正则/)`、`partGroups(/正则/)` | 按部件名取残基、取部件 |
| `ligands`、`hideLigand(L)` | 结构里的小分子；隐藏静态的那份 |
| `template('ATP')` | 下载小分子的理想构型 |
| `makeMol(tpl)`、`makeParticle(颜色, 半径, 名字)` | 生成分子、粒子 |
| `anim(obj, 秒, step(u, dt), next)` | 补间；秒为 `null` 时由 `step` 返回 true 结束 |
| `setConformations(g, keys)`、`setChainBlend(g, 链, 从, 到, w)` | 用残基的 `a.alts[key]` 做构象变化 |
| `markHot(点, 半径)` | 让附近残基发光，只在 `setup` 里用 |
| `counters` | `{ 名称: 数 }`，自动显示 |
| `membraneY` | 各层膜的高度 |
| `session` | 场景级的计时器、监听器，换场景自动清理 |
| `cell` | 实时模拟的状态 |

## 粒子的规矩

粒子不能凭空出现、闪一下或缩小消失，也不能穿过蛋白，并且都有名字。用 `src/sim/motion-kit.js`：

| 函数 | 作用 |
|---|---|
| `spPool(名字, 隔室, 区域, n)` | 溶液里的粒子池；`take()` 取一个，`give()` 还回去 |
| `shellRegion()`、`boxRegion()` | 粒子活动的区域 |
| `brownPath(A, B, 选项)` | 绕开蛋白的随机路径 |
| `travel(obj, 路径, 秒, 选项)` | 沿路径移动，返回 Promise |
| `labelObj(obj, 文字)`、`eventTag(文字, 位置)` | 名字标签、事件文字 |
| `FlowLayer` | 快放时的粒子流 |

典型的一步：从池里取底物 → `brownPath` 到位点 → `eventTag` 写出反应 → 产物沿路径离开 → 还给池。

随机数用 `rand()`（模拟）和 `randVis()`（布景），不要用 `Math.random()`。

## 模板：酶催化

```js
enzymeTurnover: {
  evidence: { illustrative: ['底物和产物的路径是示意'] },
  caption: '底物进入活性位点 → 变成产物 → 产物离开',
  async setup(ctx) {
    const site = ctx.ligands.find(L => L.comp === 'XXX');     // 位点用结构里的配体
    this.S = site.centre.clone(); ctx.hideLigand(site);
    this.D = this.S.clone().setY(0).normalize();              // 口袋朝外的方向，按实际改
    const [a, b] = await Promise.all(['底物代码', '产物代码'].map(ctx.template));
    this.sub = ctx.makeMol(a); this.pro = ctx.makeMol(b);
    ctx.markHot([this.S]); ctx.counters['产物'] = 0; this.t = 0; this.done = false;
  },
  update(ctx, dt) {
    this.t += dt * Math.max(0.1, ctx.speed);
    if (this.t >= 4) { this.t %= 4; this.done = false; }
    const t = this.t, out = this.S.clone().addScaledVector(this.D, 45);
    this.sub.visible = t < 2; this.pro.visible = t >= 2;
    this.sub.position.copy(out).lerp(this.S, ease(t));
    this.pro.position.copy(this.S).lerp(out, ease(t - 2.3));
    if (t >= 2 && !this.done) { this.done = true; ctx.counters['产物']++; }
  },
},
```

这是最小示例。正式作品要换成上面的粒子池和路径。

## 已有的过程

| 键 | 内容 |
|---|---|
| `atpSynthase` | 6ZPO；三条 β 链的真实构象循环，每圈 8 H⁺、3 ATP |
| `respiratoryChain`、`chloroplast` | 电子沿真实辅因子移动，带区室动力学 |
| `flagellarMotor` | 定子、转子和 H⁺，示意 |
| `kcsa` | 门控、渗透、阻断剂 |
| `translation` | 核糖体翻译，可加抗生素 |
| `cellCorner`、`wholeCell` | 细胞一角、整个细胞 |
| `auto` | 任意 PDB 编号：自动找膜和孔道 |

实现要点见 [architecture](architecture.md#5-过程与模拟)。

## 做随机模拟

1. 先写清要回答什么问题，每个问题对应一个控件和一条曲线。
2. 每个状态用真实结构，按保守区叠合，检查 RMSD；超过 2 Å 就查配对。
3. 路径用 `findChannel` 在真实坐标上算，把占位的分子也当障碍。
4. 速率先离线验证，和文献数值比，再写进代码。
5. 动画只是显示状态变化。时间只计实际模拟的部分。
6. 用 `__viewer.step(dt, n)` 步进上千次，把统计值和解析解比较，再看截图。
