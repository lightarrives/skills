# ReadyAgent 官方技能

当前发布目录包含六个 PPT 与演示技能和一个官网技能，与客户端展示内容一致：

**PPT 与演示**

- [baoyu-slide-deck](skills/presentation/baoyu-slide-deck/SKILL.md)
- [dashi-ppt](skills/presentation/dashi-ppt/SKILL.md)
- [huashu-design](skills/presentation/huashu-design/SKILL.md)
- [gorden-ppt-skill](skills/presentation/gorden-ppt-skill/SKILL.md)
- [ppt-master](skills/presentation/ppt-master/SKILL.md)
- [codex-ppt](skills/presentation/codex-ppt/SKILL.md)

**官网与网站**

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

构建结果位于 `_site/`，不提交生成物。客户端匿名读取 [技能目录](https://lightarrives.github.io/skills/catalog/v1/skills.json)、同站 `packages/`、`assets/` 和 `examples/`；目录 `collection_version: 2` 标识本次精选资源，避免旧目录恢复到客户端。

PR CI 只校验。main 推送或手动 Deploy Pages 才会发布。先发布 skills，再发布 [agents](https://github.com/lightarrives/agents)。不创建 Release 或标签。远端推送由仓库所有者执行。

维护前请阅读 [贡献指南](CONTRIBUTING.md)。保留现有 code 和 skill_uuid；修改技能内容时提升版本，修改示例时同步摘要与提示词。当前页面的样式由客户端负责，资源仓库不携带页面布局代码。
