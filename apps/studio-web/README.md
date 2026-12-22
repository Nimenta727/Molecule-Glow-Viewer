# Studio

用来制作作品：导入结构、配置工具、做动画、写讲解、导出和发布。

## 运行

与 [新 Viewer](../viewer-web/README.md#运行) 相同，地址是 `http://localhost:8000/apps/studio-web/`。

## 做一个作品

1. 从“文件”菜单导入 PDB/mmCIF，或从工坊的资源新建。
2. 在“外观”页用选择语言设定表示、颜色和表面。
3. 在“分析”页计算接触、组成、二级结构、叠合或静电，需要时记入作品。
4. 在“工具”页添加动画工具并配置。
5. 在时间线上保存关键帧和镜头。
6. 在“讲解”页写说明、证据和书签。
7. 在“发布”页填写作者与授权，运行检查，导出场景包。

| 文件 | 用途 |
|---|---|
| `.glow-project` | 继续编辑用，含全部场景和资源 |
| `.glow`（v3） | 分享用，在新 Viewer 打开；经典版打不开 |

编辑时自动在浏览器里留草稿，意外关闭后可以恢复。撤销记录不随工程保存。

## 主要文件

| 文件 | 职责 |
|---|---|
| `main.mjs` | 界面与各模块接线 |
| `studio-commands.mjs` | 给 AI 用的 `window.studio` |
| `process-log.mjs` | “过程”页，实时显示每条命令 |
| `tool-config.mjs` | 由工具描述生成配置面板 |
| `panel-host.mjs` | “分析”页的面板宿主 |
| `look-panel.mjs`、`publish-form.mjs`、`navigation-editor.mjs`、`outline-edit.mjs` | 外观、发布、导航、对象大纲 |

## 约定

- 每个改动都是可撤销的命令，不直接改文档。
- 新增工具或分析面板不需要改 Studio 界面，见 [PLUGINS](../../docs/PLUGINS.md)。
- “结构表示”菜单只影响当前视图，不写入作品；要写入作品，用“外观”页。

测试：`npm test`；界面改动另跑 `tools/studio-*-check.cjs`。AI 操作手册见 [studio_authoring](../../skill/references/studio_authoring.md)。
