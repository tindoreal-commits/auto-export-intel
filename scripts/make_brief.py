#!/usr/bin/env python3
"""从 data/seed.json 生成一份周报 Markdown。

用法：
    python scripts/make_brief.py                    # 打印到终端
    python scripts/make_brief.py --days 14 --out reports/brief.md
    python scripts/make_brief.py --date 2026-12-09  # 指定基准日，便于复现
"""
from __future__ import annotations

import argparse
import pathlib
import sys
from datetime import date, datetime, timedelta

from aei_common import SEED, fmt_num, fmt_pct, load, rank_markets, WEIGHTS

LEVEL_TEXT = {"high": "高", "mid": "中", "low": "低"}


def as_date(value: str) -> date | None:
    try:
        return datetime.strptime(str(value)[:10], "%Y-%m-%d").date()
    except (TypeError, ValueError):
        return None


def build(seed: dict, base: date, days: int, weights: dict) -> str:
    start = base - timedelta(days=days)
    lines: list[str] = []
    lines.append("# 汽车出口情报简报")
    lines.append("")
    lines.append(f"基准日：{base.isoformat()} · 覆盖窗口：{start.isoformat()} 至 {base.isoformat()} · 数据模式：{seed['meta']['dataMode']}")
    lines.append("")

    changed_all = []
    for policy in seed["policies"]:
        published = as_date(policy.get("published"))
        if published and policy.get("risk") == "high":
            changed_all.append(policy)
    changed_all.sort(key=lambda p: str(p.get("published")), reverse=True)
    changed = [p for p in changed_all if (as_date(p.get("published")) or base) >= start]
    fallback = False
    if not changed:
        changed = changed_all[:5]
        fallback = True

    if fallback:
        lines.append("## 一、最近的高影响变化（窗口内无新增，列最近 5 条）")
    else:
        lines.append("## 一、窗口内的高影响变化")
    if changed:
        for index, policy in enumerate(changed, start=1):
            lines.append(f"{index}. **{policy['title']}**（{policy['country']} · {policy['type']} · 生效 {policy['effective']}）")
            lines.append(f"   - 影响：{policy['impact']}")
            lines.append(f"   - 来源：{policy['source']['name']}（{policy['confidence']}）")
    else:
        lines.append("- 没有可用的高影响政策。别把“没消息”当“没变化”，去核对官方公报。")
    lines.append("")

    k = seed["trade"]["monthly"]
    ytd = sum(m["units"] for m in k)
    nev = sum(m["nev"] for m in k)
    last, prev = k[-1], k[-2] if len(k) > 1 else k[-1]
    mom = (last["units"] - prev["units"]) / prev["units"] * 100 if prev["units"] else 0
    used = seed["trade"].get("usedCar") or {}
    lines.append("## 二、数据脉搏")
    lines.append(f"- 累计整车出口 {fmt_num(ytd, 1)} 万辆；{last['month']} {fmt_num(last['units'], 1)} 万辆（环比 {fmt_pct(mom)}）")
    lines.append(f"- 新能源 {fmt_num(nev, 1)} 万辆，占比 {nev / ytd * 100 if ytd else 0:.1f}%")
    if used:
        lines.append(f"- 二手车 {fmt_num(used.get('ytd', 0), 1)} 万辆，同比 {fmt_pct(used.get('yoy', 0))}")
    lines.append("")

    upcoming = []
    for launch in seed["launches"]:
        when = as_date(launch.get("date"))
        if when and when >= base:
            upcoming.append((when, launch))
    upcoming.sort(key=lambda pair: pair[0])
    lines.append("## 三、发布节奏")
    if upcoming:
        for when, launch in upcoming[:5]:
            dday = (when - base).days
            lines.append(f"- D-{dday} · {when.isoformat()} · {launch['brand']} {launch['model']}（{launch['market']} · {launch['power']}）")
    else:
        lines.append("- 未来没有已收录的发布。")
    lines.append("")

    alerts = [a for a in seed.get("newsAlerts", []) if (as_date(a.get("publishedAt")) or base) >= start]
    alerts.sort(key=lambda a: {"high": 0, "mid": 1, "low": 2}.get(a.get("level"), 3))
    lines.append("## 四、预警")
    for alert in alerts[:5]:
        lines.append(f"- [{LEVEL_TEXT.get(alert.get('level'), alert.get('level'))}] {alert['title']}（{alert.get('country', '')}）")
    if not alerts:
        lines.append("- 窗口内没有新预警。")
    lines.append("")

    rank = rank_markets(seed, weights)
    lines.append("## 五、市场优先级（Top 3）")
    for row in rank[:3]:
        lines.append(f"- {row['name']}：{row['total']} 分 · {row['grade']} 级 · 中国品牌份额 {row['chinaShare']:.1f}%")
    lines.append("")

    lines.append("## 六、本周动作")
    actions = []
    for policy in changed:
        for action in policy.get("actions") or []:
            if action not in actions:
                actions.append(action)
    if not actions:
        actions = ["核对目的国最新税则与认证有效期", "更新到岸成本表", "确认在手订单的许可证与船期"]
    for index, action in enumerate(actions[:6], start=1):
        lines.append(f"{index}. {action}")
    lines.append("")
    lines.append("---")
    lines.append("> 本简报由工作台按内置数据生成；对外引用前，把每条结论替换成官方原文与链接。")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="生成周报")
    parser.add_argument("--days", type=int, default=7, help="回看天数，默认 7")
    parser.add_argument("--date", help="基准日 YYYY-MM-DD，默认今天")
    parser.add_argument("--out", help="输出路径")
    parser.add_argument("--seed", default=str(SEED))
    args = parser.parse_args()

    base = as_date(args.date) if args.date else date.today()
    if base is None:
        raise SystemExit("--date 格式应为 YYYY-MM-DD")

    seed = load(pathlib.Path(args.seed))
    weights = load(WEIGHTS)
    markdown = build(seed, base, args.days, weights)
    if args.out:
        target = pathlib.Path(args.out)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(markdown + "\n", encoding="utf-8", newline="\n")
        print("已写入 " + str(target))
    else:
        print(markdown)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
