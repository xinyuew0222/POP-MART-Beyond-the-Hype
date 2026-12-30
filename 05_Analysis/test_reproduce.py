"""Regression tests for the reviewed snapshot and public data contract."""
import csv
import json
import unittest
from unittest.mock import patch

import openpyxl

import reproduce as pipeline


class DataContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((pipeline.OUTPUT / "popmart.json").read_text(encoding="utf8"))
        cls.rows = {(r["section"][:2], r["cell"]): r for r in cls.data["facts"]}
        cls.panel = {(r["period"], r["ip"]): r for r in cls.data["lifecycle"]}

    def test_csv_json_parity(self):
        for name in ("facts", "lifecycle", "sources"):
            with (pipeline.OUTPUT / (name+".csv")).open(encoding="utf8", newline="") as f:
                records = list(csv.DictReader(f))
            expected = [{k: "" if v is None else str(v) for k,v in row.items()}
                        for row in self.data[name]]
            self.assertEqual(records, expected)

    def test_coverage(self):
        self.assertEqual(self.data["schema_version"], 1)
        self.assertEqual(len(self.rows), len(self.data["facts"]))
        self.assertEqual(len(self.panel), 77)
        inputs = [r for r in self.rows.values() if r["source"]]
        self.assertEqual(len(inputs), 448)
        self.assertEqual({r["source"] for r in inputs}, {s["source"] for s in self.data["sources"]})
        self.assertTrue(all(r["pdf_page"] > 0 for r in inputs))

    def test_disclosures(self):
        self.assertEqual(self.rows["02","B25"]["value"], 0)
        self.assertIsNone(self.panel["FY2023","twinkle_twinkle"]["revenue"])
        self.assertIsNone(self.panel["2026-H1","hacipupu"]["hit"])
        self.assertIsNone(self.panel["2025-H1","the_monsters"]["prior_peak"])
        self.assertIsNone(self.panel["2025-H1","molly"]["yoy"])
        self.assertEqual(self.panel["2026-H1","the_monsters"]["prior_peak"], 4814017)
        self.assertEqual(self.panel["2026-H1","twinkle_twinkle"]["rank"], 2)
        self.assertEqual(self.panel["2026-H1","crybaby"]["hit_08"], 1)
        self.assertEqual(self.panel["2026-H1","crybaby"]["hit"], 0)

    def test_stage_boundaries(self):
        self.assertEqual([pipeline.stage_for(v) for v in (None,-.20,-.19,0,.19,.20)],
                         ["no_comparator","decline","stable","stable","stable","growth"])

    def test_ranges_and_geography(self):
        ranges = [r for r in self.rows.values() if r["period"] == "2026-Q3"]
        self.assertEqual(len(ranges), 7)
        self.assertTrue(all(r["low"] < r["high"] < 0 and r["value"] is None for r in ranges))
        self.assertEqual(self.rows["04","G17"]["low"], -.50)
        self.assertEqual(self.rows["04","G17"]["high"], -.45)
        self.assertEqual(self.rows["04","E7"]["value"], self.rows["04","B17"]["value"])
        self.assertNotEqual(self.rows["04","E7"]["basis"], self.rows["04","B17"]["basis"])

    def test_financial_bridge(self):
        self.assertEqual([self.rows["02",c+"43"]["value"] for c in "GH"], [83,201])
        self.assertAlmostEqual(self.rows["06","H17"]["value"], 2913185/17172921)
        self.assertAlmostEqual(self.rows["05","H31"]["value"], 2260606/3296645)
        self.assertAlmostEqual(self.rows["05","H34"]["value"], (17172921-4454361-2649969)/(13876276-4814017-389363)-1)
        self.assertEqual(self.rows["08","D10"]["case"], "base")
        self.assertEqual(self.rows["08","D18"]["basis"], "stress")

    def test_invalid_model_fails_before_export(self):
        book = openpyxl.load_workbook(pipeline.validation.MODEL)
        book.worksheets[6]["H17"] = "=H15/H6"
        with patch.object(pipeline.openpyxl, "load_workbook", side_effect=[
            book, openpyxl.load_workbook(pipeline.validation.MODEL, data_only=True),
            openpyxl.load_workbook(pipeline.ROOT / "02_Sources/Source_Register.xlsx")
        ]), patch.object(pipeline, "build") as export, patch("sys.argv", ["reproduce.py"]):
            with self.assertRaisesRegex(ValueError, "Formula changed.*H17"):
                pipeline.main()
            export.assert_not_called()


if __name__ == "__main__":
    unittest.main()
