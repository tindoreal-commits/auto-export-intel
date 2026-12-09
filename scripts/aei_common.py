"""脚本共用的小工具：路径、读写、数字格式化、市场评分。

保持零第三方依赖；只用标准库，Python 3.10+。
"""
from __future__ import annotations

import json
import math
import pathlib
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = ROOT / "data" / "seed.json"
WEIGHTS = ROOT / "data" / "weights.json"

REQUIRED_TOP = ("meta", "policies", "signals", "trade", "launches", "factories", "marketStats", "newsAlerts", "social")
CONFIDENCE = {"official", "official-analysis", "industry", "media", "snapshot"}
RISK = {"high", "medium", "low"}
SCOPE = {"global", "china"}
FACTORY_STATUS = {"production", "trial", "construction", "planned", "paused"}
LAUNCH_STATUS = {"upcoming", "launched"}
PLATFORMS = {"x", "wechat", "xhs"}


def load(path: pathlib.Path) -> Any:
    with path.open(encoding="utf-8") as fh:
        return json.load(fh)


def save(path: pathlib.Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    path.write_text(text, encoding="utf-8", newline="\n")


def clamp(value: float, low: float, high: float) -> float:
    return min(high, max(low, value))


def norm(value: float, low: float, high: float) -> float:
    if high == low:
        return 0.0
    return clamp((value - low) / (high - low) * 100, 0, 100)


def fmt_num(value: float, digits: int = 0) -> str:
    if value is None:
        return "—"
    return f"{value:,.{digits}f}"


def fmt_pct(value: float, digits: int = 1) -> str:
    if value is None:
        return "—"
    return f"{value:+.{digits}f}%"


def market_score(market: dict, weights: dict) -> dict:
    """与 src/core.js 的 marketScore 保持一致；改公式时两边一起改。"""
    imports = market.get("imports") or {}
    size_low, size_high = weights["sizeRange"]
    size = norm(
        math.log10(max(imports.get("total", 1) or 1, 1)),
        math.log10(size_low),
        math.log10(size_high),
    )
    growth = norm(imports.get("yoy", 0) or 0, *weights["growthRange"])

    china_share = 0.0
    top_other = 0.0
    for brand in market.get("brands") or []:
        share = float(brand.get("share") or 0)
        if any(name in str(brand.get("name")) for name in weights["chineseBrands"]):
            china_share += share
        else:
            top_other = max(top_other, share)
    china_base = norm(china_share, *weights["chinaShareRange"])
    competition = 100 - norm(top_other, *weights["competitionRange"])
    barrier = weights["barrier"].get(market["code"], 50)
    logistics = weights["regionLogistics"].get(market.get("region"), 60)

    scores = {
        "size": size,
        "growth": growth,
        "chinaBase": china_base,
        "barrier": barrier,
        "competition": competition,
        "logistics": logistics,
    }
    parts = []
    total = 0.0
    for dimension in weights["dimensions"]:
        value = scores[dimension["key"]]
        points = value * dimension["weight"] / 100
        total += points
        parts.append(
            {
                "key": dimension["key"],
                "label": dimension["label"],
                "weight": dimension["weight"],
                "score": round(value, 2),
                "points": round(points, 2),
            }
        )
    total = round(total * 10) / 10
    grades = weights["grades"]
    grade = "A" if total >= grades["A"] else "B" if total >= grades["B"] else "C" if total >= grades["C"] else "D"
    return {
        "code": market["code"],
        "name": market["name"],
        "region": market.get("region", ""),
        "total": total,
        "grade": grade,
        "chinaShare": round(china_share, 1),
        "parts": parts,
    }


def rank_markets(seed: dict, weights: dict) -> list[dict]:
    rows = [market_score(item, weights) for item in seed["marketStats"]["countries"]]
    return sorted(rows, key=lambda row: row["total"], reverse=True)
