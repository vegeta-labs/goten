English snapshot of docs/04_TEST_PLAN.md (Chinese, source of truth) at release v1.0.0, translated on 2026-10-20, updated at v1.1.0 on 2026-10-21, for v1.1.1 on 2026-10-23 for the v0.8 documents on 2026-10-25 for the v0.9 documents on 2026-11-25 and for v0.9.2 on 2026-12-20. Checked against the Chinese source on 2026-12-20.

The scripts that check test coverage read the Chinese file; this English file is for reading.

# Goten — Deal Calculations — Test Plan

Version v0.8 (last revised 2026-10-25; based on PRD v0.8, passed 3 rounds of Codex review, approved by the owner 2026-10-25) · 2026-10-17 · Status: **Approved (2026-10-17)** · Based on: PRD v0.7

- v0.9.2 addendum (2026-12-21, website plan 50 §4 education articles, agreed by the three sessions): §3.1 adds W8 escrow and W9 a link with no cash fee; TC-S-06 now covers W1–W9. Frozen figures only; no rule or engine change.
- v0.9.1 → v0.9.2 (2026-12-20, website plan 50; the owner agreed to the PRD decision 16 note): the built-in sample is now the Senzu Labs round that the three modules share (§3, §3.1 what-ifs); the former Northwind sample becomes test deal N (§3b), which the cases in §2 that say "sample" refer to, with every expected value unchanged; E2E-01a/01b/05 and M-01 to M-04, M-07 now use Senzu; adds §2.7, cases TC-S-01 to TC-S-12 (〔M8〕, including the three files in `fixtures/senzu/`).
- v0.9 → v0.9.1 (2026-12-12, wording): TC-J-44 gains one case: an investor outside the allocation with no name in `bookkeeping` (format §2.2 wording aligned: everyone in a hand-off needs a name; the code and its test have done so since M7, Codex M7 round 2 #5).
- v0.8.3 → v0.9 (2026-11-25; the owner said "approve the documents" after review): adds §2.6, the decision J cases TC-J-01 to TC-J-62, E2E-12, E2E-13, M-14 (all 〔M7〕; M7 added to the milestone tables of the check scripts; PRD v0.9 decision 16). Claude rechecked each hand-worked figure, and Codex recalculated them during review.
- v0.8.2 → v0.8.3 (2026-11-10): E2E-05 and E2E-07 gain three 375px checks (from a real-phone report): the tour end card's buttons are in view without scrolling and the card folds; the theme choice is at the foot of the page, 44px tall, and the header has no breadcrumb; on the exit page each step's reason sits under its name and the table needs no sideways scroll.
- v0.8.1 → v0.8.2 (2026-11-09): adds TC-REC-58, TC-ALL-50 to 52, TC-DIS-32 (PRD v0.8.9), milestone 〔M6〕; the TC-ALL-42 reminder text, the sample's checks after review and M-02 are updated to match.
- v0.8 → v0.8.1 (2026-11-09): adds TC-REC-55 to 57, TC-X-21 to 23, E2E-10 (PRD v0.8.8: R-REC-01.3, R-X-01.3), milestone 〔M6〕.
- v0.1 → v0.2: changed per Codex review #16 #17 #21 #24: each acceptance point maps to a test; independent recalculation extended to adversarial cases; new cases for boundaries, invalid input, formats and end-to-end; sample deal rewritten under the v0.2 default conventions, with numbers that can be frozen. All hand-calculated numbers were rechecked with Python `decimal`.
- v0.2 → v0.3: added cases per round 2 R2-01/04/05/08/09/10/11/12/13; each case tagged with its due milestone; reset steps added to the manual checklist; default conditions for exit distribution written out in full.
- v0.7 → v0.7.1 (2026-10-20, clarification): §6 exported negative amounts keep their minus sign.
- v0.7.1 → v0.7.2 (2026-10-23): added TC-X-04 (PRD v0.7.6 R-X-02, save failures reported by cause).
- v0.7.2 → v0.8 (2026-10-23, approved 2026-10-25): added §2.5 (PRD v0.8: TC-REC-42 to 54, TC-ALL-31 to 49, TC-IO-47, TC-X-05 to 20, milestones 〔M5〕〔M6〕), E2E-08/09, M-12/13 and 4 traceability rows; independent recalculation adds C-ALL-10 and withdrawal in M6.

---

## 1. Test layers

| Layer | Tool | What it tests | When it runs |
|---|---|---|---|
| Unit | Vitest | TCs in §2 that are **due** (due milestone ≤ current milestone); invalid input; formats | Every commit (CI) |
| Invariants | Vitest, batch-generating **valid** inputs with a fixed random seed (two fee conventions × various fee combinations × three currencies) | Per person: received = invested + each fee + refund; refund ≥ 0; for each fee, the sum of per-person shares = that fee's total; total invested ≤ cap; non-participants have 0 investment and 0 fees; exit: investors + carry + exit costs = proceeds; sum of per-holding splits = investor total | Every commit |
| Independent recalculation | Python (standard library `fractions` / `decimal` only), **implemented from the PRD text, without looking at the TS code** | Due hand-calculated cases + the sample deal + the same batch of random inputs as the invariants, compared with TS row by row and field by field | Every commit from M1 (CI) |
| Coverage check | Script reads the test runner's JSON report | Every due TC **actually ran and passed** (all tests under the same ID must pass; skipped counts as not passed); fails if the milestone value is invalid or the set of due cases is empty; cases not yet due need not exist | Every commit |
| Mutation check | `scripts/mutation-check.mjs` | Deliberately breaks key code (rounding direction, boundaries, comparison operators, fees, review, escaping, etc.); each mutation must be caught by at least one test | Before Codex review (self-test gate), and when core calculations change |
| Performance | Vitest bench | Time per module at the size limit (500 people / 2,000 rows), recorded in `docs/perf.md` | M1, and when algorithms change |
| End-to-end | Playwright (from M2) | §4 | Every PR preview, before release, after go-live |
| Manual acceptance | Owner | §5 | PRs check only the relevant items; releases check all |

## 2. Cases (unit test names start with the ID)

**"Sample"**: a case in §2 that says "sample" or "sample deal" without naming Senzu means test deal N in §3b (Northwind, the built-in sample up to v1.5.x); its expected values are unchanged; UI tests load it in a test-only way (§3b).

Amounts are GBP by default. Unless stated: share price £1.00, no minimum, no cap, SPV nominee, fees "deducted from payment".
**Due milestone**: cases in §2.1–§2.4 are due at **M1** by default (engine and parsing layer); cases tagged 〔M2〕/〔M3〕 depend on the UI and are only required to run from that milestone.

### 2.1 Input and formats (IO)

| ID | Covers | Input | Expected |
|---|---|---|---|
| TC-IO-01 | I-01 | `1,234.56` / `£1,234` / `1234.5` | 123456 / 123400 / 123450 pence |
| TC-IO-02 | I-01 | `1,23` / `12,34.5` / `1.234` / `€5` (GBP deal) / `abc` / empty | All rejected, with the reason stated |
| TC-IO-03 | I-01 | `1000000000.01` | Rejected as over the limit |
| TC-IO-04 | I-02 | `3` / `3.5%` / `100` | 300 / 350 / 10000 bp |
| TC-IO-05 | I-02 | `-1` / `100.01` / `3.333` | Rejected |
| TC-IO-06 | I-03 | `2.4137` / `0` / `0.0000001` / `1000000.01` | 2,413,700 / rejected / rejected / rejected |
| TC-IO-07 | I-04 | `2026-10-16` / `16/10/2026` / `31/02/2026` / `10/16/2026` | Valid / valid / rejected / rejected |
| TC-IO-08 | I-07, R-REC-02.4 | CSV row 3 has an empty amount; row 5 has an invalid date | Whole batch not imported; errors "row 3, amount: required" and "row 5, date: …" |
| TC-IO-09 | I-09 | `reference` column missing | Rejected, naming the column |
| TC-IO-10 | I-09, §5.5 | GBP deal: header `Investor Name, Cash Due (£)`; and `Committed (£)` | The first is recognised; the second is rejected, explaining that an "cash due (including investor-paid fees)" column is needed |
| TC-IO-11 | I-09 | On export, a name is `=HYPERLINK("x")` | Cell is written as `'=HYPERLINK("x")` |
| TC-IO-12 | I-08 | 501 investors | Import refused, stating the limit |
| TC-IO-13 | R-REC-01.1, §5.5 | Import `fixtures/commitments.csv` (2 rows have an empty investor_id) | All imported; empty IDs are filled automatically and are all distinct; fields match the file |
| TC-IO-14 | R-REC-01.2, C-REC-2 | References `NW-001`, `NW 001 A`, `AB/12`, `X_1.Z`, each used verbatim as a bank-line reference | Each matches itself exactly; `UK-NW-A-001` (4 segments) is rejected on import |
| TC-IO-15 | R-REC-02.2 | Append import: transaction ID `T9` already exists with a different amount | Import conflict; whole batch not imported; `T9` named |
| TC-IO-16 | §5.0 field table | Exit costs `-1`; holding capital `0`; two identical non-empty investor_id values in the roster; investor percentage fees totalling 100% under deduct-from-payment; two rows with different share_price in the holdings CSV | Each is an input error, naming the field |
| TC-IO-17 | R-DIS-01, §5.5 | Export the TC-DIS-22 holdings with "Export holdings" (§6), then re-import | After the round trip, capital and share price are identical; with the same proceeds each person gets the same as before (still £19 / £10) |
| TC-IO-18 | R-REC-02.1, §5.5 | Import `fixtures/bank.csv` (with transaction IDs, positive amounts, one 0 row, one negative row) | All positive rows imported; the 0 and negative rows skipped and listed; not an error |
| TC-IO-19 | §5.5 header currency | GBP deal, bank import: header `Amount (£)` / `amount gbp` / `Amount (€)` / `amount usd` | First two accepted; last two are import errors |
| TC-IO-21 | I-09 | Bank file `date,amount,payer` with the next row `2026-10-01,1,234.56,ALICE` (one extra cell) | Whole batch not imported; reports a column-count mismatch on row 2 |
| TC-IO-22 | field table | Roster import: 4-segment reference / references that duplicate after normalisation / empty reference / 121-character name / email `bad` | Each causes the whole batch not to be imported |
| TC-IO-23 | field table, C-03 | Direct engine call: empty cut-off date; date 2026-02-31; amount £1,000,000,000.01; share price 1,000,000.000001; empty name; 501 investors or holdings | Each is an input error |
| TC-IO-24 | R-REC-02.2 | The same transaction ID with identical content appears twice in one file; with 2,000 rows already present, append one identical existing transaction | The first keeps only one row; the second imports successfully (capacity is checked after de-duplication) |
| TC-IO-25 | §5.5 | Holdings `name,capital,cost`; bank `date,amount,cost`; holdings with only `name,cost` | The first two ignore the `cost` column and import; the third is rejected, telling the user to use capital (excluding fees) |
| TC-IO-26 | I-07 | Bank row 2 is blank; row 3 has amount `abc` | Error location is row 3 |
| TC-IO-27 | field table | Two rows both have investor_id `__row7` | Duplicate ID reported |
| TC-IO-28 | I-07 | Roster ends with a `,,` row (a blank row exported by spreadsheet software) | Skipped as a blank row |
| TC-IO-29 | I-07 | File using CR-only line breaks; row 3 amount invalid | Error location is row 3 |
| TC-IO-30 | I-09 | Export holdings (ID `-7`, name `+Ann`), then re-import | Identical to the original (import removes the `'` added on export) |
| TC-IO-31 | I-09 | Export holdings (ID `'a`, names `'+Ann`, `+Bob`), then re-import | Identical to the original (an original `'` is not wrongly removed) |
| TC-IO-32 | field table | Investor and holdings import: 41-character ID, 121-character name | Whole batch not imported in each case |
| TC-IO-33 | R-REC-02.2 | Import one bank row with no transaction ID, then append a row whose transaction ID equals the system ID of the earlier row | The two rows get different internal IDs; reconciliation works normally |
| TC-IO-34 | field table | Transaction IDs 79 and 80 characters long | Imported and reconciled normally |
| TC-IO-35 | I-09 | Payer cell is `'` followed by a tab | The escaping `'` is removed; after import the payer is a single tab (text kept as is, R3-1) |
| TC-IO-36 | I-09, C-REC-2 | Bank CSV reference is `NW001` plus a no-break space (U+00A0); investor NW001 | Import keeps the character; reconciliation gives a suggestion at 0.5, not auto-matched |
| TC-IO-37 | I-09 | Export holdings (names `\tAnn`, ` Bob `), then re-import | Identical |
| TC-IO-38 | I-09 | Transaction `T1` exists; append ` T1 `; roster has `A1` and `A1 ` | The first is not counted twice; the second reports a duplicate ID |
| TC-IO-39 | I-09 | An LF file with one CRLF line inside; roster whose last column is the reference and lines end in CRLF | Payer is `Bob`; reference is `NW001` (no carriage return) |
| TC-IO-40 | I-09 | Transaction ID of spaces only; investor ID of spaces only, email and reference with leading/trailing spaces; share price cell of spaces only | Transaction ID treated as absent; investor ID generated automatically; email and reference trimmed; share price treated as not filled in |
| TC-IO-41 | I-09 | Payer ` Bob `, bank reference `NW001` plus NBSP | Kept as is |
| TC-IO-42 | I-09 | Bank file with CRLF then LF; bank file with LF then CRLF then CR; payer with CRLF inside quotes | All imported correctly by row; line breaks inside quotes kept as is |
| TC-IO-43 | I-09 | Tax scheme is a single no-break space; amount with leading/trailing no-break spaces; date and amount with leading/trailing ordinary spaces | The first two are format errors; the third imports normally |
| TC-IO-44 〔M4〕 | I-01, I-03 | USD deal: amounts `$5`, `US$5`, `US$1,250.50`; share prices `US$1,250.50`, `1,250.5`; GBP deal: amount `US$5`; share prices `1,25.5`, `£2.4137` | 500 / 500 / 125050; 1,250,500,000 / 1,250,500,000; error; error / 2,413,700 |
| TC-IO-45 〔M4〕 | §5.5 | GBP deal: import commitments, bank statement, allocation investors and holdings, each with a `currency` column holding `GBP` / `gbp` / blank; then change one row to `EUR` | The first imports normally and `currency` is not an unknown column; the second imports nothing and reports that row's `currency` |
| TC-IO-46 〔M4〕 | §6, §5.5 | The five exports of a EUR deal | Each ends with a `currency` column holding `EUR` on every row; the holdings export re-imports unchanged into the EUR deal and is refused with a `currency` error in a GBP deal |
| TC-IO-20 〔M2〕 | R-REC-01.1 | Paste a 3-row roster in the UI; then in the table change a name, add a row, delete a row | Roster matches the actions; the new row gets an ID automatically |
| TC-DEAL-01 | R-DEAL-01~04 | Create a new deal | Defaults: GBP, cut-off date = today, deduct from payment, minimum 0; holding structure shown as nominee (bare trust) with no other option; after switching to EUR, `£5` is rejected and `€5` is valid |
| TC-DEAL-02 〔M2〕 | R-DEAL-01 | Change the deal name in the UI, then refresh the page | The new name is saved and shown (M1 review #13: the UI part of TC-DEAL-01 split out to M2) |
| TC-DEAL-03 〔M4〕 | R-DEAL-01 | Load the sample, change the currency to EUR: cancel first, then confirm; in a new deal (no amounts) change to USD | A confirmation first, giving the number of amounts and saying nothing is converted; after Cancel still GBP; after confirming EUR with unchanged values; the new deal changes to USD at once with no confirmation; money labels show `€` / `US$`; results show `US$` |

### 2.2 Payment reconciliation (REC)
Base roster: John Smith `NW-001` £5,000; Priya Shah `NW-002` £10,000; Tom Okafor `NW-003` £2,500; Ana Lima `NW-010` £1,000. Cut-off date 2026-10-12.

| ID | Covers | Bank input | Expected |
|---|---|---|---|
| TC-REC-01 | C-REC-1/2, R-REC-03.1 | Reference `NW-001` / `nw 001` / `NW001 SPV` | All three auto-matched to John |
| TC-REC-02 | R-REC-03.2 | Reference `NW-0019` | Not auto-matched |
| TC-REC-03 | C-REC-2 | Reference `NW-010` | Auto-matched to Ana, not to John |
| TC-REC-04 | C-REC-2 | Reference `NW-001 NW-002` | Both match exactly → not auto-matched; suggestion given |
| TC-REC-05 | R-REC-04.1/04.3 | PRIYA SHAH £10,000, no reference | Suggestion, top choice Priya (0.55); not posted; Priya still unpaid |
| TC-REC-06 | R-REC-04.2 | As above, confirm to Priya | Posted; Priya paid in full |
| TC-REC-07 | R-REC-04.2 | As above, instead assign to Tom (not among the candidates) | Posted to Tom; Tom overpaid +£7,500 |
| TC-REC-08 | R-REC-04.2 | Mark "not part of this deal", then undo | First not posted (listed for review); after undo, back to suggestion |
| TC-REC-09 | R-REC-04.4 | After confirming, change that bank line's amount to £9,000 | Decision voided; back to awaiting review |
| TC-REC-10 | R-REC-04.4 | Confirm to Priya, then delete Priya | Decision voided |
| TC-REC-11 | C-REC-3, R-REC-04.1 | Payer `UNKNOWN`, amount = Ana's commitment, no reference | Amount only, 0.25 < 0.3 → no candidates, "unmatched" |
| TC-REC-12 | C-REC-3 | Name similarity | `J SMITH`/John Smith = 1; `MR JOHN SMITH` = 1; `Okafor Holdings Ltd`/Tom Okafor = 0.5 |
| TC-REC-13 | C-REC-3 | Reference `NW 3`, payer `T OKAFOR`, £2,500 | Partial match (numbers equal) 0.25 + name 0.3 + amount 0.25 = 0.8 → top choice Tom, not auto-matched |
| TC-REC-14 | R-REC-05 | T OKAFOR £2,000 `NW-003`; J SMITH two payments of £5,000 `NW001` (different dates, different transaction IDs) | Tom underpaid −£500; John overpaid +£5,000 |
| TC-REC-15 | R-REC-02.2 | Append-import the same bank file with transaction IDs | Not counted twice |
| TC-REC-16 | R-REC-02.2 | Two rows with no transaction ID and all four fields identical | Both flagged "possible duplicate import"; neither auto-matched; neither deleted |
| TC-REC-17 | R-REC-02.3 | One row −£45 `BANK CHARGE`; one row £0; one row dated 2026-10-13 | The first two skipped and listed; the third excluded and listed |
| TC-REC-18 | R-REC-06, C-REC-5 | Unmatched bank lines 9 / 10 / 11 days from the cut-off date | Only the 11-day one is flagged "long unmatched" |
| TC-REC-19 | R-REC-07 | Any combination | Posted + not posted = bank total; check fails while suggestions are unhandled |
| TC-REC-20 | R-REC-01.2 | Roster contains both `NW-001` and `nw001` | Rejected, naming both row numbers |
| TC-REC-21 | R-REC-08, C-REC-6 | John overpaid £5,000, then carried into allocation | In allocation John received £5,000; refund list shows John £5,000 |
| TC-REC-22 | R-REC-09 | Export the ledger and the chase list | Columns match §6; amounts match the UI |
| TC-REC-23 | R-REC-08, C-REC-6, C-ALL-1 | Convention "added on top" 3%; Priya cash due £10,300, received £10,300, carried into allocation | Reconciliation: paid in full; carried £10,300; allocation I £10,000, fee £300, refund £0 |
| TC-REC-24 | R-REC-02.2 | "Replace" import with a new bank file | Old bank lines and all manual decisions based on them are cleared |
| TC-REC-25 | C-REC-3, R-REC-04.1 | All 4 roster people are named John Smith (different references); bank payer `J SMITH`, no reference, amount matches no one | Exactly 3 candidates, all 0.3, the first 3 in roster order, all with reason "payer name matches" |
| TC-REC-26 | R-REC-06 | Threshold changed to 5 days; unmatched bank lines 5 / 6 days from the cut-off date | Only the 6-day one is flagged; hint text says "operational reminder, not a regulatory deadline" |
| TC-REC-27 | R-REC-09 | Export the chase list for the sample deal | Contains only underpaid and unpaid people (David, Chloe, Elena, Kavya, James, before handling suggestions); excludes paid in full and overpaid |
| TC-REC-28 | C-REC-3 | Name `J JOHN` against `JOHN JAMES` | Similarity 1 (J→JAMES, JOHN→JOHN) |
| TC-REC-29 | R-REC-08, C-03 | Click "Carry into allocation" while 1 suggestion is still unhandled | Blocked, with a prompt to handle suggestions first |
| TC-REC-30 | R-REC-04.4 | After manually confirming a bank line with an exact reference, change its amount; or change that investor's email / tax scheme | Decision voided; the bank line returns to awaiting review and is not auto-matched; review check fails |
| TC-REC-31 | R-REC-02.2, R-REC-04.4 | After rejecting transaction T1, replace-import a file containing the same T1 | All manual decisions cleared |
| TC-REC-32 | C-REC-3 | Investor NW-011 owes £100; bank line £100, payer UNKNOWN, reference `XX 11 INV 4471` | Fragment `11` has equal numbers → suggestion, score 0.5 |
| TC-REC-33 | C-REC-3 | Two investors with the same name (7 words); payer with 4 matching words, same amount | Both 59/140, in roster order; scores compared as exact fractions |
| TC-REC-34 | C-03 | Transaction ID `constructor` / `toString` / `__proto__`, reference matches exactly, no manual decision | Auto-matched |
| TC-REC-35 | C-REC-1/2 | Investor SS-001; bank reference `ß001` or `Payment SS001É` | Neither auto-matched |
| TC-REC-36 | C-REC-3 | `J.A. SMITH` / `SMITH,JOHN` / `MARY-JANE WATTS` against the matching full names | Similarity 1 in each case |
| TC-REC-37 | field table | Investor reference `É001`; investor NW-001 with bank reference `Zahlung NW-001 München` | The first is an input error; the second is auto-matched |
| TC-REC-38 | C-REC-3 | Investor name `𐐀BC`, payer `𐐀`, same amount, no reference | Score 0.55, awaiting review |
| TC-REC-39 | C-REC-3 | Investor NW001; bank reference `NW00𝐀`, same amount | Edit distance 1 → suggestion 0.5 |
| TC-REC-40 | C-REC-1/2/3 | Bank reference `NW001Ɤ` / `NW001\u{11F04}` / `NW001É`; and `Ref NW001 Ɤ`; name `José García` | The first three are not auto-matched; `Ref NW001 Ɤ` is auto-matched; `José García` against `josé garcía` has similarity 1, against `JOSÉ GARCÍA` 0 (non-ASCII letters are not upper-cased; a limitation stated in the PRD) |
| TC-REC-41 | field table | Investor reference `NW--001` / ` NW001` / `-NW001` / `NW001.` | All input errors |

### 2.3 Closing allocation (ALL)

| ID | Covers | Input | Expected | Hand calculation |
|---|---|---|---|---|
| TC-ALL-01 | C-ALL-5 | A received £1,000, no fees | I £1,000; shares 1000.000000; refund £0 | — |
| TC-ALL-02 | C-ALL-1/6 deduct | A £10,000, investor pays 3% | I £9,700; fee £300; refund £0 | 10,000 × 0.97; 9,700 × 0.03 ÷ 0.97 = 300 |
| TC-ALL-03 | C-ALL-1/6 on top | Convention "added on top", A £10,300, 3% | I £10,000; fee £300; refund £0 | 10,300 ÷ 1.03 |
| TC-ALL-04 | — | (removed in v0.7: direct holding) | — | — |
| TC-ALL-05 | C-ALL-5, C-ALL-8 S/EIS | Share price £2.4137, A (SEIS) £5,000, no fees | I £5,000; shares 2071.508472; claimable 2,071 shares / £4,998.77; not claimable £1.23 | 2,071 × 2.4137 = 4,998.7727, rounded down to the penny 4,998.77 |
| TC-ALL-06 | C-ALL-2/5 (Isla case) | Minimum £1,000; share price £2.4137; A £1,000, no fees | I £1,000; shares 414.301694; compliant, not flagged red | Fractional shares, not rounded |
| TC-ALL-07 | C-ALL-2, R-ALL-03 | Minimum £1,000; A £900; investor pays 3% | A does not participate; refund £900; fee £0 | — |
| TC-ALL-08 | C-ALL-2 on top | Convention "added on top", minimum £1,000, 3%, A £1,020 | M = £990.29 < £1,000 → does not participate, refund £1,020 | 1,020 ÷ 1.03 ≈ 990.29 |
| TC-ALL-09 | C-ALL-3, R-ALL-04.1 | Cap £3,000; A £4,000, B £2,000 | A I £2,000 refund £2,000; B I £1,000 refund £1,000 | 3,000 split 4:2 |
| TC-ALL-10 | R-ALL-04.2 | Minimum £1,000; cap £1,500; A and B £1,000 each | Each scaled to £750 → **cannot close**; A and B listed | — |
| TC-ALL-11 | C-ALL-4 | Fixed £10 (admin) and £5 (KYC) per person; A £1,000, B £2,000 | A and B each pay admin £10, KYC £5; admin total £20, KYC total £10; A I £985, B I £1,985 | Each fee separate, not merged |
| TC-ALL-12 | — | (removed in v0.7: direct holding) | — | — |
| TC-ALL-13 | C-ALL-9, R-ALL-08 | A £1,000; company pays fixed £1,500 | **Cannot close**: company-paid fees exceed total investment | — |
| TC-ALL-14 | R-ALL-08 | No investors / all below the minimum | **Cannot close**: no investors to allocate | — |
| TC-ALL-15 | C-ALL-9, R-ALL-07 | A £10,000; company pays fixed £1,500; lead pays 2% | Paid to company £8,500; lead invoice £200 | — |
| TC-ALL-16 | — | (removed in v0.7: direct holding) | — | — |
| TC-ALL-17 | C-ALL-7 | Share price £0.333333; deduct 3.5%; received from £10.00 to £13.99, each penny computed once | Every refund ≥ 0, and received = invested + fees + refund | Invariant |
| TC-ALL-18 | R-ALL-09 | A SEIS £1,000, B EIS £1,000, C none £1,000 | Three groups of 1 person / £1,000 each; shows "SEIS must be issued on a day before EIS" | — |
| TC-ALL-19 | R-ALL-01, C-03 | Share price `abc`; received `-1`; rate `120%`; an investor-paid fixed total fee (not allowed) | Each: no result, check shows "unavailable", export disabled | — |
| TC-ALL-20 | R-ALL-10 | Sample deal | Totals, each fee, payment and refunds in the confirmation note match the result; CSV columns match §6 | — |
| TC-ALL-21 | C-ALL-1/7 | Nominee; fixed fee £10 per person; A received £10, B received £100 | A does not participate: refund £10, fee £0; B: I £90, fee £10 | A: R ≤ F |
| TC-ALL-22 | C-ALL-7 | Share price £0.01; deduct from payment; 5 investor fees of 1% each; A received £0.53 | I 48p; each of 5 fees 1p; refund 0p (needs two retries) | 50p: each fee round(0.526)=1 → refund −2p; 49p: each round(0.516)=1 → −1p; 48p: each round(0.505)=1 → 0p |
| TC-ALL-23 | R-ALL-09 | Sample deal | Sum of headcount, investment and shares across the SEIS / EIS / none groups equals the overall total | — |
| TC-ALL-24 〔M2〕 | R-ALL-10 | Click "Copy confirmation" | Clipboard content matches the confirmation note in the UI | — |
| TC-ALL-30 〔M4〕 | R-ALL-10 | The sample deal's confirmation note | The second line is `Currency: GBP` | — |
| TC-ALL-25 | C-ALL-8 | Result of TC-ALL-05 | Shows the exact notice text specified in C-ALL-8 | — |
| TC-ALL-26 | C-ALL-6 | Investor percentage fee with ID `__proto__`, A received £100, 3% | Invested £97, fee £3, refund £0 |
| TC-ALL-27 | C-ALL-3 | Minimum £1; investor pays 0.01%; A received £1, B received £2; cap £2.97 | Blocked, list contains A (after scaling, A's target is unchanged, but on the commitment basis 99 ÷ 0.9999 ≈ 99.0099p < 100p) |
| TC-ALL-28 | I-08 | 21 fees; and 500 investors at £1 billion each + 20 lead-paid fees at 100% | The first is an input error "at most 20 fees"; in the second the lead invoice is exactly £10 trillion (1,000,000,000,000,000 pence) |
| TC-ALL-29 | R-ALL-02 | Two fees both named "Fee" | Input error (names are used as export column names and must be unique) |

### 2.4 Exit distribution (DIS)
Unless stated: fixed mode; k 20%; h 0; c 0; exit costs 0; n 5; capital A £60,000, B £40,000; shares A 60,000, B 40,000; total C = £100,000.

| ID | Covers | Input | Expected | Hand calculation |
|---|---|---|---|---|
| TC-DIS-01 | C-DIS-5 | Proceeds £300,000; k 20%; no hurdle | carry £40,000; A £156,000; B £104,000 | 200,000 × 20%; 260,000 split 6:4 |
| TC-DIS-02 | C-DIS-2 | Proceeds £80,000 | carry £0; investors £80,000 (a loss, not an error) | — |
| TC-DIS-03 | C-DIS-1 | Proceeds £300,000; exit costs £10,000 | carry £38,000 | (290,000 − 100,000) × 20% |
| TC-DIS-04 | C-DIS-3/4 | k 20%; h 8%; n 5; c 100%; proceeds £300,000 | hurdle £46,932.81; catch-up tranche £11,733.20 (all to the lead); of the remaining £141,333.99 the lead gets £28,266.80; total carry £40,000.00 | 1.08⁵ − 1 = 0.4693280768; 0.2 × 46,932.81 ÷ 0.8 = 11,733.2025 → 11,733.20; 200,000 − 46,932.81 − 11,733.20 = 141,333.99; × 20% = 28,266.798 → 28,266.80 |
| TC-DIS-05 | C-DIS-3 | As above but c = 0 | carry £30,613.44 | (200,000 − 46,932.81) × 20% = 30,613.438 |
| TC-DIS-06 | C-DIS-4 partial catch-up | As TC-DIS-04 but c 50% | catch-up tranche £31,288.54 (lead £15,644.27); of the remaining £121,778.65 the lead gets £24,355.73; carry £40,000.00 | 0.2 × 46,932.81 ÷ 0.3 = 31,288.54; 200,000 − 46,932.81 − 31,288.54 = 121,778.65; × 20% = 24,355.73 |
| TC-DIS-07 | C-DIS-3 | Proceeds £140,000; h 8%; n 5; c 100% | carry £0 | Profit 40,000 < 46,932.81 |
| TC-DIS-08 | C-DIS-3 fractional years | h 8%; n 2.5; c 0; proceeds £300,000 | hurdle £21,215.84; carry £35,756.83 | 1.08^2.5 − 1 ≈ 0.2121584 → 21,215.84; (200,000 − 21,215.84) × 20% = 35,756.832 |
| TC-DIS-09 | C-DIS-6 | 20% up to 3×, 30% above; proceeds £500,000 | carry £100,000 | 200,000 × 20% + 200,000 × 30% |
| TC-DIS-10 | C-DIS-6 boundary | As above; exit costs £10,000; proceeds £310,000 / £310,010 | carry £40,000.00 / £40,003.00 | Distributable exactly 3×; the extra £10 × 30% |
| TC-DIS-11 | — | (removed in v0.7: allocation by share count, only for direct holding) | — | — |
| TC-DIS-12 | C-DIS-7 | Three people with 1 unit each, proceeds £1.00, k 0, capital 1p each | 34p / 33p / 33p | Largest remainder; ties go to the one listed first |
| TC-DIS-13 | R-DIS-07 | Exit costs £2 > proceeds £1 | No final distribution; shows a shortfall of £1 | — |
| TC-DIS-14 | R-DIS-07 | Total capital 0; or h 0 with c 50%; or h 8% with c 20% (≤ k); or tier multiples not increasing | Each is an error; no result | — |
| TC-DIS-15 | R-DIS-06 | Export for the sample deal | CSV columns match §6; totals match the UI | — |
| TC-DIS-16 | C-DIS-4 not enough money | h 8%; n 5; c 50%; proceeds £160,000 | catch-up tranche can only pay £13,067.19; lead £6,533.60; total carry £6,533.60; investors total £153,466.40 | Profit 60,000 − 46,932.81 = 13,067.19 < required 31,288.54; × 50% = 6,533.595 → 6,533.60 |
| TC-DIS-17 | C-DIS-6 boundary | Tiers 20% up to 3×, 30% above; proceeds £299,999.99 / £300,000.00 / £300,000.01 | carry £40,000.00 / £40,000.00 / £40,000.00 | 199,999.99 × 20% = 39,999.998 → 40,000.00; +1p × 30% = 0.3p → 0 |
| TC-DIS-18 | C-DIS-6 half-penny boundary | C = 1p; proceeds 2p; tiers 100% up to 1.5×, 100% above | Boundary B₁ = round half up(0.5p) = 1p; carry 1p; investors 1p | The rule rounds the boundary first, then applies the tiers |
| TC-DIS-19 | R-DIS-06, C-DIS-7 | TC-DIS-01 | A: profit/loss £96,000, multiple 2.60; B: profit/loss £64,000, multiple 2.60 | 156,000 − 60,000; 156,000 ÷ 60,000 |
| TC-DIS-20 | R-DIS-03/04 | In tiered mode, pass h 8% or c 50% | Input error | The two modes are mutually exclusive |
| TC-DIS-22 | C-ALL-5, C-DIS-7 | Nominee; share price £100,000; A invests 19p, B invests 10p (no fees), carried into exit; proceeds £29; k 0 | A £19, B £10 (by amount invested, unaffected by truncation) | 19:10 |
| TC-DIS-23 | C-ALL-5, C-DIS-7 | Nominee; share price £100,000; A invests 1p, B invests £1; carried into exit | Carried successfully (A's weight is 1, not 0); shares shown A 0.000000, B 0.000010 | — |
| TC-DIS-24 | §5.0 | Nominee; share price £0.000001; A invests £10,000, carried into exit | Carried successfully (10¹⁰ shares, within the limit) | — |
| TC-DIS-21 〔M3〕 | R-DIS-01, C-DIS-7 | (a) TC-DIS-22 holdings: change B's capital from 10p to 20p; (b) import `fixtures/holdings.csv` | (a) A's capital unchanged; with proceeds £29, A £14.13, B £14.87 (19:20, largest remainder); (b) whole table replaced, matching the file | (a) 2,900 × 19 ÷ 39 = 1,412.82, 2,900 × 20 ÷ 39 = 1,487.18; the remaining 1p goes to A, which has the larger remainder → 1,413 / 1,487 |
| TC-DIS-26 | C-DIS-7 display | TC-DIS-22 holdings: (a) after carrying, change the allocation share price to £50,000; (b) import holdings with no `share_price` column | (a) Shares shown in the holdings table unchanged (A 0.000001), shown as "out of date"; (b) shares shown as "—"; distribution result unaffected | — |
| TC-DIS-27 | C-DIS-3 | Capital £50, proceeds £50.01, 1 year, hurdle 0.01%, k 100%, c 0; and capital 5p, h 21%, 0.5 years | hurdle exactly 0.5p → 1p; carry 0; investors get £50.01. In the second, 5 × (1.1 − 1) = 0.5p → 1p |
| TC-DIS-28 | C-DIS-6, I-05 | Capital £100 million, proceeds £200 million, tiers 20% up to 10 million×, 30% above; `parseMultiple("90071992547409.93")` | carry £20 million, investors £180 million; multiple parsed with no loss of precision |
| TC-DIS-29 | C-DIS-4/6 | In tiered mode, pass h = 0 or c = 0 | Input error (rejected if present at all) |
| TC-DIS-30 | C-DIS-3 | Capital £100, proceeds £200, 50 years, hurdle 100%, k 20%, c 0 (hurdle far beyond the safe integer range) | No crash; hurdle pays £100, carry 0, investors get £200 |
| TC-DIS-31 | C-DIS mode exclusivity | Fixed mode with a tier table; tiered mode with a fixed carry rate | Both input errors |
| TC-DIS-25 | — | (removed in v0.7: share-count check under the share-count basis) | — | — |
| TC-X-01 〔M2〕 | R-X-05 | Render the UI | All 11 terms listed in PRD R-X-05 have explanatory text | — |
| TC-X-02 〔M2〕 | R-X-06 | Render the footer | Feedback link is the form address, opening in a new tab; no `mailto:` on the page; "Please don't send real investor information" next to it | — |
| TC-X-03 〔M4〕 | R-X-04 | Theme switch: default → choose Dark → reopen → Clear all data | Default is System and the page carries no theme mark; after Dark the page is marked dark and is still Dark after reopening; after "Clear all data" it is back to System and no theme is stored | — |
| TC-X-04 〔M4〕 | R-X-02 | Saving in the browser: ① storage throws `QuotaExceededError` (including Firefox's `NS_ERROR_DOM_QUOTA_REACHED` and older browsers' code 22 / 1014); ② it throws another error (such as `SecurityError`), or the browser already refuses when `localStorage` is read (the usual case when site data is blocked), or `localStorage` is `null`; ③ saving then succeeds again | ① the "storage for this page is full" sentence shows, not "storage is blocked"; ② the "storage is blocked" sentence shows; ③ the message goes away; the message sits in a status region that screen readers announce; the app never fails in any case | — |


### 2.5 v0.8: chase and query messages, activity log, withdrawal, fee payer change (PRD v0.8, decision 11)

Due milestones: 〔M5〕 = the first v0.8 PR (chasing payments: R-REC-10, R-X-08, R-X-01.2); 〔M6〕 = the second PR (changes before closing: R-REC-11, R-REC-12, R-ALL-12). "Sample" means test deal N (§3b: deadline 2026-10-16, minimum £1,000, 3% platform fee paid by investors and deducted from the payment, £1,500 legal fee paid by the company, cap £150,000); "after review" means after confirming t03, t05, t12 and rejecting t11, t14. Time comes from a fixed clock injected by the test, never from the system clock.

| ID | Covers | Input | Expected |
|---|---|---|---|
| TC-REC-42 〔M5〕 | C-REC-8 template A | Sample after review, David Kim (due £2,500, received £2,000, reference NW-004) | The text is exactly: `Hi David Kim,` blank line `For Northwind Robotics — Seed SPV, we have received £2,000.00 GBP of the £2,500.00 GBP due from you, so £500.00 GBP is still outstanding. Please pay it using the payment reference NW-004 exactly as written.` blank line the second paragraph of template A verbatim blank line `Thank you.` |
| TC-REC-43 〔M5〕 | C-REC-8 template A | James Whitfield in the sample (received £0: t16 is after the deadline); the same roster as a USD deal | The first sentence is `For Northwind Robotics — Seed SPV, we have not yet received the £20,000.00 GBP due from you.`, the rest has the same structure as TC-REC-42; in USD the amount reads `US$20,000.00 USD` |
| TC-REC-44 〔M5〕 | C-REC-8 template B, R-REC-10.2 | Sample t03 (£20,000.00, 2026-10-07, payer CHLOE MARTIN) against the candidate Chloe Martin; plus a made-up bank line: payer `BEN OKAFOR`, reference `NW-002 =cmd`, transaction ID `T-SECRET`, candidate Amelia Hart | First: `we received a payment of £20,000.00 GBP on 7 October 2026 that we could not match…`, exactly template B; the second text contains none of `BEN OKAFOR`, `NW-002`, `=cmd`, `T-SECRET` |
| TC-REC-45 〔M5〕 | R-REC-10.1, I-09 | Export the chase list CSV from the sample after review; in another roster one person is named `=HYPERLINK("x")` | Each row has an extra `message` column equal to that person's template A text (line breaks included, quoted per CSV rules); a name starting with `=` is escaped in the `name` column; the `message` column starts with `Hi ` and needs no escaping |
| TC-REC-46 〔M5〕 | R-REC-10.1–10.3 | UI: before review, click "Copy query" for Chloe under t03; after review, click "Copy message" for David | The clipboard holds the texts of TC-REC-44 and TC-REC-42 respectively; then "Copied. Send it yourself from your usual email." shows; the page has no `mailto:` link to the investor and opens no new window; when the clipboard is unavailable the text is selected for manual copying |
| TC-X-05 〔M5〕 | C-X-1, R-X-08.1/08.3 | Enter initials `HY` in deal settings; load the sample → 5 review steps → carry into allocation → copy one chase message | The entries, in order, are `sample_loaded`, `confirm`×3, `not_in_deal`×2, `handoff_allocation`, `message_copied`; `seq` runs on from 1 with no gaps; `time` is the injected clock in ISO 8601 with a time-zone offset; every entry has initials `HY` (loading the sample does not clear initials, PRD field table); the `handoff_allocation` detail has the snapshot version, head count and total; `message_copied` does not contain the text itself |
| TC-X-06 〔M5〕 | C-X-1 | After review, change the amount of t03; then type into an investor's name 5 times in a row | One `decision_voided` entry, reason: the bank line changed; typing a name produces no entries |
| TC-X-07 〔M5〕 | C-X-1 capacity, R-X-08.4 | The engine builds 3,999 / 4,000 / 5,000 / 5,001 entries directly; export once at entry 4,500 | No notice at 3,999; the 80% notice from 4,000; at 5,001 the oldest is deleted and the first entry is `truncated`, giving the number deleted, the `seq` range and that all were exported; `seq` values are never reused; if the deleted entries include unexported ones the notice becomes "N entries were removed before export."; the action always completes as normal |
| TC-X-08 〔M5〕 | R-X-08.5, R-X-02 | On save: the first `setItem` throws `QuotaExceededError` and succeeds after some entries are deleted; in another case it still fails after deleting entries | The first saves, a `truncated` entry appears, and "storage full" is not shown; the second shows the R-X-02 "storage for this page is full" sentence; in both cases no deal data is lost |
| TC-X-09 〔M5〕 | R-X-08.2, §5.5 | Export the activity log CSV; "Clear all data"; then "Load sample" | The header is exactly `seq,time,initials,event,investor_id,investor_name,transaction_id,amount,detail,currency`; text columns are escaped per I-09; the export writes a `log_exported` entry; after clearing the log is empty; after loading the sample there is only one `sample_loaded` entry |
| TC-X-10 〔M5〕 | Saving in the browser | Saved data in the v1.1.1 format (no log, withdrawal or fee payer change fields) | Loads normally with the new fields empty; deal data intact |
| TC-X-11 〔M5〕 | R-X-01.2, C-X-1 | The tour script; "Do this for me" all the way to the end; then jump back to chapter 1 and walk it again | Still 12 steps; step 6 has one extra sentence introducing "Copy message", step 2 is unchanged; the end card has the Activity log sentence and "Try next" item 3 (undo a decision to see Copy query), and its links open the pages and controls given in the guided tour design v0.3; the log has every decision the tour made, with detail `guided tour`; after jumping back the log starts again from `sample_loaded`, with no duplicates |
| TC-X-12 〔M6〕 | R-X-01.2 | The tour end card; the withdrawal and fee payer change panels | The three "Try next" items appear in order with the wording of the guided tour design v0.4, amounts read from the calculation results: item 1 "What if Krillin withdrew? Mark Krillin withdrawn — you'll need the investor's written consent. The £5,100.00 paid moves to refunds.", item 2 "What if the company paid the 2% Lead fee? Change who pays it to the company: Son Goku's amount due drops from £10,200.00 to £10,000.00, so the £200.00 already paid becomes a refund.", item 3 undo a confirmed payment; the links only take you to the control and change no data; each panel has one sentence of explanation (v0.9.2: rewritten for the Senzu sample) |
| TC-X-20 〔M6〕 | R-X-01.2 end card item 2 | After finishing the tour: ① no change; ② raise the amount due of Son Goku, Krillin and Tien by £1,000 each (still short after the change, so nobody gets a refund); ③ change the cap to £30,000; ④ change the minimum to £5,001; ⑤ edit the investor table after the hand-off | ① the full text above shows; ② the short text "What if the company paid the 2% Lead fee? Change who pays it to the company, then apply and see each investor's new amount due." shows; ③ and ④ the preview cannot apply, so item 2 does not show; ⑤ item 2 does not show (v0.9.2: v0.4 dropped the "lower the minimum" sentence; rewritten for the Senzu sample) |
| TC-REC-47 〔M6〕 | C-REC-7, R-REC-11.2 | After review, mark Lucas Meyer (received £3,000) as withdrawn (consent ticked, date defaults to 2026-10-16) | Status Withdrawn; not on the chase list; after carrying into allocation Lucas is not in it; pending refunds include Lucas £3,000.00 with reason `Withdrawn`; total due is £3,000.00 lower; the summary shows "Withdrawn: 1 investor, £3,000.00 to refund"; new check: pending refunds total = £3,000.00 + Hugo's overpayment £5,000.00 = £8,000.00 |
| TC-REC-48 〔M6〕 | R-REC-11.1 | Click confirm without ticking consent; withdrawal date `31/02/2026`; undo after marking | The first two cannot be marked and say why; after undo back to Paid in full; the log has `withdrawn` then `withdrawal_undone` |
| TC-REC-49 〔M6〕 | C-REC-7 voiding | After Lucas withdraws: ① change his name, email and amount due; ② change his payment reference; ③ delete him; ④ replace the whole roster by import with Lucas's ID and reference unchanged | ① and ④ keep the withdrawal; ② and ③ void it and log `withdrawal_voided` (with the reason) |
| TC-REC-50 〔M6〕 | R-REC-11.3 | After Lucas withdraws, append a bank line: date 2026-10-16 (not after the deadline), £500, reference `NW-012` | Auto-matched to Lucas; pending refund becomes £3,500.00 |
| TC-REC-51 〔M6〕 | C-REC-7 | In the sample, mark James Whitfield (received £0) as withdrawn | Not on the chase list, not in pending refunds; total due is £20,000.00 lower |
| TC-REC-52 〔M6〕 | R-X-07, C-REC-7 | After carrying into allocation, mark, undo and void a withdrawal once each | After each, allocation shows "out of date, carry again" |
| TC-ALL-31 〔M6〕 | C-ALL-10 example 1 | Deducted from payment, minimum 0, no cap, a single 3% fee; amount due £1,000.00; investors pay → company pays | T £970.00; N £970.00; difference −£30.00; that fee £30.00 before (paid by investors), £29.10 after (paid by the company) |
| TC-ALL-32 〔M6〕 | C-ALL-10 example 2 | As above, company pays → investors pay | T £1,000.00; N £1,030.93 (at £1,030.92 the investment is £999.99); difference +£30.93; investor fee £30.93, refund £0.00 |
| TC-ALL-33 〔M6〕 | C-ALL-10 example 3, R-ALL-12.4 | Example 1 but minimum £1,000 | Step 3 blocks, naming the investor and "would fall below the minimum commitment"; as there is only this one investor, the "no investors to allocate" block also shows; cannot apply |
| TC-ALL-34 〔M6〕 | C-ALL-10 | ① On top, 3% company pays → investors pay, amount due £1,000.00; ② deducted from payment, a per-investor fixed fee £25 + 2% paid by investors, amount due £1,025.00, change the 2% to company pays | ① T £1,000.00, N £1,030.00 (⌊1,030.00 ÷ 1.03⌋ = £1,000.00, fee £30.00), difference +£30.00; ② T £980.00 (fees £20.00 + £25.00, refund 0), N £1,005.00, difference −£20.00 |
| TC-ALL-35 〔M6〕 | C-ALL-10, sample | Carry the sample after review; change the platform fee to company pays; then change the minimum to £970 and recompute | First blocked (Isla Campbell, N £970.00 below £1,000); with minimum £970 the 12 people have N = amount due × 97%, total £124,000.00 → £120,280.00, total difference −£3,720.00; the platform fee becomes company-paid £3,608.40 (£120,280.00 × 3%) |
| TC-ALL-36 〔M6〕 | C-ALL-11, R-REC-12, R-ALL-12.3/12.5 | Continue from TC-ALL-35: tick consent and apply; then reverse | After applying: the amounts due stored in the roster are unchanged; Amelia's effective amount due is £9,700.00, shown as "was £10,000.00 · −£300.00 fee payer change (Platform fee: investors → company)", status overpaid +£300.00, and it goes into pending refunds; a banner shows the change is in effect; allocation is out of date; the log has one summary entry and 12 per-person entries. After reversing: the payer is back to investors, effective amounts due are back to the originals, the entry is marked reversed and `fee_payer_change_reversed` is logged |
| TC-ALL-37 〔M6〕 | C-ALL-11 voiding, R-ALL-12.5 | Continue from TC-ALL-36 after applying: ① manually change Amelia's amount due to £10,500; ② in allocation change the platform fee rate to 4%; ③ pick another fee while a change is in effect | ① only Amelia's row is voided, showing "This fee payer change no longer applies — redo it", logged `adjustment_voided`; ② the whole change is voided, everyone back to the original amount due, logged `fee_payer_change_voided`; ③ the panel shows only the change in effect and "Reverse" |
| TC-ALL-38 〔M6〕 | R-ALL-12.1, C-ALL-10 | ① allocation investors were imported directly; ② allocation is out of date; ③ after carrying, the allocation investor table was edited by hand; ④ pick a fixed fee; ⑤ deducted from payment, investors already pay 60%, change a 40% company-paid fee to investors | ①–③ the panel is disabled and says why; ④ fixed fees are not in the list to pick from; ⑤ input error (investor percentages total 100%) |
| TC-ALL-39 〔M6〕 | R-ALL-12.2/12.3 | Change to investors pay, company pays, lead pays in turn | The first two show the matching consent prompt and cannot apply without ticking "Consent evidence received"; lead pays shows "Inform only — no consent needed" and applies directly; the confirm button gives the number of people and amounts to top up and to refund |
| TC-X-13 〔M5〕 | C-X-1 | After review, replace the whole bank statement with `fixtures/bank.csv` (clearing 5 manual decisions); then confirm 1 bank line by hand and delete it by hand | The replacement produces only 1 `decision_voided` entry whose detail says 5; the manual delete produces 1, reason: the bank line was deleted |
| TC-X-14 〔M5〕 | R-X-05 | Render the reconciliation page | The new terms MT103 / UETR each have a sentence of explanation (the 11 of TC-X-01 as before) |
| TC-X-15 〔M6〕 | R-X-05 | Render the withdrawal and fee payer change panels | The new terms withdrawal and fee payer each have a sentence of explanation |
| TC-X-16 〔M5〕 | Field table initials, R-X-08.3 | Enter initials `H@Y` and make a decision; change back to `HY` and make another | With `H@Y` the field shows an error and that entry's initials are blank; after the change the entry has `HY`; changing the initials itself produces no entry |
| TC-REC-53 〔M6〕 | C-REC-7 × C-ALL-11 | After review: first mark Lucas withdrawn, then apply the platform fee change to company pays (minimum £970, covering 11 people); then undo Lucas's withdrawal; another time: add an investor after applying | Lucas (and the added person) are marked "Not covered by the active fee payer change — reverse and redo"; reconciliation is "needs review" and carrying into allocation is disabled; after reversing the change the marks go away |
| TC-REC-54 〔M6〕 | C-REC-7, C-ALL-11 | With the change in effect and Lucas withdrawn, change Amelia's reference `NW-001` to `NW 001` and Lucas's `NW-012` to `NW 012` | Neither counts as a change: Amelia's effective amount due is still £9,700.00, with no voiding notice or entry; Lucas is still withdrawn |
| TC-ALL-40 〔M6〕 | C-ALL-10 step 3 | On top, minimum £1,000, A due £1,000, B due £2,000, 3% investors pay → company pays | In step 1 A does not take part (M = ⌊1,000 ÷ 1.03⌋ = £970.87 < £1,000), B does; in step 3 A would take part (M = £1,000.00): block "would join the allocation", naming A |
| TC-ALL-41 〔M6〕 | C-ALL-10 step 1 | After review, change the cap to £80,000, then open the fee payer change panel | Block "The round is over the cap — resolve the scale-back first", plus blocks for those below the minimum after scale-back (e.g. Isla Campbell); no differences shown, cannot apply |
| TC-ALL-42 〔M6〕 | C-ALL-11 reminder | Continue from TC-ALL-36 after applying: change the minimum from £970 back to £1,000 | The change is not voided; "Allocation settings changed since this fee payer change — any problems are listed here" shows; the recomputed step 3 shows a block for Isla Campbell |
| TC-ALL-43 〔M6〕 | C-ALL-10 step 2 | Randomly generated inputs across both conventions, 1–5 investor percentage fees, with and without a per-investor fixed fee (fixed seed, 3,000 sets) | In every set N_i gives I(N_i) = T_i, and at N_i − 1 penny I < T_i |
| TC-X-17 〔M5〕 | C-X-1 import | ① After review, replace the whole statement with the sample's own bank file; ② then append the same file (all duplicate rows with the same transaction IDs); ③ replace the commitments roster so that a previously unmatched line becomes an exact match | ① the `import` auto-match count is 9; ② 0 rows added, 0 auto-matched; ③ auto-match count 1 |
| TC-X-18 〔M5〕 | §5.5 activity log CSV | Make a decision in a GBP deal, change the deal to USD and make another, export | First row `currency` is `GBP`, second `USD`; events without an amount also carry the currency at that time |
| TC-X-19 〔M5〕 | Saving in the browser | A schema 2 save without `withdrawals` or `feePayerChanges`; another without only `log` | The first two are not read at all (no silently computing money with no withdrawals and adjustments); with only `log` missing the deal data loads as normal |
| TC-ALL-44 〔M6〕 | C-ALL-10/11 coverage | Deducted from payment, minimum £970; A due £1,000, B £500, 3% investors pay → company pays | Preview passes: A's N £970.00, B marked "Not participating — unchanged"; after applying B is within coverage, **not** marked "Not covered…", and carrying is not blocked |
| TC-ALL-45 〔M6〕 | R-ALL-12.5 | Continue from TC-ALL-36: reverse straight after applying (allocation out of date); another time reverse while reconciliation is "needs review" | Both can be reversed, without ticking consent again |
| TC-ALL-46 〔M6〕 | C-ALL-11 saved settings | Continue from TC-ALL-36 after applying: add a per-investor fixed fee of £10 paid by investors, save and refresh the page | The "Allocation settings changed…" reminder shows; recomputing with the saved T_i: each of the 12 people invests £10.00 less than T_i (e.g. Isla from £970.00 to £960.00), all listed as blocks by name |
| TC-ALL-47 〔M6〕 | C-ALL-10/11 coverage voiding | Continue from TC-ALL-44 after applying: change B's reference to another one and the amount due from £500 to £1,000 (ID unchanged); refresh the page | B's row is voided, marked "Not covered by the active fee payer change — reverse and redo", carrying disabled; still so after refresh |
| TC-ALL-48 〔M6〕 | C-ALL-11 voiding is permanent | Continue from TC-ALL-36 after applying: submit Amelia's amount due as £10,500, then submit £10,000 again; another time submit £10,000 directly (same as the original) | First: voided on submitting £10,500, still voided after changing back to £10,000, effective amount due is the roster value £10,000.00, marked "Not covered…"; second: not a change, effective amount due still £9,700.00 |
| TC-ALL-49 〔M6〕 | C-ALL-10 step 3, R-ALL-08 | Minimum 0, no cap, one investor due £1,000, 3% investors pay, the company pays a whole fixed fee of £960; change the 3% to company pays | N = I = T = £970.00, but company-paid fees £960.00 + £29.10 = £989.10 > total invested £970.00 (paid to the company −£19.10): blocked, cannot apply |
| TC-IO-47 〔M6〕 | §5.5 v0.8 exports, R-ALL-10 | After review: first mark Lucas withdrawn, then change the minimum to £970 and the platform fee to company pays and apply (the change covers 11 people); export the reconciliation ledger and the chase list; after carrying, copy the confirmation | In the ledger t13's `withdrawn_on` is `2026-10-16`, blank on other rows; in the chase list CSV David's row has `committed` `2425.00`, `committed_original` `2500.00`, `committed_adjustment` `-75.00`, and the columns are blank where there is no adjustment; both files still end with `currency`; the confirmation has a new section "Withdrawn before closing (refund in full):" with "- Lucas Meyer: £3,000.00" |
| TC-REC-55 〔M6〕 | R-REC-01.3 | After review, a withdrawal and a fee payer change, re-import the same list with blank IDs; also: re-import keeping IDs, change one reference only, entries already void, an ID of `__proto__`, a blank ID that is only a new investor | The counts equal exactly what the real import voids and the simulation leaves the data unchanged; keeping IDs gives none; entries already void are not counted again; blank IDs are named only when a blank-ID row is the lost investor |
| TC-REC-56 〔M6〕 | R-REC-01.3 | On the page re-import with blank IDs and read the warning; click Cancel; then Import anyway | The warning states the counts and the blank IDs, focus on Cancel; cancel changes nothing and focus returns to the import button; proceeding gives the same result as the direct import, with the usual import message |
| TC-REC-57 〔M6〕 | R-REC-01.3 | Import a list with nothing to void; change the data, import again, or edit the pasted text while the warning is open | No warning, it imports at once; the warning closes and the earlier import is not applied |
| TC-REC-58 〔M6〕 | R-REC-06, C-REC-5 | An unmatched line 11 days from the cut-off date; mark it "Not part of this deal"; undo the mark | While unmatched it shows "Needs review: unmatched for 11 days" and a reminder; once marked, neither shows and the not-posted amount is unchanged; after undoing they return |
| TC-ALL-50 〔M6〕 | R-X-07, R-ALL-10, R-ALL-11 | After review carry the sample into allocation, then into exit; change one item in reconciliation so the allocation is out of date; carry again; another time use the tour's "Do this for me" to hand on to exit while the allocation is out of date | While out of date "Copy closing confirmation", "Export allocation CSV" and "Hand off to exit distribution" are disabled and the page says to carry again; the exit page shows out of date too, both exports are disabled, it has no "Hand off again" button and says to deal with the allocation first; after carrying again all three work; the tour does not hand on |
| TC-ALL-51 〔M6〕 | R-ALL-12.3, C-ALL-11 | Continue from TC-ALL-36 after applying: ① do not carry again; ② carry again; ③ reverse and do not carry again; ④ carry again; ⑤ with a change on record and carried again, change a bank line so the allocation is out of date | ① ③ ⑤ no refund list, result, checks or confirmation, and the page says why; ② total invested £100,455.00, company-paid fees £4,513.65, wire to company £95,941.35, Amelia invests £9,700.00; ④ total invested £100,395.00, wire to company £98,895.00 |
| TC-ALL-52 〔M6〕 | R-ALL-10 | Copy the confirmation, see "Copied to the clipboard.", then: ① set the cap to £80,000 so a blocker appears; ② another time change the share price so the confirmation changes; ③ another time make the allocation out of date; ④ a failed copy shows "Could not copy…", then a blocker appears | The message goes each time; it does not come back by itself once the blocker is resolved, the text must be copied again |
| TC-ALL-53 〔M8〕 | R-ALL-12.3 (v0.9.2) | The confirm button counts as refunds only money actually paid back: ① the Senzu sample reviewed and handed off, Lead fee moved to the company; ② test deal N reviewed, minimum £970, platform fee moved to the company; ③ an investor who had already overpaid (the whole drop adds to the refund); ④ an investor who paid only part and still has not paid in full after the drop (not counted); ⑤ an investor who paid part and is overpaid after the drop (only the excess counts) | ① "Apply: 0 top-ups totalling £0.00 · 3 refunds totalling £600.00"; ② "Apply: 0 top-ups totalling £0.00 · 10 refunds totalling £3,045.00"; ③ the whole drop is counted; ④ not counted; ⑤ R − the new amount due is counted; with no reconciliation data the investor counts as paid in full (as in v0.9.1) |
| TC-DIS-32 〔M6〕 | R-X-07 | After carrying into exit, change the allocation share price so the exit is out of date; carry again; another time import holdings directly | While out of date "Export holdings CSV" and "Export distribution CSV" are disabled and the page says to carry again; after carrying again they work; imported holdings are not out of date and are unaffected |
| TC-X-21 〔M6〕 | R-X-01.3 | Click Load sample deal on a fresh page; click it again (pure sample) | No question, it loads at once |
| TC-X-22 〔M6〕 | R-X-01.3 | Click Load sample deal with investors, bank lines, decisions or inputs on the page; click Cancel; then Replace with sample | The exact question, focus on Cancel; cancel changes nothing; confirming gives the same result as the direct load, focus returns to the button |
| TC-X-23 〔M6〕 | R-X-01.3 | Only the log differs (a decision made and undone on the sample); entries were truncated; click the button during the tour; start the tour while the question is open | The first two ask; during the tour it still restarts the tour and this question does not appear; starting the tour closes the question |

Independent recalculation (oracle) adds in 〔M6〕: C-ALL-10's T, N and differences (randomly generated inputs across both conventions, several fees, with cap and minimum, compared with the TS person by person), and the pending refunds total after withdrawals. Implemented by an independent agent from the PRD wording.

### 2.6 v0.9: decision J (PRD v0.9 decision 16, technical design §10)

Every row is tagged 〔M7〕. Amounts in £; unless stated otherwise the fee basis is given per row, minimum 0, no cap, equity, share price £1.00.

| ID | Rule | Input | Expected |
|---|---|---|---|
| TC-J-01 〔M7〕 | Compatibility (v0.9 header note, technical design §10) | The amounts, shares, blockers and checks of all existing engine tests, `sample.expected.json` and the existing oracle samples, with no expected value changed (only tests of export headers and of the name limit 120 → 256 change as the PRD says, each listed in the PR); plus 1,000 random deals with no new input, comparing the v0.8.13 engine (a snapshot of the original `compute` kept in the tests) with the new engine | All pass; every field the same in the random sets |
| TC-J-02 〔M7〕 | C-ALL-0 replaces | Deal: 3% investor-paid, deducted from the payment. X has own terms "added on top 4%", received £10,400; Y has no own terms, received £10,000 | X: T = £10,000.00, Own fee £400.00, the 3% item blank, refund 0; Y: T = £9,700.00, 3% fee £300.00, refund 0 |
| TC-J-03 〔M7〕 | C-ALL-0 no cash fee | X has own terms "deducted from the payment, no fee", received £5,000; the deal has a 3% investor-paid fee | T = £5,000.00, fee 0, refund 0 |
| TC-J-04 〔M7〕 | C-ALL-0, C-ALL-1 | X has own terms "deducted from the payment, fixed £250", received £200 | Does not take part (`fees-exceed-receipt`), full refund £200.00 |
| TC-J-05 〔M7〕 | C-ALL-2 | Minimum £10,000; X "added on top, fixed £250", received £10,250 | M = £10,000.00 = minimum, takes part; with received £10,249.99, M = £9,999.99, does not take part (`below-minimum`) |
| TC-J-06 〔M7〕 | C-ALL-3 (R30) | Cap £100,000; X "deducted from the payment, fixed £250", received £20,000; Y no fees, received £100,000; minimum £16,600 and £16,800 in turn | X's T = £16,492.69, Y's T = £83,507.31; £16,600: can close; £16,800: blocker `scale-back-below-minimum`, naming X |
| TC-J-07 〔M7〕 | C-ALL-0 validation | X "deducted from the payment, 100%"; another set "added on top, 100%" | First set: input error naming X; second set valid (M = half of received, rounded down) |
| TC-J-08 〔M7〕 | C-ALL-9b formula | 2.5%, minimum £4,000, maximum £20,000, threshold £5,000,000, surcharge 0.1%; B = £100,000 / £500,000 / £1,000,000 / £6,000,000; also: maximum blank, B = £1,000,000; also (each term rounded half up on its own): rate 0.5%, minimum 0, maximum blank, threshold 0, surcharge 0.5%, B = £1.00 | £4,000.00 / £12,500.00 / £20,000.00 / £21,000.00; with maximum blank £25,000.00; the last set £0.02 (each term's ½ penny rounds up to 1 penny; rounding once after adding would give £0.01, truncating would give 0) |
| TC-J-09 〔M7〕 | C-ALL-9b investors pay | 2.5%, minimum £4,000, investors pay. A "added on top 4%", received £104,000; B "deducted from the payment 4%", received £100,000 | B = £196,000.00, platform fee £4,900.00; A: S £2,500.00, I £97,500.00; B: S £2,400.00, I £93,600.00; arithmetic check £204,000 = £191,100 + £8,000 + £4,900 + £0 |
| TC-J-10 〔M7〕 | C-ALL-9b remainder order | Rate 0, minimum = maximum = £0.03, investors pay; A and B both no fees, each received £100 | A's S = £0.02, B's S = £0.01; with the list order reversed B £0.02, A £0.01 |
| TC-J-11 〔M7〕 | C-ALL-9b B = 0 | Minimum £1,000; one investor received £500; platform fee minimum £4,000, investors pay | No platform fee calculated (no platform fee in the result), refund £500.00, the only blocker is `no-participants` |
| TC-J-12 〔M7〕 | C-ALL-9b blocker | Rate 0, minimum £500, investors pay; one investor with no fees received £500; another set with minimum £600 | First set S = T = £500.00 → `platform-fee-exceeds`, naming the investor; second set platform fee £600 > B £500 → `platform-fee-exceeds`, also naming the investor (S £600 ≥ T); both sets give the figures for diagnosis |
| TC-J-13 〔M7〕 | C-ALL-9a/9b payer | One investor with no fees received £100,000; platform fee 2.5%, minimum 0; payer company, then lead | Company: I = £100,000.00, paid to company £97,500.00; lead: I = £100,000.00, lead invoice £2,500.00, paid to company £100,000.00 |
| TC-J-14 〔M7〕 | C-ALL-9a base | As above but the platform fee is paid by investors, plus a 1% company-paid fee | Platform fee £2,500.00, I = £97,500.00; 1% = £975.00; paid to company £96,525.00 |
| TC-J-15 〔M7〕 | C-ALL-5, C-ALL-8, R-DEAL-06 | Instrument "convertible", share price blank, one investor received £10,000, SEIS; another set with share price £1.00 filled in; another set "fund_units", share price blank, used in the preview of a fee payer change | First set: I = £10,000.00, shares "—", no S/EIS estimate and the notice text shown, group total shares "—", the export share column blank; second set: input error "share price must be empty"; fund_units: as the first set, and the fee payer change preview works (no share price error) |
| TC-J-16 〔M7〕 | R-ALL-12.1 | After carry-over: one investor has own fee terms; another set where only one investor has a carry; another set where the investor with own fee terms is manually withdrawn or `refund_only` | First set: panel disabled, reason text as in R-ALL-12.1; second and third sets: available |
| TC-J-17 〔M7〕 | C-ALL-10 (platform fee) | 3% investor-paid, deducted from the payment; platform fee 2.5%, minimum £4,000, investors pay; one investor due £200,000; change the 3% to company pays | Step 1 T_i = £194,000.00 (before the platform fee); N = £194,000.00, difference −£6,000.00; step 3 T = £194,000.00, can be applied |
| TC-J-18 〔M7〕 | C-ALL-10 lock | After applying TC-J-17: add own fee terms to this investor; also: add only carry 20% to them | The first is rejected with "Reverse the fee payer change first"; the second is accepted and the change stays active |
| TC-J-19 〔M7〕 | C-ALL-10 voiding, R-REC-01.3 | After applying TC-J-17, a full list replacement import of the same list but with own fee terms for this investor; another time with only an extra carry column | First time: the notice before import lists "1 fee payer change" that will be voided; after continuing the whole change is voided and the banner asks to redo it; second time: no notice, the change stays active |
| TC-J-20 〔M7〕 | C-REC-4 | Due £10,000, received £11,000, `refunded` £1,000 | Net received £10,000.00, paid in full, pending refund 0; with `refunded` blank, overpaid £1,000.00 (same as v0.8) |
| TC-J-21 〔M7〕 | C-REC-4 negative net | A: received 0, `refunded` £500; B: `refund_only = closed`, received 0, `refunded` £500 | Both have status "Check refunds", not in the chase list; carry-over is refused, the reason naming A and B |
| TC-J-22 〔M7〕 | C-REC-9 closed | Due £1,000, received £1,000, `refund_only = closed` | Status "Closed — refund only"; not in the chase list; total due excludes the £1,000; pending refund £1,000.00 with reason "Refund only"; after carry-over the investor is not in the allocation; summary "Withdrawn or refund only: 1" |
| TC-J-23 〔M7〕 | C-REC-9 withdrawn and the manual mark | First mark A withdrawn by hand (consent ticked), then import `refund_only = withdrawn`, A's net received £400; then clear the mark | With the mark: status "Withdrawn (imported)", the "Withdraw" button unavailable, pending refund £400.00 with reason "Withdrawn"; after clearing it goes back to the manual withdrawal status |
| TC-J-24 〔M7〕 | C-REC-9 values | `refund_only` of `yes`, ` Closed `, `WITHDRAWN`, `maybe` | The first three are read as closed, closed, withdrawn; `maybe` → import error naming the row number and column name |
| TC-J-25 〔M7〕 | C-REC-3 | Due £10,000, matched £9,000, `refunded` £1,000; a £2,000 statement line whose reference differs from the investor's reference by one character, with a different payer name | Confidence 0.50 (reference nearly matches 0.25 + amount equals the £2,000 still owed 0.25), listed as a candidate; with `refunded` blank, £1,000 is owed, confidence 0.25, not listed |
| TC-J-26 〔M7〕 | R-REC-04.4 exception, R-X-07 | After a manually confirmed statement line, change this investor's `refunded`, `refund_only` and own terms once each; then change `refunded` to `abc`, then back to `100` | No decision is voided; after each change an allocation already carried over shows "Out of date"; while it is `abc` the cell shows an error and the reconciliation result is unavailable, the decision stays, and after changing back all is as usual |
| TC-J-27 〔M7〕 | C-REC-9 pending refund check | A closed, net received £1,000 (due £1,000); B overpaid £200; C withdrawn by hand, net received £300 | Total pending refunds £1,500.00, check passes |
| TC-J-28 〔M7〕 | C-REC-9 coverage check | After applying a fee payer change: (a) import `closed` for D, newly added outside the coverage, then clear it; (b) add `closed` to A, inside the coverage, then clear it | (a) with the mark, not marked "Not covered…"; after clearing, marked "Not covered…" and carry-over disabled; (b) adding the mark voids A's adjustment line (logged as `adjustment_voided`); after clearing, A is marked "Not covered…" and the change must be reversed and redone |
| TC-J-29 〔M7〕 | §5.5 import | List columns `Own fee mode`=`on top`, `own fee rate`=`4%`; another row fills both `own_fee_rate` and `own_fee_fixed`; another row fills only `own_fee_rate` | First row = added on top 4%; second and third rows: import error naming the row number and the reason; nothing in the batch is imported |
| TC-J-30 〔M7〕 | §5.5 export | Sample deal (no new inputs): after review and carry-over, export the allocation, holdings, exit and chase CSVs; another deal X with own terms and carry: export the allocation CSV and import it as allocation investors | Sample: the new columns are all before `currency` and blank, and the existing columns' values are character-for-character the same as the v0.8.13 export; X: after import, own terms and carry are the same as before export |
| TC-J-31 〔M7〕 | §5.5 name clash | The fee table has a 3% investor-paid fee named "rate"; export the allocation CSV and import it as allocation investors | The export has a column `fee_rate` (the deal fee); on import `fee_rate` is an unknown column, ignored with a notice, and nobody gets own terms |
| TC-J-32 〔M7〕 | §5.5 chase list | The investor of TC-J-25 (without that statement line) | Chase list `received` is the net `8000.00` (matched £9,000 − refunded £1,000), the `refunded` column is `1000.00` |
| TC-J-33 〔M7〕 | C-DIS-8 | G £300,000, E 0, no hurdle, deal carry 20%; A £100,000 carry 20%, B £50,000 carry 0, C £50,000 carry 10% | Carry £10,000.00 / £0.00 / £2,500.00; amounts received £140,000.00 / £75,000.00 / £72,500.00; total carry £12,500.00 |
| TC-J-34 〔M7〕 | C-DIS-8 hurdle | As above, hurdle 8%, 1 year, catch-up 0 | Carry £8,400.00 / £0.00 / £2,100.00 |
| TC-J-35 〔M7〕 | C-DIS preconditions | Deal carry 20%; two investors, capital £100,000 each, own carry 10% for both; G £300,000 | Original algorithm with k = 10%: carry £10,000.00, each gets £145,000.00; `perInvestor` is empty |
| TC-J-36 〔M7〕 | C-DIS preconditions (blank = k) | Deal carry 20%; A blank, B 20% | Original algorithm, field-by-field the same as when both are blank |
| TC-J-37 〔M7〕 | C-DIS-8 tiered | Tier table 20%/30%; own carries all blank / all 10% / A blank B 10% / A 10% B 20% | Original algorithm / original algorithm with the note "Tiered table used instead of each investor's carry of 10%" / input error "Fill in every investor's carry, or none, for tiered carry" / input error "Tiered carry needs the same carry for every investor" |
| TC-J-38 〔M7〕 | C-DIS-8, C-DIS preconditions catch-up | Deal carry 20%, hurdle 8%, 1 year, catch-up 15%, E = 0, capital A and B £100,000 each, G £300,000: (a) A carry 20%, B carry 0; (b) A 10%, B 0; (c) A and B both 10% | (a) input error naming A (k ≥ c); (b) valid; capital A and B £100,000 each, G £300,000: A's hurdle £8,000.00, catch-up band £16,000.00, of which £2,400.00 to the lead, 10% of the remaining £26,000.00 is £2,600.00, A's total carry £5,000.00, amount received £145,000.00; B has no catch-up, carry 0, amount received £150,000.00; (c) valid, original algorithm with k = 10% (the deal k of 20% is not checked) |
| TC-J-39 〔M7〕 | C-DIS-9 | Carry £12,500, payees 50% / 30% / 20%; also: carry £0.01, payees 50% / 50%; also: shares total 99%; also: one payee at 0%; also: 21 payees | £6,250.00 / £3,750.00 / £2,500.00; first payee £0.01, second 0; input error "Payee shares must add up to 100%"; 0% → input error; 21 payees → input error |
| TC-J-40 〔M7〕 | C-DIS-8 step 2 | D £0.03, three investors with the same capital and different carries; D £0.02, the same; D £0.02, capital 1 : 2 : 3 | D_i = £0.01 each; the first two £0.01 each; [0, £0.01, £0.01] (remainders ⅓, ⅔, 0: by remainder, not by list order) |
| TC-J-41 〔M7〕 | C-ALL-12 hash | The test vectors of the format file | Canonical JSON bytes and `sha256:` values character-for-character the same as the vector file |
| TC-J-42 〔M7〕 | C-ALL-12 engine version | Request `engine` = `goten-rules/0.8` | Import error "This request needs engine goten-rules/0.8; this copy of Goten runs goten-rules/0.9" |
| TC-J-43 〔M7〕 | C-ALL-12 hash mismatch | Change one investor's `allocation_amount` in a vector request without changing the hash; also: change only a name in `bookkeeping` | The first: import error "The file was changed after it was exported"; the second: imported, with the new name |
| TC-J-44 〔M7〕 | Format file §2, §5 | An investor with `decision = refund` carries `terms`; an `allocate` investor has no name in `bookkeeping`; an investor outside the allocation (such as `refund`) has no name in `bookkeeping`; `equity` without a share price; `convertible` with a share price; duplicate `order`; `order` out of sequence; an extra unknown field `vat`; a duplicate key; a lone surrogate character; `minimum` missing; `null` used for `cap`; currency EUR while the deal is GBP | Each one rejects the whole file and lists all errors |
| TC-J-45 〔M7〕 | Format file §3 | The two investors of TC-J-09 made into a request (A due £104,000, B £100,000); import, then export the result | `target` 10000000 / 9600000, `own_fee` 400000 / 400000, `platform_fee_share` 250000 / 240000, `invested` 9750000 / 9360000, `refund` 0 / 0; `handoff_id`, `engine`, `projection_hash` the same as the request; for each investor `allocation_amount` = `target` + `own_fee` + `refund` |
| TC-J-46 〔M7〕 | R-ALL-14, C-ALL-12 | After importing a request: change the reconciliation list (no out of date); reload the page; change the cap, then change it back to the original value; reload; import the request again; change the deal currency | After changing the reconciliation list the allocation does not show "Out of date" and can still export; after the first reload the exported result is character-for-character the same as TC-J-45; after changing the cap "Export result" is disabled with the reason (still disabled after changing it back), and still disabled after reload; available again after importing again; disabled after changing the currency |
| TC-J-47 〔M7〕 | C-X-1 | Import a request, export the result, change the platform fee payer from investors to company | Logs in order `handoff_request_imported`, `handoff_result_exported` (detail has the hand-off ID and the first 12 hex characters after `sha256:`), `platform_fee_payer_changed` (investors → company) |
| TC-J-48 〔M7〕 | Technical design §10.2 | Read saved data in schema 2 (the sample deal); read schema 3 data missing `platformFee` | The first works, with the same results as v0.8.13; the second is treated as invalid saved data |
| TC-J-49 〔M7〕 | Technical design §10.2 | Holdings with own carry 10%; switch to tiered and back to fixed | Own carry is still 10%; the deal carry is cleared as before |
| TC-J-51 〔M7〕 | C-ALL-12, C-DIS-8 | Import a request (A carry 20%, B carry 0), close and carry to exit, G = 2 × total capital | Holdings rows A 20%, B 0%; the exit follows C-DIS-8, B's carry is 0 |
| TC-J-52 〔M7〕 | Format file §2.1, §2.2, field table | One investor with `allocation_amount` = `"0"`; one investor with a 256-character name; one investor with `decision` = `Refund`; also: names of 256 and 257 characters in the list CSV | The first two import (the first investor's result is `no-funds`, `refund` `"0"`), and the 256-character investor goes through carry to exit, export and re-import, and reload without errors; the third: import error (does not match `[a-z_]{1,40}`); list CSV: 256 passes, 257 is an error |
| TC-J-60 〔M7〕 | C-ALL-9b base (after C-ALL-7) | One investor received £0.03, two investor-paid fees of 25%, added on top; platform fee 25%, minimum 0, investors pay | M = £0.02; each fee rounds up to £0.01, making the refund negative; T drops to £0.01, fees 0, refund £0.02; B = £0.01, platform fee 0, can close (using T before C-ALL-7 would give £0.01 and a blocker) |
| TC-J-61 〔M7〕 | C-ALL-9b base (after scale-back) | Cap £100,000; two investors with no fees, each received £100,000; platform fee 2.5%, minimum 0, investors pay | T £50,000.00 each, B = £100,000.00, platform fee £2,500.00, S £1,250.00 each, I £48,750.00 each, refund £50,000.00 each |
| TC-J-62 〔M7〕 | §5.5 exit export | Export the exit distribution CSV and payee CSV of TC-J-33 (payees 70% / 30%); also: export the payee CSV of the sample deal (no payees) | Exit CSV `carry` per row `20.00` / `0.00` / `10.00`, before `currency`; payee CSV `Payee 1,70.00,8750.00,GBP` and `Payee 2,30.00,3750.00,GBP`; sample: one row `Lead,100.00,57021.00,GBP`, and the sample's exit CSV has the whole `carry` column blank; the "all 10%, tiered" case of TC-J-37 also exports a wholly blank `carry` column |
| TC-J-57 〔M7〕 | C-ALL-10 with platform fee | Due £500, 3% investor-paid, deducted from the payment; platform fee minimum £600, investors pay; change the 3% to company pays | Step 1 T = £485.00; the commitment allocation has `platform-fee-exceeds`, the preview is blocked and the change cannot be applied (an implementation that ignores the platform fee would allow it) |
| TC-J-58 〔M7〕 | C-ALL-9b blocked: no 9a | The second set of TC-J-12 plus a 1% company-paid fee | No internal error; deal-level fees and payment to the company show "—"; blocker `platform-fee-exceeds` |
| TC-J-59 〔M7〕 | Format file §3 blocked | Import a request that is blocked (the second set of TC-J-12 made into a request), export the result | The file has only `can_close: false`, `blockers` (code `platform-fee-exceeds`, this investor's ID) and the four header items; no `participants`, no `totals` |
| TC-J-56 〔M7〕 | C-ALL-12 currency | Deal GBP, request EUR; then import the same request while a fee payer change is active | First time the error text "This request is in EUR; this deal is in GBP. Change the deal currency to EUR in Deal settings, then import again."; second time the second sentence is "Reverse the active fee payer change first, then change the deal currency to EUR and import again." |
| TC-J-53 〔M7〕 | R-ALL-13 | Change the platform fee payer from investors to company | Shows "This changes each investor's amount invested. Get their consent as your process requires."; each investor's cash due does not change |
| TC-J-54 〔M7〕 | §5.5 holdings | Import a holdings CSV with a `carry` column (20, blank, 10%); another row with `carry` = `abc` | Own carry 20% / blank / 10%; `abc` → import error naming the row number |
| TC-J-55 〔M7〕 | C-ALL-9b figures when blocked | The second set of TC-J-12 | I = −£100.00 is shown in the UI for diagnosis, shares and claimable are 0; the blocker names the investor; the confirmation and CSV export are disabled |
| TC-J-50 〔M7〕 | R-ALL-10 | TC-J-09 plus one non-equity deal: copy the confirmation of each | The confirmation has each investor's own fee and platform fee share and "Pro-rata platform fee (investors): £4,900.00"; non-equity writes "No shares (convertible)" |

End to end (〔M7〕):
- E2E-12 〔M7〕 Import a list with own terms, `refunded` and `refund_only` → import the statement → review → carry over → set the platform fee → copy the confirmation → carry to exit → per-investor carry and two payees → export; once at 375px.
- E2E-13 〔M7〕 Import a hand-off request → export the result file (download content the same as TC-J-45) → after changing one input, export is disabled.

Manual acceptance (M-14): with a home-made Bulma-style list (4 investors: added on top 4%, deducted from the payment fixed £250, no fees, refund only closed), go through reconciliation, allocation (platform fee minimum £4,000) and exit (the three investors in the exit with carry 20% / 0% / 10%, two payees), and check every figure in the confirmation and the three export files.

### 2.7 v0.9.2: the built-in Senzu sample (website plan 50, PRD decision 16 note)

Due milestone 〔M8〕. Figures in §3 and §3.1; time comes from a fixed clock injected by the test, 2026-11-13.

| ID | Basis | Input | Expected |
|---|---|---|---|
| TC-S-01 〔M8〕 | §3 | Load the sample, before manual handling | Every bank line's status, candidates and score match the §3 table; in scope £52,240.00, booked £35,700.00, suggested £10,200.00, unmatched £6,340.00; b02 long unmatched; each investor's status matches §3 |
| TC-S-02 〔M8〕 | §3 | After review | Booked £45,900.00, not booked £6,340.00; all checks pass, no reminder; the chase list has only Yamcha |
| TC-S-03 〔M8〕 | §3 | After review, carry into allocation | Totals and each of the four rows match §3 (units 6666.666666 and so on), platform fee £2,250.00 paid by the lead, paid to company £45,000.00, no blocker |
| TC-S-04 〔M8〕 | §3 | Continue from TC-S-03, carry into exit | Every step matches §3; the four investors' total £151,800.00; carry £26,700.00 |
| TC-S-05 〔M8〕 | §3 frozen | Every row agrees with `src/lib/sample.expected.json` and the independent recalculation | Identical field by field |
| TC-S-06 〔M8〕 | §3.1 W1–W9 | Each one done on its own, starting from the sample after review | Matches the results frozen in §3.1 and agrees with the independent recalculation |
| TC-S-07 〔M8〕 | §3, decision 16 | The sample has no own terms and no own carry; the result calculated with the whole-deal fee is identical field by field to "each of the four with onTop 2%, carry 20%" | Identical; the "Change who pays a fee" panel is available |
| TC-S-08 〔M8〕 | §3b | All existing frozen tests of test deal N | Expected values unchanged (only the loading method and file names change) |
| TC-S-09 〔M8〕 | `fixtures/senzu/commitments.csv` | Import as the investor list | The resulting list is identical field by field to the built-in sample; columns `investor_id,name,email,reference,cash_due,scheme` |
| TC-S-10 〔M8〕 | `fixtures/senzu/bank.csv` | Import the whole statement | The resulting 8 bank lines are identical field by field to the built-in sample; columns `transaction_id,date,amount,payer,reference`, dates `yyyy-mm-dd` |
| TC-S-11 〔M8〕 | `fixtures/senzu/ledger.csv` | After review, export with the same function as "Export ledger CSV" | Byte for byte the same as the file in the repository; b03 `confirmed`/`person`, b02 and b04 `rejected`/`person`, b07 `skipped` amount `-45.00`, b08 `future`; `investor_id` uses the same values as commitments.csv |
| TC-S-12 〔M8〕 | Deal name | The sample's deal name and chase message | The deal name is `Senzu Labs round`; the first sentence of Yamcha's chase message starts with `For Senzu Labs round, we have received £15,300.00 GBP of the £25,500.00 GBP due from you` |

## 3. Sample deal: Senzu Labs round (from v0.9.2, for freezing)

From v1.6 the built-in sample is this deal, which Bulma, Goten, Trunks and the website share (website plan 50 §1.1–§1.4, agreed by the owner on 2026-12-20; PRD decision 16 note). The list, terms and references are copied from the Bulma 0.4.0 demo pack; the bank lines, dates and transaction IDs are set by Goten, and Bulma checked them on 2026-12-20: they do not conflict with its demo timeline. The former Northwind sample becomes test deal N (§3b), used only in tests.

Settings: deal name `Senzu Labs round`; GBP; cut-off date 2026-11-13; SPV nominee; fees **added on top of the commitment** (onTop); minimum £1,000; long-unmatched threshold 10 days; equity, share price £1.50; cap £250,000. One fee table item: `Lead fee`, paid by investors, percentage 2%. Pro-rata platform fee: 5%, minimum £500, maximum £25,000, no surcharge, **paid by the lead**. Exit: proceeds £180,000; exit costs £1,500; 5 years; fixed carry k 20%, h 8%, c 100%. Nobody has own terms or own carry (all four used the same link and are calculated with the whole-deal fee, which gives the same result as per person; this keeps "change who pays a fee" available).

**List** (cash due = commitment × 1.02; emails are fixed addresses agreed by the three modules (Trunks's public check accepts only `.example` domains); scheme none for all):

| ID | Name | Reference | Commitment | Cash due | Email |
|---|---|---|---:|---:|---|
| s01 | Son Goku | BU-HFMGTC | £10,000 | £10,200 | son.goku@investors.example |
| s02 | Yamcha | BU-GTBER3 | £25,000 | £25,500 | yamcha@investors.example |
| s03 | Krillin | BU-V68WUZ | £5,000 | £5,100 | krillin@investors.example |
| s04 | Tien | BU-QUEKC7 | £15,000 | £15,300 | tien@investors.example |

**Bank lines** (the transaction ID is the ID; all dates are working days):

| ID | Date | Amount | Payer | Reference | Expected |
|---|---|---:|---|---|---|
| b01 | 2026-10-30 | 15,300 | TIEN SHINHAN | BU-QUEKC7 | Auto → Tien |
| b02 | 2026-10-30 | 2,340 | WESTBRIDGE SUPPLIES | INV 4471 | Unmatched; 14 days to the cut-off date → long unmatched |
| b03 | 2026-11-04 | 10,200 | SON GOKU | (empty) | Suggest Son Goku 0.55 (no reference, by name) |
| b04 | 2026-11-05 | 4,000 | PILAF | BU-QUEKC79 | Not auto-booked (Tien's reference embedded in a longer one); unmatched |
| b05 | 2026-11-06 | 5,100 | KRILLIN | BUV68WUZ SENZU | Auto → Krillin (written differently, still exact after normalising) |
| b06 | 2026-11-09 | 15,300 | YAMCHA | BU-GTBER3 | Auto → Yamcha (underpaid −£10,200) |
| b07 | 2026-11-10 | −45 | BANK CHARGE | FEE | Skipped (outgoing) |
| b08 | 2026-11-16 | 3,000 | MR POPO | INV 5520 | Excluded (after the cut-off date; not an investor) |

**Reconciliation, before manual handling**: 6 bank lines in reconciliation (b01–b06), total **£52,240.00**; 3 auto-booked **£35,700.00**; 1 suggestion **£10,200.00**; 2 unmatched **£6,340.00**; not booked in total £16,540.00; cash due in total £56,100.00. Status: Tien and Krillin paid in full; Yamcha underpaid −£10,200; Son Goku unpaid. b02 carries the long-unmatched reminder.

**After confirming b03 → Son Goku and marking b02 and b04 as not part of this deal** ("after review" below): in scope **£52,240.00**; booked **£45,900.00**; not booked **£6,340.00**; all checks pass, no reminder. The chase list has only Yamcha (due £25,500.00, received £15,300.00).

**Carry into allocation**: received Son Goku £10,200, Yamcha £15,300, Krillin £5,100, Tien £15,300; no overpayment, no pending refund.

**Closing allocation**: total received **£45,900.00**; 4 participants; total invested **£45,000.00**; investor fees in total **£900.00**; refunds £0; company-paid fees £0; platform fee **£2,250.00** (£45,000 × 5%, paid by the lead, invoiced to the lead, reduces nobody's investment); **paid to company £45,000.00**; no blocker. Fees are added on top of the commitment: for each person I = received ÷ 1.02, fee = received − I.
- Son Goku: I £10,000.00, fee £200.00, units 6666.666666 (truncated, not …667)
- Yamcha: received only £15,300 (the lead decided in Bulma to go ahead with what arrived; Goten calculates only what arrived): I £15,000.00, fee £300.00, units 10000.000000
- Krillin: I £5,000.00, fee £100.00, units 3333.333333
- Tien: I £15,000.00, fee £300.00, units 10000.000000

**Exit distribution** (holdings from the snapshot above): proceeds £180,000; exit costs £1,500; 5 years; k 20%; h 8%; c 100%.
- Distributable £178,500.00; capital returned £45,000.00; profit £133,500.00
- hurdle: 45,000 × (1.08⁵ − 1) = 45,000 × 0.4693280768 = **£21,119.76**
- catch-up: 0.2 × 21,119.76 ÷ 0.8 = **£5,279.94** (all to the lead)
- Remaining £107,100.30: investors 80% **£85,680.24**, lead 20% **£21,420.06**
- **Total carry £26,700.00** (= 133,500 × 20%); investors total **£151,800.00**; each: Son Goku £33,733.33, Yamcha £50,600.00, Krillin £16,866.67, Tien £50,600.00

These figures were first run through the Goten engine (2026-12-20); before freezing, an independent Python recalculation derives every row from this section and the PRD, and once it agrees with the TS and the owner's spot check passes, they are written into `src/lib/sample.expected.json`. The former Northwind frozen file is renamed `src/lib/northwind.expected.json`, content unchanged.

### 3.1 What-ifs (each starting from the sample after review, done on its own, one change only; the figures are frozen too)

Goten has no "what-if" mode (plan 50 §1.4). Each item below is the result after a person changes one thing by hand in the app (W9 is the exception: the investor joins through a different link from the start, so the terms and cash due in the list and the b03 amount all change, and b03 is confirmed again; changing only the own terms would invest the original £10,200 in full and not give W9's result); the website's Demos and the tour's "Try next" take their figures from here; none of them is part of the main line, and none goes into `fixtures/senzu/`.

| # | Change | Results to freeze |
|---|---|---|
| W1 Overpayment | Add a bank line b09: 2026-11-11, £5,100, KRILLIN, BU-V68WUZ | In scope £57,340, booked £51,000; Krillin overpaid +£5,100, listed at hand-off as a pending refund of £5,100 (Over-paid), and £5,100 is still what goes into the allocation; the allocation result is the same as the main line (paid to company £45,000) |
| W2 Withdrawal | Mark Krillin withdrawn (consent ticked, date defaults to 2026-11-13) | Pending refund £5,100.00 (Withdrawn); after carrying into allocation, 3 people: invested £40,000, fees £800, platform fee £2,000, paid to company £40,000 |
| W3 Scale-back | Change the allocation cap to £30,000 | Scaled back pro rata, no blocker: invested Son Goku £6,666.67 / Yamcha £10,000.00 / Krillin £3,333.33 / Tien £10,000.00, total £30,000.00 (the extra 1 penny goes to Son Goku by largest remainder); fees £133.33 / £200.00 / £66.67 / £200.00, total £600.00; refunds £3,400.00 / £5,100.00 / £1,700.00 / £5,100.00, total £15,300.00; platform fee £1,500.00 (paid by the lead); paid to company £30,000.00 |
| W4 S/EIS | Change Son Goku's scheme to SEIS | Units 6666.666666; claimable 6,666 shares / £9,999.00; not claimable £1.00 |
| W5 Change who pays a fee | "Change who pays a fee": Lead fee → company (consent evidence ticked) | Each investor's cash due falls to the commitment (Son Goku £10,000); the button says "Apply: 0 top-ups totalling £0.00 · 3 refunds totalling £600.00" (v0.9.2 R-ALL-12.3: Yamcha's −£500 only means he owes less; it is no refund and is not counted); after applying, the extra 2% of the 3 who had paid in full is listed as pending refunds (Son Goku £200, Krillin £100, Tien £300), Yamcha is still £9,700 short; after carrying over again there are no investor fees, and all of Yamcha's £15,300 received is invested: invested £10,000 / £15,300 / £5,000 / £15,000, total £45,300.00; company-paid Lead fee £906.00; platform fee £2,265.00 (£45,300 × 5%, paid by the lead); paid to company £44,394.00 |
| W6 Tiered carry | Change the exit to tiered: ≤ 2.00x 10%; ≤ 3.00x 20%; no cap 25% | Capital £45,000, profit £133,500: profit in the ≤ 2.00x tier £45,000 × 10% = £4,500; ≤ 3.00x tier £45,000 × 20% = £9,000; above, £43,500 × 25% = £10,875; total carry **£24,375.00**; investors total £154,125.00: Son Goku £34,250.00, Yamcha £51,375.00, Krillin £17,125.00, Tien £51,375.00; every multiple is exactly 3.425, rounded to 3.43x (C-02 default; TS and the independent recalculation agree) |
| W7 Loss | Change the proceeds to £30,000 (nothing else) | The distributable £28,500 is split in proportion to capital: Son Goku £6,333.33, Yamcha £9,500.00, Krillin £3,166.67 (the extra 1 penny goes to him by largest remainder), Tien £9,500.00; no profit, no carry; every multiple is 0.63x |
| W8 Escrow | The buyer holds back £18,000 (10%) at the exit (2031-11-13, 5 years after the close, matching the 5 years in §3) and releases it a year later: the first distribution uses proceeds of £162,000 (nothing else changes); the second, at the escrow release (2032-11-13 is a Saturday, so 2032-11-15), is the main line in §3 minus the first (cumulative method, **not a Goten screen**: Goten does one contribution and one exit and has no prior distributions, PRD §2.2) | First: distributable £160,500.00; return of capital £45,000.00; hurdle £21,119.76; catch-up £5,279.94; the remaining £89,100.30 goes 80% to investors £71,280.24 and 20% to the lead £17,820.06; **carry £23,100.00**; investors **£137,400.00**: Son Goku £30,533.33, Yamcha £45,800.00, Krillin £15,266.67, Tien £45,800.00; every multiple is 3.05x. Second (main line minus first): £18,000.00, carry **£3,600.00**, investors **£14,400.00**: Son Goku £3,200.00, Yamcha £4,800.00, Krillin £1,600.00, Tien £4,800.00; the two add up to the main line (carry £26,700.00, investors £151,800.00). The held-back part earns no extra year of hurdle: the hurdle is paid in full at the first distribution. Here the money is enough to pay the hurdle and catch-up in full with 5 or with 6 years, so the carry is 20% of the whole profit either way and both distributions' carry and per-person amounts are the same (with 6 years the steps differ: hurdle £26,409.34, catch-up £6,602.34); this does not hold when the money falls short |
| W9 A link with no cash fee | (Exception: three edits, see above) Son Goku joins through a link with no cash fee from the start (in Bulma a link can only be changed before the commitment): his row in the investor list has own terms "on top, no cash fee" (R-DEAL-05) and cash due £10,000; he pays that, so b03 is £10,000 (nothing else changes; review as in the main line, with b03 confirmed again at its new amount; not combined with W5: with own fee terms the fee payer cannot be changed, PRD decision 16 ④) | Before review b03 is still a suggestion for Son Goku at 0.55; in scope £52,040.00; after review booked £45,700.00, not booked £6,340.00; Son Goku paid in full; total cash due £55,900.00. No refunds at the hand-off; Son Goku invests £10,000.00, fee £0, shares 6666.666666; investor fees **£700.00** (Yamcha £300, Krillin £100, Tien £300); total invested £45,000.00; platform fee £2,250.00 (paid by the lead); wire to the company £45,000.00. The exit is the same as the main line (capital unchanged): carry £26,700.00, Son Goku £33,733.33 |

The W3, W5, W6 and W7 results are calculated by the independent recalculation (`scripts/oracle/senzu.py`, `senzu_expected.json`, which reads only the PRD and this plan) and agree with the TS field by field (TC-S-06, 2026-12-20). W8 and W9 are figures for the website's education articles (plan 50 §4, agreed by the three sessions on 2026-12-21); they too come from the independent recalculation and agree with the TS (TC-S-06).

## 3b. Test deal N (Northwind, the built-in sample up to v1.5.x, for freezing)

From v0.9.2 it no longer ships with the app; it is test data only: `src/lib/northwind.ts` (the content of the former `sample.ts`, moved unchanged), frozen results in `src/lib/northwind.expected.json`. The cases, E2E tests and checklist items in §2, §4 and §5 that say "sample" or "sample deal" without naming Senzu all mean this deal, with unchanged expected values; UI tests put this deal in place in a test-only way (unit tests replace the sample module, E2E tests write the locally saved data beforehand); the app itself has no button to load it.

A fictional "Northwind Robotics seed round SPV". Settings: GBP; cut-off date 2026-10-16; SPV nominee; fees deducted from payment; minimum £1,000; cap £150,000; share price £2.4137; investor-paid platform fee 3%; company-paid legal and admin fee £1,500 (fixed).

**Roster** (commitment = cash due): Amelia Hart NW-001 £10,000 SEIS; Ben Okafor NW-002 £5,000 EIS; Chloe Martin NW-003 £20,000; David Kim NW-004 £2,500 SEIS; Elena Rossi NW-005 £15,000 EIS; Farhan Malik NW-006 £10,000 EIS; Grace Liu NW-007 £25,000; Hugo Bernard NW-008 £5,000 SEIS; Isla Campbell NW-009 £1,000; James Whitfield NW-010 £20,000 EIS; Kavya Iyer NW-011 £7,500 SEIS; Lucas Meyer NW-012 £3,000.

**Bank lines** (all have transaction IDs):

| ID | Date | Amount | Payer | Reference | Expected |
|---|---|---|---|---|---|
| t01 | 10-06 | 10,000 | A HART | NW-001 | Auto → Amelia |
| t02 | 10-06 | 5,000 | B OKAFOR | NW002 NORTHWIND | Auto → Ben |
| t03 | 10-07 | 20,000 | CHLOE MARTIN | (empty) | Suggest Chloe 0.55 |
| t04 | 10-07 | 2,000 | D KIM | NW-004 | Auto → David (underpaid −£500) |
| t05 | 10-08 | 15,000 | ROSSI FAMILY OFFICE LTD | NORTHWIND SEED | Suggest Elena 0.35 |
| t06 | 10-08 | 10,000 | F MALIK | NW-006 | Auto → Farhan |
| t07 | 10-09 | 25,000 | GRACE LIU | NW-007 | Auto → Grace |
| t08 | 10-09 | 5,000 | H BERNARD | NW-008 | Auto → Hugo |
| t09 | 10-10 | 5,000 | H BERNARD | NW-008 | Auto → Hugo (overpaid +£5,000) |
| t10 | 10-10 | 1,000 | ISLA CAMPBELL | NW-009 | Auto → Isla |
| t11 | 10-03 | 2,340 | WESTBRIDGE SUPPLIES | INV 4471 | Unmatched; 13 days → long unmatched |
| t12 | 10-14 | 7,500 | K IYER | NW 11 | Suggest Kavya 0.8 (reference mistyped) |
| t13 | 10-15 | 3,000 | L MEYER | NW-012 | Auto → Lucas |
| t14 | 10-15 | 4,000 | SAM PATEL | NW-0019 | Not auto-matched (embedded in a longer reference); unmatched |
| t15 | 10-15 | −45 | BANK CHARGE | FEE | Skipped (outgoing) |
| t16 | 10-18 | 3,000 | J WHITFIELD | NW-010 | Excluded (after the cut-off date) |

**Reconciliation, before manual handling**: 14 bank lines in reconciliation, total **£114,840.00**; 9 auto-matched **£66,000.00**; 3 suggestions **£42,500.00**; 2 unmatched **£6,340.00**. Status: Amelia, Ben, Farhan, Grace, Isla, Lucas paid in full; David underpaid −£500; Hugo overpaid +£5,000; Chloe, Elena, Kavya, James unpaid.

**After confirming the 3 suggestions and marking t11 and t14 as not part of this deal**: posted **£108,500.00**; not posted **£6,340.00**; all checks pass, with no reminder (t11 is marked not part of this deal, so it no longer counts as long unmatched).

**Carry into allocation**: Hugo carried £5,000, refund due £5,000; David £2,000; James £0.

**Closing allocation**: total received carried in **£103,500.00**; 11 participants (James has no funds); total invested **£100,395.00**; total platform fee **£3,105.00**; refunds £0; company pays £1,500; **paid to company £98,895.00**. For each person I = received × 0.97, fee = received × 0.03.
- Amelia (SEIS): I £9,700.00; units 4018.726436; claimable 4,018 shares / £9,698.24; not claimable £1.76.
- David (SEIS): I £1,940.00; units 803.745287; claimable 803 shares / £1,938.20; not claimable £1.80.
- Isla: received £1,000 = minimum → participates; I £970.00.

**Exit distribution** (holdings from the snapshot above): proceeds £390,000; exit costs £4,500; 6 years; k 20%; h 8%; c 100%.
- Distributable £385,500.00; capital returned £100,395.00; profit £285,105.00
- hurdle: 100,395 × (1.08⁶ − 1) = 100,395 × 0.586874322944 = **£58,919.25**
- catch-up: 0.2 × 58,919.25 ÷ 0.8 = **£14,729.81** (all to the lead)
- Remaining £211,455.94; lead's 20% = **£42,291.19**
- **Total carry £57,021.00** (= 285,105 × 20%); investors total **£328,479.00**

Every other row (units, each person's exit proceeds) is generated in M1 by both the TS and Python implementations. Once they agree and the owner's spot check passes, they are written into the frozen file (now `src/lib/northwind.expected.json`); after that, any change that causes a mismatch fails CI.

## 4. End-to-end (Playwright, from M2)
- E2E-01a 〔M2〕 Load the Senzu sample (downstream empty) → confirm b03, reject b02 and b04 → carry into allocation → check the §3 allocation numbers. (From v0.9.2 it uses Senzu; the same flow for the former Northwind sample stays as a separate test that loads test deal N.)
- E2E-01b 〔M3〕 Continue from E2E-01a → carry into exit → check the §3 exit numbers (Senzu).
- E2E-02a 〔M2〕 After carrying into allocation, change one confirmation in reconciliation → allocation shows "out of date"; carry again → allocation data is **replaced as a whole** (not merged), and the stale marker disappears.
- E2E-02b 〔M3〕 After carrying into exit, change the allocation share price → exit shows "out of date"; after carrying again it is replaced as a whole.
- E2E-03 Privacy: record all requests throughout (including same-origin): only GETs for static assets, no request bodies, no investor names or amounts in any URL.
- E2E-04 Local storage: data is still there after refresh; gone after "Clear".
- E2E-05 〔M3〕 Guided tour (Senzu, tour design v0.4): walk from the first step to the last; every step's highlight target exists. At 375px the end card's "Keep exploring the sample" is in view without scrolling the card, and the card folds to one line (v0.8.3).
- E2E-06 The disclaimer is shown on first open; the footer has the disclaimer and the feedback form link.
- E2E-07 〔M3〕 Complete the manual checklist steps M-01 to M-07 at 375px width (P1). (v0.8.3) At 375px the theme choice is in the footer with 44px buttons, the header shows no breadcrumb, and "Load sample deal" sits with the tour and clear buttons; on a wide screen the theme choice is back in the header, once; on the exit page each step's reason sits under its name, the "Why" column is hidden and the table needs no sideways scroll.
- E2E-08 〔M5〕 After review of test deal N, copy one chase message; undo the t03 confirmation, then copy Chloe's query message and open the activity log to see the matching entries; throughout, only GETs for static assets (copying makes no request).
- E2E-09 〔M6〕 Starting from test deal N after review: mark Lucas Meyer withdrawn → carry into allocation and he is not there; change the minimum to £970, change the platform fee to company pays and apply → reconciliation shows the adjustments and overpayments; reverse and everything is restored.
- E2E-10 〔M6〕 After review of test deal N and a withdrawal for Lucas, paste the list again with blank IDs: the warning with counts appears, and cancel leaves the list unchanged; then Load sample deal: the question appears, cancel keeps the review, confirming replaces it with the unreviewed Senzu sample; no browser dialog and no CSP error throughout.

## 5. Manual acceptance checklist
PRs check only the items relevant to that PR; before release, check all of them. Before each item, click "Reset sample" to restore the sample deal to its initial state, unless the item says it continues from the previous one.
- [ ] M-01 Load the sample (Senzu); reconciliation numbers match §3
- [ ] M-02 (Continue from M-01) Confirm b03 (Son Goku), reject b02 and b04; all checks pass, with no long-unmatched reminder
- [ ] M-03 (Continue from M-02) Carry into allocation; each of the four investors' rows and the totals match §3 (paid to company £45,000, platform fee £2,250 paid by the lead); checks all green
- [ ] M-04 (Continue from M-03) Change the cap to £30,000 → scaled down pro rata, figures match §3.1 W3; (on test deal N) with a cap of £80,000 someone falls below the minimum, and "cannot close" and the list are shown
- [ ] M-05 (removed in v0.7: direct holding) Check that the UI shows the holding structure as nominee (bare trust), with no option to switch
- [ ] M-06 Change share price to `abc` → no result, check shows "unavailable", export disabled
- [ ] M-07 (Continue from M-03) Carry into exit; numbers match §3 (Senzu); switch to tiered mode; each step's explanation is understandable
- [ ] M-08 Disclaimer on first open and in the footer; feedback form link opens in a new tab; UI fully in English
- [ ] M-09 All text readable in dark mode; the theme switch System / Light / Dark works in all three positions (P1)
- [ ] M-10 Complete M-01 to M-03 on a phone (P1)
- [ ] M-11 Walk through from scratch with a 5-person roster you make up yourself; note where you get stuck
- [ ] M-12 〔v0.8〕 (Continue from M-02) Copy one chase message; undo one confirmation, then copy a query message and read it pasted into an email draft; the activity log shows each step just taken, and the exported CSV opens
- [ ] M-13 〔v0.8〕 (Continue from M-02) Mark one investor withdrawn, change the fee payer once, then reverse; the numbers and explanations at each step are understandable

## 6. Export formats
- Reconciliation ledger: `transaction_id, date, amount, payer, reference, status, investor_id, investor_name, decided_by(auto|person)`; v0.8 adds `withdrawn_on`
- Chase list: `investor_id, name, email, committed, received, difference, status`; from v0.8 `committed` is the effective amount due, and `committed_original, committed_adjustment, message` are added
- Activity log (v0.8): `seq, time, initials, event, investor_id, investor_name, transaction_id, amount, detail, currency`
- Closing allocation: `investor_id, name, scheme, received, invested, units, fee_<each fee name>, fees_total, refund, seis_eis_claimable_shares, seis_eis_claimable_amount, status`
- Exit distribution: `investor_id, name, capital, shares_display, distribution, profit, multiple_excl_entry_fees` (for reading only, not for re-import)
- **Export holdings** (re-importable): `investor_id, name, capital, shares_display, share_price`. On re-import only `capital` and `share_price` are used.
- Amounts are decimals without a currency symbol (e.g. `1234.56`); negative values keep a leading minus sign; file names include the currency (e.g. `allocation_GBP.csv`).
- Every export ends with a `currency` column holding the deal currency's ISO code (e.g. `GBP`) on each row; the column name is fixed and does not change with the currency (v0.7.5, decision 10). Exception (v0.8): the activity log writes on each row the currency **at the time of that event**.

## 7. Requirements traceability matrix

Note: this lists "which cases verify this requirement". An ID being present does not mean coverage is sufficient; that is judged by Codex review and owner acceptance (rule D4).

| Requirement | Tests |
|---|---|
| R-DEAL-01 | TC-DEAL-01, TC-DEAL-02, TC-DEAL-03, TC-IO-07, TC-IO-44 |
| R-DEAL-02 | TC-DEAL-01, TC-ALL-01, 05, 06, M-05 |
| R-DEAL-03 | TC-DEAL-01, TC-ALL-02, 03, 08, TC-REC-23 |
| R-DEAL-04 | TC-DEAL-01, TC-ALL-06, 07, 08, 10 |
| R-REC-01.1 | TC-IO-08, 09, 10, 13, 16, 20 |
| R-REC-01.2 | TC-REC-20, TC-IO-14 |
| R-REC-01.3 | TC-REC-55, 56, 57, E2E-10 |
| R-REC-02.1 | TC-IO-07, 08, 18, 19 |
| R-REC-02.2 | TC-REC-15, 16, 24, TC-IO-15 |
| R-REC-02.3 | TC-REC-17, TC-IO-18 |
| R-REC-02.4 | TC-IO-08, 15 |
| R-REC-03.1 | TC-REC-01, 03, 04, TC-IO-14 |
| R-REC-03.2 | TC-REC-02 |
| R-REC-04.1 | TC-REC-05, 11, 13, 25 |
| R-REC-04.2 | TC-REC-06, 07, 08 |
| R-REC-04.3 | TC-REC-05 |
| R-REC-04.4 | TC-REC-09, 10, 24 |
| R-REC-05 | TC-REC-14, 23 |
| R-REC-06 | TC-REC-18, 26, 58 |
| R-REC-07 | TC-REC-19 |
| R-REC-08 | TC-REC-21, 23, 29 |
| R-REC-09 | TC-REC-22, 27, TC-IO-11 |
| R-REC-10 | TC-REC-42, 43, 44, 45, 46, E2E-08, M-12 |
| R-REC-11 | TC-REC-47, 48, 49, 50, 51, 52, 53, 54, E2E-09, M-13 |
| R-REC-12 | TC-ALL-36, 37, E2E-09 |
| R-ALL-01 | TC-ALL-19, TC-IO-16 |
| R-ALL-02 | TC-ALL-11, 15, 19, 21 |
| R-ALL-03 | TC-ALL-07, 08, 21 |
| R-ALL-04.1 | TC-ALL-09 |
| R-ALL-04.2 | TC-ALL-10, M-04 |
| R-ALL-05 | TC-ALL-01, 06, 17, 22 |
| R-ALL-06 | TC-ALL-05, 25, §3 Amelia/David |
| R-ALL-07 | TC-ALL-15 |
| R-ALL-08 | TC-ALL-10, 13, 14 |
| R-ALL-09 | TC-ALL-18, 23 |
| R-ALL-10 | TC-ALL-20, 24, 30, 50, 52 |
| R-ALL-11 | E2E-01b, E2E-02b |
| R-ALL-12 | TC-ALL-31 to 49, 51, TC-IO-47, E2E-09, M-13 |
| R-DIS-01 | TC-DIS-21, 22, 23, 24, 26, TC-IO-17, E2E-01b |
| R-DIS-02 | TC-DIS-03, 08 |
| R-DIS-03 | TC-DIS-01, 04 ~ 08, 16, 20 |
| R-DIS-04 | TC-DIS-09, 10, 17, 18, 20 |
| R-DIS-05 | M-07 |
| R-DIS-06 | TC-DIS-01, 12, 15, 19 |
| R-DIS-07 | TC-DIS-13, 14, 20 |
| R-X-01 | E2E-05 |
| R-X-02 | E2E-03, 04, TC-X-04 |
| R-X-03 | E2E-06, M-08 |
| R-X-04 | TC-X-03, E2E-07, M-09, M-10 (P1) |
| R-X-05 | TC-X-01, TC-X-14, TC-X-15, M-08 |
| R-X-06 | TC-X-02, E2E-06 |
| R-X-07 | TC-ALL-50, 51, TC-DIS-32, E2E-02a, E2E-02b |
| R-X-08 | TC-X-05, 06, 07, 08, 09, 10, 13, 16, 17, 18, 19, E2E-08, M-12 |
| R-X-01.2 | TC-X-11, TC-X-12, TC-X-20, E2E-05 |
| R-X-01.3 | TC-X-21, 22, 23, E2E-10 |
