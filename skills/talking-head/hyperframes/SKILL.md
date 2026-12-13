---
name: hyperframes
description: 用 HyperFrames（HTML + GSAP）把真人口播原片剪成横屏视频：字幕、名条、数字动画、信息卡和转场。内置三套整片模板（知识口播·浅色纸感、录屏教程·暗色科技、观点快评·新闻包装），也可以点名 HyperFrames 的单个组件。不用于配音合成或背景音乐。
---

# HyperFrames 剪口播

`upstream/` 是 HyperFrames 官方 Skill 原文（Apache-2.0）。先读 `upstream/hyperframes/SKILL.md`，按它的流程做；组件目录用 `upstream/hyperframes-registry/`。

## 准备

1. 先查 `runtime/index.json`。随包提供 460 个条目的 HTML 源码和清单，不要求用户从 GitHub 拉组件。源码中需要的外部文件列在 missing，预览可播放不表示原素材可再分发。
2. 在剪辑工程复用 Node.js 22+、FFmpeg、Chrome 或 Edge。没有工具包时运行 `npm install --prefix "<工程>" --registry=https://registry.npmmirror.com --no-audit --no-fund hyperframes@0.10.33 gsap@3.14.2`。只在本项目使用国内源。从工程调用已安装的 CLI，使用 `npx --no-install hyperframes`，不重新安装。设置 `HYPERFRAMES_NO_TELEMETRY=1` 和 `DO_NOT_TRACK=1`，不运行上报命令。
3. 在技能目录执行 `python3 runtime/prepare.py "<工程内新目录>" count-up caption-pill-karaoke --npm-root "<工程>/node_modules"`。替换为实际组件名。脚本校验后提取源码，把可匹配的 jsDelivr 脚本改成本机同版本依赖，列出缺失文件。已解出的目录直接复用。
4. 读取 registry-item.json 和 HTML。含 template 的组件需要在主页面用 data-composition-src 挂载，设置时长并注册主时间轴，参考 upstream/hyperframes/references/format.md。移动文件时同步处理本地脚本相对路径。检查所有外链、字体和媒体，使用用户素材、系统字体或许可允许的本机资源。不能保证匹配时明确说明，不能跳过校验或伪造成功。预览服务用完关掉。

## 剪片

- 用户选了整套模板：读 `references/templates/` 里对应文件，按“提示词”一节逐项执行，配色、开场、人物、讲解卡、字幕、转场、结尾都照模板。
- 用户点名组件（如 lt-dark-card、count-up）：先查组件的 `registry-item.json`，从随包源码解出后在工程里改。
- 讲解卡和字要足够大，手机上能看清；画面上的字只用口播里说到的内容，不编数据；不挡脸；口误和多余停顿去掉；不加背景音乐，不配音。

## 交付

成片 1920×1080，响度约 -16 LUFS。列出实际用到的组件和没用上的原因。

## 来源

见 `ORIGIN.md`。
