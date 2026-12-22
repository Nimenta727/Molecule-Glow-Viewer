# packages/plugin-host

管理插件的注册、激活和停用。它只接受应用自己提供的模块对象，不查找、不下载、也不执行外来脚本。

```js
import { createPluginHost } from './index.mjs';

const host = createPluginHost({ getScene, dispatch });
await host.activate({
  manifest: { id: 'example.import', version: '1.0.0', apiVersion: 1, dependencies: [], capabilities: ['importers'] },
  activate(context) {
    context.registerImporter('example', { parse: text => JSON.parse(text) });
    context.lifecycle.add(() => { /* 释放资源 */ });
  },
});
await host.deactivate('example.import');
```

## 插件清单

- `version` 必须是精确的 `x.y.z`，`apiVersion` 是 1。
- `dependencies` 写 `{ id, version, optional }`。必需依赖要先激活，被依赖的插件不能先停用。
- `capabilities` 可选：`importers`、`representations`、`services`、`players`、`panels`、`tools`。

## 激活时拿到的 context

| 成员 | 作用 |
|---|---|
| `registerImporter`、`registerRepresentation`、`registerService`、`registerPlayer`、`registerPanel`、`registerTool` | 注册能力，只能在激活期间调用 |
| `getService(name, version)` | 取其他插件的服务 |
| `scene.getSnapshot()`、`commands.dispatch()` | 读场景、提交编辑 |
| `signal`、`lifecycle.add()` | 取消信号、登记清理函数 |

激活失败会撤销全部注册并执行清理。停用时先移除注册，再调用 `deactivate`，最后按相反顺序清理。停用后再用 context 会报错。

## 工具

`context.registerTool(id, descriptor)` 注册一个能写进作品的工具。字段和规则见 [ARCHITECTURE §3](../../docs/ARCHITECTURE.md#3-工具)。

| 文件 | 作用 |
|---|---|
| `tool-descriptor.mjs` | 描述符的校验 |
| `tool-model.mjs` | 控件列表、参数校验、字段编辑，不涉及界面 |
| `tool-panel.mjs` | 生成输入控件 |

`host.listTools({ audience })` 按 `view` 或 `author` 过滤。`host.getTool(id)` 也认旧 ID。

## 播放器

播放器工厂可提供 `prepare({ loaded, parse, loadAccession, signal })` 异步准备坐标，再由 `create()` 返回实例。实例支持 `play`、`pause`、`seek`、`advance`、`snapshot`、`save`、`dispose`。播放器依赖的准备工作要么全部提交，要么不提交。

## Studio 面板

`panels.mjs` 规定分析面板能做什么：只读结构和选择，只能通过 `applyLook`、`annotate`、`addEvidence`、`placePart`、`setData` 写回。`setData` 最多 64 KB。

测试：`node --test packages/plugin-host/test/*.test.mjs`
