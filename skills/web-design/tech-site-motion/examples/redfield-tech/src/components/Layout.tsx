import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { brand, nav } from "../content/site";

function Logo() {
  return <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="60" r="30" fill="#c2471f" />
    <path d="M5 46c8-4 17-6 27-6s19 2 27 6" stroke="#ffb56b" strokeWidth="2.5" fill="none" />
    <path d="M44 6 26 30" stroke="#fff1e0" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="26" cy="30" r="4" fill="#fff1e0" />
  </svg>;
}

export function Layout() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);

  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [pathname]);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);

  return <div className="site">
    <header className={`nav${solid || open ? " solid" : ""}`}>
      <div className="wrap nav-in">
        <Link to="/" className="brand" aria-label={`${brand.name} 首页`}><Logo /><span>{brand.name}</span></Link>
        <nav className="nav-links" aria-label="主导航">
          {nav.map(n => <NavLink key={n.to} to={n.to} end={n.to === "/"}>{n.label}</NavLink>)}
        </nav>
        <Link to="/contact" className="btn sm p nav-cta">预约演示</Link>
        <button type="button" className="burger" aria-label={open ? "关闭菜单" : "打开菜单"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(o => !o)}><i /><i /></button>
      </div>
      <div id="mobile-menu" className={`m-menu${open ? " open" : ""}`} hidden={!open}>
        {[...nav, { to: "/contact", label: "联系我们" }].map(n => <NavLink key={n.to} to={n.to} end={n.to === "/"}>{n.label}</NavLink>)}
      </div>
    </header>

    <main><Outlet /></main>

    <footer className="foot">
      <div className="wrap foot-in">
        <div className="foot-brand">
          <Link to="/" className="brand"><Logo /><span>{brand.name}</span></Link>
          <p>{brand.slogan}。为矿山、科考和基建制造极端环境自主巡视机器人。</p>
        </div>
        <div className="foot-cols">
          <div><b>产品</b><Link to="/products#rover">赤隼巡视机器人</Link><Link to="/products#terrain">赤壤三维地形平台</Link><Link to="/products#relay">赤链通信中继</Link></div>
          <div><b>公司</b><Link to="/about">关于我们</Link><Link to="/cases">客户案例</Link><Link to="/news">新闻动态</Link></div>
          <div><b>联系</b><a href={`tel:${brand.phone}`}>{brand.phone}</a><a href={`mailto:${brand.email}`}>{brand.email}</a><Link to="/contact">预约演示</Link></div>
        </div>
      </div>
      <div className="wrap foot-base">
        <span>© 2026 {brand.name}（模板示例，公司与数据均为虚构）</span>
        <span>京ICP备 00000000 号</span>
      </div>
    </footer>
  </div>;
}
