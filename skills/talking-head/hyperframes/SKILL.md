---
name: hyperframes
description: 用 HyperFrames（HTML + GSAP）把真人口播原片剪成横屏视频：字幕、名条、数字动画、信息卡和转场。内置三套整片模板（知识口播·浅色纸感、录屏教程·暗色科技、观点快评·新闻包装），也可以点名 HyperFrames 的单个组件。不用于配音合成或背景音乐。
---

# HyperFrames 剪口播

`upstream/` 是 HyperFrames 官方 Skill 原文（Apache-2.0）。先读 `upstream/hyperframes/SKILL.md`，按它的流程做；组件目录用 `upstream/hyperframes-registry/`。

## 准备

- 需要 Node.js 22 以上和 FFmpeg。CLI 用官方方式运行：`npx hyperframes@0.10.33 ...`。
- 运行时设置环境变量 `HYPERFRAMES_NO_TELEMETRY=1`、`DO_NOT_TRACK=1`，不运行 `hyperframes events` 或任何上报命令。预览服务用完关掉。
- 中文字体用系统自带的苹方或冬青黑体（Windows 用微软雅黑）。

## 剪片

- 用户选了整套模板：读 `references/templates/` 里对应文件，按“提示词”一节逐项执行，配色、开场、人物、讲解卡、字幕、转场、结尾都照模板。
- 用户点名组件（如 lt-dark-card、count-up）：先查组件的 `registry-item.json`，用 `npx hyperframes add <名称>` 或从官方源码复制后改。
- 讲解卡和字要足够大，手机上能看清；画面上的字只用口播里说到的内容，不编数据；不挡脸；口误和多余停顿去掉；不加背景音乐，不配音。

## 交付

成片 1920×1080，响度约 -16 LUFS。列出实际用到的组件和没用上的原因。

## 来源

见 `ORIGIN.md`。
