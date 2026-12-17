"""Way Bill: group transfer rows by brand and fill the Excel template.

The template is filled by editing its sheet XML inside the xlsx zip, so the
logo, borders and print setup stay exactly as the user made them.
"""
import datetime
import io
import re
import zipfile
from decimal import Decimal, ROUND_HALF_UP
from xml.sax.saxutils import escape

MAX_WAYBILL_LINES = 40
ROWS_PER_COLUMN = 20
FIRST_ROW = 9
SHEET = "xl/worksheets/sheet1.xml"
_XML_INVALID = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")


def branch_short_code(whs: str) -> str:
    """WT-MLM01 -> MLM: drop the prefix up to '-' and the trailing digits."""
    code = (whs or "").strip()
    if "-" in code:
        code = code.split("-", 1)[1]
    return code.rstrip("0123456789")


def build_waybill_lines(rows: list) -> dict:
    lines, totals = [], {}
    total_kg = Decimal("0")
    branches = []
    for r in sorted(rows, key=lambda r: (str(r["doc_num"]), str(r["item_code"]))):
        name = (r.get("brand") or "").strip() or (r.get("description") or "").strip()
        if name not in totals:
            totals[name] = Decimal("0")
            lines.append(name)
        totals[name] += r["ctns"]
        total_kg += r["weight_kg"]
        b = branch_short_code(r.get("to_whs") or "")
        if b and b not in branches:
            branches.append(b)
    if len(lines) > MAX_WAYBILL_LINES:
        raise ValueError(f"More than {MAX_WAYBILL_LINES} brands ({len(lines)}). Split the Doc Nums into two waybills.")
    return {
        "lines": [(n, totals[n]) for n in lines],
        "total_ctns": sum(totals.values(), Decimal("0")),
        "total_ton": (total_kg / Decimal("1000")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
        "branch": ", ".join(branches),
    }


def _number(value: Decimal) -> str:
    q = Decimal(value).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return str(int(q)) if q == q.to_integral_value() else format(q.normalize(), "f")


def _set_cell(xml: str, ref: str, value) -> str:
    pattern = re.compile(r'<c r="%s"(?P<attrs>[^>]*?)(?:/>|>.*?</c>)' % ref, re.S)
    m = pattern.search(xml)
    if not m:
        raise ValueError(f"Template has no cell {ref}")
    style = re.search(r'\ss="\d+"', m.group("attrs"))
    s = style.group(0) if style else ""
    if isinstance(value, Decimal):
        cell = f'<c r="{ref}"{s}><v>{_number(value)}</v></c>'
    else:
        text = _XML_INVALID.sub("", str(value))  # characters XML 1.0 forbids make Excel refuse the file
        cell = f'<c r="{ref}"{s} t="inlineStr"><is><t xml:space="preserve">{escape(text)}</t></is></c>'
    return xml[:m.start()] + cell + xml[m.end():]


def _header(branch: str, ton: Decimal, on_date: datetime.date) -> str:
    def part(label, value, width):
        text = f"{label} {value}"
        return text + " " * max(4, width - len(text))
    return (part("SD/Branch Name :", branch, 81) + part("Total Ton :", _number(ton), 88)
            + f"Date : {on_date.strftime('%d.%m.%Y')}")


def fill_waybill_template(template_bytes: bytes, data: dict, on_date: datetime.date) -> bytes:
    src = zipfile.ZipFile(io.BytesIO(template_bytes))
    xml = src.read(SHEET).decode("utf-8")
    xml = _set_cell(xml, "A6", _header(data["branch"], data["total_ton"], on_date))
    for i, (name, ctns) in enumerate(data["lines"]):
        name_col, qty_col = ("B", "C") if i < ROWS_PER_COLUMN else ("E", "F")
        r = FIRST_ROW + i % ROWS_PER_COLUMN
        xml = _set_cell(xml, f"{name_col}{r}", name)
        xml = _set_cell(xml, f"{qty_col}{r}", Decimal(ctns))
    xml = _set_cell(xml, "C29", Decimal(data["total_ctns"]))

    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as dst:
        for item in src.infolist():
            dst.writestr(item, xml.encode("utf-8") if item.filename == SHEET else src.read(item.filename))
    return out.getvalue()
