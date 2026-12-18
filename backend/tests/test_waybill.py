import datetime
import io
import os
import sys
import zipfile
from decimal import Decimal as D

import openpyxl
import pytest

BACKEND = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND)

import waybill  # noqa: E402

TEMPLATE = os.path.join(BACKEND, "templates", "waybill.xlsx")


def row(doc, code, desc, brand, ctns, kg, whs="WT-MLM01"):
    return {"doc_num": doc, "item_code": code, "description": desc, "brand": brand,
            "ctns": D(str(ctns)), "weight_kg": D(str(kg)), "to_whs": whs}


# Real rows for DocNums 2348698 + 2348700 (cartons already rounded to 2 decimals, as the endpoint does).
SAMPLE = [
    row("2348700", "3202111003", "May Yee Mon Fish Sauce 40g", "May Yee Mon", 50, "250"),
    row("2348698", "3202111004", "May Yee Mon Tamarind Fish Paste 40g", "May Yee Mon", 7, "35"),
    row("2348698", "3401111010", "Maymyo Fresh Classic 20's 500g", "Maymyo Fresh", 1, "16.44"),
    row("2348698", "4001111002", "Moshi Potato Chips BBQ 65g", "Moshi", 3, "12"),
    row("2348698", "4501111003", "Excel Care Dish Washing Liquid 5liter", "Excel Care", 1, "20.44"),
    row("2348698", "4501121001", "Excel Care Surface Cleaner Pine", "Excel Care", 1, "6.2"),
    row("2348698", "4501121002", "Excel Care Surface Cleaner Lavender", "Excel Care", 1, "6.2"),
    row("2348698", "4801111001", "Pai Cheese Ring 10g", "Pai Snack", 1, "2"),
    row("2348698", "4801111002", "Pai Cheese Ball 10g", "Pai Snack", 1, "2"),
    row("2348698", "4801111003", "Pai Cheese Ring 35g", "Pai Snack", 1, "5.2"),
    row("2348698", "4801111004", "Pai Cheese Ball 35g", "Pai Snack", 1, "5.2"),
    row("2348698", "5001121008", "May Kha Lar Tamarind Toffee 125g", "May Kha Lar", 2, "34"),
    row("2348698", "5501113001", "Sweety Curry Powder 100g", "Sweety", 1, "5"),
    row("2348698", "5601111002", "Omi Korean Yam Chips 35g", "Omi", 1, "4.5"),
    row("2348698", "6501112001", "Ovaltine Malt Milk 300g", "Ovaltine", 10, "47"),
    row("2348698", "6501112002", "Ovaltine Malt Milk 450g", "Ovaltine", 27, "194.4"),
]

EXPECTED_LINES = [("May Yee Mon", 57), ("Maymyo Fresh", 1), ("Moshi", 3), ("Excel Care", 3),
                  ("Pai Snack", 4), ("May Kha Lar", 2), ("Sweety", 1), ("Omi", 1), ("Ovaltine", 37)]
DAY = datetime.date(2026, 12, 14)


def template_bytes():
    with open(TEMPLATE, "rb") as f:
        return f.read()


def open_result(data):
    return openpyxl.load_workbook(io.BytesIO(waybill.fill_waybill_template(template_bytes(), data, DAY))).active


def test_branch_short_code():
    assert waybill.branch_short_code("WT-MLM01") == "MLM"
    assert waybill.branch_short_code("DC-YGN01") == "YGN"
    assert waybill.branch_short_code("") == ""


def test_groups_sample_by_brand():
    data = waybill.build_waybill_lines(SAMPLE)
    assert [(n, int(c)) for n, c in data["lines"]] == EXPECTED_LINES
    assert data["total_ctns"] == 109
    assert data["total_ton"] == D("0.65")
    assert data["branch"] == "MLM"


def test_blank_brand_uses_description():
    data = waybill.build_waybill_lines([row("1", "A1", "Loose Item", "", 2, 1), row("1", "A2", "Loose Item", None, 1, 1)])
    assert [(n, int(c)) for n, c in data["lines"]] == [("Loose Item", 3)]


def test_more_than_40_lines_raises():
    rows = [row("1", f"C{i:03}", f"D{i}", f"Brand {i}", 1, 1) for i in range(41)]
    with pytest.raises(ValueError):
        waybill.build_waybill_lines(rows)


def test_fill_template_cells():
    ws = open_result(waybill.build_waybill_lines(SAMPLE))
    assert ws["B9"].value == "May Yee Mon" and ws["C9"].value == 57
    assert ws["B17"].value == "Ovaltine" and ws["C17"].value == 37
    assert ws["C29"].value == 109
    header = ws["A6"].value
    assert "MLM" in header and "0.65" in header and "14.12.2026" in header


def test_fill_template_right_column():
    rows = [row("1", f"C{i:03}", f"D{i}", f"Brand {i:02}", i + 1, 1) for i in range(25)]
    ws = open_result(waybill.build_waybill_lines(rows))
    assert ws["B28"].value == "Brand 19"
    assert ws["E9"].value == "Brand 20" and ws["F9"].value == 21
    assert ws["E13"].value == "Brand 24" and ws["E14"].value is None


def test_part_cartons_keep_two_decimals():
    ws = open_result(waybill.build_waybill_lines([row("1", "A", "x", "Half", "0.5", 1)]))
    assert ws["C9"].value == 0.5


def test_fill_keeps_logo_and_escapes():
    data = waybill.build_waybill_lines([row("1", "A", "x", 'A & B <x> "q"', 1, 1),
                                        row("1", "B", "x", "မြန်မာ", 2, 1)])
    out = waybill.fill_waybill_template(template_bytes(), data, DAY)
    names = zipfile.ZipFile(io.BytesIO(out)).namelist()
    assert "xl/media/image1.jpeg" in names and "xl/drawings/drawing1.xml" in names
    ws = openpyxl.load_workbook(io.BytesIO(out)).active
    assert ws["B9"].value == 'A & B <x> "q"'
    assert ws["B10"].value == "မြန်မာ"


# ---------------- Task 2: GET /waybill endpoint ----------------
import asyncio  # noqa: E402

from fastapi import HTTPException  # noqa: E402

import main  # noqa: E402


def _db_rows(sample):
    # Column order of the endpoint's SELECT:
    # ItemCode, Dscription, Brand, ctns, weight, DocNum, WhsCode
    return [(r["item_code"], r["description"], r["brand"], r["ctns"], r["weight_kg"], r["doc_num"], r["to_whs"])
            for r in sample]


class _Cur:
    def __init__(self, by_table, calls):
        self.by_table, self.calls, self.rows = by_table, calls, []

    async def execute(self, sql, params=()):
        self.calls.append((sql, list(params)))
        table = "PDG" if "PDG_Transfer_Details" in sql else "PG"
        self.rows = self.by_table.get(table, [])

    async def fetchall(self):
        return self.rows


class _Conn:
    def __init__(self, by_table, calls):
        self.by_table, self.calls = by_table, calls

    async def cursor(self):
        return _Cur(self.by_table, self.calls)

    async def close(self):
        pass


def _call(monkeypatch, doc_nums, by_table, branch=None):
    calls = []

    async def fake_conn():
        return _Conn(by_table, calls)

    monkeypatch.setattr(main, "get_dwbi_connection", fake_conn)

    async def run():
        resp = await main.get_waybill(doc_nums=doc_nums, branch=branch, user={"id": 1, "permissions": ["view_waybill"]})
        body = b"".join([chunk async for chunk in resp.body_iterator])
        return resp, body

    return asyncio.run(run()), calls


def test_endpoint_returns_filled_waybill(monkeypatch):
    (resp, body), calls = _call(monkeypatch, ["PG - 2348698", "PG - 2348700"], {"PG": _db_rows(SAMPLE)})
    ws = openpyxl.load_workbook(io.BytesIO(body)).active
    assert ws["C29"].value == 109 and ws["B9"].value == "May Yee Mon"
    assert 'filename="WayBill_MLM_' in resp.headers["content-disposition"]
    assert calls[0][1] == ["2348698", "2348700"]


def test_endpoint_reads_pg_and_pdg(monkeypatch):
    pdg = [row("120001", "9000000001", "Pop Wafer", "Pop", 3, 12)]
    (resp, body), calls = _call(monkeypatch, ["PG - 2348698", "PDG - 120001"],
                                {"PG": _db_rows(SAMPLE), "PDG": _db_rows(pdg)})
    assert any("PG_Transfer_Details" in sql and "PDG_" not in sql for sql, _ in calls)
    assert any("PDG_Transfer_Details" in sql for sql, p in calls if p == ["120001"])
    ws = openpyxl.load_workbook(io.BytesIO(body)).active
    assert ws["C29"].value == 112


def test_endpoint_no_rows_is_404(monkeypatch):
    with pytest.raises(HTTPException) as e:
        _call(monkeypatch, ["PG - 999"], {})
    assert e.value.status_code == 404


def test_endpoint_too_many_brands_is_400(monkeypatch):
    rows = [row("1", f"C{i:03}", f"D{i}", f"Brand {i}", 1, 1) for i in range(41)]
    with pytest.raises(HTTPException) as e:
        _call(monkeypatch, ["PG - 1"], {"PG": _db_rows(rows)})
    assert e.value.status_code == 400 and "Split the Doc Nums" in e.value.detail


def test_control_characters_are_removed():
    data = waybill.build_waybill_lines([row("1", "A", "x", "Bad\x0bBrand\x01", 1, 1)])
    ws = open_result(data)
    assert ws["B9"].value == "BadBrand"


def test_endpoint_requires_view_waybill():
    import inspect
    dep = inspect.signature(main.get_waybill).parameters["user"].default.dependency
    with pytest.raises(HTTPException) as e:
        asyncio.run(dep(current_user={"id": 1, "permissions": ["view_calculator"]}))
    assert e.value.status_code == 403 and "view_waybill" in e.value.detail


def test_endpoint_uses_chosen_branch(monkeypatch):
    (resp, body), _ = _call(monkeypatch, ["PG - 2348698"], {"PG": _db_rows(SAMPLE)}, branch="Mawlamyine (SD)")
    ws = openpyxl.load_workbook(io.BytesIO(body)).active
    assert ws["A6"].value.startswith("SD/Branch Name : Mawlamyine (SD) ")
    assert 'filename="WayBill_Mawlamyine-SD_' in resp.headers["content-disposition"]


def test_endpoint_blank_branch_keeps_auto_code(monkeypatch):
    (resp, body), _ = _call(monkeypatch, ["PG - 2348698"], {"PG": _db_rows(SAMPLE)}, branch="  ")
    ws = openpyxl.load_workbook(io.BytesIO(body)).active
    assert ws["A6"].value.startswith("SD/Branch Name : MLM ")


def test_endpoint_shows_part_cartons_to_two_decimals(monkeypatch):
    rows = [row("1", "A1", "Loose A", "Loose", "0.3000000000000000000", 1),
            row("1", "B1", "Ovaltine 450g", "Ovaltine", "26.9999990000000000000", 1),
            row("1", "C1", "Thirds", "Thirds", "1.333333", 1),
            row("1", "Z1", "Empty", "Empty", "0", 1)]
    (resp, body), _ = _call(monkeypatch, ["PG - 1"], {"PG": _db_rows(rows)})
    ws = openpyxl.load_workbook(io.BytesIO(body)).active
    got = {ws[f"B{r}"].value: ws[f"C{r}"].value for r in range(9, 13)}
    assert got == {"Loose": 0.3, "Ovaltine": 27, "Thirds": 1.33, "Empty": 0}
    assert ws["C29"].value == 28.63


# ---------------- GET /waybill/preview ----------------
def _preview(monkeypatch, doc_nums, by_table, branch=None):
    async def fake_conn():
        return _Conn(by_table, [])

    monkeypatch.setattr(main, "get_dwbi_connection", fake_conn)
    return asyncio.run(main.get_waybill_preview(doc_nums=doc_nums, branch=branch,
                                                user={"id": 1, "permissions": ["view_waybill"]}))


def test_preview_matches_the_download(monkeypatch):
    p = _preview(monkeypatch, ["PG - 2348698", "PG - 2348700"], {"PG": _db_rows(SAMPLE)})
    assert p["branch"] == "MLM" and p["total_ctns"] == 109 and p["total_ton"] == 0.65
    assert p["date"] == datetime.date.today().strftime("%d.%m.%Y")
    assert p["lines"][0] == {"name": "May Yee Mon", "ctns": 57}
    assert [l["name"] for l in p["lines"]] == ["May Yee Mon", "Maymyo Fresh", "Moshi", "Excel Care", "Pai Snack",
                                              "May Kha Lar", "Sweety", "Omi", "Ovaltine"]


def test_preview_part_cartons_and_chosen_branch(monkeypatch):
    rows = [row("1", "A1", "Loose A", "Loose", "0.3000000000000000000", 1)]
    p = _preview(monkeypatch, ["PG - 1"], {"PG": _db_rows(rows)}, branch=" Bago ")
    assert p["lines"] == [{"name": "Loose", "ctns": 0.3}] and p["branch"] == "Bago"


def test_preview_no_rows_is_404(monkeypatch):
    with pytest.raises(HTTPException) as e:
        _preview(monkeypatch, ["PG - 999"], {})
    assert e.value.status_code == 404


def test_preview_requires_view_waybill():
    import inspect
    dep = inspect.signature(main.get_waybill_preview).parameters["user"].default.dependency
    with pytest.raises(HTTPException) as e:
        asyncio.run(dep(current_user={"id": 1, "permissions": ["view_calculator"]}))
    assert e.value.status_code == 403
