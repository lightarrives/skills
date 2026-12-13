---
name: fredtalk
description: 用 FredTalk 组件库把真人口播原片剪成横屏知识视频：中文字幕、重点强调、信息卡、章节过渡和金句大字。内置三套整片模板（人像与白卡交替、整幅原片加底部黑胶囊、白底分屏），也可以按编号点名 FredTalk 的单个组件。不用于竖屏短视频、配音合成或背景音乐。
---

# FredTalk 剪口播

FredTalk 是 Remotion 组件库，带一套口播剪辑流程。本技能告诉你怎么在用户电脑上装好它，再按用户选的模板或组件剪片。

## 准备（第一次使用时）

1. 克隆上游仓库并固定版本：
   ```sh
   git clone https://github.com/njrhts2kvv-star/FredTalk.git
   cd FredTalk && git checkout 61064de4c3b9ae6fd8e01264d8e7231aafecb2b2
   ```
   已经有这个目录就直接用，不要重复克隆。
2. 官方组件包（章节过渡、数字狂跳、录屏聚焦等）不在仓库里。`library/member-packages.json` 列了 9 个 ZIP 的下载地址和 SHA-256，已经公开，不用登录。逐个下载到一个新目录，校验摘要，再导入：
   ```sh
   python3 scripts/assets.py import --zip <放 ZIP 的目录>
   ```
3. 读 `skills/fred-remotion-output/SKILL.md` 和 `DESIGN.md`，按上游说明安装 Node 依赖。

## 剪片

- 用户选了整套模板：读 `references/templates/` 里对应的文件，按“提示词”一节的每一项执行（开场、人物、讲解卡、章节、录屏、字幕、强调、结尾）。
- 用户点名组件编号（如 T12k）：用 `python3 scripts/catalog.py --id <编号> --full` 查用法，按本条口播重写内容，不照搬作者示例里的文字和媒体。
- 画面上的字只用口播里说到的内容，不编数据；不裁脸，不用卡片挡脸；口误和多余停顿去掉；不加背景音乐，不配音。
- 原片是用户的，输出写到用户的工作目录，不改原片。

## 交付

成片 1920×1080，响度约 -16 LUFS。告诉用户实际用了哪些组件编号、哪些模板项没用上和原因、转写里拿不准的字。

## 来源

见 `ORIGIN.md`。代码为 MIT（`LICENSE`）；上游字体、音效、图片按各自许可，其中新闻快闪包里有一条 GPL-3.0 快门音效，交付商用作品前提醒用户替换。
