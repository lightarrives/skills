import { useState } from "react";
import { Link } from "react-router-dom";
import { MarsScene } from "../scenes/MarsScene";
import { milestones, news, team, values } from "../content/site";
import { usePageTitle } from "../lib/usePageTitle";
import { PageHead } from "./PageHead";

export function News() {
  usePageTitle("新闻动态");
  const tags = ["全部", ...Array.from(new Set(news.map(n => n.tag)))];
  const [tag, setTag] = useState("全部");
  const list = tag === "全部" ? news : news.filter(n => n.tag === tag);
  return <>
    <PageHead title="新闻动态" lead="产品更新、客户合作和公司消息。">
      <div className="filter" role="group" aria-label="按类别筛选">
        {tags.map(x => <button key={x} type="button" aria-pressed={tag === x} onClick={() => setTag(x)}>{x}</button>)}
      </div>
    </PageHead>
    <section className="wrap sec top0">
      <ul className="news-list full">
        {list.map(n => <li key={n.id}><time>{n.date}</time><span className="tag">{n.tag}</span><span className="news-text"><b>{n.title}</b><small>{n.summary}</small></span></li>)}
      </ul>
    </section>
  </>;
}

export function About() {
  usePageTitle("关于我们");
  return <>
    <section className="hero hero-sub about-hero">
      <MarsScene preset="dusk" meteors avoid=".hero-copy" />
      <div className="wrap hero-wrap">
        <div className="hero-copy">
          <h1 className="display sm"><span className="ln">我们从一台</span><span className="ln hot">六轮原型车开始</span></h1>
          <p className="lead">2021 年，几个做过行星探测车的工程师在实验室里拼出了第一台原型。现在，赤原的机器人在戈壁、冰盖和矿井里工作。</p>
        </div>
      </div>
    </section>

    <section className="wrap sec">
      <div className="sec-head"><h2>我们相信的三件事</h2></div>
      <div className="values">{values.map(v => <div key={v.title}><h3>{v.title}</h3><p>{v.text}</p></div>)}</div>
    </section>

    <section className="wrap sec">
      <div className="sec-head"><h2>走过的路</h2></div>
      <ol className="timeline">{milestones.map(m => <li key={m.year}><b className="num">{m.year}</b><p>{m.text}</p></li>)}</ol>
    </section>

    <section className="wrap sec">
      <div className="sec-head"><h2>团队</h2><p>120 人，其中 70% 是工程师。</p></div>
      <div className="team">{team.map(t => <div key={t.name}><span className="avatar" aria-hidden="true">{t.name.slice(0, 1)}</span><b>{t.name}</b><small>{t.role}</small><p>{t.note}</p></div>)}</div>
      <p className="join">我们在招 SLAM 算法、嵌入式和现场交付工程师。<Link to="/contact?topic=加入我们">投递简历</Link></p>
    </section>
  </>;
}

export function NotFoundPage() {
  usePageTitle("页面不存在");
  return <section className="hero hero-sub nf">
    <MarsScene preset="orbit" meteors={false} />
    <div className="wrap hero-wrap"><div className="hero-copy">
      <h1 className="display sm"><span className="ln">这里还没有</span><span className="ln hot">被探索过</span></h1>
      <p className="lead">你要找的页面不存在，可能已经移走了。</p>
      <div className="acts"><Link className="btn p" to="/">回到首页</Link></div>
    </div></div>
  </section>;
}
