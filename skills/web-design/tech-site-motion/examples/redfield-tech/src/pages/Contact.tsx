import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { brand, offices, products } from "../content/site";
import { usePageTitle } from "../lib/usePageTitle";
import { PageHead } from "./PageHead";

const TOPICS = ["预约现场演示", ...products.map(p => p.name), "合作与渠道", "加入我们", "其他"];

type Errors = Partial<Record<"name" | "phone" | "company", string>>;

export function Contact() {
  usePageTitle("联系我们");
  const [params] = useSearchParams();
  const pre = params.get("topic");
  const [topic, setTopic] = useState(pre && TOPICS.includes(pre) ? pre : pre ? "其他" : TOPICS[0]);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState<string | null>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim(), phone = String(f.get("phone") || "").trim(), company = String(f.get("company") || "").trim();
    const next: Errors = {};
    if (!name) next.name = "请填写你的称呼";
    if (!/^1\d{10}$/.test(phone.replace(/[\s-]/g, ""))) next.phone = "请填写 11 位手机号";
    if (!company) next.company = "请填写公司或单位名称";
    setErrors(next);
    if (Object.keys(next).length) {
      (e.currentTarget.querySelector(`[name="${Object.keys(next)[0]}"]`) as HTMLElement | null)?.focus();
      return;
    }
    // 示例站没有后端：这里只在本地显示提交结果。接入时把表单发到你自己的接口。
    setSent(name);
  };

  return <>
    <PageHead title="联系我们" lead="告诉我们场景和地点，工作日 24 小时内回复。" />
    <section className="wrap contact">
      <div className="contact-form">
        {sent
          ? <div className="sent" role="status">
              <h2>已收到，{sent}</h2>
              <p>我们会在工作日 24 小时内打电话给你，确认现场情况和演示时间。</p>
              <button type="button" className="btn" onClick={() => setSent(null)}>再提交一条</button>
            </div>
          : <form onSubmit={submit} noValidate>
              <fieldset className="topics">
                <legend>想聊什么</legend>
                {TOPICS.map(t => <label key={t} className={topic === t ? "on" : ""}><input type="radio" name="topic" value={t} checked={topic === t} onChange={() => setTopic(t)} />{t}</label>)}
              </fieldset>
              <div className="fields">
                <Field name="name" label="称呼" error={errors.name} autoComplete="name" />
                <Field name="phone" label="手机号" error={errors.phone} type="tel" autoComplete="tel" inputMode="tel" />
                <Field name="company" label="公司或单位" error={errors.company} autoComplete="organization" />
                <Field name="site" label="现场地点（选填）" placeholder="例如：内蒙古鄂尔多斯" />
              </div>
              <label className="field wide"><span>补充说明（选填）</span><textarea name="note" rows={4} placeholder="现场的地形、面积，想解决的问题" /></label>
              <button type="submit" className="btn p">提交</button>
              <p className="fine">提交即表示同意我们为回复你的咨询使用以上信息。示例站不会真的发送数据。</p>
            </form>}
      </div>
      <aside className="contact-side">
        <div><small>电话</small><a href={`tel:${brand.phone}`} className="num big">{brand.phone}</a></div>
        <div><small>邮箱</small><a href={`mailto:${brand.email}`}>{brand.email}</a></div>
        {offices.map(o => <div key={o.city}><small>{o.city}</small><p>{o.address}</p></div>)}
      </aside>
    </section>
  </>;
}

function Field({ name, label, error, ...rest }: { name: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `f-${name}`;
  return <label className={`field${error ? " bad" : ""}`} htmlFor={id}>
    <span>{label}</span>
    <input id={id} name={name} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...rest} />
    {error && <em id={`${id}-e`}>{error}</em>}
  </label>;
}
