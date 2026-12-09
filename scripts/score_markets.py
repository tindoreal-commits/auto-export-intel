#!/usr/bin/env python3
"""按 data/weights.json 给市场打分并输出排序。

用法：
    python scripts/score_markets.py                 # 打印 Markdown 表格
    python scripts/score_markets.py --out reports/market-score.md
    python scripts/score_markets.py --json
    python scripts/score_markets.py --check         # 与 tests/fixtures/market-scores.json 比对
    python scripts/score_markets.py --top 5 --explain
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys

from aei_common import SEED, WEIGHTS, load, market_score, rank_markets

FIXTURE = pathlib.Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "market-scores.json"


def explain_row(row: dict) -> str:
    parts = sorted(row["parts"], key=lambda p: p["points"], reverse=True)
    top = [p for p in parts if p["points"] > 0][:2]
    return " + ".join(f"{p['label']} {p['points']:.1f}" for p in top) or "—"


def to_markdown(seed: dict, weights: dict, top: int | None, with_explain: bool) -> str:
    rows = rank_markets(seed, weights)
    if top:
        rows = rows[:top]
    by_code = {c["code"]: c for c in seed["marketStats"]["countries"]}
    headers = ["#", "市场", "区域", "评分", "等级", "进口合计", "同比", "中国品牌份额"]
    if with_explain:
        headers.append("主要得分项")
    lines = ["| " + " | ".join(headers) + " |", "|" + "---|" * len(headers)]
    for index, row in enumerate(rows, start=1):
        market = by_code[row["code"]]
        imports = market["imports"]
        cells = [
            str(index),
            row["name"],
            row["region"],
            f"{row['total']:.1f}",
            row["grade"],
            f"{imports['total']:,}",
            f"{imports['yoy']:+.1f}%",
            f"{row['chinaShare']:.1f}%",
        ]
        if with_explain:
            cells.append(explain_row(row))
        lines.append("| " + " | ".join(cells) + " |")
    lines.append("")
    lines.append("> 评分 = 规模 25% + 增长 20% + 中国品牌基础 15% + 准入友好度 20% + 竞争空间 10% + 物流可达 10%。")
    lines.append("> 准入友好度是人工评级（关税 + 认证 + 贸易救济），不是自动推导；只用于排序，不替代尽调。")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="市场机会评分")
    parser.add_argument("--out", help="写入 Markdown 文件")
    parser.add_argument("--json", action="store_true", help="输出 JSON")
    parser.add_argument("--top", type=int, help="只看前 N 个")
    parser.add_argument("--explain", action="store_true", help="增加主要得分项列")
    parser.add_argument("--check", action="store_true", help="与 fixture 比对")
    parser.add_argument("--seed", default=str(SEED))
    parser.add_argument("--weights", default=str(WEIGHTS))
    args = parser.parse_args()

    seed = load(pathlib.Path(args.seed))
    weights = load(pathlib.Path(args.weights))
    rows = rank_markets(seed, weights)

    if args.check:
        if not FIXTURE.exists():
            print("缺少 fixture：" + str(FIXTURE), file=sys.stderr)
            return 1
        expected = json.loads(FIXTURE.read_text(encoding="utf-8"))
        actual = [[r["code"], r["total"], r["grade"]] for r in rows]
        if actual != expected:
            print("评分与 fixture 不一致，说明公式或数据变了：", file=sys.stderr)
            for exp, got in zip(expected, actual):
                if exp != got:
                    print(f"  fixture {exp} != 计算 {got}", file=sys.stderr)
            print("确认改动后用 python scripts/score_markets.py --json 重新生成 fixture。", file=sys.stderr)
            return 1
        print(f"OK 评分与 fixture 一致（{len(rows)} 个市场，最高 {rows[0]['name']} {rows[0]['total']}）")
        return 0

    if args.json:
        payload = rows[: args.top] if args.top else rows
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    markdown = to_markdown(seed, weights, args.top, args.explain)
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
