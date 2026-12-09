#!/usr/bin/env python3
"""把海关 CSV 导入 data/seed.json 的 trade 段。

支持两种表：
1. 月度：月份, 出口量(万辆), 新能源(万辆), 二手车(万辆)
2. 目的国：目的国, 出口量(万辆), 占比(%), 同比(%), 国旗

用法：
    python scripts/import_customs.py --template monthly
    python scripts/import_customs.py --file my.csv --dry-run
    python scripts/import_customs.py --file my.csv --in-place
    python scripts/import_customs.py --file my.csv --out data/seed.with-import.json
"""
from __future__ import annotations

import argparse
import csv
import io
import pathlib
import re
import sys
from datetime import date

from aei_common import SEED, load, save

MONTH_KEYS = ("月份", "月", "month", "期间")
UNIT_KEYS = ("出口量(万辆)", "出口量（万辆）", "出口量", "units", "销量")
NEV_KEYS = ("新能源(万辆)", "新能源（万辆）", "新能源", "nev")
USED_KEYS = ("二手车(万辆)", "二手车（万辆）", "二手车", "used")
COUNTRY_KEYS = ("目的国", "国家", "country", "市场")
SHARE_KEYS = ("占比(%)", "占比（%）", "占比", "share")
YOY_KEYS = ("同比(%)", "同比（%）", "同比", "yoy")
FLAG_KEYS = ("国旗", "flag")

TEMPLATES = {
    "monthly": "月份,出口量(万辆),新能源(万辆),二手车(万辆)\n1月,78,34,4.8\n2月,72,32,4.2\n",
    "destinations": "目的国,出口量(万辆),占比(%),同比(%),国旗\n俄罗斯,159.7,18.5,41,🇷🇺\n墨西哥,88,10.2,58,🇲🇽\n",
}


def to_num(value: str) -> float | None:
    if value is None:
        return None
    cleaned = re.sub(r"[,，\s]|万辆|辆|%|％", "", str(value))
    if cleaned in ("", "-", "—"):
        return None
    try:
        return float(cleaned)
    except ValueError:
        return None


def pick(row: dict, keys: tuple[str, ...]) -> str:
    for key in keys:
        for actual, value in row.items():
            if actual.strip() == key and str(value).strip() != "":
                return str(value).strip()
    return ""


def detect(header: list[str]) -> str:
    joined = ",".join(header)
    if re.search(r"目的国|国家|country|市场", joined):
        return "destinations"
    if re.search(r"月份|月|month|期间", joined):
        return "monthly"
    return "unknown"


def parse_file(path: pathlib.Path) -> dict:
    raw = path.read_text(encoding="utf-8-sig")
    reader = csv.DictReader(io.StringIO(raw))
    header = [h or "" for h in (reader.fieldnames or [])]
    kind = detect(header)
    errors: list[str] = []
    warnings: list[str] = []

    if kind == "unknown":
        return {"kind": kind, "rows": [], "errors": ["表头无法识别，先运行 --template 下载模板"], "warnings": warnings}

    rows = []
    for index, row in enumerate(reader, start=2):
        if kind == "monthly":
            month = pick(row, MONTH_KEYS)
            units = to_num(pick(row, UNIT_KEYS))
            nev = to_num(pick(row, NEV_KEYS)) or 0
            used = to_num(pick(row, USED_KEYS)) or 0
            if not month or units is None:
                errors.append(f"第 {index} 行：月份或出口量无法解析")
                continue
            if units <= 0 or units > 1000:
                warnings.append(f"第 {index} 行：出口量 {units} 万辆，量级可疑")
            if nev > units:
                errors.append(f"第 {index} 行：新能源 {nev} 大于总量 {units}")
                continue
            rows.append({"month": month, "units": units, "nev": nev, "used": used, "estimated": False})
        else:
            country = pick(row, COUNTRY_KEYS)
            units = to_num(pick(row, UNIT_KEYS))
            share = to_num(pick(row, SHARE_KEYS)) or 0
            yoy = to_num(pick(row, YOY_KEYS)) or 0
            flag = pick(row, FLAG_KEYS)
            if not country or units is None:
                errors.append(f"第 {index} 行：目的国或出口量无法解析")
                continue
            if units <= 0:
                warnings.append(f"第 {index} 行：出口量非正数")
            rows.append({"country": country, "units": units, "share": share, "yoy": yoy, "flag": flag})

    if kind == "destinations" and rows:
        total = sum(r["units"] for r in rows)
        for r in rows:
            if not r["share"] and total:
                r["share"] = round(r["units"] / total * 100, 1)

    if not rows and not errors:
        errors.append("没有解析出任何数据行")
    return {"kind": kind, "rows": rows, "errors": errors, "warnings": warnings}


def main() -> int:
    parser = argparse.ArgumentParser(description="导入海关 CSV")
    parser.add_argument("--file", help="CSV 文件路径")
    parser.add_argument("--template", choices=sorted(TEMPLATES), help="打印模板")
    parser.add_argument("--dry-run", action="store_true", help="只解析并预览，不写文件（默认行为）")
    parser.add_argument("--in-place", action="store_true", help="写回 data/seed.json")
    parser.add_argument("--out", help="写到新文件")
    parser.add_argument("--seed", default=str(SEED))
    args = parser.parse_args()

    if args.template:
        sys.stdout.write(TEMPLATES[args.template])
        return 0
    if not args.file:
        parser.error("需要 --file，或用 --template 打印模板")

    path = pathlib.Path(args.file)
    if not path.exists():
        print("找不到文件：" + str(path), file=sys.stderr)
        return 1

    parsed = parse_file(path)
    if parsed["errors"]:
        print("解析失败：", file=sys.stderr)
        for err in parsed["errors"]:
            print("  - " + err, file=sys.stderr)
        return 1

    rows = parsed["rows"]
    print(f"识别为 {parsed['kind']}，共 {len(rows)} 行")
    for row in rows[:5]:
        print("  " + " | ".join(f"{k}={v}" for k, v in row.items() if k != "estimated"))
    if len(rows) > 5:
        print(f"  … 其余 {len(rows) - 5} 行")
    for warning in parsed["warnings"]:
        print("  [WARN] " + warning)

    if not args.in_place and not args.out:
        print("\n预览模式：未写入。加 --in-place 写回 seed，或 --out 另存。")
        return 0

    seed = load(pathlib.Path(args.seed))
    trade = seed["trade"]
    if parsed["kind"] == "monthly":
        trade["monthly"] = rows
        trade["period"] = f"{rows[0]['month']} – {rows[-1]['month']}"
    else:
        trade["destinations"] = rows
    trade["updatedAt"] = date.today().isoformat()
    trade["sourceNote"] = "用户导入的海关数据（CSV）"
    seed["meta"]["dataMode"] = "imported"

    target = pathlib.Path(args.seed) if args.in_place else pathlib.Path(args.out)
    save(target, seed)
    print("\n已写入 " + str(target))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
