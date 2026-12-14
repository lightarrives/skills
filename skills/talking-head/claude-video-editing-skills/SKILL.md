---
name: claude-video-editing-skills
description: Viprasol 视频剪辑技能合集，35 种适合真人口播的整片风格（上下分屏证据卡、整屏章节、新闻演播室、暖纸图文卡等），一句话换风格、局部精改，还能把剪好的样子存成自己的风格下次复用。不用于配音合成或背景音乐。
---

# Viprasol 视频剪辑技能

`video-studio/` 是上游 Video Studio 插件原文（MIT）。每种风格是 `video-studio/skills/<风格>/` 下的一个子技能，共用 `video-studio/skills/video-studio-core/` 的转写、剪辑和渲染引擎。

## 国内运行准备

支持公共缓存的 ReadyAgent 中，转写时向 local_shell 的 skill_components 传 python、asr、ffmpeg，渲染时传 python、browser、ffmpeg。Windows 混合工具选 bundled。优先使用宿主提供的只读依赖，转写模型使用 READYAGENT_WHISPER_MODEL 指定的目录。只为缺少的额外依赖使用工程虚拟环境。其他客户端按以下流程执行。

先复用本机工具和缓存。缺依赖时告诉用户用途，由助手在工程虚拟环境安装，不改系统配置。下列脚本从技能目录执行。

- 在虚拟环境使用 `python -m pip install -i https://mirrors.aliyun.com/pypi/simple/ faster-whisper playwright numpy Pillow`，人像跟踪或抠像按需加 mediapipe。需 FFmpeg 和 ffprobe。优先用 Playwright 已安装的 Chromium。只有系统 Chrome 或 Edge 时，为本次运行设置 `READYAGENT_VIDEO_BROWSER=chrome` 或 `msedge`，无需另下浏览器。
- 需要自动转写且没有已有转写或合适的本机模型时，运行 `python runtime/prepare.py asr`，将打印的目录作为 transcribe.py 的 `--model` 参数，设置 `HF_HUB_OFFLINE=1`。首次从国内 CDN 下载约 486 MB，按 SHA-256 校验。再次使用会复用，`--offline` 可禁止联网。
- 用 track.py 前运行 `python runtime/prepare.py face --offline`，用 matte.py 的 MediaPipe 抠像前运行 `python runtime/prepare.py matte --offline`。这两个模型随包提供。缓存冲突不覆盖，不自动改用其他模型、收费服务或第三方网盘。
- 上游文档中可选的第三方语音、音乐等模型另有授权，未打包。不要默认下载或调用。

## 怎么用

1. 先读 `video-studio/skills/video-studio-core/SKILL.md`，按它的要求装好依赖（Python、Whisper、FFmpeg、浏览器渲染）。首次联网安装前告诉用户用途。
2. 用户点名风格时，读对应风格目录的 `SKILL.md`、`theme.json`、`theme.css`，按它的版式和动效剪。没点名时，按内容从下表里推荐一套，说明理由。
3. 换风格时在同一工程里切换，保留剪点和原声；局部修改只动用户说的地方。
4. 用户要求“存成我的风格”时，按 core 里的说明保存，下次新会话可按名字调用。
5. 画面上的字只用口播里说到的内容，不编数据；不挡脸；口误和多余停顿去掉；不加背景音乐，不配音。

## 35 种风格

| 名称 | 目录 | 效果 |
|---|---|---|
| 上下分屏证据卡 | `video-studio/skills/split-proof/` | 上半屏放观点、数字和证据，下半屏放真人 |
| 整屏章节 | `video-studio/skills/chapter-pro/` | 长视频章节卡、名条和克制的镜头推进 |
| 新闻演播室 | `video-studio/skills/news-desk/` | 新闻快讯名条、滚动字幕和直播角标 |
| 暖纸图文卡 | `video-studio/skills/editorial-cards/` | 暖色纸面上放倾斜的画面卡和编辑式标题 |
| 杂志版式 | `video-studio/skills/frame-studio/` | 真人放进奶油色页面的圆角框里，像杂志排版 |
| 视频随笔 | `video-studio/skills/essay-mode/` | 纸面质感、荧光笔划重点、衬线标题 |
| 白板讲师 | `video-studio/skills/whiteboard-host/` | 真人在左侧，右侧像白板一样写出要点 |
| 学习笔记 | `video-studio/skills/highlighter-study/` | 字幕里的关键词用黄色荧光笔划出 |
| 数据讲述 | `video-studio/skills/data-story/` | 每个数字变成跳动的计数或柱状图 |
| 终端极客 | `video-studio/skills/terminal-tech/` | 字幕像在终端里逐字打出，代码注释式标注 |
| 瑞士海报 | `video-studio/skills/swiss-poster/` | 身后是大号左对齐的黑红字，国际主义排版 |
| 人后大字 | `video-studio/skills/depth-type/` | 一个巨大的标题字放在人物身后，随话题换 |
| 大字弹跳 | `video-studio/skills/bold-bounce/` | 每次两个大字弹出，节奏快的商务字幕 |
| 高级快剪 | `video-studio/skills/halo-cut/` | 紧凑跳剪、逐词字幕和推镜强调 |
| 开头钩子 | `video-studio/skills/hook-lab/` | 定格闪白、快推，让前 3 秒停住观众 |
| 金句卡片 | `video-studio/skills/quote-card-reel/` | 人物压暗，每句话做成一张安静的金句卡 |
| 倒数榜单 | `video-studio/skills/countdown-list/` | 大号排名数字逐个盖章出现 |
| 极简黑白 | `video-studio/skills/minimal-mono/` | 小写细字幕、慢推镜、褪色胶片感 |
| 柔和渐变 | `video-studio/skills/soft-gradient/` | 人物在大圆角框里，背景是缓慢流动的渐变 |
| 纪录片质感 | `video-studio/skills/doc-real/` | 遮幅画面、胶片调色、小号字幕 |
| 手机电影感 | `video-studio/skills/cinematic-phone/` | 手机素材调成电影色，加宽银幕遮幅 |
| 双语字幕 | `video-studio/skills/dual-subs/` | 上方原文逐词字幕，下方译文 |
| 手作剪贴 | `video-studio/skills/paper-cut/` | 胶带贴纸字幕和关键词贴纸 |
| 贴纸弹出 | `video-studio/skills/sticker-pop/` | 关键词做成贴纸盖在人物周围 |
| 漫画分格 | `video-studio/skills/comic-panel/` | 对话气泡字幕、网点和拟声字 |
| 复古拼贴 | `video-studio/skills/poster-pop/` | 人物身后的背景换成一张张复古海报 |
| 千禧铬字 | `video-studio/skills/y2k-chrome/` | 人物身后是亮面铬字和闪光 |
| 玻璃丝带 | `video-studio/skills/glass-ribbon/` | 发光的紫色玻璃丝带在人物前后流动 |
| 霓虹光环 | `video-studio/skills/neon-orbit/` | 人物头后有发光的青色光环和环绕光点 |
| 霓虹景别 | `video-studio/skills/neon-marquee/` | 按句切成远景、特写，配霓虹字 |
| 金光抠像 | `video-studio/skills/glow-cutout/` | 人物抠像加柔和金色光边，背景压暗 |
| 暗场网格 | `video-studio/skills/grid-stage/` | 背景变成黑色网格舞台和柔光 |
| 高能快闪 | `video-studio/skills/chaos-stack/` | 一次一个巨大单词、快推和音效 |
| 录像带 | `video-studio/skills/vhs-tape/` | REC 红点、时间码、串色和磁带噪点 |
| 录屏步骤 | `video-studio/skills/tutorial-steps/` | 录屏铺满画面，人像在角落，步骤逐个出现 |

## 来源

上游：https://github.com/viprasol-tech/claude-video-editing-skills ，提交 `1e0e2129d3d9f0801c0349e3543d459de41e9da9`。`video-studio/` 原样复制，许可见 `LICENSE`（MIT）。
