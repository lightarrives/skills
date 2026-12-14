---
name: hyperframes
description: 用 HyperFrames（HTML + GSAP）把真人口播原片剪成横屏视频：字幕、名条、数字动画、信息卡和转场。内置三套整片模板（知识口播·浅色纸感、录屏教程·暗色科技、观点快评·新闻包装），也可以点名 HyperFrames 的单个组件。不用于配音合成或背景音乐。
---

# HyperFrames 剪口播

`upstream/` 是 HyperFrames 官方 Skill 原文（Apache-2.0）。上游用于参考时间轴和组件接口。下载和运行按下文操作。只从技能包取组件，不用 GitHub、jsDelivr、Google Fonts、npx 在线命令或 hyperframes add。

## 准备

首次准备依赖允许使用指定国内源。原片只在本机读取，禁止上传、调用付费服务或让用户手动装工具。后续剪辑仅使用本地文件。技能脚本的路径相对本技能目录，以下命令由助手执行，路径都加引号。

1. 先查 `runtime/index.json`。随包提供 460 个条目的源码和清单，缺失的媒体和字体见 missing。ReadyAgent 中用 local_shell，渲染和提取组件时指定 skill_components 为 python、browser、hyperframes、ffmpeg。转写时另指定 python、asr，Windows 混合命令使用 workspace_runtime 为 bundled。首次下载分步执行，每步 timeout_ms 设为 300000。使用宿主 Python 3.12 和 Node.js ≥22.19.0。桌面助手复用本机环境和已有 Chrome 或 Edge。优先使用专用无头浏览器。
2. 运行 `python3 runtime/tools.py "<工程>"`。自动准备锁定的 HyperFrames 0.10.33、GSAP 3.14.2、扩展依赖和 FFmpeg、ffprobe。ReadyAgent 自动复用本机只读公共缓存，其他桌面助手使用工程内 .readyagent-hf。已安装的旧版 ReadyAgent 如不支持这些组件，仍用 python、browser 和工程内缓存。不要手动写公共缓存。Windows 可用 python。记录输出的 node_modules、bin、browser 路径，供工程内命令使用。
3. 需要转写且没有现成可用的本地逐字稿时，单独执行 `python3 runtime/tools.py "<工程>" --asr`。把输出的 ASR packages 路径插入 Python 的 sys.path 首位。设 HF_HUB_OFFLINE=1、HF_HUB_DISABLE_TELEMETRY=1，使用 faster_whisper.WhisperModel(输出的本地模型路径, device="cpu", compute_type="int8", local_files_only=True)，transcribe 时开启 word_timestamps。禁止按模型名称联网找权重。对照用户提供的截图、文件名和口播上下文核对产品名和英文术语，勿把识别错误直接上屏。
4. 从模板挑选实际 ID，执行 `python3 runtime/prepare.py "<工程>/组件" count-up caption-pill-karaoke`。输出目录必须是工程的直接子目录且尚不存在。脚本会自动找到上一步的依赖。使用其他已有依赖时显式传 `--npm-root "<工程>/node_modules"`。退出码非零不得继续使用该次输出。先解决缺项，再解到新目录。不可自行实现 GSAP 或用普通字幕代替组件。
5. 读取 registry-item.json 和 HTML。含 template 的组件按 upstream/hyperframes/references/format.md 用 data-composition-src 挂载并注册时间轴。保留相对路径。缺失字体改用本机系统字体，移除不存在的字体引用。检查 CSS、脚本与媒体，确保只读本地素材。不要将父目录的依赖缓存打进交付工程。
6. 在工程内独立子目录编排成片，例如 film。执行 `python3 runtime/tools.py "<工程>" --offline -- render film -o "<工程>/成片.mp4" --workers 1`。复用缓存时可先传 --offline 检查。若权限或依赖阻塞，报告失败环节，不改走境外源，不将预览当作交付。

## 剪片

- 用户选了整套模板：读 `references/templates/` 里对应文件，按“提示词”一节逐项执行，配色、开场、人物、讲解卡、字幕、转场、结尾都照模板。
- 用户点名组件（如 lt-dark-card、count-up）：先查组件的 `registry-item.json`，从随包源码解出后在工程里改。
- 讲解卡和字要足够大，手机上能看清；画面上的字只用口播里说到的内容，不编数据；不挡脸；口误和多余停顿去掉；不加背景音乐，不配音。

## 交付

成片 1920×1080，响度约 -16 LUFS。列出实际用到的组件和没用上的原因。

## 来源

见 `ORIGIN.md`。
