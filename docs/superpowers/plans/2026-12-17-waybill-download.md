# Way Bill Download Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Download Way Bill" button on the Calculator page that downloads the user's Way Bill template filled from the chosen Doc Nums.

**Architecture:** A new pure module `backend/waybill.py` groups transfer rows by brand and fills the template by editing the xlsx's sheet XML inside the zip (stdlib `zipfile`, so the logo and print setup survive). A new endpoint in `main.py` reads full transfer amounts from DWBI and returns the file. The frontend adds one button and a download handler.

**Tech Stack:** FastAPI, aioodbc (DWBI, read-only), Python stdlib zipfile/re; React (App.js). Tests: pytest with `py -3.12` (has fastapi, aioodbc, openpyxl, pytest locally).

**Spec:** docs/superpowers/specs/2026-12-17-waybill-download-design.md

## Global Constraints
- DWBI is read-only: SELECT only.
- Full transfer amounts from `PG_Transfer_Details` (`BatchQtyByCtn`, `ItemWeight`) and `PDG_Transfer_Details` (`QtyCtn`, `LineTotalWeight`), grouped by DocNum, ItemCode; cartons through `get_rounded_ctns`.
- Never commit the local test lines: `backend/main.py` `DATABASE=LogCalculatorTest`, `App.js` `API_URL = 'http://localhost:8000'`. Never stage `.superpowers/`.
- Template cells: header string `A6`; lines `B9:B28`/`C9:C28` (left column, brand/qty) then `E9:E28`/`F9:F28` (right); Total Carton `C29`. Keep each cell's existing `s=` style.
- Date format `dd.mm.yyyy`; Total Ton 2 decimals; file name `WayBill_<branch>_<yyyy-mm-dd>.xlsx`.

## Review Focus
- Brand or description containing `&`, `<`, `"` or Myanmar text: file must open in Excel (XML escaping, UTF-8).
- Doc Nums with no rows in either table: clear 404 message, not a 500 or an empty sheet.
- Mixed PG and PDG Doc Nums: both tables read and merged into the same brand lines.
- 41+ brands: 400 with "split the Doc Nums" message, not a silently truncated sheet.
- Logo and A4 print setup still present in the downloaded file.

---

### Task 1: `backend/waybill.py` — grouping and template filling

**Files:**
- Create: `backend/waybill.py`, `backend/templates/waybill.xlsx` (copy of `C:\Users\linnyiaung\Downloads\Way Bill.xlsx`)
- Test: `backend/tests/test_waybill.py`

**Interfaces:**
- Produces:
  - `branch_short_code(whs: str) -> str` — `"WT-MLM01"` → `"MLM"`; `""` → `""`.
  - `build_waybill_lines(rows: list[dict]) -> dict` — each row `{doc_num, item_code, description, brand, ctns: Decimal, weight_kg: Decimal, to_whs}`; returns `{"lines": [(name, Decimal ctns)], "total_ctns": Decimal, "total_ton": Decimal (2dp, ROUND_HALF_UP), "branch": str}`. Lines ordered by first appearance after sorting rows by (doc_num, item_code); name = brand, or description when brand blank. Branch = distinct short codes in first-appearance order joined by `", "`. Raises `ValueError` if more than 40 lines.
  - `fill_waybill_template(template_bytes: bytes, data: dict, on_date: datetime.date) -> bytes` — returns new xlsx bytes.
  - `MAX_WAYBILL_LINES = 40`

- [ ] **Step 1: Write the failing tests** — use the real sample (DocNums 2348698 + 2348700) as fixture rows:
  - `test_branch_short_code`: `WT-MLM01`→`MLM`, `DC-YGN01`→`YGN`, `""`→`""`.
  - `test_groups_sample_by_brand`: lines == `[("May Yee Mon",57),("Maymyo Fresh",1),("Moshi",3),("Excel Care",3),("Pai Snack",4),("May Kha Lar",2),("Sweety",1),("Omi",1),("Ovaltine",37)]` (Ovaltine fed as 10 and 27 after rounding), total_ctns 109, total_ton `Decimal("0.65")` (645.58 kg), branch `"MLM"`.
  - `test_blank_brand_uses_description`, `test_more_than_40_lines_raises`.
  - `test_fill_template_cells`: open result with openpyxl: `B9`=="May Yee Mon", `C9`==57, `B17`=="Ovaltine", `C17`==37, `C29`==109, `A6` contains `MLM`, `0.65`, `14.12.2026`.
  - `test_fill_template_right_column`: 25 brands → `E9` holds brand 21, `F9` its qty.
  - `test_fill_keeps_logo_and_escapes`: result zip still has `xl/media/image1.jpeg` and `xl/drawings/drawing1.xml`; a brand `"A & B <x>"` reads back exactly.
- [ ] **Step 2:** Run `py -3.12 -m pytest backend/tests/test_waybill.py -q` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement.** In the sheet XML replace each target cell element `<c r="REF" .../>` or `<c r="REF" ...>...</c>` with an inline string (`t="inlineStr"><is><t xml:space="preserve">`, `xml.sax.saxutils.escape`) or a number (`<v>`), keeping its `s=` attribute. Numbers: whole → int, else 2 decimals. Header `A6` keeps the template's spacing pattern: `SD/Branch Name : {branch}` … `Total Ton : {ton}` … `Date : {date}`. Copy every other zip entry unchanged.
- [ ] **Step 4:** Re-run — Expected: all pass.
- [ ] **Step 5: Commit** `backend/waybill.py backend/templates/waybill.xlsx backend/tests/test_waybill.py` — "add way bill builder from template".

### Task 2: `GET /waybill` endpoint

**Files:** Modify `backend/main.py` (after `get_products_by_doc_nums`, ~line 5357; CORS block ~line 816). Test: add to `backend/tests/test_waybill.py`.

**Interfaces:**
- Consumes: Task 1 functions; `get_dwbi_connection`, `get_rounded_ctns`, `require_permission`.
- Produces: `GET /waybill?doc_nums=PG - 2348698&doc_nums=PG - 2348700` (auth: `require_permission("view_calculator")`) → xlsx `StreamingResponse`, header `Content-Disposition: attachment; filename="WayBill_MLM_2026-12-17.xlsx"`. 400 if no doc_nums or >40 brands (message: "More than 40 brands (N). Split the Doc Nums into two waybills."); 404 "No items found for these Doc Nums".

- [ ] **Step 1: Failing tests** (import `main` with `backend` on sys.path, fake `get_dwbi_connection` returning the sample rows in the PG query's column order, call the endpoint function directly with a fake user): returns bytes whose `C29`==109; fake with no rows → HTTPException 404; PG and PDG doc nums each trigger their table's query.
- [ ] **Step 2:** Run — Expected: FAIL (no `get_waybill`).
- [ ] **Step 3: Implement** `async def get_waybill(doc_nums: List[str] = Query(...), user=Depends(require_permission("view_calculator")))`: same PG/PDG split and SELECTs as `get_products_by_doc_nums` (SUM of ctns and weight, GROUP BY DocNum, ItemCode, plus MAX(Brand), MAX(Dscription), MAX(WhsCode)); no remaining-amount logic. Template path relative to `main.py`. Add `expose_headers=["Content-Disposition"]` to CORS.
- [ ] **Step 4:** Run — Expected: pass.
- [ ] **Step 5: Commit** `backend/main.py` hunks only (not the `LogCalculatorTest` line) + test — "add /waybill download endpoint".

### Task 3: Download button on the Calculator page

**Files:** Modify `react-frontend/src/App.js` (Doc Nums card ~line 5772; handler near `handleDownloadHistoryExcel` ~line 2495).

- [ ] **Step 1:** Add `handleDownloadWaybill` (pattern of `handleDownloadHistoryExcel`: `authFetch(`${API_URL}/waybill?` + doc_nums params)`, blob download, file name from `Content-Disposition` with fallback `WayBill.xlsx`, error via `getErrorMessage`) and an `isDownloadingWaybill` flag.
- [ ] **Step 2:** Add a "Download Way Bill" button (lucide `FileDown`) at the top-right of the "Select Doc Nums" card; disabled when `selectedDocNums.length === 0` or downloading.
- [ ] **Step 3: Verify** in the browser against a mocked build (fetch stub returns a small xlsx for `/waybill`): button disabled with no Doc Nums; enabled after adding one; click requests `/waybill?doc_nums=…` with each selected Doc Num and triggers a download named from the header; a 400 shows its message. `react-scripts build` compiles.
- [ ] **Step 4: Commit** App.js hunks without the local `API_URL` line + plan/spec docs — "add Download Way Bill button to calculator".
