"use client";

// 首页首屏：WebGL 粒子银河。
// 旋臂、核球、星云尘埃和远景星空都是点精灵，叠加混合，密集处自然泛白发光。
// 智能体与模型作为「天体」绕银河公转，用 DOM 叠在画布上，保证图标和文字清晰。
// 打开页面时镜头从深空高速飞入、粒子汇聚成银河；之后镜头缓慢推近拉远，迎面的星流随之加速减速，
// 营造一直向前飞行、没有尽头的纵深感；向下滚动时镜头冲向银心。另有一层 2D 画布绘制流星和火流星。
// 不支持 WebGL 时退回静态渐变背景；系统开启「减少动态效果」时只画一帧。
import { useEffect, useRef } from "react";

export interface GalaxyNode {
  name: string;
  /** 图标地址；没有图标时用 mono 文字 */
  logo?: string;
  mono?: string;
  /** 轨道半径（银河半径约 6） */
  r: number;
  /** 初始角度（弧度） */
  a: number;
  /** 离银盘的高度 */
  y?: number;
}

type Vec3 = [number, number, number];

const VERT = `
attribute vec3 aPos;
attribute vec3 aCol;
attribute vec3 aMeta;
uniform mat4 uVP;
uniform float uTime;
uniform float uIntro;
uniform float uPx;
uniform float uShift;
uniform float uShiftY;
varying vec3 vCol;
void main() {
  float size = aMeta.x, seed = aMeta.y, kind = aMeta.z;
  vec3 p = aPos;
  float fade = 1.0;
  if (kind < 2.5) {
    float r = length(p.xz);
    float e = uIntro;
    float ang = uTime * (0.018 + 0.03 / (r + 0.8)) + (1.0 - e) * (2.4 + seed * 1.6);
    float c = cos(ang), s = sin(ang);
    p.xz = vec2(p.x * c - p.z * s, p.x * s + p.z * c);
    p *= mix(2.8 + seed * 2.2, 1.0, e);
    p.y += (1.0 - e) * (seed - 0.5) * 4.0;
    fade = smoothstep(0.0, 0.7, e);
  }
  vec4 clip = uVP * vec4(p, 1.0);
  clip.x += uShift * clip.w;
  clip.y += uShiftY * clip.w;
  gl_Position = clip;
  float tw = kind > 2.5
    ? 0.45 + 0.55 * abs(sin(uTime * (0.6 + seed * 1.8) + seed * 40.0))
    : 0.82 + 0.18 * sin(uTime * 1.7 + seed * 60.0);
  vCol = aCol * tw * fade;
  gl_PointSize = clamp(size * uPx / clip.w, 0.0, 1000.0);
}`;

const FRAG = `
precision mediump float;
varying vec3 vCol;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.0, 0.5, d);
  gl_FragColor = vec4(vCol * a * a, 1.0);
}`;

// 曲速星流：相机坐标系里一条条迎面飞来的光线，头亮尾暗。
const WARP_VERT = `
attribute vec3 aPos;
attribute float aTail;
uniform mat4 uProj;
uniform float uTravel;
uniform float uStreak;
uniform float uShift;
uniform float uShiftY;
varying float vA;
void main() {
  float L = 60.0;
  float z = fract(aPos.z - uTravel) * L;
  vec4 clip = uProj * vec4(aPos.x, aPos.y, -(z + aTail * uStreak + 0.6), 1.0);
  clip.x += uShift * clip.w;
  clip.y += uShiftY * clip.w;
  gl_Position = clip;
  vA = smoothstep(0.0, 5.0, z) * (1.0 - smoothstep(L * 0.55, L, z)) * (1.0 - aTail);
}`;

const WARP_FRAG = `
precision mediump float;
varying float vA;
uniform float uBright;
uniform vec2 uFade;
void main() {
  // 文字所在的左侧压暗，星流不干扰阅读。uFade.x 为画布宽度，uFade.y 为是否启用。
  float x = gl_FragCoord.x / uFade.x;
  float k = mix(1.0, 0.18 + 0.82 * smoothstep(0.2, 0.55, x), uFade.y);
  gl_FragColor = vec4(vec3(0.62, 0.82, 1.0) * vA * uBright * k, 1.0);
}`;

// 星球：每颗星球是一块面向镜头的方片，片元着色器里把它画成一个受光的球体。
// 表面纹理是三维噪声（气态巨行星的条带、海洋行星的大陆和云层、岩石星球的地貌），
// 光源来自银心，背光面几乎全黑，边缘有一圈大气辉光。带环的星球在同一块方片里求光线与环平面的交点，
// 环会被星球挡住、也会挡住星球，星球的影子落在环上。
const PLANET_VERT = `
attribute vec2 aCorner;
uniform mat4 uProj;
uniform vec3 uCenter;
uniform float uSize;
uniform float uExtent;
uniform float uShift;
uniform float uShiftY;
varying vec2 vUv;
void main() {
  vec4 c = uProj * vec4(uCenter, 1.0);
  c.x += uShift * c.w;
  c.y += uShiftY * c.w;
  gl_Position = c + vec4(aCorner.x * uSize * uProj[0][0], aCorner.y * uSize * uProj[1][1], 0.0, 0.0);
  vUv = aCorner * uExtent;
}`;

const PLANET_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform vec3 uL;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uAtmo;
uniform vec3 uAxis;
uniform vec3 uRingN;
uniform float uKind;
uniform float uTime;
uniform float uSpin;
uniform float uRing;
uniform float uAlpha;
uniform float uAA;
uniform float uSeed;
uniform float uDim;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}

vec3 surface(vec3 n) {
  float c = cos(uTime * uSpin), s = sin(uTime * uSpin);
  vec3 q = n * c + cross(uAxis, n) * s + uAxis * dot(uAxis, n) * (1.0 - c);
  float lat = dot(q, uAxis);
  vec3 sp = q * 2.0 + uSeed;
  if (uKind < 0.5) {
    // 气态巨行星：随纬度起伏的条带，被湍流扭曲
    float w = fbm(sp * vec3(1.6, 0.5, 1.6) + fbm(sp * 2.4) * 1.5);
    float band = lat * 7.0 + w * 2.2;
    vec3 col = mix(uC2, uC1, smoothstep(-0.6, 0.9, sin(band * 2.0) * 0.6 + sin(band * 5.3 + 1.0) * 0.4));
    col = mix(col, uC3, smoothstep(0.62, 0.95, fbm(sp * vec3(3.0, 0.8, 3.0) + w)) * 0.55);
    return col * (0.86 + 0.28 * fbm(sp * 5.0));
  }
  float h = fbm(sp * 1.4);
  if (uKind < 1.5) {
    // 海洋行星：大陆、云层、极冠
    vec3 col = h > 0.53 ? mix(uC2, uC3, smoothstep(0.53, 0.75, h)) : uC1 * (0.6 + 0.8 * h);
    float cl = smoothstep(0.5, 0.78, fbm(q * 3.0 + vec3(uTime * 0.012, 0.0, 0.0) + uSeed * 2.0));
    col = mix(col, vec3(0.95), cl * 0.85);
    return mix(col, vec3(0.9, 0.95, 1.0), smoothstep(0.78, 0.92, abs(lat)));
  }
  // 岩石星球：地貌和撞击坑的明暗
  vec3 col = mix(uC1, uC2, smoothstep(0.3, 0.7, h));
  return mix(col, uC3, smoothstep(0.55, 0.7, fbm(sp * 3.5)) * 0.6);
}

void main() {
  vec2 uv = vUv;
  float r = length(uv);
  vec4 body = vec4(0.0);
  float zs = -10.0;
  if (r < 1.0) {
    vec3 n = vec3(uv, sqrt(1.0 - r * r));
    zs = n.z;
    float ndl = dot(n, uL);
    vec3 col = surface(n);
    // 星球是陪衬：降饱和、压暗，把注意力留给 AI 天体。
    col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.6);
    col *= (0.02 + 1.1 * smoothstep(-0.05, 0.75, ndl)) * (0.5 + 0.5 * sqrt(n.z));
    col += uAtmo * pow(1.0 - n.z, 2.5) * (0.1 + 0.9 * smoothstep(-0.3, 0.5, ndl));
    float edge = 1.0 - smoothstep(1.0 - uAA, 1.0, r);
    body = vec4(col * edge, edge);
  }
  // 大气辉光：只加亮、不遮挡（alpha 为 0）
  if (r > 1.0 - uAA) {
    float lit = smoothstep(-0.5, 0.7, dot(vec3(uv / r, 0.0), uL));
    body.rgb += uAtmo * exp(-(r - 1.0) * 13.0) * (0.04 + 0.45 * lit);
  }
  vec4 ring = vec4(0.0);
  float zr = 0.0;
  if (uRing > 0.5) {
    zr = -(uRingN.x * uv.x + uRingN.y * uv.y) / uRingN.z;
    vec3 pr = vec3(uv, zr);
    float d = length(pr);
    if (d > 1.3 && d < 2.3) {
      float dens = 0.55 + 0.25 * sin(d * 47.0) + 0.2 * sin(d * 13.0 + 1.3);
      dens *= smoothstep(1.3, 1.4, d) * (1.0 - smoothstep(2.1, 2.3, d));
      dens *= 1.0 - 0.85 * (1.0 - smoothstep(0.0, 0.045, abs(d - 1.88)));
      float t = -dot(pr, uL);
      float sh = (t > 0.0 && length(pr + uL * t) < 1.0) ? 0.12 : 1.0;
      vec3 rc = mix(uC3, uC1, 0.5 + 0.5 * sin(d * 9.0)) * (0.3 + 0.7 * abs(dot(uRingN, uL))) * sh;
      float a = clamp(dens, 0.0, 1.0) * 0.78;
      ring = vec4(rc * a, a);
    }
  }
  vec4 o = (ring.a > 0.0 && (r >= 1.0 || zr > zs)) ? ring + (1.0 - ring.a) * body : body + (1.0 - body.a) * ring;
  gl_FragColor = vec4(o.rgb * uDim, o.a) * uAlpha;
}`;

interface Planet {
  /** 0 气态巨行星，1 海洋行星，2 岩石星球 */
  kind: number;
  r: number;
  c1: Vec3; c2: Vec3; c3: Vec3; atmo: Vec3;
  /** 环平面法线（镜头坐标系）；没有环时不填 */
  ring?: Vec3;
  spin: number;
  seed: number;
}
type WorldPlanet = Planet & { p: Vec3 };

// 固定在银河周围的星球（世界坐标，银河半径约 6）。镜头推近拉远时它们自然产生视差。
const WORLD_PLANETS: WorldPlanet[] = [
  // 前景右下角带环的巨行星，一部分落在画面外
  { p: [3.4, -2.0, 2.6], r: 0.6, kind: 0, c1: [0.7, 0.57, 0.42], c2: [0.4, 0.28, 0.2], c3: [0.82, 0.77, 0.68], atmo: [0.8, 0.58, 0.36], ring: [-0.24, 0.92, 0.31], spin: 0.03, seed: 3.1 },
  // 巨行星的卫星
  { p: [2.2, -0.35, 2.0], r: 0.11, kind: 2, c1: [0.42, 0.43, 0.47], c2: [0.72, 0.72, 0.74], c3: [0.26, 0.26, 0.29], atmo: [0.25, 0.3, 0.36], spin: 0.05, seed: 7.4 },
  // 右上的海洋行星
  { p: [5, 0.4, -8], r: 0.32, kind: 1, c1: [0.05, 0.2, 0.52], c2: [0.18, 0.42, 0.3], c3: [0.62, 0.55, 0.38], atmo: [0.35, 0.65, 1], spin: 0.06, seed: 12.7 },
  // 左上的红色岩石星球
  { p: [-6.5, 0.6, -3.5], r: 0.2, kind: 2, c1: [0.82, 0.34, 0.16], c2: [1, 0.6, 0.34], c3: [0.42, 0.14, 0.08], atmo: [1, 0.48, 0.28], spin: 0.04, seed: 21.3 },
  // 银河背后的紫色巨行星
  { p: [-5, -3.6, -17], r: 0.55, kind: 0, c1: [0.34, 0.24, 0.58], c2: [0.14, 0.1, 0.3], c3: [0.62, 0.52, 0.8], atmo: [0.5, 0.36, 0.9], spin: 0.02, seed: 5.9 },
];

// 迎面飞过的星球：从银心方向的深处出现，越飞越近，从画面右侧掠过。轮流换一颗。
const FLYBY: (Planet & { x: number; y: number })[] = [
  { x: 5.4, y: -1.7, r: 0.45, kind: 0, c1: [0.32, 0.76, 0.82], c2: [0.1, 0.36, 0.52], c3: [0.82, 0.96, 1], atmo: [0.4, 0.85, 1], ring: [0.3, 0.88, 0.37], spin: 0.03, seed: 9.2 },
  { x: 4.8, y: 1.8, r: 0.36, kind: 1, c1: [0.04, 0.3, 0.42], c2: [0.2, 0.5, 0.22], c3: [0.75, 0.68, 0.5], atmo: [0.45, 0.9, 0.85], spin: 0.05, seed: 31.5 },
  { x: 6.0, y: -1.0, r: 0.3, kind: 2, c1: [0.5, 0.42, 0.38], c2: [0.85, 0.74, 0.62], c3: [0.25, 0.18, 0.16], atmo: [1, 0.8, 0.6], spin: 0.04, seed: 44.1 },
];
const FLY_FAR = 70, FLY_NEAR = 3;

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const CORE: Vec3 = [1.0, 0.88, 0.72], INNER: Vec3 = [0.5, 0.86, 1.0], MID: Vec3 = [0.16, 0.46, 1.0], OUTER: Vec3 = [0.5, 0.32, 1.0];
function armColor(t: number): Vec3 {
  if (t < 0.12) return lerp3(CORE, INNER, t / 0.12);
  if (t < 0.5) return lerp3(INNER, MID, (t - 0.12) / 0.38);
  return lerp3(MID, OUTER, (t - 0.5) / 0.5);
}

const R = 6, ARMS = 3;

function buildParticles(scale: number) {
  const pos: number[] = [], col: number[] = [], meta: number[] = [];
  const push = (p: Vec3, c: Vec3, k: number, size: number, kind: number) => {
    pos.push(p[0], p[1], p[2]); col.push(c[0] * k, c[1] * k, c[2] * k); meta.push(size, Math.random(), kind);
  };
  const sgn = () => (Math.random() < 0.5 ? -1 : 1);
  const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += Math.random(); return (s - 2) / 2; };
  const arm = (t: number, spreadK: number, i: number): Vec3 => {
    const r = 0.2 + t * R, b = ((i % ARMS) / ARMS) * Math.PI * 2, ang = b + r * 0.95;
    const spread = (0.22 + r * 0.13) * spreadK;
    const j = () => Math.pow(Math.random(), 2.4) * sgn() * spread;
    return [Math.cos(ang) * r + j(), j() * 0.32 * (1.25 - t), Math.sin(ang) * r + j()];
  };

  // 旋臂
  const nArm = Math.round(64000 * scale);
  for (let i = 0; i < nArm; i++) {
    const t = Math.pow(Math.random(), 1.35);
    const sparkle = Math.random() < 0.035;
    const c = sparkle ? (Math.random() < 0.5 ? [1, 0.82, 0.45] as Vec3 : [0.6, 1, 1] as Vec3) : armColor(t);
    push(arm(t, 1, i), c, sparkle ? 1.1 : 0.4 * (1.2 - t * 0.6), sparkle ? 3 : 1.1 + Math.random() * 1.7, 0);
  }
  // 核球
  const nCore = Math.round(9000 * scale);
  for (let i = 0; i < nCore; i++) {
    const p: Vec3 = [gauss() * 0.9, gauss() * 0.42, gauss() * 0.9];
    push(p, lerp3(CORE, INNER, Math.min(1, Math.hypot(p[0], p[2]) / 1.2)), 0.42, 1.3 + Math.random() * 1.4, 0);
  }
  // 臂间散布的暗星
  const nDisk = Math.round(9000 * scale);
  for (let i = 0; i < nDisk; i++) {
    const r = Math.sqrt(Math.random()) * R * 1.15, a = Math.random() * Math.PI * 2;
    push([Math.cos(a) * r, gauss() * 0.12, Math.sin(a) * r], armColor(r / R), 0.12, 0.9 + Math.random(), 0);
  }
  // 星云尘埃：少量大而淡的粒子
  const nDust = Math.round(900 * Math.max(scale, 0.6));
  for (let i = 0; i < nDust; i++) {
    const t = 0.08 + Math.random() * 0.85;
    push(arm(t, 1.8, i), Math.random() < 0.12 ? [0.85, 0.35, 0.95] : Math.random() < 0.3 ? OUTER : t < 0.25 ? INNER : MID, 0.045 + Math.random() * 0.05, 30 + Math.random() * 55, 1);
  }
  // 核心辉光：几颗很大的暖色光斑，让银心真正亮起来
  for (const [k, size] of [[0.14, 420], [0.22, 220], [0.35, 90]] as const) {
    push([0, 0, 0], CORE, k, size, 1);
  }
  // 远景星空（不随银河旋转）
  const nStar = Math.round(3200 * Math.max(scale, 0.6));
  for (let i = 0; i < nStar; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, d = 24 + Math.random() * 30, s = Math.sqrt(1 - u * u);
    push([Math.cos(th) * s * d, u * d, Math.sin(th) * s * d], Math.random() < 0.15 ? [1, 0.9, 0.75] : [0.75, 0.88, 1], 0.45 + Math.random() * 0.5, 1.6 + Math.random() * 2.6, 3);
  }
  return { pos: new Float32Array(pos), col: new Float32Array(col), meta: new Float32Array(meta), count: pos.length / 3 };
}

function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function lookAt(e: Vec3, c: Vec3) {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
  let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = zz, xy = 0, xz = -zx; // up = (0,1,0) × z
  l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
}
function mul(a: number[], b: number[]) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

export function Galaxy({ nodes, avoid, planets = true }: {
  nodes: GalaxyNode[];
  /** 首屏文字容器的选择器，天体和星球经过时自动隐去 */
  avoid?: string;
  /** 是否画星球 */
  planets?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fxCanvas = useRef<HTMLCanvasElement>(null);
  const items = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const host = box.current, cv = canvas.current, fx = fxCanvas.current;
    const fctx = fx?.getContext("2d");
    if (!host || !cv || !fx || !fctx) return;
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) { host.classList.add("gx-fallback"); return; }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = innerWidth < 900;

    const link = (v: string, f: string) => {
      const p = gl.createProgram()!;
      const attach = (type: number, source: string) => {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(p, shader);
        gl.deleteShader(shader); // 程序仍持有着色器，删除程序时一起释放。
      };
      attach(gl.VERTEX_SHADER, v);
      attach(gl.FRAGMENT_SHADER, f);
      gl.linkProgram(p);
      if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
      gl.deleteProgram(p);
      return null;
    };
    const prog = link(VERT, FRAG), warp = link(WARP_VERT, WARP_FRAG);
    if (!prog || !warp) {
      gl.deleteProgram(prog);
      gl.deleteProgram(warp);
      host.classList.add("gx-fallback");
      return;
    }
    host.classList.remove("gx-fallback");
    // 星球着色器编译失败时只是不画星球，银河照常。
    const planet = planets ? link(PLANET_VERT, PLANET_FRAG) : null;

    // WebGL1 的顶点属性开关是全局的，切换程序时按需开启、关掉多余的。
    type Attr = { loc: number; buf: WebGLBuffer | null; size: number };
    const enabled = new Set<number>();
    const buffer = (p: WebGLProgram, name: string, arr: Float32Array, size: number): Attr => {
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      return { loc: gl.getAttribLocation(p, name), buf, size };
    };
    const bindProgram = (p: WebGLProgram, attrs: Attr[]) => {
      gl.useProgram(p);
      const want = new Set(attrs.map(a => a.loc));
      enabled.forEach(l => { if (!want.has(l)) { gl.disableVertexAttribArray(l); enabled.delete(l); } });
      for (const a of attrs) {
        gl.bindBuffer(gl.ARRAY_BUFFER, a.buf); gl.vertexAttribPointer(a.loc, a.size, gl.FLOAT, false, 0, 0);
        if (!enabled.has(a.loc)) { gl.enableVertexAttribArray(a.loc); enabled.add(a.loc); }
      }
    };

    const data = buildParticles(narrow ? 0.4 : 1);
    const galaxyAttrs = [buffer(prog, "aPos", data.pos, 3), buffer(prog, "aCol", data.col, 3), buffer(prog, "aMeta", data.meta, 3)];
    const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const uVP = U(prog, "uVP"), uTime = U(prog, "uTime"), uIntro = U(prog, "uIntro"), uPx = U(prog, "uPx"), uShift = U(prog, "uShift"), uShiftY = U(prog, "uShiftY");

    // 曲速星流：每颗星两个顶点（头、尾），画成线段。
    const nWarp = narrow ? 600 : 1300;
    const wPos = new Float32Array(nWarp * 6), wTail = new Float32Array(nWarp * 2);
    for (let i = 0; i < nWarp; i++) {
      const r = 1.4 + Math.pow(Math.random(), 0.7) * 13, a = Math.random() * Math.PI * 2, ph = Math.random();
      for (let k = 0; k < 2; k++) { wPos.set([Math.cos(a) * r, Math.sin(a) * r * 0.72, ph], (i * 2 + k) * 3); wTail[i * 2 + k] = k; }
    }
    const warpAttrs = [buffer(warp, "aPos", wPos, 3), buffer(warp, "aTail", wTail, 1)];
    const wProj = U(warp, "uProj"), wTravel = U(warp, "uTravel"), wStreak = U(warp, "uStreak"), wShift = U(warp, "uShift"), wShiftY = U(warp, "uShiftY"), wBright = U(warp, "uBright"), wFade = U(warp, "uFade");

    const quadAttrs = planet ? [buffer(planet, "aCorner", new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), 2)] : [];
    const PU = planet ? Object.fromEntries(["uProj", "uCenter", "uSize", "uExtent", "uShift", "uShiftY", "uL", "uC1", "uC2", "uC3", "uAtmo", "uAxis", "uRingN",
      "uKind", "uTime", "uSpin", "uRing", "uAlpha", "uAA", "uSeed", "uDim"].map(n => [n, U(planet, n)])) : {};
    let flyZ = -FLY_FAR * 0.55, flyIdx = 0;

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.clearColor(3 / 255, 6 / 255, 12 / 255, 1);

    const dpr = Math.min(devicePixelRatio || 1, narrow ? 1.5 : 2);
    let W = 0, H = 0, shift = 0, shiftY = 0, frame = 0, visible = true, start = 0, last = 0, travel = 0;
    let mx = 0, my = 0, cmx = 0, cmy = 0, nextMeteor = 1.2;
    let avoidRect: DOMRect | null = null;
    const phases = nodes.map((_, i) => i * 1.7 + 0.4);
    type Meteor = { x: number; y: number; dx: number; dy: number; v: number; len: number; w: number; age: number; life: number; hue: string; fire: boolean };
    type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number };
    const meteors: Meteor[] = [], sparks: Spark[] = [];

    const measure = () => {
      W = host.clientWidth; H = host.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      fx.width = cv.width; fx.height = cv.height;
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gl.viewport(0, 0, cv.width, cv.height);
      shift = W >= 900 ? 0.28 : 0;
      // 窄屏上文字占满首屏，把银心移到按钮下方，避免压住正文。
      shiftY = W >= 900 ? 0 : -0.62;
      const el = avoid ? host.parentElement?.querySelector(avoid) : null;
      const hr = host.getBoundingClientRect();
      // 文字容器可能撑满整列，以第一个子元素（标题）的顶边为准。
      avoidRect = el ? (() => {
        const r = el.getBoundingClientRect(), top = el.firstElementChild?.getBoundingClientRect().top ?? r.top;
        return new DOMRect(r.left - hr.left - 40, top - hr.top - 30, r.width + 80, r.bottom - top + 60);
      })() : null;
    };

    const spawnMeteor = () => {
      const fire = Math.random() < 0.16;
      const a = 2.35 + Math.random() * 0.35;
      meteors.push({
        x: W * (narrow ? 0.2 : 0.42) + Math.random() * W * 0.7, y: -40 + Math.random() * H * 0.4,
        dx: Math.cos(a), dy: Math.sin(a), v: fire ? 520 + Math.random() * 260 : 820 + Math.random() * 600,
        len: fire ? 360 + Math.random() * 160 : 140 + Math.random() * 200, w: fire ? 2.6 : 1 + Math.random() * 1.2,
        age: 0, life: fire ? 1.8 + Math.random() * 0.6 : 0.7 + Math.random() * 0.6,
        hue: fire ? "255,190,110" : Math.random() < 0.25 ? "255,226,160" : "190,232,255", fire,
      });
    };

    function drawMeteors(dt: number) {
      fctx!.clearRect(0, 0, W, H);
      if (still) return;
      nextMeteor -= dt;
      if (nextMeteor <= 0) { spawnMeteor(); if (Math.random() < 0.2) spawnMeteor(); nextMeteor = 0.9 + Math.random() * 2.2; }
      fctx!.globalCompositeOperation = "lighter";
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.age += dt;
        if (m.age > m.life) { meteors.splice(i, 1); continue; }
        const hx = m.x + m.dx * m.v * m.age, hy = m.y + m.dy * m.v * m.age;
        const tl = m.len * Math.min(1, m.age * 4), tx = hx - m.dx * tl, ty = hy - m.dy * tl;
        const k = Math.min(1, m.age / 0.08) * (1 - Math.max(0, (m.age - m.life * 0.65) / (m.life * 0.35)));
        const g = fctx!.createLinearGradient(hx, hy, tx, ty);
        g.addColorStop(0, `rgba(${m.hue},${0.95 * k})`); g.addColorStop(0.25, `rgba(${m.hue},${0.45 * k})`); g.addColorStop(1, `rgba(${m.hue},0)`);
        fctx!.strokeStyle = g; fctx!.lineWidth = m.w; fctx!.lineCap = "round";
        fctx!.beginPath(); fctx!.moveTo(hx, hy); fctx!.lineTo(tx, ty); fctx!.stroke();
        const r = m.fire ? 16 : 7;
        const h = fctx!.createRadialGradient(hx, hy, 0, hx, hy, r);
        h.addColorStop(0, `rgba(255,255,255,${k})`); h.addColorStop(0.3, `rgba(${m.hue},${0.6 * k})`); h.addColorStop(1, `rgba(${m.hue},0)`);
        fctx!.fillStyle = h; fctx!.beginPath(); fctx!.arc(hx, hy, r, 0, 7); fctx!.fill();
        // 火流星沿途掉落火星
        if (m.fire && Math.random() < 0.9) sparks.push({ x: hx, y: hy, vx: (Math.random() - 0.5) * 60 - m.dx * 40, vy: (Math.random() - 0.5) * 60 - m.dy * 40, age: 0, life: 0.5 + Math.random() * 0.5 });
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.age += dt;
        if (p.age > p.life) { sparks.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        fctx!.fillStyle = `rgba(255,200,130,${0.8 * (1 - p.age / p.life)})`;
        fctx!.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
      fctx!.globalCompositeOperation = "source-over";
    }

    function draw(now: number) {
      if (!start) { start = now; last = now; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = still ? 24 : (now - start) / 1000 + 6;
      const raw = still ? 1 : Math.min(1, (now - start) / 3600);
      const intro = 1 - Math.pow(1 - raw, 3);
      cmx += (mx - cmx) * 0.04; cmy += (my - cmy) * 0.04;
      const scroll = Math.min(1, Math.max(0, -host!.getBoundingClientRect().top / Math.max(1, H)));
      // 镜头呼吸：约 60 秒一个周期推近、拉远；开场从深空飞入；滚动时冲向银心。
      const breathe = still ? 0 : Math.sin(t * 0.105);
      const dist = (W >= 900 ? 8.6 : 12.5) + breathe * 1.9 - scroll * 4.6 + (1 - intro) * 9;
      const approach = still ? 0 : Math.max(0, -Math.cos(t * 0.105) * 0.2);
      const speed = 2.4 + approach * 34 + (1 - intro) * 26 + scroll * 14;
      travel += (speed * dt) / 60;
      const elev = 0.58 + cmy * 0.14 + scroll * 0.25, az = cmx * 0.3 + (still ? 0 : Math.sin(t * 0.05) * 0.12);
      const eye: Vec3 = [Math.sin(az) * Math.cos(elev) * dist, Math.sin(elev) * dist, Math.cos(az) * Math.cos(elev) * dist];
      const proj = perspective(0.8, W / Math.max(1, H), 0.1, 200);
      const view = lookAt(eye, [0, -0.2, 0]);
      const vp = mul(proj, view);

      // 星球：换算到镜头坐标，按远近分成「银河背后」和「银河前面」两批。
      type Placed = { pl: Planet; c: Vec3; alpha: number; sx: number; sy: number; sr: number };
      const placed: Placed[] = [];
      if (planet) {
        const toView = (p: Vec3): Vec3 => [view[0] * p[0] + view[4] * p[1] + view[8] * p[2] + view[12], view[1] * p[0] + view[5] * p[1] + view[9] * p[2] + view[13], view[2] * p[0] + view[6] * p[1] + view[10] * p[2] + view[14]];
        const fade = Math.max(0, Math.min(1, (intro - 0.25) / 0.5));
        const add = (pl: Planet, c: Vec3, a: number) => {
          if (c[2] > -0.8 || a <= 0) return;
          const z = -c[2], sx = ((proj[0] * c[0]) / z + shift) * 0.5 * W + W / 2, sy = H / 2 - ((proj[5] * c[1]) / z + shiftY) * 0.5 * H;
          const sr = (proj[5] * pl.r / z) * H / 2, ext = sr * (pl.ring ? 2.3 : 1.4);
          if (sx + ext < 0 || sx - ext > W || sy + ext < 0 || sy - ext > H) return;
          // 压到首屏文字上时淡掉
          const ar = avoidRect;
          if (ar) {
            const dx = Math.max(ar.left - 140 - sx, 0, sx - ar.right), dy = Math.max(ar.top - sy, 0, sy - ar.bottom);
            a *= 0.12 + 0.88 * Math.min(1, Math.hypot(dx, dy) / Math.max(1, sr));
          }
          placed.push({ pl, c, alpha: a, sx, sy, sr });
        };
        for (const p of WORLD_PLANETS) add(p, toView(p.p), fade);
        // 迎面飞来的星球随航速前进；飞过镜头后换下一颗，重新从深处出现。
        if (!still) {
          flyZ += 0.8 * speed * dt;
          if (flyZ > -FLY_NEAR) { flyZ = -FLY_FAR; flyIdx = (flyIdx + 1) % FLYBY.length; }
        }
        const f = FLYBY[flyIdx];
        add(f, [f.x, f.y, flyZ], fade * Math.min(1, (FLY_FAR + flyZ) / 18) * (W >= 900 ? 1 : 0));
        placed.sort((a, b) => a.c[2] - b.c[2]);
      }
      const coreDepth = -(view[14]);
      const drawPlanets = (list: Placed[]) => {
        if (!planet || !list.length) return;
        bindProgram(planet, quadAttrs);
        gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
        gl!.uniformMatrix4fv(PU.uProj, false, new Float32Array(proj));
        gl!.uniform1f(PU.uShift, shift);
        gl!.uniform1f(PU.uShiftY, shiftY);
        gl!.uniform1f(PU.uTime, t);
        const core: Vec3 = [view[12], view[13], view[14]];
        for (const { pl, c, alpha, sr } of list) {
          // 光从银心照来，再加一点朝向镜头的补光，正面不至于全黑。
          let lx = core[0] - c[0], ly = core[1] - c[1], lz = core[2] - c[2];
          const ll = Math.hypot(lx, ly, lz) || 1;
          lx = lx / ll + 0.1; ly = ly / ll + 0.2; lz = lz / ll + 0.15;
          const lm = Math.hypot(lx, ly, lz);
          const ext = pl.ring ? 2.4 : 1.45;
          const rn = pl.ring ?? [0, 1, 0];
          const rl = Math.hypot(rn[0], rn[1], rn[2]);
          gl!.uniform3f(PU.uCenter, c[0], c[1], c[2]);
          gl!.uniform1f(PU.uSize, pl.r * ext);
          gl!.uniform1f(PU.uExtent, ext);
          gl!.uniform3f(PU.uL, lx / lm, ly / lm, lz / lm);
          gl!.uniform3f(PU.uC1, ...pl.c1); gl!.uniform3f(PU.uC2, ...pl.c2); gl!.uniform3f(PU.uC3, ...pl.c3); gl!.uniform3f(PU.uAtmo, ...pl.atmo);
          gl!.uniform3f(PU.uRingN, rn[0] / rl, rn[1] / rl, rn[2] / rl);
          gl!.uniform3f(PU.uAxis, rn[0] / rl, rn[1] / rl, rn[2] / rl);
          gl!.uniform1f(PU.uKind, pl.kind);
          gl!.uniform1f(PU.uSpin, pl.spin);
          gl!.uniform1f(PU.uRing, pl.ring ? 1 : 0);
          gl!.uniform1f(PU.uAlpha, alpha);
          gl!.uniform1f(PU.uAA, Math.min(0.5, 1.5 / Math.max(1, sr * dpr)));
          gl!.uniform1f(PU.uSeed, pl.seed);
          gl!.uniform1f(PU.uDim, 0.62);
          gl!.drawArrays(gl!.TRIANGLES, 0, 6);
        }
        gl!.blendFunc(gl!.ONE, gl!.ONE);
      };

      gl!.clear(gl!.COLOR_BUFFER_BIT);
      drawPlanets(placed.filter(p => -p.c[2] > coreDepth + 3));
      bindProgram(prog!, galaxyAttrs);
      gl!.uniformMatrix4fv(uVP, false, new Float32Array(vp));
      gl!.uniform1f(uTime, t);
      gl!.uniform1f(uIntro, intro);
      gl!.uniform1f(uPx, dpr * 10 * Math.max(0.8, H / 900));
      gl!.uniform1f(uShift, shift);
      gl!.uniform1f(uShiftY, shiftY);
      gl!.drawArrays(gl!.POINTS, 0, data.count);

      if (!still) {
        bindProgram(warp!, warpAttrs);
        gl!.uniformMatrix4fv(wProj, false, new Float32Array(proj));
        gl!.uniform1f(wTravel, travel);
        gl!.uniform1f(wStreak, 0.25 + speed * 0.22);
        gl!.uniform1f(wShift, shift);
        gl!.uniform1f(wShiftY, shiftY);
        gl!.uniform1f(wBright, Math.min(1.5, 0.35 + speed * 0.07));
        gl!.uniform2f(wFade, cv!.width, W >= 900 ? 1 : 0);
        gl!.drawArrays(gl!.LINES, 0, nWarp * 2);
      }
      drawPlanets(placed.filter(p => -p.c[2] <= coreDepth + 3));
      drawMeteors(dt);
      const near = placed.filter(p => -p.c[2] <= coreDepth + 3);

      // 天体：与着色器同样的公转公式，投影到屏幕。
      nodes.forEach((n, i) => {
        const el = items.current[i];
        if (!el) return;
        if (W < 900) { el.style.opacity = "0"; return; }
        const ang = n.a + t * (0.018 + 0.03 / (n.r + 0.8));
        const p: Vec3 = [Math.cos(ang) * n.r, n.y ?? 0, Math.sin(ang) * n.r];
        const cw = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
        if (cw < 0.5) { el.style.opacity = "0"; return; }
        const cx = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12] + shift * cw;
        const cy = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
        const sx = (cx / cw * 0.5 + 0.5) * W, sy = (0.5 - cy / cw * 0.5) * H;
        const depth = Math.max(0.55, Math.min(1, 1.6 - (cw - 7) / 7));
        const twinkle = still ? 0.9 : 0.68 + 0.32 * Math.pow(Math.sin(t * 0.55 + phases[i]) * 0.5 + 0.5, 0.6);
        let o = depth * twinkle * Math.max(0, (intro - 0.6) / 0.4);
        const ar = avoidRect;
        if (ar && sx > ar.left - 140 && sx < ar.right && sy > ar.top && sy < ar.bottom) o = 0;
        if (sx < 40 || sx > W - 180 || sy < 90 || sy > H - 100) o = 0;
        // 被前景星球挡住时隐去
        for (const q of near) if (-q.c[2] < cw && Math.hypot(sx - q.sx, sy - q.sy) < q.sr * 1.1) o *= 0.08;
        const s = Math.max(0.8, Math.min(1.4, 12 / cw));
        el.style.opacity = o.toFixed(3);
        el.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) translate(-16px,-50%) scale(${s.toFixed(3)})`;
        el.style.zIndex = String(Math.round(200 - cw * 8));
      });
    }
    function loop(now: number) {
      draw(now);
      if (visible && !still) frame = requestAnimationFrame(loop);
    }
    const restart = () => { cancelAnimationFrame(frame); last = 0; frame = requestAnimationFrame(loop); };
    const size = new ResizeObserver(() => { measure(); restart(); });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) restart(); });
    const onMove = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
    size.observe(host); seen.observe(host);
    if (!still) addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); removeEventListener("pointermove", onMove);
      // React 可能在同一画布上重新初始化；仅释放本次创建的 GPU 资源。
      for (const loc of enabled) gl.disableVertexAttribArray(loc);
      for (const attr of [...galaxyAttrs, ...warpAttrs, ...quadAttrs]) gl.deleteBuffer(attr.buf);
      gl.useProgram(null);
      gl.deleteProgram(prog);
      gl.deleteProgram(warp);
      gl.deleteProgram(planet);
    };
  }, [nodes, avoid, planets]);

  return <div ref={box} className="gx" aria-hidden="true">
    <canvas ref={canvas} />
    <canvas ref={fxCanvas} className="gx-fx" />
    {nodes.map((n, i) => <div key={n.name} ref={el => { items.current[i] = el; }} className="gx-node">
      <span className={`gx-icon${n.logo ? "" : " mono"}`}>{n.logo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={n.logo} alt="" width={32} height={32} />
        : <b>{n.mono}</b>}</span>
      <span className="gx-name">{n.name}</span>
    </div>)}
  </div>;
}
