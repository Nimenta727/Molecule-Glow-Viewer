# 创意工坊

浏览、打开和分享分子场景。在 Viewer 或 Studio 里点“工坊”进入。

| 分区 | 内容 |
|---|---|
| 静态作品 | 只看结构和讲解，不会动 |
| 作品 | 带动画，演示作用原理 |
| 资源 | 登记过来源、授权和哈希的结构；需要时从来源下载并核对 |
| 插件 | 官方插件的清单与开关 |
| 我的模板 | 你自己电脑上的结构文件 |

前两区按机理、蛋白质、局部系统、细胞分类，内容来自官方和社区。

## 投稿

1. 做好场景并导出 `.glow`：
   - 经典版：点“导出场景”，或按 [SCHEMA](SCHEMA.md) 手写。
   - Studio：在“发布”页填写信息、通过检查后导出。
2. 提交，二选一：
   - 打开[投稿页面](https://github.com/Nimenta727/molecule-glow-viewer/issues/new?template=submit-scene.yml)，把 `.glow` 压缩成 `.zip` 上传。机器人检查后生成合并请求。
   - 把文件放进 `workshop/community/packs/<id>.glow`，自己提交合并请求。
3. 检查通过、维护者合并后，几分钟内出现在社区里。

要求：

- 文件名与 `id` 一致，`id` 不能以 `official.` 或 `example.` 开头。
- 写作者名字；许可用 `CC-BY-4.0`、`CC-BY-SA-4.0` 或 `CC0-1.0`。
- 引用的结构和论文写进 `citations`。
- 只能有数据，不能带代码。
- 从别人的作品改来的，写 `derivedFrom`，许可要兼容。

更新作品：保持 `id`，把 `revision` 加 1。

## 评分、评论、举报

- 每个作品在 GitHub Discussions 有一个帖子，👍/👎 是评分，回复是评论。工坊每 6 小时同步一次。
- 社区作品可以举报。3 位不同用户举报后暂停展示，等维护者处理。

## 我的模板

保存原始结构文件和它的来源信息，不带动画，放在浏览器本地存储里。Viewer 和 Studio 在同一地址下共用。

- 可以从 PDB 编号取回、导入自己的文件，或打开别人给的 `.glowtpl`。
- 导入自己的文件时必须选择授权。选“不清楚”就只能自己用，不会进入发布的包。
- 别人的包里写的来源只当作“自称”，不会当成已核对。

## 安全

场景包里的内容不会被执行，文字会转义，数量和大小有上限。下载后核对 SHA-256，不符就不打开。

## 目录与维护

| 路径 | 内容 |
|---|---|
| `official/`、`community/` | 两个来源，各有 `packs/`、`covers/`、`index.json` |
| `official/resources/`、`official/plugins/` | 资源目录、插件目录 |
| `community/held.json` | 暂停展示的作品，删掉对应项即恢复 |
| `tools/` | 校验与生成脚本 |

各个 `index.json` 和封面都是生成的，不要手改。

```bash
node workshop/tools/validate.mjs           # 检查全部场景包
node workshop/tools/build-index.mjs        # 重建作品目录和封面
node workshop/tools/build-resources.mjs    # 重建资源目录
node workshop/tools/build-plugins.mjs      # 重建插件目录
node workshop/tools/export-presets.mjs     # 把经典版预设导出成官方场景包
```

合并到 main 后，GitHub Actions 会自动检查并重建。
