# packages/core

场景文档的状态管理：校验、可撤销的命令、时间线、资源释放。没有界面，也不依赖 Three.js。入口是 `index.mjs`。

```js
const store = createDocumentStore(createDocument(assets, nodes, timeline));
const result = store.dispatch({ type: 'updateNode', id: 'n1', patch: { name: '新名字' } });
store.undo();
```

## 文档存储

| 方法 | 行为 |
|---|---|
| `getSnapshot()` | 当前快照，深度冻结 |
| `getRevision()` | 从 0 开始递增的版本号 |
| `dispatch(command)` | 返回 `{ ok, changed, revision }`；无效时返回 `{ ok: false, error }`，**不抛异常**，状态不变 |
| `undo()`、`redo()` | 返回格式相同；撤销后再编辑会清掉重做记录 |
| `subscribe(listener)` | 每次提交后调用 `(snapshot, { reason, revision })`；返回取消函数 |

命令：`addAsset`、`updateAsset`、`addNode`、`updateNode`、`removeNode`、`setTimeline`、`batch`。

- `batch` 整体校验、整体提交，只算一步撤销；不能嵌套。
- 删除节点会连同子节点和它们的时间线轨道一起删。
- 不能修改 ID 和类型。没有实际变化的编辑不进入历史。
- 创建存储时给的初始文档无效，会抛出 `DocumentValidationError`，带出错位置 `.path`。

## 单位

位置是米；变换是位置（3）、归一化四元数 XYZW（4）、正缩放（3）；时间是秒。关键帧时间必须严格递增并在时长之内。

测试：`node --test packages/core/test/*.test.mjs`
