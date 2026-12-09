"use client";

// 算力页首屏：粒子球 + 模型图标。
// 图标均匀分布在球面上随球转动：转到正面时亮起、带呼吸光晕，转到背面时隐去（若隐若现）。
// 模型之间不断有发光的数据弧线穿梭，表示「一个接口路由到所有模型」。canvas 2D，不依赖第三方库。
// 两侧轮流弹出模型卡片（名称、类型、合作价），被展示的模型在球面上同步亮起光圈。
// 离开视口时停帧；系统开启「减少动态效果」时只画一帧静止画面。
import { useEffect, useRef, useState } from "react";

type Vec = [number, number, number];
interface Orbit { tilt: number; yaw: number; r: number }

export interface GlobeLogo { name: string; src: string }
export interface GlobeSpotlight { logo: string; kind: string; name: string; desc: string; price: string }

export interface GlobeProps {
  logos: GlobeLogo[];
  /** 球半径占画布短边的比例 */
  scale?: number;
  /** 圆心位置（占画布宽高的比例） */
  cx?: number;
  cy?: number;
  points?: number;
  /** 两侧轮流弹出的模型卡片 */
  spotlights?: GlobeSpotlight[];
  className?: string;
}

const SPOT_MS = 2600;

const ORBITS: Orbit[] = [
  { tilt: 1.3, yaw: 0.2, r: 1.5 },
  { tilt: -1.22, yaw: -0.35, r: 1.72 },
];

export function Globe({ logos, scale = 0.34, cx = 0.5, cy = 0.5, points = 1500, spotlights = [], className }: GlobeProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const featured = useRef<Set<string>>(new Set());
  // 每 2.6 秒一侧换一张：左侧依次展示第 0、2、4… 张，右侧展示第 1、3、5… 张，两侧错开半拍。
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (spotlights.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setTick(c => c + 1), SPOT_MS);
    return () => window.clearInterval(id);
  }, [spotlights.length]);
  const n = spotlights.length;
  const kL = Math.floor(tick / 2), kR = Math.max(0, Math.floor((tick - 1) / 2));
  const left = n ? spotlights[(kL * 2) % n] : undefined, right = n > 1 ? spotlights[(kR * 2 + 1) % n] : undefined;
  useEffect(() => { featured.current = new Set([left?.logo, right?.logo].filter(Boolean) as string[]); }, [left, right]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fib = (i: number, n: number): Vec => {
      const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), t = i * 2.39996;
      return [Math.cos(t) * r, y, Math.sin(t) * r];
    };
    const pts: Vec[] = Array.from({ length: points }, (_, i) => fib(i, points));
    // 图标压到纬度 ±62° 以内，避开两极，转起来分布更均匀。
    const nodes = logos.map((l, i) => {
      const p = fib(i, logos.length);
      const y = p[1] * 0.88, rr = Math.sqrt(1 - y * y), n = Math.hypot(p[0], p[2]) || 1;
      const img = new Image();
      img.src = l.src;
      return { ...l, img, base: [(p[0] / n) * rr * 1.04, y * 1.04, (p[2] / n) * rr * 1.04] as Vec, phase: i * 1.37 };
    });
    const arcs: { a: number; b: number; t0: number }[] = [];
    let W = 0, H = 0, R = 0, mx = 0, my = 0, frame = 0, visible = true;

    const rot = ([x, y, z]: Vec, ry: number, rx: number): Vec => {
      let c = Math.cos(ry), s = Math.sin(ry);
      [x, z] = [x * c + z * s, -x * s + z * c];
      c = Math.cos(rx); s = Math.sin(rx);
      [y, z] = [y * c - z * s, y * s + z * c];
      return [x, y, z];
    };
    const proj = ([x, y, z]: Vec): Vec => {
      const f = 3.2 / (3.2 - z);
      return [W * cx + x * R * f, H * cy + y * R * f, z];
    };
    const orbitPoint = (o: Orbit, a: number): Vec => {
      let p: Vec = [Math.cos(a) * o.r, 0, Math.sin(a) * o.r];
      let c = Math.cos(o.tilt), s = Math.sin(o.tilt);
      p = [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
      c = Math.cos(o.yaw); s = Math.sin(o.yaw);
      return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
    };

    // 圆角矩形路径（旧版浏览器没有 ctx.roundRect）
    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    function draw(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      const ry = t * 0.00008 + mx * 0.5, rx = -0.28 + my * 0.25;
      const g = ctx.createRadialGradient(W * cx, H * cy, R * 0.2, W * cx, H * cy, R * 1.6);
      g.addColorStop(0, "rgba(30,120,255,.22)"); g.addColorStop(0.6, "rgba(30,120,255,.05)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // 轨道
      ctx.fillStyle = "rgb(120,200,255)";
      for (const o of ORBITS) for (let i = 0; i <= 180; i++) {
        const p = proj(rot(orbitPoint(o, (i / 180) * Math.PI * 2), ry * 0.3, rx));
        ctx.globalAlpha = 0.12 + (0.4 * (p[2] + 1.8)) / 3.6;
        ctx.fillRect(p[0], p[1], 1.2, 1.2);
      }
      ctx.globalAlpha = 1;
      // 粒子球面
      for (const q of pts) {
        const p = proj(rot(q, ry, rx)), d = (p[2] + 1) / 2, s = 0.6 + d * 1.5;
        ctx.fillStyle = d > 0.5 ? `rgba(${Math.round(140 + d * 100)},${Math.round(210 + d * 40)},255,${0.12 + d * 0.7})` : `rgba(60,130,255,${0.05 + d * 0.28})`;
        ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
      }

      const placed = nodes.map((n, i) => ({ n, i, p: proj(rot(n.base, ry, rx)) }));

      // 模型之间的数据弧线：只连正面的图标，起止都看得见。
      if (!still && Math.random() < 0.035 && arcs.length < 5) {
        const front = placed.filter(x => x.p[2] > 0.15).map(x => x.i);
        if (front.length > 1) {
          const ia = (Math.random() * front.length) | 0;
          arcs.push({ a: front[ia], b: front[(ia + 1 + ((Math.random() * (front.length - 1)) | 0)) % front.length], t0: t });
        }
      }
      for (let k = arcs.length - 1; k >= 0; k--) {
        const c = arcs[k], life = (t - c.t0) / 1800;
        if (life > 1) { arcs.splice(k, 1); continue; }
        const A = nodes[c.a].base, B = nodes[c.b].base;
        const head = Math.min(1, life * 1.8), tail = Math.max(0, life * 1.8 - 0.8);
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = tail + (head - tail) * (i / 40);
          const v = [0, 1, 2].map(j => A[j] * (1 - u) + B[j] * u);
          const len = Math.hypot(v[0], v[1], v[2]) || 1, lift = 1.04 + 0.32 * Math.sin(Math.PI * u);
          const p = proj(rot([(v[0] / len) * lift, (v[1] / len) * lift, (v[2] / len) * lift], ry, rx));
          if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
        }
        ctx.strokeStyle = `rgba(69,217,255,${0.85 * (1 - life * 0.6)})`;
        ctx.lineWidth = 1.5; ctx.shadowBlur = 12; ctx.shadowColor = "#45d9ff"; ctx.stroke(); ctx.shadowBlur = 0;
      }

      // 图标：从后往前画。背面淡出，正面亮起并呼吸。底片是深色半透明圆角块，不用白底。
      const small = innerWidth < 900;
      placed.sort((a, b) => a.p[2] - b.p[2]).forEach(({ n, p }) => {
        const face = (p[2] + 1.04) / 2.08;
        if (face < 0.3) return;
        const hot = featured.current.has(n.src);
        const breathe = still ? 1 : 0.5 + 0.5 * Math.sin(t * 0.0016 + n.phase);
        const alpha = Math.min(1, (face - 0.3) / 0.4) * (hot ? 1 : 0.68 + 0.32 * breathe);
        const size = (small ? 32 : 46) * (0.68 + face * 0.42) * (hot ? 1.15 : 1);
        const glow = size * (hot ? 1.9 + breathe * 0.4 : 1.15 + breathe * 0.4);
        ctx.globalAlpha = alpha;
        const halo = ctx.createRadialGradient(p[0], p[1], size * 0.2, p[0], p[1], glow);
        halo.addColorStop(0, hot ? "rgba(69,217,255,.6)" : "rgba(69,217,255,.32)"); halo.addColorStop(1, "rgba(69,217,255,0)");
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(p[0], p[1], glow, 0, 7); ctx.fill();
        const h = size / 2;
        rr(p[0] - h, p[1] - h, size, size, size * 0.24);
        ctx.fillStyle = "rgba(12,22,40,.78)"; ctx.fill();
        ctx.strokeStyle = hot ? `rgba(120,225,255,${0.7 + breathe * 0.3})` : "rgba(150,205,255,.26)";
        ctx.lineWidth = hot ? 1.6 : 1; ctx.stroke();
        if (hot && !still) {
          const ring = (t % 1600) / 1600;
          ctx.globalAlpha = alpha * (1 - ring) * 0.8;
          ctx.strokeStyle = "#45d9ff"; ctx.lineWidth = 1.4;
          rr(p[0] - h - ring * 16, p[1] - h - ring * 16, size + ring * 32, size + ring * 32, size * 0.3 + ring * 8); ctx.stroke();
          ctx.globalAlpha = alpha;
        }
        if (n.img.complete && n.img.naturalWidth) {
          const s = size * 0.62;
          ctx.drawImage(n.img, p[0] - s / 2, p[1] - s / 2, s, s);
        }
        if (!small && face > 0.72) {
          ctx.globalAlpha = alpha * Math.min(1, (face - 0.72) / 0.15);
          ctx.font = '500 12.5px "Geist Variable", "PingFang SC", sans-serif';
          ctx.textAlign = "center";
          ctx.fillStyle = hot ? "#ffffff" : "#c9dcf5";
          ctx.fillText(n.name, p[0], p[1] + h + 18);
          ctx.textAlign = "start";
        }
      });
      ctx.globalAlpha = 1;
    }
    function loop(t: number) {
      draw(t);
      if (visible && !still) frame = requestAnimationFrame(loop);
    }
    function restart() { cancelAnimationFrame(frame); frame = requestAnimationFrame(loop); }
    // 静止模式下图标加载完再补画一帧。
    if (still) nodes.forEach(n => { n.img.onload = restart; });
    const size = new ResizeObserver(() => {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * scale;
      restart();
    });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) restart(); });
    const onMove = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
    size.observe(canvas); seen.observe(canvas);
    if (!still) addEventListener("pointermove", onMove);
    return () => { cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); removeEventListener("pointermove", onMove); };
  }, [logos, scale, cx, cy, points]);

  return <div className={`cglobe${className ? ` ${className}` : ""}`}>
    <canvas ref={ref} aria-hidden="true" />
    {left && <Spot key={`l${kL}`} s={left} side="l" />}
    {right && <Spot key={`r${kR}`} s={right} side="r" delay={kR === 0} />}
  </div>;
}

function Spot({ s, side, delay }: { s: GlobeSpotlight; side: "l" | "r"; delay?: boolean }) {
  return <div className={`cg-spot ${side}${delay ? " late" : ""}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <span className="ic"><img src={s.logo} alt="" width={34} height={34} /></span>
    <small>{s.kind}</small><b>{s.name}</b><p>{s.desc}</p><em>{s.price}</em>
  </div>;
}
