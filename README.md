# ReadyAgent 官方技能

当前目录共 11 个技能，覆盖生成 PPT、生成官网、AI 剪口播三个分类。

**生成 PPT**

- [baoyu-slide-deck](skills/presentation/baoyu-slide-deck/SKILL.md)
- [dashi-ppt](skills/presentation/dashi-ppt/SKILL.md)
- [huashu-design](skills/presentation/huashu-design/SKILL.md)
- [gorden-ppt-skill](skills/presentation/gorden-ppt-skill/SKILL.md)
- [ppt-master](skills/presentation/ppt-master/SKILL.md)
- [codex-ppt](skills/presentation/codex-ppt/SKILL.md)

**生成官网**

- [tech-site-motion](skills/web-design/tech-site-motion/SKILL.md)：带高级首屏动效的科技企业官网，附完整示例官网工程

**AI 剪口播**

- [FredTalk](skills/talking-head/fredtalk/SKILL.md) 包含三套模板所需的组件源码和部分其他组件。预览库未全部打包。
- [HyperFrames](skills/talking-head/hyperframes/SKILL.md) 包含 460 个条目的 HTML 入口。部分素材需要自备。
- [Viprasol](skills/talking-head/claude-video-editing-skills/SKILL.md) 包含人脸检测和人像分割模型。转写模型按需从国内下载。
- [MotionGit](skills/talking-head/motiongit/SKILL.md) 供桌面助手使用。个人模板和权限由用户本人通过官方服务获取。

旧技能已从当前目录和源码移除，可在 Git 历史中查阅。各技能完整源码、附属资源、来源及许可文件保留在独立目录中。

## 内容与发布

- `catalog/v1/skills.json`：稳定标识、名称、作者、标签、场景、提示词、来源和版本。
- `assets/skills/<SHA-256>/`：当前客户端使用的原始图标；保留文件名和字节。
- `examples/manifest.json`：示例提示词、预览和成品清单。外部视频及封面的 SHA-256 和大小记录在 `examples/external-media.json`。
- `examples/`：真实成品和预览资源，按需下载；不会在加载列表时下载全部成品。
- `scripts/build.py`：校验元数据、提示词对应关系、文件摘要、路径和完整性，构建确定性的版本化技能包。

```sh
python3 scripts/build.py --check
python3 scripts/build.py
```

构建结果位于 `_site/`。国内分发使用[阿里云技能目录](https://file.zbwork.cn/readyagent/skills/catalog/v1/skills.json)。已安装的旧版可能仍使用 GitHub Pages 备用地址，保留兼容站点。安装后优先复用本机已有工具。需要 Node 或 Python 依赖时，可仅在项目内设置 npm 的 `--registry=https://registry.npmmirror.com` 或 pip 的 `-i https://mirrors.aliyun.com/pypi/simple/`。外部模型、素材和服务仍受各自使用条件限制。

## 发布和恢复

以本仓库的提交、同版本清单和 Release 附件为准。PR CI 负责构建校验。维护者直接从本地已提交的版本构建，核对外部媒体和模型清单后，先发布带摘要的文件，再发布示例清单，最后更新技能目录。不要在客户端读取 Release。发布后核对 OSS 和 CDN，包含客户端使用的每小时时间参数和无参数请求。客户端还可能保留 24 小时本地目录。

- [05e57c3 版完整发布快照](https://github.com/lightarrives/skills/releases/tag/backup-skills-05e57c3) 保留源码和原始发布文件。维护者合并所有按文件名升序排列的密文分卷，使用 age 身份文件解密，在空目录解压后用 SHA256SUMS 和 files.json 核对。恢复时以目标提交重新构建，旧快照只提供摘要匹配的外部资源。不要将解密密钥或个人模板加入仓库。
- [Whisper 转写模型备份](https://github.com/lightarrives/skills/releases/tag/runtime-faster-whisper-small-536b0662) 保留 MIT 声明和未修改的模型文件。按发布说明合并权重，使用 Viprasol 技能的 `runtime/asr.json` 核对摘要与大小，再恢复到相同的国内地址。
- 新增或替换外部资源时，另存对应版本的备份，异地取回校验后再切换目录。已有 OSS 对象和缓存不充当唯一备份。

维护前请阅读 [贡献指南](CONTRIBUTING.md)。保留现有 code 和 skill_uuid；修改技能内容时提升版本，修改示例时同步摘要与提示词。当前页面的样式由客户端负责，资源仓库不携带页面布局代码。
