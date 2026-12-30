"""Validate the reviewed workbook and publish deterministic website data."""
import argparse
import csv
import hashlib
import io
import json
import math
import re
from pathlib import Path
from tempfile import TemporaryDirectory

import openpyxl

from Validation import validate_phase1_model as validation

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "03_Data/Processed"
PERIODS = dict(zip("BCDEFGH", ["FY2021", "FY2022", "FY2023", "FY2024",
                                "FY2025", "2025-H1", "2026-H1"], strict=True))
CURRENT = dict(zip("BCDE", list(PERIODS.values())[3:], strict=True))
CASES = ("bear", "base", "bull")
MONEY = "RMB_thousand"
IPS = "the_monsters molly skullpanda dimoo crybaby hirono twinkle_twinkle hacipupu zsiga sweet_bean pucky".split()
REGIONS = ["prc", "asia_pacific", "americas", "europe_other"]


def mapping(start, names):
    return dict(enumerate(names.split(), start))


FINANCE = {
    **mapping(6, """revenue cost_of_sales gross_profit selling_expense admin_expense
    impairment_net other_income other_gains_net operating_profit net_finance_income
    equity_method_profit pretax_profit income_tax profit owners_profit share_payment adjusted_profit"""),
    **mapping(24, """cash term_deposits receivables inventories current_assets right_of_use
    noncurrent_assets assets payables current_leases current_liabilities noncurrent_leases
    noncurrent_liabilities liabilities equity"""),
    **mapping(40, "ocf ppe_purchases intangible_purchases inventory_days receivable_days payable_days"),
    **mapping(48, "cash_generated interest_received cash_tax ocf_bridge"),
}
IP = {
    **dict(enumerate(IPS, 6)),
    17: "other_artist", 18: "artist_total", 20: "licensed", 21: "proprietary_total",
    22: "external_other", 23: "total",
    **mapping(26, "other_proprietary other_exclusive external others other_before_split"),
}
PORTFOLIO = {
    **{6+i: name+"_share" for i, name in enumerate(IPS[:7])},
    **mapping(15, "cr1 cr3 artist_share"),
    **{20+i: name+"_yoy" for i, name in enumerate(IPS[:7])},
    **mapping(29, """revenue_yoy monsters_contribution twinkle_contribution
    ex_monsters_yoy ex_twinkle_yoy ex_both_yoy"""),
}
QUALITY = {
    **mapping(6, "gross_margin selling_ratio admin_ratio operating_margin net_margin adjusted_margin"),
    **mapping(13, "ocf cash_conversion capex fcf fcf_margin"),
    **mapping(19, "cash_deposits lease_liabilities inventories inventory_days liabilities_to_assets"),
}
GEO = {
    **dict(enumerate(REGIONS, 13)),
    **mapping(17, "total non_prc non_prc_share"),
    **{21+2*j+k: area+"_"+channel for j, area in enumerate(REGIONS)
       for k, channel in enumerate(["offline", "online"])},
    **{30+j: area+"_stores" for j, area in enumerate(REGIONS+["global"])},
    **{37+j: area+"_wholesale_other" for j, area in enumerate(REGIONS)},
}


def validate_layout(book):
    """Reject header drift before assigning stable keys to workbook columns."""
    labels = ["FY2021", "FY2022", "FY2023", "FY2024", "FY2025", "2025 H1", "2026 H1"]
    for idx in (2, 3, 5, 6):
        if [cell.value for cell in book.worksheets[idx][4][1:8]] != labels:
            raise ValueError(f"Unexpected period order in {book.worksheets[idx].title}")
    for idx, start in [(7, 1), (8, 2)]:
        cases = [cell.value for cell in book.worksheets[idx][4][start:start+3]]
        if cases != ["Bear Case", "Base Case", "Bull Case"]:
            raise ValueError(f"Unexpected case order in {book.worksheets[idx].title}")


def build(book, baseline):
    validate_layout(book)
    rows = []
    seen = set()
    cells = baseline["cells"]
    formulas = baseline["formulas"]

    def add(idx, addr, metric, period, unit=MONEY, basis="group", case="actual"):
        sheet = book.worksheets[idx]
        key = f"{sheet.title}!{addr}"
        value = sheet[addr].value
        source = page = low = high = None
        if key in cells:
            _, n, page = cells[key]
            source = f"SRC-{n:02}"
            kind = "filing"
            if n == 8:
                pair = re.fullmatch(r"(-\d+)% to (-\d+)%", value)
                if not pair:
                    raise ValueError(key)
                low, high = sorted(int(x)/100 for x in pair.groups())
                value, kind = None, "range"
        elif key in formulas:
            kind = "calculated"
        elif idx in (7, 8):
            kind = "assumption"
        elif idx == 3 and metric in IPS and value is None:
            kind = "undisclosed"
        else:
            raise ValueError(f"Unmapped cell {key}")
        if value in (None, "") and kind == "calculated":
            if idx != 5:
                raise ValueError(f"Missing result {key}")
            value, kind = None, "unavailable"
        if kind not in {"range", "undisclosed", "unavailable"}:
            if type(value) not in (int, float) or not math.isfinite(value):
                raise ValueError(f"Invalid amount {key}")
        seen.add(key)
        rows.append(dict(section=sheet.title, metric=metric, period=period, basis=basis,
                         case=case, unit=unit, kind=kind, value=value, low=low, high=high,
                         cell=addr, source=source, pdf_page=page))

    for c, period in PERIODS.items():
        legacy = "legacy_ip" if c in "BC" else "artist_ip"
        for r, name in FINANCE.items():
            if r < 48 or c in "GH":
                add(2, c+str(r), name, period, "days" if 43 <= r <= 45 else MONEY)
        for r, name in IP.items():
            addr = c+str(r)
            if r < 26 or book.worksheets[3][addr].value is not None:
                add(3, addr, name, period, MONEY, legacy)
        for r, name in PORTFOLIO.items():
            if r < 20 or c in "CDEFH":
                add(5, c+str(r), name, period, "ratio", legacy if r == 17 else "group")
        for r, name in QUALITY.items():
            unit = MONEY if r in (13,15,16,19,20,21) else "days" if r == 22 else "ratio"
            add(6, c+str(r), name, period, unit)

    for c, period in CURRENT.items():
        for r, name in mapping(5, "mainland hkmt_overseas total hkmt_overseas_share").items():
            add(4, c+str(r), name, PERIODS[c], "ratio" if r == 8 else MONEY, "legacy_2")
        for r, name in GEO.items():
            unit = "stores" if 30 <= r <= 34 else "ratio" if r == 19 else MONEY
            add(4, c+str(r), name, period, unit, "regions_4")
    for r, name in GEO.items():
        if r <= 34:
            suffix = "_change" if r == 19 else "_yoy"
            add(4, "F"+str(r), name+suffix, "2026-H1", "pp" if r == 19 else "ratio", "regions_4")
        if r in (13,14,15,16,17,21,22):
            add(4, "G"+str(r), name+"_yoy", "2026-Q3", "ratio", "regions_4")

    drivers = mapping(5, "monsters_growth twinkle_growth rest_growth margin_delta")
    results = mapping(5, "monsters twinkle rest revenue revenue_yoy operating_margin operating_profit profit_yoy")
    for c, case in zip("BCD", CASES, strict=True):
        for r, name in drivers.items():
            add(7, c+str(r), name, "FY2026", "ratio", "vs_FY2025", case)
    add(7, "B12", "monsters_decline", "FY2025", "ratio", "stress", "custom")
    for c, case in zip("BCDE", ("actual", *CASES), strict=True):
        for r, name in results.items():
            if c != "B" or r not in (9,12):
                add(8, c+str(r), name, "FY2025" if c == "B" else "FY2026",
                    "ratio" if r in (9,10,12) else MONEY, "scenario", case)
    for r in (16,17,18,19,20,22):
        case = "custom" if r == 22 else f"decline_{10*(r-15)}"
        for c, name in zip("ABCDE", ("decline","revenue_loss","other_base","required_growth","new_share"), strict=True):
            add(8, c+str(r), name, "FY2025", MONEY if c in "BC" else "ratio", "stress", case)

    required = set(cells) | {k for k in formulas if not k.startswith("09_Checks!")}
    if required - seen:
        raise ValueError(f"Missing cells {sorted(required-seen)}")
    keys = {(r["section"], r["metric"], r["period"], r["basis"], r["case"]) for r in rows}
    if len(keys) != len(rows) or len(seen) != len(rows):
        raise ValueError("Duplicate metric or cell")
    return rows


def stage_for(growth, band=.20):
    if growth is None:
        return "no_comparator"
    if growth >= band:
        return "growth"
    return "decline" if growth <= -band else "stable"


def lifecycle(book):
    """Use only comparable observations available by each period end."""
    history = {}
    rows = []
    for c, period in PERIODS.items():
        freq = "FY" if period.startswith("FY") else "H1"
        sales = book.worksheets[2][c+"6"].value
        amounts = [book.worksheets[3][c+str(r)].value for r in range(6,17)]
        for j, (name, amount) in enumerate(zip(IPS, amounts, strict=True)):
            series = history.setdefault((name, freq), [])
            previous = series[-1] if series else None
            peak = max((x for x in series if x is not None), default=None)
            rank = share = growth = retention = hit = None
            stage = "undisclosed"
            if amount is not None:
                rank = 1+sum(x is not None and x > amount for x in amounts)
                share = amount/sales
                hit = int(share >= .10)
                retention = amount/peak if peak else None
                if previous:
                    growth = (amount-previous)/previous
                stage = stage_for(growth)
            series.append(amount)
            rows.append(dict(period=period, ip=name, revenue=amount, share=share, rank=rank,
                             yoy=growth, hit=hit, stage=stage,
                             hit_08=int(share >= .08) if share is not None else None,
                             hit_12=int(share >= .12) if share is not None else None,
                             stage_10=stage_for(growth, .10) if amount is not None else stage,
                             stage_30=stage_for(growth, .30) if amount is not None else stage,
                             prior_peak=peak,
                             retention=retention, cell=f"03_Raw_IP!{c}{j+6}"))
    return rows


def encode(rows):
    stream = io.StringIO(newline="")
    writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return stream.getvalue().encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify tracked outputs without writing")
    parser.add_argument("--online", action="store_true", help="Also compare PDFs to live HKEX files")
    args = parser.parse_args()
    model_hash = hashlib.sha256(validation.MODEL.read_bytes()).hexdigest()
    report = validation.audit(online=args.online)
    baseline = json.loads((validation.HERE / "audit_baseline.json").read_text(encoding="utf8"))
    book = openpyxl.load_workbook(validation.MODEL, data_only=True)
    if hashlib.sha256(validation.MODEL.read_bytes()).hexdigest() != model_hash:
        raise ValueError("Workbook changed during validation")
    sources = [dict(source=r[0], title=r[2], published=r[4], url=r[8], path=r[9],
                    sha256=baseline["files"][r[0]]) for r in baseline["register"]]
    tables = dict(facts=build(book, baseline), lifecycle=lifecycle(book), sources=sources)
    payload = dict(schema_version=1, workbook_sha256=model_hash, **tables)
    outputs = {OUTPUT / (k+".csv"): encode(v) for k, v in tables.items()}
    outputs[OUTPUT / "popmart.json"] = (json.dumps(payload, ensure_ascii=False, allow_nan=False,
                                                  separators=(",", ":"))+"\n").encode()
    outputs[validation.REPORT] = report.encode()
    if args.check:
        stale = [p.name for p, data in outputs.items() if not p.exists() or p.read_bytes() != data]
        if stale:
            raise SystemExit(f"Missing or stale outputs: {stale}")
    else:
        OUTPUT.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=ROOT) as tmp:
            for target, data in outputs.items():
                (Path(tmp)/target.name).write_bytes(data)
            for target in outputs:
                (Path(tmp)/target.name).replace(target)
    print("Verified" if args.check else "Published", {k: len(v) for k,v in tables.items()})


if __name__ == "__main__":
    main()
