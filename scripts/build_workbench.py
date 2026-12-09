#!/usr/bin/env python3
"""把 src/ 与 data/ 内联成单文件离线工作台 assets/workbench.html。

用法：
    python scripts/build_workbench.py            # 构建
    python scripts/build_workbench.py --check    # 只检查产物是否与源文件一致（CI 用）

设计约束：
- 产物必须可双击直接打开，不依赖网络、字体 CDN 或构建工具链；
- 同一份输入必须产出同一份字节（不含时间戳），否则 --check 没有意义；
- 数据与界面分离：改 data/seed.json 后重新构建，不要手改 assets/workbench.html。
"""
from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT = ROOT / "assets" / "workbench.html"

UI_FILES = [
    "charts.js",
    "shell.js",
    "pages-overview.js",
    "pages-data.js",
    "pages-content.js",
    "boot.js",
]


def die(message: str):
    print("构建失败：" + message, file=sys.stderr)
    raise SystemExit(1)


def load_json(path: pathlib.Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        die("找不到 " + str(path.relative_to(ROOT)))
    except json.JSONDecodeError as exc:
        die("%s 不是合法 JSON：%s" % (path.relative_to(ROOT), exc))


def render() -> str:
    template = (SRC / "index.html").read_text(encoding="utf-8")
    css = (SRC / "styles.css").read_text(encoding="utf-8")
    core = (SRC / "core.js").read_text(encoding="utf-8")

    ui_parts = []
    for name in UI_FILES:
        path = SRC / "ui" / name
        if not path.exists():
            die("缺少界面脚本 " + str(path.relative_to(ROOT)))
        ui_parts.append("/* ---- %s ---- */\n%s" % (name, path.read_text(encoding="utf-8")))
    ui = "\n;\n".join(ui_parts)

    seed = load_json(ROOT / "data" / "seed.json")
    weights = load_json(ROOT / "data" / "weights.json")

    seed_json = json.dumps(seed, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    weight_json = json.dumps(weights, ensure_ascii=False, separators=(",", ":"))
    digest = hashlib.sha256(seed_json.encode("utf-8")).hexdigest()[:12]
    counts = seed.get("meta", {}).get("counts", {})
    stamp = "<!-- data sha256:%s · policies %s · markets %s · 由 scripts/build_workbench.py 生成，勿手改 -->" % (
        digest,
        counts.get("policies", "?"),
        counts.get("markets", "?"),
    )

    for blob, label in ((css, "CSS"), (core, "core.js"), (ui, "ui")):
        if "</script" in blob.lower() and label != "CSS":
            die("%s 里出现了 </script，无法安全内联" % label)

    html = (
        template.replace("/*__CSS__*/", "\n" + css + "\n")
        .replace("/*__SEED__*/ null", seed_json)
        .replace("/*__WEIGHTS__*/ null", weight_json)
        .replace("/*__CORE__*/", "\n" + core + "\n")
        .replace("/*__UI__*/", "\n" + ui + "\n")
        .replace("/*__BOOT__*/", "\n" + (SRC / "ui" / "boot.js").read_text(encoding="utf-8") + "\n")
    )
    if "/*__" in html:
        die("模板里还有未替换的占位符")
    html = html.replace("<head>", "<head>\n  " + stamp, 1)
    if not html.endswith("\n"):
        html += "\n"
    return html


def main() -> int:
    parser = argparse.ArgumentParser(description="构建单文件离线工作台")
    parser.add_argument("--check", action="store_true", help="只校验产物是否最新，不写文件")
    parser.add_argument("--out", default=str(OUT), help="输出路径（默认 assets/workbench.html）")
    args = parser.parse_args()

    html = render()
    target = pathlib.Path(args.out)

    if args.check:
        if not target.exists():
            print("产物不存在：%s\n请运行 python scripts/build_workbench.py" % target, file=sys.stderr)
            return 1
        current = target.read_text(encoding="utf-8")
        if current != html:
            print("产物与源文件不一致：%s\n请运行 python scripts/build_workbench.py 后提交" % target, file=sys.stderr)
            return 1
        print("OK 产物已是最新（%d KB）" % (len(html.encode("utf-8")) // 1024))
        return 0

    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding="utf-8", newline="\n")
    size = target.stat().st_size
    print("已生成 %s（%.0f KB）" % (target.relative_to(ROOT) if target.is_relative_to(ROOT) else target, size / 1024))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
