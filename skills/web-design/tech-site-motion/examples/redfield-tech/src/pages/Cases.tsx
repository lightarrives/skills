import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Contours } from "../components/Art";
import { cases, industries } from "../content/site";
import { usePageTitle } from "../lib/usePageTitle";
import { PageHead } from "./PageHead";
import { NotFoundPage } from "./Other";

export function Cases() {
  usePageTitle("客户案例");
  const [ind, setInd] = useState("全部");
  const list = ind === "全部" ? cases : cases.filter(c => c.industry === ind);
  return <>
    <PageHead title="客户案例" lead="每个案例都写清楚了三件事：原来的难处、我们怎么做、结果是多少。">
      <div className="filter" role="group" aria-label="按行业筛选">
        {industries.map(x => <button key={x} type="button" aria-pressed={ind === x} onClick={() => setInd(x)}>{x}</button>)}
      </div>
    </PageHead>
    <section className="wrap sec top0">
      <p className="count" aria-live="polite">共 {list.length} 个案例</p>
      <div className="case-grid all">
        {list.map((c, i) => <Link key={c.id} to={`/cases/${c.id}`} className="case-card">
          <Contours seed={i + 3} className="case-bg" />
          <span className="case-ind">{c.industry} · {c.year}</span>
          <h3>{c.title}</h3>
          <p>{c.summary}</p>
          <span className="case-metric"><b className="num">{c.metric.value}</b><small>{c.metric.label}</small></span>
        </Link>)}
      </div>
    </section>
  </>;
}

export function CaseDetail() {
  const { id } = useParams();
  const c = cases.find(x => x.id === id);
  usePageTitle(c ? c.title : "案例不存在");
  if (!c) return <NotFoundPage />;
  const idx = cases.indexOf(c), next = cases[(idx + 1) % cases.length];
  return <>
    <PageHead title={c.title} lead={c.summary}>
      <p className="crumbs"><Link to="/cases">客户案例</Link><span>{c.client}</span></p>
    </PageHead>
    <article className="wrap case-article">
      <aside className="case-facts">
        <div><small>客户</small><b>{c.client}</b></div>
        <div><small>行业</small><b>{c.industry}</b></div>
        <div><small>上线时间</small><b>{c.year} 年</b></div>
        <div className="hl"><small>{c.metric.label}</small><b className="num">{c.metric.value}</b></div>
      </aside>
      <div className="case-body">
        <h2>原来的难处</h2><p>{c.story.challenge}</p>
        <h2>我们怎么做</h2>
        <ol className="steps">{c.story.approach.map(x => <li key={x}>{x}</li>)}</ol>
        <h2>结果</h2><p>{c.story.outcome}</p>
        {c.quote && <blockquote><p>「{c.quote.text}」</p><cite>{c.quote.by}</cite></blockquote>}
        <div className="case-next">
          <Link className="btn p" to={`/contact?topic=${encodeURIComponent(c.industry + "场景")}`}>聊聊我的场景</Link>
          <Link className="next" to={`/cases/${next.id}`}><small>下一个案例</small><b>{next.title}</b></Link>
        </div>
      </div>
    </article>
  </>;
}
