import { useEffect } from "react";
import { brand } from "../content/site";

export function usePageTitle(title: string) {
  useEffect(() => { document.title = `${title} · ${brand.name}`; }, [title]);
}

/** 进入页面时滚到地址里的锚点（例如 /products#rover） */
export function useHashScroll(deps: unknown[] = []) {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
