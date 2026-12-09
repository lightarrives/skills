// 示例：首页首屏（银河）、算力页首屏（粒子球）、子页面首屏（节点网络）怎么接入。
// 组件路径按你的项目调整；图标放在 public/logos/ 下，必须是透明底。
// Next.js App Router 里，这个文件可以是服务端组件，Galaxy / Globe / Net 自带 "use client"。
import { Galaxy, type GalaxyNode } from "../components/Galaxy";
import { Globe, type GlobeLogo, type GlobeSpotlight } from "../components/Globe";
import { Net } from "../components/Net";

/* ---------- 首页：银河里公转的 AI ---------- */

// r 是轨道半径（银河半径约 6），a 是初始角度（弧度），y 是离银盘的高度。
// 把天体错开在不同轨道和角度上，同一时刻屏幕上大约能看到一半。
// 没有透明底图标时用 mono（两个字母）占位。
const galaxyNodes: GalaxyNode[] = [
  { name: "Codex", logo: "/logos/codex.png", r: 3.0, a: 3.9, y: -0.3 },
  { name: "Claude Code", logo: "/logos/claude-code.svg", r: 5.0, a: 5.2, y: 0.2 },
  { name: "DeepSeek", logo: "/logos/deepseek.svg", r: 4.3, a: 2.7, y: 0.3 },
  { name: "Qwen", logo: "/logos/qwen.svg", r: 2.6, a: 0.2, y: 0.25 },
  { name: "Hermes", mono: "He", r: 3.4, a: 1.5, y: -0.2 },
];

export function HomeHero() {
  return <section className="hero gx-hero">
    {/* avoid 指向文案容器：天体和星球经过文字时自动隐去，星流在文字一侧压暗 */}
    <Galaxy nodes={galaxyNodes} avoid=".hero-copy" />
    <div className="wrap gx-copy-wrap">
      <div className="hero-copy">
        <p className="gx-kicker">助力个人和企业</p>
        <h1 className="gx-title">
          <span className="lead-in">选好模型、装好工具，</span>
          <span className="peak gt">用好 AI</span>
        </h1>
        <p className="lead">一键装好 Codex 和 Claude Code，接入 62 家模型服务，跟着教程和直播课学会用。</p>
        {/* 导航里已经有下载入口时，这里不再放按钮。只放一个主按钮。 */}
        <div className="acts"><a className="btn p" href="#start">开始使用</a></div>
      </div>
    </div>
    <a className="gx-scroll" href="#next"><i />向下了解</a>
  </section>;
}

/* ---------- 算力 / 模型 API 页：粒子球 ---------- */

const globeLogos: GlobeLogo[] = [
  { name: "Claude", src: "/logos/claude.svg" },
  { name: "GPT", src: "/logos/gpt.svg" },
  { name: "Gemini", src: "/logos/google.svg" },
  { name: "DeepSeek", src: "/logos/deepseek.svg" },
  { name: "Qwen", src: "/logos/qwen.svg" },
  { name: "Kimi", src: "/logos/moonshot.svg" },
];

// 价格是示例，上线前换成真实报价。
const spotlights: GlobeSpotlight[] = [
  { logo: "/logos/claude.svg", kind: "文本 · 编程", name: "Claude Sonnet", desc: "200K 上下文", price: "合作价 7 折（示例）" },
  { logo: "/logos/gpt.svg", kind: "文本 · 推理", name: "GPT", desc: "128K 上下文", price: "合作价 8 折（示例）" },
];

export function ComputeHero() {
  return <section className="wrap chero">
    <div className="copy">
      <h1 className="page-title"><span className="gt ln">好模型，</span><span className="gt ln">不该那么贵</span></h1>
      <p className="lead page-lead">主流模型一个接口接入，按量计费，免月费。</p>
    </div>
    <Globe logos={globeLogos} spotlights={spotlights} />
  </section>;
}

/* ---------- 其他子页面：节点网络 ---------- */

export function SubpageHero({ title, desc }: { title: string; desc: string }) {
  return <section className="hero" style={{ height: 520, minHeight: 0 }}>
    {/* 节点集中在右侧，给左侧标题留出干净背景 */}
    <div className="net-bg"><Net side="right" /></div>
    <div className="wrap hero-copy" style={{ alignItems: "flex-start" }}>
      <h1 className="page-title gt">{title}</h1>
      <p className="lead page-lead">{desc}</p>
    </div>
  </section>;
}
