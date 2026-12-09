// 火星场景：WebGL 光线求交画出一颗火星（地平线 / 轨道 / 黄昏三种机位），上面再叠一层陨石雨。
//
// 第一遍：全屏片元着色器。每个像素发一条视线和火星（半径 1 的球）求交：
//   - 打中：用三维噪声画反照率（亮尘埃、暗玄武岩），用胞状噪声画撞击坑，
//     坑壁按太阳方向分出明暗；近处叠沙丘纹理；远处按距离加大气雾，地平线自然发白发暖。
//   - 没打中：按视线离球心的最近距离算出贴着地平线的大气辉光，太阳那一侧偏蓝（火星的日落是蓝色的），
//     再画三层星空。
// 第二遍：陨石。每颗陨石在 CPU 上按屏幕坐标模拟，画成头亮尾暗的长条加一个光斑，加色混合。
//   - 所有陨石都从同一个辐射点射出（流星雨的真实规律），越近的越大越快。
//   - 大火流星会中途碎裂，沿途掉火星，身后留下慢慢散开的余迹；冲到地平线时炸出闪光和尘埃光晕。
//   - 首屏文字所在区域的陨石自动压暗。
// 不支持 WebGL 时容器加 .mars-fallback，显示 CSS 画的静态地平线；系统开启「减少动态效果」时只画一帧。
import { useEffect, useRef } from "react";

export type MarsPreset = "horizon" | "orbit" | "dusk";

interface PresetConfig {
  /** 火星球心（相机坐标系，相机在原点、看向 -z） */
  center: [number, number, number];
  /** 相机俯仰（弧度，负数向下看） */
  pitch: number;
  /** 半视场角的正切 */
  fov: number;
  /** 太阳方向 */
  sun: [number, number, number];
  /** 画面中心偏移（NDC），把火星推到一侧给文字留空间 */
  shift: [number, number];
  /** 窄屏（竖屏）上的偏移和球心；不填时沿用宽屏 */
  narrow?: { shift: [number, number]; center: [number, number, number] };
  /** 自转速度 */
  spin: number;
  /** 大气雾浓度 */
  haze: number;
  /** 陨石密度倍数 */
  meteors: number;
  /** 大火流星平均间隔（秒），0 表示没有 */
  bolideEvery: number;
  /** 滚动时镜头下降的幅度 */
  dive: number;
  /** 自转轴倾角：站在地面的机位要倾到赤道附近，否则脚下是白色极冠 */
  tilt: number;
}

const PRESETS: Record<MarsPreset, PresetConfig> = {
  horizon: { center: [0, -1.06, 0], pitch: -0.28, fov: 0.5, sun: [0.75, 0.32, -0.55], shift: [0, 0], spin: 0.006, haze: 1.6, meteors: 1, bolideEvery: 2.8, dive: 1, tilt: 1.1 },
  orbit: { center: [0, 0, -3.15], pitch: 0, fov: 0.46, sun: [-0.86, 0.3, 0.42], shift: [0.44, -0.02], spin: 0.03, haze: 0, meteors: 0.35, bolideEvery: 0, dive: 0, tilt: 0.42, narrow: { shift: [0, -0.72], center: [0, 0, -3.9] } },
  dusk: { center: [0, -1.035, 0], pitch: -0.16, fov: 0.5, sun: [-0.28, 0.035, -1], shift: [0, 0], spin: 0.004, haze: 2.2, meteors: 0.45, bolideEvery: 8, dive: 0.4, tilt: 1.0 },
};

const QUAD_VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const PLANET_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uCenter;
uniform float uPitch;
uniform float uYaw;
uniform float uFov;
uniform vec2 uShift;
uniform vec3 uSun;
uniform float uSpin;
uniform float uHaze;
uniform float uTilt;

float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 hash33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// fp 是一个像素在球面上覆盖的长度：频率高到一个像素装不下时，这一层换成平均值，远处不闪烁。
float fbm(vec3 p, float fp) {
  float s = 0.0, a = 0.5, f = 1.0;
  for (int i = 0; i < 6; i++) {
    float w = 1.0 - smoothstep(0.25, 0.9, fp * f);
    s += a * mix(0.5, vnoise(p * f), w);
    f *= 2.03; a *= 0.5;
  }
  return s;
}

// 撞击坑：返回 x = 明暗，y = 反照率增减（新坑周围的亮色溅射物）。
// 坑内背向太阳的那面坑壁朝着光，所以亮；朝向太阳的那面在阴影里。坑外的坑唇正好相反。
vec2 craters(vec3 p, vec3 L, float fp) {
  float w = 1.0 - smoothstep(0.12, 0.55, fp);
  if (w <= 0.0) return vec2(0.0);
  vec3 id = floor(p), fr = fract(p);
  float shade = 0.0, alb = 0.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(float(x), float(y), float(z));
    vec3 h = hash33(id + g);
    if (h.z > 0.42) continue;
    vec3 c = g + 0.2 + 0.6 * h - fr;
    float r = 0.16 + 0.3 * h.x * h.x;
    float len = length(c);
    float d = len / r;
    if (d > 1.7) continue;
    vec3 v = -c / (len + 1e-4);
    float lv = dot(v, L);
    if (d < 1.0) {
      shade += -lv * 1.25 * d * d;
      alb -= 0.08 * (1.0 - d);
    } else if (d < 1.38) {
      shade += lv * 0.8 * (1.38 - d) / 0.38;
    }
    if (h.y > 0.72 && d > 0.9) alb += 0.16 * (1.7 - d) / 0.8;
  }
  return vec2(shade, alb) * w;
}

vec3 stars(vec3 d) {
  vec2 uv = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)));
  vec3 col = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float sc = 80.0 + fi * 75.0;
    vec2 g = uv * sc;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    vec3 h = hash33(vec3(id, fi * 7.13));
    if (h.z < 0.86 - fi * 0.03) continue;
    vec2 o = (h.xy - 0.5) * 0.6;
    float r = length(f - o);
    float k = 70.0 * (sc / 80.0) * (sc / 80.0) * 0.35 + 30.0;
    float tw = 0.65 + 0.35 * sin(uTime * (0.8 + h.x * 2.6) + h.y * 40.0);
    col += exp(-r * r * k) * tw * mix(vec3(1.0, 0.82, 0.66), vec3(0.72, 0.84, 1.0), h.x) * (0.35 + 0.9 * h.y * h.y) * (1.0 - fi * 0.22);
  }
  return col;
}

// 近处的地表起伏：两层高频噪声。只用来扰动法线（凹凸贴图），让低角度的阳光拉出碎石和沙脊的阴影。
float relief(vec3 q, float fp) {
  return fbm(q * 150.0, fp * 150.0) * 0.65 + fbm(q * 700.0 + 7.0, fp * 700.0) * 0.35;
}

vec3 rotY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }
vec3 rotX(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); }
// 世界坐标 → 星球自身坐标：先倾斜自转轴（站在地面时脚下不是极点），再自转
vec3 toBody(vec3 v) { return rotY(rotX(v, uTilt), uSpin); }

void main() {
  vec2 p = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  p -= uShift;
  p.x *= uRes.x / uRes.y;
  vec3 d = normalize(vec3(p * uFov, -1.0));
  float cp = cos(uPitch), sp = sin(uPitch);
  d = vec3(d.x, d.y * cp - d.z * sp, d.y * sp + d.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  d = vec3(d.x * cy - d.z * sy, d.y, d.x * sy + d.z * cy);

  vec3 L = normalize(uSun);
  vec3 oc = -uCenter;
  float b = dot(oc, d);
  float c = dot(oc, oc) - 1.0;
  float h = b * b - c;
  float sunAlign = max(dot(d, L), 0.0);

  // 大气颜色：白天是奶油橙，太阳附近带一点冷蓝
  vec3 dust = vec3(1.0, 0.56, 0.3);
  vec3 blue = vec3(0.55, 0.76, 1.0);
  vec3 col;

  if (h > 0.0 && -b - sqrt(h) > 0.0) {
    float t = -b - sqrt(h);
    vec3 pos = d * t;
    vec3 n = normalize(pos - uCenter);
    float mu = max(dot(n, -d), 0.0);
    // 像素在球面上的覆盖长度，越靠近地平线越大
    float fp = t * (2.0 * uFov / uRes.y) / max(mu, 0.03);
    vec3 q = toBody(n);
    vec3 Lq = toBody(L);
    float nl = dot(n, L);

    // 反照率：大块亮尘埃与暗区
    float big = fbm(q * 2.3 + 3.1, fp * 2.3);
    float mid = fbm(q * 11.0, fp * 11.0);
    vec3 bright = vec3(0.86, 0.5, 0.3), dark = vec3(0.34, 0.17, 0.11), deep = vec3(0.2, 0.09, 0.06);
    vec3 alb = mix(dark, bright, smoothstep(0.42, 0.58, big + (mid - 0.5) * 0.45));
    alb = mix(alb, deep, smoothstep(0.56, 0.72, fbm(q * 5.0 + 9.0, fp * 5.0)) * 0.75);
    alb *= 0.82 + 0.36 * fbm(q * 48.0, fp * 48.0);
    // 沙丘：只在近处出现
    float dune = sin(dot(q, vec3(260.0, 40.0, 150.0)) + fbm(q * 30.0, fp * 30.0) * 9.0);
    alb *= 1.0 + 0.09 * dune * (1.0 - smoothstep(0.0002, 0.0008, fp)) * smoothstep(0.45, 0.6, big);

    vec3 Lt = Lq - q * dot(Lq, q);
    float graze = clamp(length(Lt), 0.0, 1.0);
    Lt = Lt / (graze + 1e-4);
    vec2 cr = craters(q * 7.0, Lt, fp * 7.0) + craters(q * 21.0 + 5.0, Lt, fp * 21.0) * 0.75 + craters(q * 60.0 + 11.0, Lt, fp * 60.0) * 0.45
      + craters(q * 190.0 + 17.0, Lt, fp * 190.0) * 0.35;
    alb *= 1.0 + cr.y;

    // 极冠（轨道视角可见）
    float cap = smoothstep(0.84, 0.9, abs(q.y) + (big - 0.5) * 0.12);
    alb = mix(alb, vec3(0.95, 0.88, 0.84), cap);

    // 凹凸：沿切线方向取差分，得到高度梯度，把法线往下坡方向推
    vec3 T = normalize(cross(n, abs(n.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 B = cross(n, T);
    float e = 0.00025;
    float near = 1.0 - smoothstep(0.0004, 0.004, fp);
    if (near > 0.0) {
      vec3 Tq = toBody(T), Bq = toBody(B);
      float h0 = relief(q, fp);
      float gx = (relief(q + Tq * e, fp) - h0) / e;
      float gy = (relief(q + Bq * e, fp) - h0) / e;
      vec3 nb = normalize(n - (T * gx + B * gy) * 0.0007 * near);
      nl = mix(nl, dot(nb, L), near);
      // 碎石：高频噪声里的亮点和暗点
      float pebble = vnoise(q * 2600.0);
      alb *= 1.0 + near * (smoothstep(0.78, 0.9, pebble) * 0.35 - smoothstep(0.2, 0.08, pebble) * 0.3);
    }
    float diff = clamp((nl + 0.12) / 1.12, 0.0, 1.0);
    diff = diff * diff * (3.0 - 2.0 * diff);
    float shade = 1.0 + cr.x * graze * 0.75;
    col = alb * diff * max(shade, 0.05) * 1.35 + alb * vec3(0.06, 0.035, 0.03);

    // 边缘大气和远处的雾
    float lit = smoothstep(-0.2, 0.4, nl);
    vec3 atm = mix(dust, blue, pow(sunAlign, 14.0) * 0.75);
    col += atm * pow(1.0 - mu, 5.0) * 0.55 * lit;
    float hz = 1.0 - exp(-t * uHaze);
    col = mix(col, atm * (0.08 + 0.42 * lit) + vec3(1.0, 0.8, 0.6) * pow(sunAlign, 6.0) * 0.35, hz * 0.8);
  } else {
    // 视线上离球心最近的点：在相机身后时就是相机自己（不能用整条直线的最近点，否则抬头看天也会发亮）
    float tc = max(-b, 0.0);
    float dmin = tc > 0.0 ? sqrt(max(dot(oc, oc) - b * b, 0.0)) : length(oc);
    vec3 lp = normalize(oc + d * tc);
    float lit = smoothstep(-0.35, 0.35, dot(lp, L));
    vec3 atm = mix(dust, blue, pow(sunAlign, 24.0) * 0.8);
    // 站在地面附近：按光学厚度算，平视地平线最厚最亮，抬头看越来越薄，头顶能看到星星
    float a0 = max(length(oc) - 1.0, 0.0);
    float sinE = dot(d, normalize(oc));
    float ground = 1.0 - exp(-0.12 * exp(-a0 / 0.008) / max(sinE + 0.035, 0.035));
    // 从太空看：视线擦过大气层的那一圈辉光。dmin 在视线转向身后时连续变化，所以不会出现硬边。
    float alt = max(dmin - 1.0, 0.0);
    float limb = exp(-alt / 0.012) * 0.9 + exp(-alt / 0.035) * 0.12;
    float glow = max(ground * 0.85, limb);
    col = stars(d) * (1.0 - clamp(glow * 2.0, 0.0, 1.0));
    col += atm * glow * (0.15 + 0.95 * lit);
    // 太阳在地平线附近时的光晕
    // 太阳：一个小而亮的日面，外面一圈偏蓝的光晕（火星日落的颜色）
    float sunUp = smoothstep(-0.02, 0.02, dot(d, normalize(oc)));
    col += vec3(1.0, 0.95, 0.88) * smoothstep(0.99985, 0.99995, sunAlign) * 3.0 * sunUp;
    col += blue * pow(sunAlign, 90.0) * 0.9 * lit + vec3(1.0, 0.78, 0.55) * pow(sunAlign, 22.0) * 0.18 * lit;
  }

  col = vec3(1.0) - exp(-col * 1.25);
  col = pow(col, vec3(0.92));
  gl_FragColor = vec4(col, 1.0);
}`;

const FX_VERT = `
attribute vec2 aPos;
attribute vec2 aUv;
attribute vec4 aCol;
attribute float aKind;
uniform vec2 uView;
varying vec2 vUv;
varying vec4 vCol;
varying float vKind;
void main() {
  vUv = aUv; vCol = aCol; vKind = aKind;
  gl_Position = vec4(aPos.x / uView.x * 2.0 - 1.0, 1.0 - aPos.y / uView.y * 2.0, 0.0, 1.0);
}`;

const FX_FRAG = `
precision mediump float;
varying vec2 vUv;
varying vec4 vCol;
varying float vKind;
uniform vec4 uAvoid;
uniform float uAvoidPad;
void main() {
  vec3 c;
  if (vKind < 0.5) {
    // 陨石尾迹：横向高斯，纵向从头到尾衰减，中心有一道更白更细的芯
    float along = clamp(vUv.x, 0.0, 1.0);
    float ac = vUv.y;
    float body = exp(-ac * ac * 4.5) * pow(1.0 - along, 1.7);
    float core = exp(-ac * ac * 38.0) * pow(1.0 - along, 5.0);
    c = vCol.rgb * body + vec3(1.0, 0.96, 0.88) * core * 0.9;
  } else {
    // 光斑：头部、火星、闪光、余迹
    float r = length(vUv);
    float g = exp(-r * r * 4.0) * (1.0 - smoothstep(0.6, 1.0, r));
    float core = exp(-r * r * 26.0);
    c = vCol.rgb * g + vec3(1.0, 0.97, 0.9) * core * (vKind > 1.5 ? 0.0 : 0.85);
  }
  // 文字区域压暗
  vec2 p = gl_FragCoord.xy;
  float dx = max(max(uAvoid.x - p.x, p.x - uAvoid.z), 0.0);
  float dy = max(max(uAvoid.y - p.y, p.y - uAvoid.w), 0.0);
  float k = uAvoidPad > 0.0 ? 0.28 + 0.72 * smoothstep(0.0, uAvoidPad, length(vec2(dx, dy))) : 1.0;
  gl_FragColor = vec4(c * vCol.a * k, 1.0);
}`;

type V3 = [number, number, number];

interface Meteor {
  x: number; y: number; dx: number; dy: number;
  speed: number; len: number; width: number;
  age: number; life: number;
  /** 0 普通，1 大火流星，2 碎片 */
  kind: 0 | 1 | 2;
  col: V3;
  impact: boolean;
  splitAt: number;
  trainT: number;
  sparkT: number;
}
interface Sprite { x: number; y: number; vx: number; vy: number; r0: number; r1: number; age: number; life: number; col: V3; a: number; kind: 1 | 2; g: number; sx: number }

const HUES: V3[] = [[1, 0.62, 0.32], [1, 0.74, 0.46], [1, 0.5, 0.24], [0.95, 0.85, 0.7]];

export function MarsScene({ preset = "horizon", avoid, className, meteors: showMeteors = true }: {
  preset?: MarsPreset;
  /** 是否画陨石；关掉后只剩火星和星空，适合做内页背景 */
  meteors?: boolean;
  /** 文字容器的选择器：陨石经过时压暗 */
  avoid?: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = box.current, cv = canvas.current;
    if (!host || !cv) return;
    const cfg = PRESETS[preset];
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance", premultipliedAlpha: false });
    if (!gl) { host.classList.add("mars-fallback"); return; }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const link = (vs: string, fs: string) => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
        gl.attachShader(p, s); gl.deleteShader(s);
      }
      gl.linkProgram(p);
      if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
      gl.deleteProgram(p);
      return null;
    };
    const planet = link(QUAD_VERT, PLANET_FRAG), fx = link(FX_VERT, FX_FRAG);
    if (!planet || !fx) { gl.deleteProgram(planet); gl.deleteProgram(fx); host.classList.add("mars-fallback"); return; }
    host.classList.remove("mars-fallback");

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const qLoc = gl.getAttribLocation(planet, "aPos");
    const PU = Object.fromEntries(["uRes", "uTime", "uCenter", "uPitch", "uYaw", "uFov", "uShift", "uSun", "uSpin", "uHaze", "uTilt"].map(n => [n, gl.getUniformLocation(planet, n)]));

    const STRIDE = 9;
    const MAX_QUADS = 2400;
    const fxData = new Float32Array(MAX_QUADS * 6 * STRIDE);
    const fxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, fxBuf);
    gl.bufferData(gl.ARRAY_BUFFER, fxData.byteLength, gl.DYNAMIC_DRAW);
    const fLoc = { pos: gl.getAttribLocation(fx, "aPos"), uv: gl.getAttribLocation(fx, "aUv"), col: gl.getAttribLocation(fx, "aCol"), kind: gl.getAttribLocation(fx, "aKind") };
    const uView = gl.getUniformLocation(fx, "uView"), uAvoid = gl.getUniformLocation(fx, "uAvoid"), uAvoidPad = gl.getUniformLocation(fx, "uAvoidPad");

    const narrow = innerWidth < 760;
    const dpr = Math.min(devicePixelRatio || 1, narrow ? 1 : 1.25);
    let W = 0, H = 0, frame = 0, visible = true, start = 0, last = 0, warmed = false;
    let mx = 0, my = 0, cmx = 0, cmy = 0;
    let pitch = cfg.pitch, yaw = 0;
    const center: V3 = [...cfg.center];
    let shift: [number, number] = [...cfg.shift];
    let baseCenter: V3 = [...cfg.center];
    let avoidRect: [number, number, number, number] | null = null;
    const meteors: Meteor[] = [];
    const sprites: Sprite[] = [];
    let nextSmall = 0, nextBolide = still ? 1e9 : (cfg.bolideEvery ? 0.5 : 1e9);
    const horizon = new Float32Array(65);

    // —— 和着色器完全相同的视线计算，用来求每一列的地平线高度 ——
    const ray = (px: number, py: number): V3 => {
      let x = (px / W) * 2 - 1 - shift[0], y = 1 - (py / H) * 2 - shift[1];
      x *= W / H;
      let d: V3 = [x * cfg.fov, y * cfg.fov, -1];
      const l = Math.hypot(...d); d = [d[0] / l, d[1] / l, d[2] / l];
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      d = [d[0], d[1] * cp - d[2] * sp, d[1] * sp + d[2] * cp];
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      return [d[0] * cy - d[2] * sy, d[1], d[0] * sy + d[2] * cy];
    };
    const hits = (px: number, py: number) => {
      const d = ray(px, py), oc: V3 = [-center[0], -center[1], -center[2]];
      const b = oc[0] * d[0] + oc[1] * d[1] + oc[2] * d[2];
      const c = oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2] - 1;
      const h = b * b - c;
      return h > 0 && -b - Math.sqrt(h) > 0;
    };
    const updateHorizon = () => {
      for (let i = 0; i <= 64; i++) {
        const x = (i / 64) * W;
        if (!hits(x, H)) { horizon[i] = H * 2; continue; }
        if (hits(x, 0)) { horizon[i] = -1; continue; }
        let lo = 0, hi = H;
        for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (hits(x, m)) hi = m; else lo = m; }
        horizon[i] = hi;
      }
    };
    const horizonAt = (x: number) => {
      const f = Math.max(0, Math.min(64, (x / Math.max(1, W)) * 64)), i = Math.floor(f), t = f - i;
      return i >= 64 ? horizon[64] : horizon[i] * (1 - t) + horizon[i + 1] * t;
    };

    const measure = () => {
      W = host.clientWidth; H = host.clientHeight;
      const tall = cfg.narrow && W < 760;
      shift = tall ? [...cfg.narrow!.shift] : [...cfg.shift];
      baseCenter = tall ? [...cfg.narrow!.center] : [...cfg.center];
      center[0] = baseCenter[0]; center[1] = baseCenter[1]; center[2] = baseCenter[2];
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const el = avoid ? host.parentElement?.querySelector(avoid) : null;
      if (el) {
        const hr = host.getBoundingClientRect(), r = el.getBoundingClientRect();
        const x0 = r.left - hr.left, x1 = r.right - hr.left, y0 = r.top - hr.top, y1 = r.bottom - hr.top;
        avoidRect = [x0 * dpr, (H - y1) * dpr, x1 * dpr, (H - y0) * dpr];
      } else avoidRect = null;
    };

    // 辐射点在右上角画面外：所有陨石都从那里射出
    const radiant = () => [W * 1.18, -H * 0.55];

    const spawn = (kind: 0 | 1 | 2, from?: Meteor) => {
      const [rx, ry] = radiant();
      let x: number, y: number;
      if (from) { x = from.x; y = from.y; }
      else {
        // 起点散在上半屏和右侧边缘
        const u = Math.random();
        if (u < 0.7) { x = W * (0.05 + Math.random() * 1.0); y = -20 - Math.random() * H * 0.2; }
        else { x = W + 20; y = Math.random() * H * 0.5; }
        if (kind === 1) { x = W * (0.42 + Math.random() * 0.5); y = -40; }
      }
      let dx = x - rx, dy = y - ry;
      if (from) { dx = from.dx + (Math.random() - 0.5) * 0.16; dy = from.dy + (Math.random() - 0.5) * 0.16; }
      const l = Math.hypot(dx, dy); dx /= l; dy /= l;
      const near = kind === 1 ? 1 : kind === 2 ? 0.55 : Math.pow(Math.random(), 2.2);
      const hy = horizonAt(x + dx * H);
      const toHorizon = Math.max(60, (Math.min(H * 1.1, hy) - y) / Math.max(0.2, dy));
      const speed = kind === 1 ? 520 + Math.random() * 180 : kind === 2 ? (from?.speed ?? 600) * (0.85 + Math.random() * 0.2) : 700 + near * 1400 + Math.random() * 300;
      const reach = kind === 0 ? toHorizon * (0.35 + Math.random() * 0.6) : toHorizon;
      const m: Meteor = {
        x, y, dx, dy, speed,
        len: kind === 1 ? 620 + Math.random() * 240 : kind === 2 ? 200 + Math.random() * 140 : 90 + near * 380 + Math.random() * 80,
        width: kind === 1 ? 8 : kind === 2 ? 3.6 : 1 + near * 3,
        age: 0, life: reach / speed,
        kind, col: kind === 1 ? [1, 0.6, 0.28] : HUES[(Math.random() * HUES.length) | 0],
        impact: kind !== 0 && hy < H * 1.05,
        splitAt: kind === 1 && Math.random() < 0.75 ? 0.45 + Math.random() * 0.25 : 2,
        trainT: 0, sparkT: 0,
      };
      meteors.push(m);
    };

    const sprite = (s: Partial<Sprite> & { x: number; y: number }) => sprites.push({ vx: 0, vy: 0, r0: 4, r1: 4, age: 0, life: 1, col: [1, 0.6, 0.3], a: 1, kind: 1, g: 0, sx: 1, ...s });

    const impact = (x: number, y: number, big: boolean) => {
      const s = big ? 1 : 0.55;
      sprite({ x, y, r0: 8 * s, r1: 90 * s, life: 0.9, col: [1, 0.86, 0.62], a: 1.4, kind: 1 });
      sprite({ x, y: y + 4, r0: 30 * s, r1: 260 * s, life: 3.2, col: [1, 0.42, 0.16], a: 0.5, kind: 2, sx: 3.2 });
      sprite({ x, y: y - 6, r0: 20 * s, r1: 120 * s, life: 2.4, col: [1, 0.6, 0.3], a: 0.35, kind: 2, sx: 1.4 });
      for (let i = 0; i < (big ? 70 : 30); i++) {
        const a = -Math.PI * (0.08 + Math.random() * 0.84), v = (80 + Math.random() * 320) * s;
        sprite({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r0: 2.4, r1: 1, life: 0.6 + Math.random() * 1.1, col: [1, 0.55 + Math.random() * 0.3, 0.25], a: 1.2, kind: 1, g: 260 });
      }
    };

    let n = 0;
    const put = (x: number, y: number, u: number, v: number, c: V3, a: number, kind: number) => {
      const o = n * STRIDE;
      fxData[o] = x; fxData[o + 1] = y; fxData[o + 2] = u; fxData[o + 3] = v;
      fxData[o + 4] = c[0]; fxData[o + 5] = c[1]; fxData[o + 6] = c[2]; fxData[o + 7] = a; fxData[o + 8] = kind;
      n++;
    };
    const quadOf = (p: [number, number, number, number][], c: V3, a: number, kind: number) => {
      if (n + 6 > MAX_QUADS * 6) return;
      for (const i of [0, 1, 2, 2, 1, 3]) put(p[i][0], p[i][1], p[i][2], p[i][3], c, a, kind);
    };
    const streak = (hx: number, hy: number, dx: number, dy: number, len: number, w: number, c: V3, a: number) => {
      const nx = -dy, ny = dx, tx = hx - dx * len, ty = hy - dy * len, tw = w * 0.4;
      quadOf([[hx + nx * w, hy + ny * w, 0, 1], [hx - nx * w, hy - ny * w, 0, -1], [tx + nx * tw, ty + ny * tw, 1, 1], [tx - nx * tw, ty - ny * tw, 1, -1]], c, a, 0);
    };
    const glow = (x: number, y: number, r: number, c: V3, a: number, kind: number, sx = 1) => {
      const rx = r * sx;
      quadOf([[x - rx, y - r, -1, -1], [x + rx, y - r, 1, -1], [x - rx, y + r, -1, 1], [x + rx, y + r, 1, 1]], c, a, kind);
    };

    const step = (dt: number, t: number) => {
      if (!showMeteors) return;
      if (!still) {
        nextSmall -= dt * cfg.meteors;
        while (nextSmall <= 0) { spawn(0); nextSmall += 0.035 + Math.random() * 0.14; }
        nextBolide -= dt;
        if (nextBolide <= 0) { spawn(1); nextBolide = cfg.bolideEvery * (0.7 + Math.random() * 0.7); }
      } else if (!meteors.length) {
        // 静止画面：摆几道定格的流星
        for (let i = 0; i < 14; i++) { spawn(0); const m = meteors[meteors.length - 1]; m.age = m.life * (0.3 + Math.random() * 0.5); }
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if (!still) m.age += dt;
        const hx = m.x + m.dx * m.speed * m.age, hy = m.y + m.dy * m.speed * m.age;
        const k = m.age / m.life;
        if (k >= 1) {
          if (m.impact) impact(hx, Math.min(hy, horizonAt(hx)), m.kind === 1);
          else if (m.kind === 0 && m.width > 2.4) sprite({ x: hx, y: hy, r0: m.width * 3, r1: m.width * 9, life: 0.35, col: m.col, a: 0.9 });
          meteors.splice(i, 1);
          continue;
        }
        if (m.kind === 1 && k > m.splitAt) {
          m.splitAt = 2;
          sprite({ x: hx, y: hy, r0: 12, r1: 70, life: 0.6, col: [1, 0.85, 0.6], a: 1.1 });
          for (let j = 0; j < 2 + ((Math.random() * 2) | 0); j++) {
            spawn(2, { ...m, x: hx, y: hy });
            const f = meteors[meteors.length - 1];
            f.life = (m.life - m.age) * (0.85 + Math.random() * 0.3);
          }
          m.width *= 0.7;
        }
        // 沿途掉火星、留余迹
        if (m.kind !== 0 && !still) {
          m.sparkT -= dt;
          while (m.sparkT <= 0) {
            m.sparkT += m.kind === 1 ? 0.012 : 0.03;
            const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 60;
            sprite({ x: hx, y: hy, vx: -m.dx * m.speed * 0.06 + Math.cos(a) * v, vy: -m.dy * m.speed * 0.06 + Math.sin(a) * v, r0: m.kind === 1 ? 2.6 : 1.8, r1: 0.6, life: 0.4 + Math.random() * 0.7, col: [1, 0.5 + Math.random() * 0.35, 0.2], a: 1.1, kind: 1, g: 40 });
          }
          m.trainT -= dt;
          while (m.trainT <= 0) {
            m.trainT += 0.016;
            sprite({ x: hx, y: hy, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, r0: m.width * 1.4, r1: m.width * 6, life: m.kind === 1 ? 2.6 : 1.4, col: [1, 0.62, 0.4], a: m.kind === 1 ? 0.16 : 0.1, kind: 2 });
          }
        }
      }
      for (let i = sprites.length - 1; i >= 0; i--) {
        const s = sprites[i];
        if (!still) s.age += dt;
        if (s.age >= s.life) { sprites.splice(i, 1); continue; }
        s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      }
      if (sprites.length > 1800) sprites.splice(0, sprites.length - 1800);
      void t;
    };

    const build = () => {
      n = 0;
      for (const s of sprites) {
        const k = s.age / s.life, e = 1 - Math.pow(1 - k, 2.4);
        const r = s.r0 + (s.r1 - s.r0) * e;
        const a = s.a * (s.kind === 2 ? Math.sin(Math.min(1, k * 6) * Math.PI / 2) * (1 - k) : (1 - k) * (1 - k));
        glow(s.x, s.y, r, s.col, a, s.kind, s.sx);
      }
      for (const m of meteors) {
        const hx = m.x + m.dx * m.speed * m.age, hy = m.y + m.dy * m.speed * m.age;
        const k = m.age / m.life;
        const fadeIn = Math.min(1, m.age / 0.12);
        // 大火流星临近终点时亮一下（终端闪光）
        const flare = m.kind === 1 ? 1 + 0.8 * Math.max(0, (k - 0.82) / 0.18) : 1;
        const fadeOut = m.impact ? 1 : 1 - Math.max(0, (k - 0.7) / 0.3);
        const a = fadeIn * fadeOut * flare * (m.kind === 0 ? 0.55 + m.width * 0.25 : 1.2);
        const len = m.len * Math.min(1, m.age * 5);
        streak(hx, hy, m.dx, m.dy, len, m.width * (m.kind === 0 ? 2.2 : 2.6), m.col, a);
        glow(hx, hy, m.width * (m.kind === 1 ? 9 : 5) * flare, m.col, a * 0.9, 1);
      }
    };

    const draw = (now: number) => {
      if (!start) { start = now; last = now; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = still ? 8 : (now - start) / 1000;
      cmx += (mx - cmx) * 0.04; cmy += (my - cmy) * 0.04;
      const scroll = Math.min(1, Math.max(0, -host.getBoundingClientRect().top / Math.max(1, H)));
      pitch = cfg.pitch - scroll * 0.32 * cfg.dive + cmy * 0.012;
      yaw = cmx * 0.03;
      const alt = -baseCenter[1] - 1;
      center[1] = baseCenter[1] === 0 ? 0 : -(1 + alt * (1 - 0.55 * scroll * cfg.dive));
      updateHorizon();
      // 第一帧先在后台预演 2 秒，打开页面时天上已经有陨石，而不是空的
      if (!warmed && !still && showMeteors) { warmed = true; for (let i = 0; i < 60; i++) step(1 / 30, t); }
      step(dt, t);

      gl.viewport(0, 0, cv.width, cv.height);
      gl.disable(gl.BLEND);
      gl.useProgram(planet);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      for (const l of Object.values(fLoc)) if (l >= 0) gl.disableVertexAttribArray(l);
      gl.enableVertexAttribArray(qLoc);
      gl.vertexAttribPointer(qLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(PU.uRes, cv.width, cv.height);
      gl.uniform1f(PU.uTime, t);
      gl.uniform3f(PU.uCenter, center[0], center[1], center[2]);
      gl.uniform1f(PU.uPitch, pitch);
      gl.uniform1f(PU.uYaw, yaw);
      gl.uniform1f(PU.uFov, cfg.fov);
      gl.uniform2f(PU.uShift, shift[0], shift[1]);
      gl.uniform3f(PU.uSun, cfg.sun[0], cfg.sun[1], cfg.sun[2]);
      gl.uniform1f(PU.uSpin, 2.2 + t * cfg.spin);
      gl.uniform1f(PU.uHaze, cfg.haze);
      gl.uniform1f(PU.uTilt, cfg.tilt);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      build();
      if (!n) return;
      gl.disableVertexAttribArray(qLoc);
      gl.useProgram(fx);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindBuffer(gl.ARRAY_BUFFER, fxBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, fxData.subarray(0, n * STRIDE));
      const B = STRIDE * 4;
      const attr = (loc: number, size: number, off: number) => { if (loc < 0) return; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, B, off * 4); };
      attr(fLoc.pos, 2, 0); attr(fLoc.uv, 2, 2); attr(fLoc.col, 4, 4); attr(fLoc.kind, 1, 8);
      gl.uniform2f(uView, W, H);
      const ar = avoidRect;
      gl.uniform4f(uAvoid, ar ? ar[0] : 0, ar ? ar[1] : 0, ar ? ar[2] : 0, ar ? ar[3] : 0);
      gl.uniform1f(uAvoidPad, ar ? 90 * dpr : 0);
      gl.drawArrays(gl.TRIANGLES, 0, n);
    };

    const loop = (now: number) => { draw(now); if (visible && !still) frame = requestAnimationFrame(loop); };
    const restart = () => { cancelAnimationFrame(frame); last = 0; frame = requestAnimationFrame(loop); };
    const size = new ResizeObserver(() => { measure(); restart(); });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) restart(); });
    const onMove = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
    size.observe(host); seen.observe(host);
    if (!still) addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); removeEventListener("pointermove", onMove);
      gl.deleteBuffer(quad); gl.deleteBuffer(fxBuf); gl.deleteProgram(planet); gl.deleteProgram(fx);
    };
  }, [preset, avoid, showMeteors]);

  return <div ref={box} className={`mars ${className ?? ""}`} aria-hidden="true"><canvas ref={canvas} /></div>;
}
