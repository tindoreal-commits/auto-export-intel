#!/usr/bin/env python3
"""校验 data/seed.json 与 data/weights.json。

检查两类问题：
1. 结构：字段、枚举、类型、id 唯一、数值范围；
2. 诚实性：演示数据必须可识别（estimated / dataMode / note / 来源与置信度）。

用法：
    python scripts/validate_data.py
    python scripts/validate_data.py --strict        # 警告也当失败
    python scripts/validate_data.py --json          # 机器可读
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys

from aei_common import (
    CONFIDENCE,
    FACTORY_STATUS,
    LAUNCH_STATUS,
    PLATFORMS,
    REQUIRED_TOP,
    RISK,
    SCOPE,
    SEED,
    WEIGHTS,
    load,
)

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
YEAR_MONTH_RE = re.compile(r"^\d{4}-\d{2}$")

results: list[dict] = []


def ok(message: str) -> None:
    results.append({"level": "pass", "message": message})


def warn(message: str) -> None:
    results.append({"level": "warn", "message": message})


def fail(message: str) -> None:
    results.append({"level": "fail", "message": message})


def is_number(value) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def check_structure(seed: dict) -> None:
    missing = [key for key in REQUIRED_TOP if key not in seed]
    if missing:
        fail("缺少顶层字段：" + ", ".join(missing))
        return
    ok("顶层字段齐全")

    meta = seed["meta"]
    for field in ("name", "version", "asOf", "dataMode", "disclaimer"):
        if field not in meta:
            fail(f"meta 缺少 {field}")
    if not DATE_RE.match(str(meta.get("asOf", ""))):
        fail("meta.asOf 不是 YYYY-MM-DD")
    if meta.get("dataMode") not in {"demo-snapshot", "imported", "live"}:
        fail("meta.dataMode 取值未知：" + str(meta.get("dataMode")))
    if not str(meta.get("disclaimer", "")).strip():
        fail("meta.disclaimer 不能为空：演示数据必须写明用途边界")
    if meta.get("counts", {}).get("policies") != len(seed["policies"]):
        warn("meta.counts.policies 与实际条数不一致，建议重新生成")
    ok("meta 口径字段完整")


def check_policies(seed: dict) -> None:
    list_ = seed["policies"]
    ids = [p.get("id") for p in list_]
    if len(set(ids)) != len(ids):
        fail("policies 存在重复 id")
    for i, p in enumerate(list_):
        tag = f"policies[{i}]({p.get('id', '?')})"
        for field in ("id", "scope", "country", "region", "title", "type", "risk", "status", "published", "effective", "summary", "impact", "source", "confidence"):
            if not p.get(field):
                fail(f"{tag} 缺少 {field}")
        if p.get("scope") not in SCOPE:
            fail(f"{tag} scope 取值未知")
        if p.get("risk") not in RISK:
            fail(f"{tag} risk 取值未知")
        if p.get("confidence") not in CONFIDENCE:
            fail(f"{tag} confidence 取值未知")
        if not DATE_RE.match(str(p.get("published", ""))):
            fail(f"{tag} published 格式错误")
        if not DATE_RE.match(str(p.get("effective", ""))):
            fail(f"{tag} effective 格式错误")
        source = p.get("source") or {}
        if not source.get("name"):
            fail(f"{tag} source.name 为空")
        if p.get("confidence") == "official" and not source.get("url"):
            warn(f"{tag} 标为官方原文但缺少链接")
    ok(f"policies 共 {len(list_)} 条，枚举与日期格式通过")


def check_trade(seed: dict) -> None:
    trade = seed["trade"]
    monthly = trade.get("monthly") or []
    if not monthly:
        fail("trade.monthly 为空")
    for i, m in enumerate(monthly):
        if not is_number(m.get("units")) or m["units"] <= 0:
            fail(f"trade.monthly[{i}] units 非正数")
        if not is_number(m.get("nev")) or m.get("nev", 0) < 0:
            fail(f"trade.monthly[{i}] nev 非法")
        if m.get("nev", 0) > m.get("units", 0) * 1.001:
            fail(f"trade.monthly[{i}] 新能源大于总量")
        if not isinstance(m.get("estimated"), bool):
            fail(f"trade.monthly[{i}] 缺少 estimated（演示/实测必须可区分）")
    if len(monthly) > 1:
        actual = [m["month"] for m in monthly if not m.get("estimated")]
        if actual:
            ok("月度数据含实测月份：" + "、".join(actual[:3]) + "（界面逐行标注，允许混排）")
    dest = trade.get("destinations") or []
    for i, d in enumerate(dest):
        if not d.get("country"):
            fail(f"trade.destinations[{i}] 缺国家")
        if not is_number(d.get("units")) or d["units"] <= 0:
            fail(f"trade.destinations[{i}] units 非法")
        if not (0 <= float(d.get("share", 0)) <= 100):
            fail(f"trade.destinations[{i}] share 超出 0-100")
    ok(f"trade 共 {len(monthly)} 个月、{len(dest)} 个目的国")


def check_factories(seed: dict) -> None:
    for i, f in enumerate(seed["factories"]):
        if f.get("status") not in FACTORY_STATUS:
            fail(f"factories[{i}] status 未知：{f.get('status')}")
        if not is_number(f.get("capacity")) or f["capacity"] <= 0:
            fail(f"factories[{i}] capacity 非法")
        if not is_number(f.get("progress")) or not (0 <= f["progress"] <= 100):
            fail(f"factories[{i}] progress 超出 0-100")
    ok(f"factories 共 {len(seed['factories'])} 个")


def check_markets(seed: dict, weights: dict) -> None:
    stats = seed["marketStats"]
    if not stats.get("note"):
        fail("marketStats.note 为空：估算数据必须写口径")
    codes = [c.get("code") for c in stats["countries"]]
    if len(set(codes)) != len(codes):
        fail("marketStats 存在重复国家代码")
    for c in stats["countries"]:
        imports = c.get("imports") or {}
        for field in ("new", "used", "total", "yoy"):
            if not is_number(imports.get(field)):
                fail(f"市场 {c.get('code')} imports.{field} 非数值")
        if imports.get("total"):
            gap = abs(imports.get("new", 0) + imports.get("used", 0) - imports["total"]) / imports["total"]
            if gap > 0.03:
                warn(f"市场 {c.get('code')} 新车+二手与合计相差 {gap:.0%}")
        if not c.get("brands"):
            warn(f"市场 {c.get('code')} 缺少品牌榜，评分会偏低")
        if c.get("code") not in weights["barrier"]:
            fail(f"市场 {c.get('code')} 在 weights.barrier 里没有准入评级")
        if c.get("region") not in weights["regionLogistics"]:
            fail(f"市场 {c.get('code')} 的区域 {c.get('region')} 不在 regionLogistics 里")
    ok(f"marketStats 共 {len(codes)} 个市场，评分输入齐全")


def check_social(seed: dict) -> None:
    social = seed["social"]
    rows = social.get("analytics") or []
    if len(rows) < 30:
        fail("social.analytics 少于 30 天，无法算窗口")
    dates = [r.get("date") for r in rows]
    if dates != sorted(dates):
        fail("social.analytics 日期未升序")
    for r in rows:
        for platform in PLATFORMS:
            block = r.get(platform)
            if block is None:
                continue
            for field in ("reach", "engagement", "clicks", "followers"):
                if not is_number(block.get(field)):
                    fail(f"social {r.get('date')} {platform}.{field} 非数值")
    for q in social.get("queue") or []:
        if q.get("platform") not in PLATFORMS and q.get("platform") not in {"linkedin"}:
            warn("发布队列里有未知平台： " + str(q.get("platform")))
    ok(f"social 共 {len(rows)} 天，平台字段完整")


def check_launches(seed: dict) -> None:
    for i, item in enumerate(seed["launches"]):
        if not DATE_RE.match(str(item.get("date", ""))):
            fail(f"launches[{i}] date 格式错误")
        if item.get("status") not in LAUNCH_STATUS:
            fail(f"launches[{i}] status 未知")
        if not item.get("brand") or not item.get("model"):
            fail(f"launches[{i}] 缺品牌或车型")
    ok(f"launches 共 {len(seed['launches'])} 条")


def check_weights(weights: dict, seed: dict) -> None:
    total = sum(d.get("weight", 0) for d in weights.get("dimensions", []))
    if total != 100:
        fail(f"weights.dimensions 权重合计为 {total}，应为 100")
    keys = {d.get("key") for d in weights.get("dimensions", [])}
    if keys != {"size", "growth", "chinaBase", "barrier", "competition", "logistics"}:
        fail("weights.dimensions 的 key 与评分公式不一致")
    grades = weights.get("grades") or {}
    if not (grades.get("A", 0) > grades.get("B", 0) > grades.get("C", 0)):
        fail("weights.grades 阈值必须 A > B > C")
    regions = {c.get("region") for c in seed["marketStats"]["countries"]}
    missing = regions - set(weights.get("regionLogistics", {}))
    if missing:
        fail("regionLogistics 缺少区域：" + ", ".join(sorted(missing)))
    ok("weights 结构完整、权重合计 100")


def main() -> int:
    parser = argparse.ArgumentParser(description="校验情报数据")
    parser.add_argument("--seed", default=str(SEED))
    parser.add_argument("--weights", default=str(WEIGHTS))
    parser.add_argument("--strict", action="store_true", help="警告也视为失败")
    parser.add_argument("--json", action="store_true", help="输出 JSON")
    args = parser.parse_args()

    try:
        seed = load(pathlib.Path(args.seed))
    except Exception as exc:  # noqa: BLE001
        print("无法读取 seed.json：" + str(exc), file=sys.stderr)
        return 1
    try:
        weights = load(pathlib.Path(args.weights))
    except Exception as exc:  # noqa: BLE001
        print("无法读取 weights.json：" + str(exc), file=sys.stderr)
        return 1

    check_structure(seed)
    check_policies(seed)
    check_trade(seed)
    check_factories(seed)
    check_markets(seed, weights)
    check_social(seed)
    check_launches(seed)
    check_weights(weights, seed)

    passes = sum(1 for r in results if r["level"] == "pass")
    warns = [r for r in results if r["level"] == "warn"]
    fails = [r for r in results if r["level"] == "fail"]

    if args.json:
        print(json.dumps({"pass": passes, "warn": warns, "fail": fails}, ensure_ascii=False, indent=2))
    else:
        print("数据校验 · data/seed.json + data/weights.json")
        for r in results:
            if r["level"] == "pass":
                print("  [PASS] " + r["message"])
        for r in warns:
            print("  [WARN] " + r["message"])
        for r in fails:
            print("  [FAIL] " + r["message"])
        print(f"\n结果：{passes} 通过 · {len(warns)} 警告 · {len(fails)} 错误")

    if fails or (args.strict and warns):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
