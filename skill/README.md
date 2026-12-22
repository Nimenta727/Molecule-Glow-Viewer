# 制作 Skill

教 AI 工具（Claude Code、Codex 等）用分子光影制作场景和开发插件。入口是 [SKILL.md](SKILL.md)。

## 安装

从[发行页](https://github.com/Nimenta727/molecule-glow-viewer/releases/latest)下载 Skill ZIP，解压后把 `molecule-glow-viewer` 文件夹放进技能目录：

- Claude Code：`~/.claude/skills/`
- Codex：`~/.codex/skills/`

也可以让工具直接读仓库里的 `skill/SKILL.md`。

## 内容

| 路径 | 内容 |
|---|---|
| `SKILL.md` | 入口：选路径、制作原则、交付检查 |
| `references/` | 按任务分的参考 |
| `assets/index.html`、`viewer.html` | 经典 Viewer，两份相同 |
| `assets/dev.html` | 开发者工作台 |

ZIP 只带经典 Viewer。用 Studio 做作品或开发插件，需要完整仓库或桌面版。

## 维护

- `assets/*.html` 是生成的，改 `src/` 后运行 `node tools/sync-copies.mjs`。
- `references/scene_packs.md` 与 `workshop/SCHEMA.md` 内容相同，要一起改。
- 参考文件里的链接只能指向 Skill 文件夹内部，否则打包失败。
- 打包：`node tools/package-skill.mjs`，要求没有未提交的改动。
