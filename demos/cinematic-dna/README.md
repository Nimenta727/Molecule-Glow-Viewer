# 电影感 DNA（画风试验）

一个独立的试验页：每个原子一个球，DNA 主链红色、碱基米白、蛋白紫色，暗紫背景，带阴影和景深。

在仓库根目录运行 `python -m http.server 8765`，打开 `http://localhost:8765/demos/cinematic-dna/`。需要联网和 WebGL2。

| 参数 | 作用 |
|---|---|
| `?pdb=1AOI` | 换结构，默认 1KX5 |
| `&view=close` | 近景 |
| `&still=1` | 不自动旋转 |
| `&ui=0` | 隐藏面板 |

也可以在面板里打开本地 `.cif` 或 `.pdb`。

这种画风已经接进新 Viewer：在“查看”页选光影包“电影感·紫幕”，或运行

```js
await glow.lookPack('glow.cinematic-plum', { recolor: true, restyle: true });
```

本页保留作画风参考。它的环境遮蔽比正式版更细，两边的画面不会完全相同。
