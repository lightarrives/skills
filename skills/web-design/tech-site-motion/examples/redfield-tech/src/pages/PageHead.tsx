import { Contours } from "../components/Art";

/** 内页页头：等高线背景加标题，比首页安静，不抢正文 */
export function PageHead({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return <section className="page-head">
    <Contours seed={title.length * 13 + 5} rings={14} className="page-head-bg" />
    <div className="wrap page-head-in">
      <h1 className="display sm">{title}</h1>
      <p className="lead">{lead}</p>
      {children}
    </div>
  </section>;
}
