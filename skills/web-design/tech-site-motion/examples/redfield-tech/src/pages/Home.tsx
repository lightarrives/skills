import { Link } from "react-router-dom";
import { MarsScene } from "../scenes/MarsScene";
import { ProductShot, Contours } from "../components/Art";
import { cases, news, products, solutions, stats } from "../content/site";
import { usePageTitle } from "../lib/usePageTitle";

export function Home() {
  usePageTitle("极端环境自主巡视机器人");
  const featured = cases.slice(0, 3);
  return <>
    <section className="hero hero-home">
      <MarsScene preset="horizon" avoid=".hero-copy" />
      <div className="wrap hero-wrap">
        <div className="hero-copy">
          <h1 className="display">
            <span className="ln">让机器替人</span>
            <span className="ln hot">去最远的地方</span>
          </h1>
          <p className="lead">赤原科技为矿山、极地科考和地下工程制造自主巡视机器人。它们在没有路、没有信号的地方自己找路，把每一寸地形带回来。</p>
          <div className="acts">
            <Link className="btn p" to="/contact">预约现场演示</Link>
            <Link className="btn" to="/cases">看客户案例</Link>
          </div>
        </div>
      </div>
      <a className="scroll-hint" href="#stats"><i />向下</a>
    </section>

    <section id="stats" className="wrap stats">
      {stats.map(s => <div key={s.label}><b className="num">{s.value}<small>{s.unit}</small></b><span>{s.label}</span></div>)}
    </section>

    <section className="wrap sec">
      <div className="sec-head">
        <h2>三件产品，一条从现场到决策的链路</h2>
        <p>机器人负责走到现场，中继负责把数据传回来，地形平台负责把数据变成能做决定的结论。</p>
      </div>
      <div className="prod-grid">
        {products.map(p => <Link key={p.id} to={`/products#${p.id}`} className="prod-card">
          <span className="shot-frame"><ProductShot id={p.id} alt={p.name} /></span>
          <div className="prod-meta"><span className="model">{p.model}</span><h3>{p.name}</h3><p>{p.tagline}</p></div>
        </Link>)}
      </div>
    </section>

    <section className="band">
      <Contours seed={7} rings={12} className="band-bg" />
      <div className="wrap band-in">
        <div className="sec-head">
          <h2>先派机器人去的四种地方</h2>
          <p>每个方案都有已经落地的客户，下面的数字来自现场。</p>
        </div>
        <div className="sol-list">
          {solutions.map(s => <Link key={s.id} to={`/solutions#${s.id}`} className="sol-row">
            <span className="sol-scene">{s.scene}</span>
            <span className="sol-title"><b>{s.title}</b><small>{s.answer}</small></span>
            <span className="sol-res">{s.results.map(r => <span key={r.label}><b className="num">{r.value}</b><small>{r.label}</small></span>)}</span>
          </Link>)}
        </div>
      </div>
    </section>

    <section className="wrap sec">
      <div className="sec-head row">
        <h2>客户怎么用</h2>
        <Link to="/cases" className="more">全部案例</Link>
      </div>
      <div className="case-grid">
        {featured.map((c, i) => <Link key={c.id} to={`/cases/${c.id}`} className={`case-card${i === 0 ? " big" : ""}`}>
          <Contours seed={i + 3} className="case-bg" />
          <span className="case-ind">{c.industry} · {c.year}</span>
          <h3>{c.title}</h3>
          <p>{c.summary}</p>
          <span className="case-metric"><b className="num">{c.metric.value}</b><small>{c.metric.label}</small></span>
        </Link>)}
      </div>
    </section>

    <section className="wrap sec news-sec">
      <div className="sec-head row">
        <h2>最近的动态</h2>
        <Link to="/news" className="more">全部新闻</Link>
      </div>
      <ul className="news-list">
        {news.slice(0, 3).map(n => <li key={n.id}><time>{n.date}</time><span className="tag">{n.tag}</span><b>{n.title}</b></li>)}
      </ul>
    </section>

    <section className="cta">
      <MarsScene preset="dusk" meteors={false} />
      <div className="wrap cta-in">
        <h2>想看机器人在你的现场跑一圈？</h2>
        <p>告诉我们场景和地点，两周内安排一次现场演示。</p>
        <Link className="btn p" to="/contact">预约演示</Link>
      </div>
    </section>
  </>;
}
