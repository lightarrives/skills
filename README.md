# ReadyAgent 官方技能

当前发布目录包含六个「生成 PPT」技能和一个「生成官网」技能，与客户端展示内容一致：

**生成 PPT**

- [baoyu-slide-deck](skills/presentation/baoyu-slide-deck/SKILL.md)
- [dashi-ppt](skills/presentation/dashi-ppt/SKILL.md)
- [huashu-design](skills/presentation/huashu-design/SKILL.md)
- [gorden-ppt-skill](skills/presentation/gorden-ppt-skill/SKILL.md)
- [ppt-master](skills/presentation/ppt-master/SKILL.md)
- [codex-ppt](skills/presentation/codex-ppt/SKILL.md)

**生成官网**

- [tech-site-motion](skills/web-design/tech-site-motion/SKILL.md)：带高级首屏动效的科技企业官网，附完整示例官网工程

旧技能已从当前目录和源码移除，可在 Git 历史中查阅。各技能完整源码、附属资源、来源及许可文件保留在独立目录中。

## 内容与发布

- `catalog/v1/skills.json`：稳定标识、名称、作者、标签、场景、提示词、来源和版本。
- `assets/skills/<SHA-256>/`：当前客户端使用的原始图标；保留文件名和字节。
- `examples/manifest.json`：七组提示词、逐页预览图与缩略图、成品文件（PPT 为 PPTX/PDF，官网为工程 ZIP）及 SHA-256。
- `examples/`：真实成品和预览资源，按需下载；不会在加载列表时下载全部成品。
- `scripts/build.py`：校验元数据、提示词对应关系、文件摘要、路径和完整性，构建确定性的版本化技能包。

```sh
python3 scripts/build.py --check
python3 scripts/build.py
```

构建结果位于 `_site/`。社区版优先读取[阿里云技能目录](https://file.zbwork.cn/readyagent/skills/catalog/v1/skills.json)，请求失败时使用 [GitHub Pages 技能目录](https://lightarrives.github.io/skills/catalog/v1/skills.json)。客户端缓存目录 24 小时。仅修改分类名称时，保留 `collection_version: 2` 和现有技能包版本。

PR CI 执行构建校验。合并到 main 后，等待 Deploy Pages 成功，再由维护者使用本地发布工具同步到阿里云 OSS。先同步技能包、图标和示例，再更新目录。发布完成后，从上面两个公开地址核对目录内容一致。如需发布引用新技能的[数字员工](https://github.com/lightarrives/agents)，请在两个地址都通过校验后进行。

验收时使用客户端访问的原始目录 URL。若 OSS 源站已更新，但下载域名仍返回旧分类，请在管理 `file.zbwork.cn` 的 CDN 控制台刷新该目录 URL，再用不带查询参数的链接复查。带版本参数的链接仅用于排查缓存。

维护前请阅读 [贡献指南](CONTRIBUTING.md)。保留现有 code 和 skill_uuid；修改技能内容时提升版本，修改示例时同步摘要与提示词。当前页面的样式由客户端负责，资源仓库不携带页面布局代码。
