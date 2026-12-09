import { Link, useLocation } from "react-router-dom";
import { Contours } from "../components/Art";
import { cases, products, solutions } from "../content/site";
import { useHashScroll, usePageTitle } from "../lib/usePageTitle";
import { PageHead } from "./PageHead";

export function Solutions() {
  usePageTitle("解决方案");
  const { hash } = useLocation();
  useHashScroll([hash]);
  return <>
    <PageHead title="解决方案" lead="我们只做一类事：替人去危险、偏远、重复的地方。下面四个场景都已经在客户现场跑起来了。" />
    <div className="wrap sol-blocks">
      {solutions.map((s, i) => {
        const c = cases.find(x => x.industry === s.scene);
        return <section key={s.id} id={s.id} className="sol-block">
          <Contours seed={i * 5 + 2} className="sol-bg" />
          <div className="sol-side">
            <span className="sol-scene">{s.scene}</span>
            <h2>{s.title}</h2>
            <div className="sol-res big">{s.results.map(r => <span key={r.label}><b className="num">{r.value}</b><small>{r.label}</small></span>)}</div>
          </div>
          <div className="sol-body">
            <h3>现在的难处</h3><p>{s.pain}</p>
            <h3>我们怎么做</h3><p>{s.answer}</p>
            <h3>用到的产品</h3>
            <p className="chips">{s.uses.map(id => { const p = products.find(x => x.id === id)!; return <Link key={id} to={`/products#${id}`}>{p.name}</Link>; })}</p>
            {c && <Link className="sol-case" to={`/cases/${c.id}`}><small>相关案例</small><b>{c.title}</b></Link>}
          </div>
        </section>;
      })}
    </div>
  </>;
}
