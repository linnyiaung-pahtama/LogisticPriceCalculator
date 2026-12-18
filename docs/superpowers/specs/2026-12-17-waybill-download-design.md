# Way Bill download — design (short)

## Why
Logistics staff copy each truck's Doc Nums (Transfer Summaries) onto the paper Way Bill
by hand: brand, cartons, branch, total ton, date. The app already reads those transfers,
so it can fill the form in for them.

## What
A separate **Way Bill** page (`/way-bill`, menu button "Way Bill", new permission
`view_waybill` / "View Way Bill" in Roles) with its own Doc Num search and selection. Once at
least one Doc Num is chosen, **Download Way Bill** downloads the template filled in from those
Doc Nums. *(Changed by the user: first built on the Calculator page, then moved to its own page
with its own permission.)*

- **One line per brand.** Cartons are summed across all chosen Doc Nums. (In the example:
  May Yee Mon 57 = 7 + 50 from two transfers; Excel Care 3; Pai 4; total 112.)
- **Full transfer amounts.** Cartons and weight come straight from the transfer details
  (PG_Transfer_Details / PDG_Transfer_Details): the Transfer Summary figures, not the
  Calculator's remaining or edited amounts. *(User's decision.)*
- **Total Carton** = sum of the lines. **Total Ton** = total transfer weight (kg) / 1000.
- **SD/Branch Name**, **Total Ton** and **Date** go into the header line.
- **Remark** stays blank. Sign and Name boxes stay blank. *(User's decision.)*

## Approaches
1. **Fill the user's real template on the server** — chosen. Exact look, logo and A4
   print setup; changing the layout later is just swapping the file.
2. Draw the sheet from code like the other exports — approximate look, layout changes
   need code.
3. Build it in the browser — new frontend library, no better result.

## Calls I made (correct any)
- **Branch name:** the short code from the To warehouse, `WT-MLM01` → `MLM` (drop the
  prefix up to `-` and the trailing digits). Several different To warehouses → joined
  with `, `.
- **Date:** the download day, written `14.12.2026` like the paper form.
- **Order of lines:** brands in the order they first appear, by Doc Num then item code.
- **Item with no brand:** listed under its item description.
- **Carton numbers:** the real carton amount of each item, rounded to 2 decimals (half up),
  so 0.3 shows as 0.3 and 1.333333 as 1.33. Brand lines and Total Carton add these up.
  *(Decided by the user on 2026-12-17; before that, part cartons were rounded to whole
  cartons with `get_rounded_ctns`, so 0.3 showed as 1.)*
- **Optional SD/Branch Name:** picked on the page from its own reference list, References >
  "Way Bill SD/Branch Names" (table `Waybill_Branches`, managed like Rate Cart Locations with
  the add/edit/delete_reference permissions). "Auto" uses the short code from the
  destination warehouse.
- **Preview before download:** the page shows the Way Bill as it will be filled (SD/Branch
  Name, Total Ton, Date, brand lines in two columns of 20, Total Carton), refreshed shortly
  after the Doc Nums or SD/Branch Name change. It comes from `GET /waybill/preview`, which
  reads the data the same way as the download, so both always match.
- **More than 40 brands** (the form's 2 × 20 lines): the download is refused with a
  message asking to split the Doc Nums. Unlikely in practice.
- **Who can use it:** roles with `view_waybill` (page and endpoint). DWBI is only read.
- **How the file is filled:** the template is kept at `backend/templates/waybill.xlsx`
  and filled by editing its cells directly, so the logo and print settings stay intact
  (openpyxl can drop images from a loaded file).
- **File name:** `WayBill_<branch>_<yyyy-mm-dd>.xlsx`.

## Checked against real data (DocNums 2348698 + 2348700, both PG)
- DocNum = the Transfer No. on the Transfer Summary.
- Brand holds readable names: `May Yee Mon`, `Excel Care`, `Ovaltine`, but also
  `Pai Snack` and `Maymyo Fresh` (staff wrote "Pai", "Maymyo"). The waybill shows the
  Brand value as stored.
- Cartons can be stored as 26.999999 → rounded to 2 decimals (→ 27).
- Weight is in kg: 645.58 kg for these two → Total Ton `0.65` (2 decimals, rounded).
- Expected waybill for these two: May Yee Mon 57, Maymyo Fresh 1, Moshi 3, Excel Care 3,
  Pai Snack 4, May Kha Lar 2, Sweety 1, Omi 1, Ovaltine 37 → Total Carton 109 (the paper's
  112 adds 3 "Pop" cartons from a third Doc Num).

## Not doing
Cost in Remark; the handwritten "109"; POSM items; saving waybills in the app.
