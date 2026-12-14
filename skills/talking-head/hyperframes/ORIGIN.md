# 来源

- 上游：https://github.com/heygen-com/hyperframes ，提交 `1ccf052187333196ec95fbfea80356e99970173c`，CLI 0.10.33。
- `upstream/` 为上游 `skills/` 目录的适配副本，许可见 `LICENSE`（Apache-2.0）。
- `references/templates/` 下三套整片模板由 ReadyAgent 用 HyperFrames 组件拼成，出自往期口播成片的版式。

## ReadyAgent 国内分发适配

runtime/sources.zip 从上述版本 registry 提取 460 个条目的 HTML、条目清单和部分配套源码，保留 Apache-2.0 许可和 Caveat 字形的 OFL。移除内嵌图像。解出时可将匹配的脚本地址指向项目已安装的 npm 包。第三方脚本、媒体和其他字库未随包再分发。

2026.12.14.1。npm 锁文件通过 registry.npmmirror.com 安装，禁用安装脚本。FFmpeg 和 ffprobe 从国内镜像的 ffmpeg-static/b6.1.1 下载，分别校验压缩包和二进制。转写依赖使用 Python 3.12 对应平台的 wheel 哈希清单，通过华为云 PyPI 镜像安装。模型复用 Viprasol 的国内 OSS 清单及其来源与许可证。各项依赖仍适用各自的许可，未将第三方二进制加入技能包。
