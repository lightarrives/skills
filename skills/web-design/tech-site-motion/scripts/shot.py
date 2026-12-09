"""用 Playwright 在五种宽度下截图，并检查动效有没有退回静态背景。推荐优先用这个脚本。

用法：
    python3 scripts/shot.py <站点地址> [页面路径...] [--full]
    python3 scripts/shot.py http://localhost:3000 / /compute --full

    --full   截整页长图；不加时只截首屏。

依赖（只需装一次）：
    pip install playwright
    playwright install chromium

截图保存在 ./shots/ 下，文件名是「路径-宽度.png」。

说明：
- 加了 --use-angle=swiftshader，用软件模拟显卡，WebGL 动效才会画出来。
- Chrome 无界面模式窗口最窄 500px，shot.sh 截不了真正的 390px；这个脚本用视口设置，没有这个限制。
"""
import sys
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sys.exit("缺少 Playwright：先运行 pip install playwright && playwright install chromium，或改用 scripts/shot.sh。")

SIZES = [(390, 844), (1000, 800), (1240, 860), (1440, 900), (1920, 1080)]


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    full = "--full" in sys.argv
    if not args:
        sys.exit("用法：python3 scripts/shot.py <站点地址> [页面路径...] [--full]")
    base, paths = args[0].rstrip("/"), args[1:] or ["/"]
    out = Path("shots")
    out.mkdir(exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for path in paths:
            name = path.strip("/").replace("/", "-") or "home"
            for w, h in SIZES:
                page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
                page.goto(base + path, wait_until="networkidle")
                page.wait_for_timeout(4500)  # 等开场飞入结束
                file = out / f"{name}-{w}.png"
                page.screenshot(path=str(file), full_page=full)
                overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                fallback = page.evaluate("!!document.querySelector('.gx-fallback')")
                note = []
                if overflow > 0:
                    note.append(f"横向溢出 {overflow}px")
                if fallback:
                    note.append("银河退回了静态背景（浏览器没有 WebGL）")
                print(f"已截图 {file}" + (f"  提示：{'；'.join(note)}" if note else ""))
                page.close()
        browser.close()


if __name__ == "__main__":
    main()
