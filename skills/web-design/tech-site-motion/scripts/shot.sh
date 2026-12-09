#!/usr/bin/env bash
# 用无界面 Chrome 在五种宽度下截图，并检查首页银河是否退回了静态背景。
# 不需要安装任何依赖，但 Chrome 无界面模式窗口最窄 500px：390 那张实际按 500px 渲染，
# 看手机布局请用 scripts/shot.py（Playwright）。
#
# 用法：
#   bash scripts/shot.sh <站点地址> [页面路径...]
#   bash scripts/shot.sh http://localhost:3000 / /compute /learn
#
# 截图保存在 ./shots/ 下，文件名是「路径-宽度.png」。
# 依赖：Google Chrome 或 Chromium。可以用 CHROME 环境变量指定路径。
#
# 说明：加了 --use-angle=swiftshader，用软件模拟显卡，WebGL 动效才会画出来。
# 如果截图里首页是一片静态渐变，脚本会提示「退回静态背景」：那是浏览器没有 WebGL，不是代码坏了。
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "用法：bash scripts/shot.sh <站点地址> [页面路径...]" >&2
  exit 1
fi

base="${1%/}"
shift
if [ $# -eq 0 ]; then set -- /; fi

chrome="${CHROME:-}"
if [ -z "$chrome" ]; then
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
           "/Applications/Chromium.app/Contents/MacOS/Chromium" \
           google-chrome google-chrome-stable chromium chromium-browser; do
    if command -v "$c" >/dev/null 2>&1 || [ -x "$c" ]; then chrome="$c"; break; fi
  done
fi
if [ -z "$chrome" ]; then
  echo "找不到 Chrome，请用 CHROME=/path/to/chrome 指定。" >&2
  exit 1
fi

flags=(--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars
       --force-device-scale-factor=1 --virtual-time-budget=6000)
mkdir -p shots

# 宽度 高度
sizes=("390 844" "1000 800" "1240 860" "1440 900" "1920 1080")

for path in "$@"; do
  name=$(printf '%s' "$path" | sed 's#^/##; s#/#-#g')
  [ -z "$name" ] && name=home
  for s in "${sizes[@]}"; do
    read -r w h <<<"$s"
    out="shots/${name}-${w}.png"
    rm -f "$out"
    "$chrome" "${flags[@]}" --window-size="$w,$h" --screenshot="$PWD/$out" "$base$path" >/dev/null 2>&1 || true
    if [ -f "$out" ]; then echo "已截图 $out"; else echo "截图失败 $base$path (${w}px)" >&2; fi
  done
  if "$chrome" "${flags[@]}" --dump-dom "$base$path" 2>/dev/null | grep -q 'gx-fallback'; then
    echo "提示：$path 的银河退回了静态背景（浏览器没有 WebGL）。" >&2
  fi
done
