---
name: fredtalk
description: 用 FredTalk 组件库把真人口播原片剪成横屏知识视频：中文字幕、重点强调、信息卡、章节过渡和金句大字。内置三套整片模板（人像与白卡交替、整幅原片加底部黑胶囊、白底分屏），也可以按编号点名 FredTalk 的单个组件。不用于竖屏短视频、配音合成或背景音乐。
---

# FredTalk 剪口播

FredTalk 是 Remotion 组件库，带一套口播剪辑流程。本技能告诉你怎么在用户电脑上装好它，再按用户选的模板或组件剪片。

## 准备

在支持公共缓存的 ReadyAgent 内，向 local_shell 的 skill_components 按需传 python、browser、ffmpeg，普通套件再传 remotion（4.0.515），使用三维套件时改传 remotion-three（4.0.451），需要本机转写时传 asr。Windows 混合工具选 bundled。优先复用 READYAGENT_REMOTION_MODULES 和 NODE_PATH，模型路径为 READYAGENT_WHISPER_MODEL。依赖版本匹配时跳过第 3 步的安装，在工程内输出，勿写公共缓存。其他客户端按以下流程执行。

先用随包提供的源码，用户不需要克隆仓库、注册或下载 ZIP。下面的相对路径都从技能目录开始。只在用户的剪辑工程内安装依赖和改写副本。

1. 从模板和口播选好编号，查 `runtime/index.json`。本版带 195 个组件的源码，覆盖三套模板点名的全部编号。其余预览不代表本地已安装。遇到没有源码的编号，先看本机已有的合法安装。仍缺失时说明具体缺口，用户点名时不要擅自替换。
2. 使用 Python 3.10+，例如 `python3 runtime/prepare.py "<工程内新目录>" T20o T12s`，可以一次传入多个编号。脚本校验并解出对应源码。已有副本直接复用，勿覆盖。查看对应目录的 components.json、入口及 DESIGN.md。旧场景按索引指定的源文件接入，需自己提供素材和组装时间轴。
3. 使用本机 Node.js 22+、FFmpeg 和 Chrome 或 Edge。按选定工程的 package.json 统一 React、Remotion 版本。在工程目录运行 `npm install --registry=https://registry.npmmirror.com --no-audit --no-fund`。复用本机浏览器时向 Remotion 传 `--browser-executable`。不要改全局源。依赖包的许可单独适用。
4. 通用套件已去掉原作者角标、音效与外部字体加载。字幕可用随包提供的得意黑及其 OFL 声明。旧场景使用时先检查字体、音效、角标、占位媒体和 staticFile 引用，改用系统字体、原声及用户素材。缺素材时说明，不要引用作者录屏。

## 剪片

- 用户选了整套模板：读 `references/templates/` 里对应的文件，按“提示词”一节的每一项执行（开场、人物、讲解卡、章节、录屏、字幕、强调、结尾）。
- 用户点名组件编号（如 T12k）：查 `runtime/index.json` 和对应源文件，按本条口播重写内容，不照搬作者示例里的文字和媒体。
- 画面上的字只用口播里说到的内容，不编数据；不裁脸，不用卡片挡脸；口误和多余停顿去掉；不加背景音乐，不配音。
- 原片是用户的，输出写到用户的工作目录，不改原片。

## 交付

成片 1920×1080，响度约 -16 LUFS。告诉用户实际用了哪些组件编号、哪些模板项没用上和原因、转写里拿不准的字。

## 来源

见 `ORIGIN.md`。代码为 MIT（`LICENSE`）；字体和第三方素材按各自许可。
