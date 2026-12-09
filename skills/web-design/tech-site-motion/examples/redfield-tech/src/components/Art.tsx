// 产品示意图和地形等高线：全部用 SVG 画，不依赖图片，换颜色只改 CSS 变量。

/** 确定性伪随机：同一个 seed 每次画出同样的等高线 */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** 地形等高线：几圈抖动的闭合曲线，像地图上的一座山 */
export function Contours({ seed = 1, rings = 9, className }: { seed?: number; rings?: number; className?: string }) {
  const r = rng(seed);
  const peaks = [[0.3 + r() * 0.4, 0.35 + r() * 0.3], [0.15 + r() * 0.7, 0.2 + r() * 0.6]];
  const phase = Array.from({ length: 6 }, () => r() * Math.PI * 2);
  const paths: string[] = [];
  for (const [k, [cx, cy]] of peaks.entries()) {
    for (let i = 1; i <= (k ? rings - 4 : rings); i++) {
      const base = i * (k ? 0.045 : 0.055);
      let d = "";
      for (let a = 0; a <= 64; a++) {
        const t = (a / 64) * Math.PI * 2;
        const w = 1 + 0.16 * Math.sin(3 * t + phase[0] + i * 0.3) + 0.09 * Math.sin(5 * t + phase[1]) + 0.05 * Math.sin(9 * t + phase[2] + i);
        const x = (cx + Math.cos(t) * base * w * 1.5) * 400, y = (cy + Math.sin(t) * base * w) * 300;
        d += `${a ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      paths.push(d + "Z");
    }
  }
  return <svg className={`contours ${className ?? ""}`} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {paths.map((d, i) => <path key={i} d={d} />)}
  </svg>;
}

/** 产品渲染图：public/products/<id>.webp。换成自己的产品照片时，替换同名文件即可。 */
export function ProductShot({ id, alt, eager }: { id: string; alt: string; eager?: boolean }) {
  return <img className="shot" src={`/products/${id}.webp`} alt={alt} width={1536} height={1024}
    loading={eager ? "eager" : "lazy"} decoding="async" />;
}

/** 三个产品的线稿（没有产品图时的备用方案） */
export function ProductArt({ id }: { id: string }) {
  if (id === "rover") return <svg className="art" viewBox="0 0 480 300" aria-hidden="true">
    <g className="art-ground"><path d="M0 252 C80 246 120 258 200 250 S340 244 480 254" /><path d="M0 268 C90 262 160 272 240 266 S380 262 480 270" /></g>
    <g className="art-line">
      <rect x="138" y="118" width="196" height="58" rx="10" />
      <path d="M150 176 L120 214 M228 176 L236 214 M322 176 L352 214" />
      <path d="M120 214 L236 214 M236 214 L352 214" />
      <path d="M300 118 L300 76 L322 64" /><rect x="318" y="50" width="42" height="24" rx="5" />
      <path d="M176 118 L176 92" /><circle cx="176" cy="86" r="7" />
      <path d="M334 140 L392 128 L414 150" /><path d="M414 150 L420 168 M414 150 L430 160" />
    </g>
    <g className="art-wheel">{[120, 236, 352].map(x => <g key={x}><circle cx={x} cy="226" r="26" /><circle cx={x} cy="226" r="7" /></g>)}</g>
    <g className="art-hot"><circle cx="339" cy="62" r="3.5" /><path d="M362 62 L470 40" className="beam" /><path d="M362 62 L470 92" className="beam" /></g>
  </svg>;
  if (id === "terrain") {
    const rows = 14, cols = 20, pts: string[] = [];
    const h = (i: number, j: number) => 34 * Math.exp(-(((i - 9) ** 2) / 18 + ((j - 6) ** 2) / 10)) + 18 * Math.exp(-(((i - 15) ** 2) / 10 + ((j - 10) ** 2) / 8)) + 4 * Math.sin(i * 0.9 + j * 0.6);
    for (let j = 0; j < rows; j++) {
      let d = "";
      for (let i = 0; i < cols; i++) {
        const x = 40 + i * 20 + j * 6, y = 70 + j * 14 - h(i, j);
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      pts.push(d);
    }
    return <svg className="art" viewBox="0 0 480 300" aria-hidden="true">
      <g className="art-mesh">{pts.map((d, i) => <path key={i} d={d} />)}</g>
      <g className="art-hot"><circle cx="248" cy="104" r="5" /><circle cx="248" cy="104" r="14" className="ring" /><path d="M248 104 L330 54 L420 54" className="beam" /></g>
      <text x="336" y="46" className="art-label">位移 +6.2 mm</text>
    </svg>;
  }
  return <svg className="art" viewBox="0 0 480 300" aria-hidden="true">
    <g className="art-ground"><path d="M0 240 C120 230 200 250 300 238 S420 232 480 244" /></g>
    <g className="art-line">{[[70, 200], [170, 150], [270, 186], [360, 120], [430, 172]].map(([x, y], i, a) => <g key={i}>
      {i > 0 && <path d={`M${a[i - 1][0]} ${a[i - 1][1]} L${x} ${y}`} className="link" />}
      {i > 1 && <path d={`M${a[i - 2][0]} ${a[i - 2][1]} L${x} ${y}`} className="link dim" />}
      <rect x={x - 12} y={y - 16} width="24" height="32" rx="4" /><path d={`M${x} ${y - 16} L${x} ${y - 34}`} /><circle cx={x} cy={y - 37} r="3" />
    </g>)}</g>
    <g className="art-hot"><circle cx="270" cy="186" r="20" className="ring" /></g>
  </svg>;
}
