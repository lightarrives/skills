"use client";

import { useEffect, useRef } from "react";

// 子页面首屏背景：节点缓慢漂移，距离近的相连，少量节点沿连线发出信号脉冲。
// side="right" 时节点集中在右侧，给左侧标题留出干净的背景。
export function Net({ count = 70, link = 150, side = "right" }: { count?: number; link?: number; side?: "right" | "full" }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type P = { x: number; y: number; vx: number; vy: number; hot: boolean };
    let W = canvas.clientWidth, H = canvas.clientHeight, frame = 0, visible = true;
    const nodes: P[] = Array.from({ length: count }, () => ({
      x: (side === "right" ? 0.42 + Math.random() * 0.58 : Math.random()) * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      hot: Math.random() < 0.12,
    }));
    const pulses: { a: P; b: P; t0: number }[] = [];
    const fade = (x: number) => (side === "right" ? Math.min(1, Math.max(0, (x / W - 0.3) * 2.2)) : 1);

    function draw(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of nodes) {
        if (!still) { p.x += p.vx; p.y += p.vy; }
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
      ctx.lineWidth = 0.8;
      for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d >= link) continue;
        ctx.strokeStyle = `rgba(90,180,255,${(1 - d / link) * 0.32 * fade(a.x)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        if (!still && (a.hot || b.hot) && Math.random() < 0.0009) pulses.push({ a, b, t0: t });
      }
      for (let k = pulses.length - 1; k >= 0; k--) {
        const s = pulses[k], u = (t - s.t0) / 900;
        if (u > 1) { pulses.splice(k, 1); continue; }
        ctx.fillStyle = "#45d9ff"; ctx.shadowBlur = 12; ctx.shadowColor = "#45d9ff";
        ctx.beginPath(); ctx.arc(s.a.x + (s.b.x - s.a.x) * u, s.a.y + (s.b.y - s.a.y) * u, 2.2, 0, 7); ctx.fill();
        ctx.shadowBlur = 0;
      }
      for (const p of nodes) {
        ctx.fillStyle = p.hot ? `rgba(69,217,255,${fade(p.x)})` : `rgba(150,200,255,${0.55 * fade(p.x)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.hot ? 2.4 : 1.4, 0, 7); ctx.fill();
      }
    }
    function loop(t: number) { draw(t); if (visible && !still) frame = requestAnimationFrame(loop); }
    function restart() { cancelAnimationFrame(frame); frame = requestAnimationFrame(loop); }
    const size = new ResizeObserver(() => {
      const sx = canvas.clientWidth / (W || 1), sy = canvas.clientHeight / (H || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      for (const p of nodes) { p.x *= sx; p.y *= sy; }
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      restart();
    });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) restart(); });
    size.observe(canvas); seen.observe(canvas);
    return () => { cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); };
  }, [count, link, side]);

  return <canvas ref={ref} aria-hidden="true" />;
}
