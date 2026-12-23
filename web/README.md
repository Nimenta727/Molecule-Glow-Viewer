# 经典版网页

单文件的经典 Viewer。`index.html` 和 `dev.html` 是**生成的**，要改请改 [`src/`](../src/README.md)。

双击 `index.html` 即可打开（Chrome 或 Edge）。如果浏览器拦截请求，在本目录运行 `python -m http.server 8765`，打开 `http://localhost:8765/index.html`。`dev.html` 是开发者工作台，必须用这种方式打开。

在线版：<https://nimenta727.github.io/molecule-glow-viewer/>

| 参数 | 例子 |
|---|---|
| `pdb` | `?pdb=4HHB` |
| `preset` | `?preset=鞭毛马达` |
| `ws` | `?ws=official/official.kcsa`，打开工坊场景 |
| `seed` | `&seed=7`，固定随机数 |
| `q` | `&q=low`、`medium`、`high` |

需要联网：RCSB（结构）、jsDelivr（Three.js）、UniProt（功能注释）。断网使用的办法见 [setup](../skill/references/setup.md)。
