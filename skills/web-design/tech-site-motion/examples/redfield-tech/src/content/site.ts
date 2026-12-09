// 全站文案和数据都在这里。换成自己的公司时，只改这个文件就能换掉大部分内容。
// 赤原科技是为本模板虚构的公司，下面的产品、客户、数字和新闻都是示例。

export const brand = {
  name: "赤原科技",
  english: "REDFIELD",
  slogan: "让机器替人去最远的地方",
  phone: "400-800-1024",
  email: "hello@redfield.example",
  address: "北京市海淀区中关村软件园二期 7 号楼",
};

export const nav = [
  { to: "/", label: "首页" },
  { to: "/products", label: "产品" },
  { to: "/solutions", label: "解决方案" },
  { to: "/cases", label: "客户案例" },
  { to: "/news", label: "新闻动态" },
  { to: "/about", label: "关于我们" },
];

export const stats = [
  { value: "1,860", unit: "公里", label: "巡视机器人累计自主行驶" },
  { value: "-62", unit: "℃", label: "实测最低工作温度" },
  { value: "38", unit: "家", label: "矿山、电网与科考客户" },
  { value: "99.2", unit: "%", label: "地形重建点位精度" },
];

export interface Product {
  id: string;
  name: string;
  model: string;
  tagline: string;
  desc: string;
  points: string[];
  specs: [string, string][];
}

export const products: Product[] = [
  {
    id: "rover",
    name: "赤隼巡视机器人",
    model: "RF-R6",
    tagline: "六轮摇臂底盘，在碎石坡和冻土上自己找路",
    desc: "为没有道路、没有信号的地方设计。激光雷达和双目相机实时建图，遇到陡坡、软沙和断崖会自己绕开，回传数据断了也能按任务继续走。",
    points: ["坡度 32° 自主通过", "离线路径规划 72 小时", "-40℃ 冷启动", "支持机械臂和钻取模块"],
    specs: [["整机重量", "86 kg"], ["最大速度", "1.8 m/s"], ["越障高度", "35 cm"], ["续航", "14 h / 42 km"], ["防护等级", "IP67"], ["工作温度", "-40～55 ℃"]],
  },
  {
    id: "terrain",
    name: "赤壤三维地形平台",
    model: "Terra 3",
    tagline: "无人机、卫星和机器人的数据，合成一张能量算的三维地图",
    desc: "把不同来源的点云和影像对齐到同一个坐标系，自动识别坡度、裂缝和危险区，按天比较地表变化。浏览器里就能打开十亿点级的场景。",
    points: ["多源点云自动配准", "地表变化逐日比对", "坡度和稳定性分析", "支持私有化部署"],
    specs: [["单场景规模", "10 亿点"], ["配准误差", "< 3 cm"], ["变化检测", "逐日"], ["数据格式", "LAS / E57 / GeoTIFF"], ["部署方式", "云端 / 私有化"], ["接口", "REST / Python SDK"]],
  },
  {
    id: "relay",
    name: "赤链通信中继",
    model: "RL-2",
    tagline: "在矿井和峡谷里，给机器人搭一条不断的链路",
    desc: "可由机器人自己沿途投放的小型中继节点，组成自愈的网状网络。单个节点失效时，链路会自动换一条路。",
    points: ["机器人自动投放", "网状自愈组网", "单节点 600 米", "电池 30 天"],
    specs: [["单跳距离", "600 m"], ["带宽", "80 Mbps"], ["节点重量", "1.2 kg"], ["待机", "30 天"], ["组网规模", "64 节点"], ["防爆", "Ex ib I Mb"]],
  },
];

export interface Solution {
  id: string;
  title: string;
  scene: string;
  pain: string;
  answer: string;
  results: { value: string; label: string }[];
  uses: string[];
}

export const solutions: Solution[] = [
  {
    id: "mining",
    title: "露天矿边坡巡检",
    scene: "矿山",
    pain: "边坡高、范围大，人工巡检一次要两天，裂缝往往在雨后才被发现。",
    answer: "巡视机器人每天按固定路线扫一遍边坡，地形平台自动比对前一天的数据，位移超过阈值就报警。",
    results: [{ value: "6 h", label: "巡检一次" }, { value: "4 mm", label: "可识别的位移" }],
    uses: ["rover", "terrain"],
  },
  {
    id: "polar",
    title: "极地与高原科考",
    scene: "科考",
    pain: "零下几十度、补给困难，科考队员每多走一公里都有风险。",
    answer: "机器人先走一遍，把冰裂缝和软雪区标出来，再带着采样设备去人不该去的地方。",
    results: [{ value: "-62 ℃", label: "实测工作温度" }, { value: "320 km", label: "单季自主行驶" }],
    uses: ["rover", "relay"],
  },
  {
    id: "tunnel",
    title: "隧道与地下管廊",
    scene: "基建",
    pain: "地下没有卫星信号，空间狭长，人员进出一次要层层审批。",
    answer: "机器人边走边投放中继节点，链路一路跟到工作面，三维扫描结果实时回到地面指挥室。",
    results: [{ value: "5.4 km", label: "单次深入距离" }, { value: "0", label: "人员进入次数" }],
    uses: ["rover", "relay", "terrain"],
  },
  {
    id: "disaster",
    title: "地灾应急勘察",
    scene: "应急",
    pain: "滑坡、泥石流之后，现场随时可能二次坍塌，救援要先知道哪里能走。",
    answer: "无人机和机器人同时出动，两小时内出一版三维地图，标出可通行路线和危险区。",
    results: [{ value: "2 h", label: "出第一版地图" }, { value: "12 km²", label: "单日覆盖" }],
    uses: ["terrain", "rover"],
  },
];

export interface Case {
  id: string;
  client: string;
  industry: string;
  title: string;
  summary: string;
  metric: { value: string; label: string };
  year: string;
  story: { challenge: string; approach: string[]; outcome: string };
  quote?: { text: string; by: string };
}

export const cases: Case[] = [
  {
    id: "xishan-mine",
    client: "西山露天煤矿（示例）",
    industry: "矿山",
    title: "38 公里边坡，每天巡检一遍",
    summary: "两台赤隼机器人轮班巡检，边坡位移从「雨后才发现」变成「当天就报警」。",
    metric: { value: "4 mm", label: "位移识别精度" },
    year: "2026",
    story: {
      challenge: "矿区边坡总长 38 公里，过去靠人工每周巡检一次，雨季风险最高的时候反而最难上去。",
      approach: ["在边坡顶部规划两条固定巡检路线，机器人每天凌晨出发", "地形平台把每天的点云和前一天比对，生成位移热力图", "位移超过 8 毫米时，自动推送到矿方调度系统"],
      outcome: "上线 9 个月，提前预警了 3 次局部滑移，巡检人员减少到原来的四分之一。",
    },
    quote: { text: "以前是人去找裂缝，现在是裂缝自己来找我们。", by: "矿区安全部负责人" },
  },
  {
    id: "polar-station",
    client: "某极地考察站（示例）",
    industry: "科考",
    title: "零下 62 度，机器人先走",
    summary: "在冰盖上为科考队提前探路，标出 140 多处冰裂缝。",
    metric: { value: "320 km", label: "单季自主行驶" },
    year: "2025",
    story: {
      challenge: "考察路线经过大片冰裂缝区，往年要靠人拿探杆一步步试。",
      approach: ["机器人搭载探地雷达，按网格扫描路线两侧", "裂缝位置实时同步到车队的导航终端", "低温版电池和加热舱保证夜间也能工作"],
      outcome: "整个考察季没有车辆陷入裂缝，路线勘察时间缩短了 70%。",
    },
  },
  {
    id: "metro-tunnel",
    client: "城市地铁集团（示例）",
    industry: "基建",
    title: "5.4 公里隧道，无人进洞检测",
    summary: "机器人自己投放中继节点，扫描结果实时回到地面。",
    metric: { value: "0", label: "人员进洞次数" },
    year: "2026",
    story: {
      challenge: "新建隧道的阶段验收要做全断面扫描，洞内没有网络，人员进出流程复杂。",
      approach: ["每隔 500 米投放一个中继节点", "机器人沿中线行驶，同步扫描衬砌表面", "平台自动对比设计模型，标出超挖和欠挖"],
      outcome: "验收扫描从 3 天缩短到 9 小时，发现 2 处需要补强的位置。",
    },
    quote: { text: "最难的是信号，他们把这件事变成了机器人自己的事。", by: "隧道工程项目经理" },
  },
  {
    id: "landslide",
    client: "省地质灾害应急中心（示例）",
    industry: "应急",
    title: "滑坡后两小时，第一版三维地图",
    summary: "无人机和机器人协同勘察，为救援队标出可通行路线。",
    metric: { value: "2 h", label: "出第一版地图" },
    year: "2025",
    story: {
      challenge: "山体滑坡后道路中断，救援队需要尽快知道哪些区域还会继续滑动。",
      approach: ["无人机先做大范围航拍，机器人进入近景区域补扫", "平台把两组数据合成一张地图，自动算出坡度和堆积体量", "每 30 分钟更新一次，叠加变化区域"],
      outcome: "救援路线比原计划提前 5 小时打通，现场未发生二次伤亡。",
    },
  },
  {
    id: "plateau-grid",
    client: "高原输电公司（示例）",
    industry: "电力",
    title: "海拔 4800 米的塔基巡检",
    summary: "在缺氧、冻土的线路上，用机器人检查塔基沉降。",
    metric: { value: "126", label: "座塔基完成建档" },
    year: "2026",
    story: {
      challenge: "线路穿过冻土区，塔基沉降要定期测，但高海拔地区人员作业时间很短。",
      approach: ["机器人由运维车送到线路附近，自主前往各塔基", "每座塔基生成一份三维档案", "平台按季度比对沉降量"],
      outcome: "一个季度完成全线 126 座塔基建档，人员高海拔作业时间减少 80%。",
    },
  },
];

export const industries = ["全部", "矿山", "科考", "基建", "应急", "电力"];

export interface NewsItem { id: string; date: string; tag: string; title: string; summary: string }

export const news: NewsItem[] = [
  { id: "n1", date: "2026-11-20", tag: "产品", title: "赤隼 RF-R6 通过 -40℃ 冷启动测试", summary: "在黑龙江漠河的低温实验场，机器人连续 14 天在户外过夜后正常启动。" },
  { id: "n2", date: "2026-10-28", tag: "合作", title: "与三家矿山集团签署边坡巡检合作", summary: "合作覆盖 6 座露天矿，计划部署 14 台巡视机器人。" },
  { id: "n3", date: "2026-09-15", tag: "技术", title: "Terra 3 支持十亿点级场景在浏览器里打开", summary: "新的分块加载方式，让普通笔记本也能流畅浏览整座矿山的三维模型。" },
  { id: "n4", date: "2026-08-02", tag: "公司", title: "赤原科技完成 B 轮融资", summary: "本轮资金将用于极端环境机器人的量产和海外市场。" },
  { id: "n5", date: "2026-06-18", tag: "活动", title: "开放日：带你去看机器人的极限测试场", summary: "每月第三个周六，在北京研发中心开放参观，可现场操控巡视机器人。" },
];

export const milestones = [
  { year: "2021", text: "在高校实验室里做出第一台六轮原型车" },
  { year: "2022", text: "完成第一次戈壁无人区 100 公里自主行驶" },
  { year: "2023", text: "赤壤地形平台上线，开始服务矿山客户" },
  { year: "2024", text: "随科考队进入极地，-62℃ 下连续工作 40 天" },
  { year: "2025", text: "通信中继量产，进入隧道和地下管廊场景" },
  { year: "2026", text: "累计服务 38 家客户，机器人自主行驶 1,860 公里" },
];

export const values = [
  { title: "先让机器去", text: "危险、偏远、重复的地方，先派机器人。人只做判断，不再冒险。" },
  { title: "数据要能量", text: "我们交付的不是好看的模型，而是能算出坡度、位移和体量的数据。" },
  { title: "到现场去", text: "每一台机器人出厂前，都在戈壁、冻土或矿井里跑过至少 200 公里。" },
];

export const team = [
  { name: "林远", role: "创始人 · CEO", note: "前行星探测车结构工程师" },
  { name: "周澈", role: "联合创始人 · CTO", note: "SLAM 与三维重建，十二年" },
  { name: "许蔓", role: "产品负责人", note: "做过五个行业的工业软件" },
  { name: "陈默", role: "现场工程负责人", note: "带队去过南极、可可西里" },
];

export const offices = [
  { city: "北京 · 总部与研发", address: "海淀区中关村软件园二期 7 号楼" },
  { city: "鄂尔多斯 · 矿山测试场", address: "东胜区装备制造基地 3 号厂房" },
  { city: "成都 · 西南交付中心", address: "高新区天府软件园 E 区 2 栋" },
];
