import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MarsScene } from "../scenes/MarsScene";
import { ProductShot } from "../components/Art";
import { products, solutions } from "../content/site";
import { useHashScroll, usePageTitle } from "../lib/usePageTitle";

export function Products() {
  usePageTitle("产品");
  const { hash } = useLocation();
  useHashScroll([hash]);
  return <>
    <section className="hero hero-sub">
      <MarsScene preset="orbit" avoid=".hero-copy" />
      <div className="wrap hero-wrap">
        <div className="hero-copy">
          <h1 className="display sm"><span className="ln">走得到、</span><span className="ln">传得回、</span><span className="ln hot">算得清</span></h1>
          <p className="lead">三件产品可以单独买，也可以组成一套。大多数客户从一台巡视机器人开始。</p>
          <nav className="chips" aria-label="产品">{products.map(p => <a key={p.id} href={`#${p.id}`}>{p.name}</a>)}</nav>
        </div>
      </div>
    </section>

    {products.map((p, i) => <ProductBlock key={p.id} p={p} flip={i % 2 === 1} />)}

    <section className="wrap sec">
      <div className="sec-head"><h2>按场景选配置</h2><p>每个场景的推荐组合。不确定的话，直接告诉我们现场情况。</p></div>
      <div className="table-wrap">
        <table className="matrix">
          <thead><tr><th>场景</th>{products.map(p => <th key={p.id}>{p.name}</th>)}</tr></thead>
          <tbody>{solutions.map(s => <tr key={s.id}>
            <td><Link to={`/solutions#${s.id}`}>{s.title}</Link></td>
            {products.map(p => <td key={p.id} className={s.uses.includes(p.id) ? "yes" : "no"}>{s.uses.includes(p.id) ? "推荐" : "可选"}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </section>
  </>;
}

function ProductBlock({ p, flip }: { p: (typeof products)[number]; flip: boolean }) {
  const [tab, setTab] = useState<"points" | "specs">("points");
  return <section id={p.id} className={`wrap prod-block${flip ? " flip" : ""}`}>
    <div className="prod-visual"><ProductShot id={p.id} alt={p.name} /><span className="model big">{p.model}</span></div>
    <div className="prod-text">
      <h2>{p.name}</h2>
      <p className="prod-tag">{p.tagline}</p>
      <p>{p.desc}</p>
      <div className="tabs" role="tablist" aria-label={`${p.name} 详情`}>
        <button type="button" role="tab" aria-selected={tab === "points"} onClick={() => setTab("points")}>能做什么</button>
        <button type="button" role="tab" aria-selected={tab === "specs"} onClick={() => setTab("specs")}>技术参数</button>
      </div>
      {tab === "points"
        ? <ul className="points" role="tabpanel">{p.points.map(x => <li key={x}>{x}</li>)}</ul>
        : <dl className="specs" role="tabpanel">{p.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>}
      <Link className="btn" to={`/contact?topic=${encodeURIComponent(p.name)}`}>咨询 {p.name}</Link>
    </div>
  </section>;
}
