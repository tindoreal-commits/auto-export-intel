"""Python 侧测试：数据校验、评分一致性、CSV 导入、周报生成。

运行：python -m unittest discover -s tests -v
"""
from __future__ import annotations

import copy
import json
import pathlib
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import aei_common  # noqa: E402
import import_customs  # noqa: E402
import make_brief  # noqa: E402
import validate_data  # noqa: E402

SEED = aei_common.load(ROOT / "data" / "seed.json")
WEIGHTS = aei_common.load(ROOT / "data" / "weights.json")


class ValidationTests(unittest.TestCase):
    def run_checks(self, seed, weights=WEIGHTS):
        validate_data.results = []
        validate_data.check_structure(seed)
        validate_data.check_policies(seed)
        validate_data.check_trade(seed)
        validate_data.check_factories(seed)
        validate_data.check_markets(seed, weights)
        validate_data.check_social(seed)
        validate_data.check_launches(seed)
        validate_data.check_weights(weights, seed)
        return validate_data.results

    def test_seed_passes(self):
        results = self.run_checks(SEED)
        fails = [r for r in results if r["level"] == "fail"]
        self.assertEqual(fails, [])

    def test_missing_source_fails(self):
        seed = copy.deepcopy(SEED)
        seed["policies"][0]["source"] = {}
        fails = [r for r in self.run_checks(seed) if r["level"] == "fail"]
        self.assertTrue(fails)

    def test_duplicate_ids_fail(self):
        seed = copy.deepcopy(SEED)
        seed["policies"][1]["id"] = seed["policies"][0]["id"]
        fails = [r for r in self.run_checks(seed) if r["level"] == "fail"]
        self.assertTrue(any("重复 id" in r["message"] for r in fails))

    def test_missing_estimated_fails(self):
        seed = copy.deepcopy(SEED)
        seed["trade"]["monthly"][0].pop("estimated", None)
        fails = [r for r in self.run_checks(seed) if r["level"] == "fail"]
        self.assertTrue(any("estimated" in r["message"] for r in fails))

    def test_weights_must_sum_100(self):
        weights = copy.deepcopy(WEIGHTS)
        weights["dimensions"][0]["weight"] = 30
        fails = [r for r in self.run_checks(SEED, weights) if r["level"] == "fail"]
        self.assertTrue(any("100" in r["message"] for r in fails))


class ScoreTests(unittest.TestCase):
    def test_fixture_matches(self):
        fixture = json.loads((ROOT / "tests" / "fixtures" / "market-scores.json").read_text(encoding="utf-8"))
        computed = [[r["code"], r["total"], r["grade"]] for r in aei_common.rank_markets(SEED, WEIGHTS)]
        self.assertEqual(computed, fixture)

    def test_parts_add_up(self):
        for row in aei_common.rank_markets(SEED, WEIGHTS):
            self.assertLess(abs(sum(p["points"] for p in row["parts"]) - row["total"]), 0.11)

    def test_sorted_desc(self):
        totals = [r["total"] for r in aei_common.rank_markets(SEED, WEIGHTS)]
        self.assertEqual(totals, sorted(totals, reverse=True))


class ImportTests(unittest.TestCase):
    def parse(self, text):
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "input.csv"
            path.write_text(text, encoding="utf-8-sig")
            return import_customs.parse_file(path)

    def test_monthly(self):
        parsed = self.parse("月份,出口量(万辆),新能源(万辆),二手车(万辆)\n10月,120,60,5\n11月,125,63,5.2\n")
        self.assertEqual(parsed["kind"], "monthly")
        self.assertEqual(len(parsed["rows"]), 2)
        self.assertEqual(parsed["rows"][0]["units"], 120)
        self.assertFalse(parsed["rows"][0]["estimated"])

    def test_destination_share(self):
        parsed = self.parse("目的国,出口量(万辆)\n俄罗斯,50\n墨西哥,30\n")
        self.assertEqual(parsed["kind"], "destinations")
        self.assertEqual(parsed["rows"][0]["share"], 62.5)

    def test_bad_header(self):
        parsed = self.parse("foo,bar\n1,2\n")
        self.assertEqual(parsed["kind"], "unknown")
        self.assertTrue(parsed["errors"])

    def test_nev_over_total_rejected(self):
        parsed = self.parse("月份,出口量(万辆),新能源(万辆)\n1月,10,20\n")
        self.assertTrue(parsed["errors"])


class BriefTests(unittest.TestCase):
    def test_brief_sections(self):
        from datetime import date

        markdown = make_brief.build(SEED, date(2026, 12, 9), 30, WEIGHTS)
        for heading in ("## 二、数据脉搏", "## 三、发布节奏", "## 五、市场优先级", "## 六、本周动作"):
            self.assertIn(heading, markdown)
        self.assertIn("863.2", markdown)

    def test_brief_falls_back_when_window_empty(self):
        from datetime import date

        markdown = make_brief.build(SEED, date(2026, 12, 9), 3, WEIGHTS)
        self.assertIn("最近的高影响变化", markdown)


if __name__ == "__main__":
    unittest.main()
