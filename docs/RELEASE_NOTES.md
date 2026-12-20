# Goten — Deal Calculations — release notes

Rule P9: only what is implemented, tested and deployed is listed. Each line names the requirement and the tests that cover it.

## v1.6.0 (2026-12-21): The built-in sample is now the Senzu Labs round, with a rewritten guided tour

- **New sample deal** (Test Plan §3, TC-S-01 to TC-S-12): **Senzu Labs round**, the same deal that Bulma and Trunks use. It has four investors, eight bank lines, a 2% lead fee on top of each commitment, a 5% platform fee paid by the lead, a £250,000 cap and a 2026-11-13 settlement date. After review (confirm b03 for Son Goku, mark b02 and b04 as not part of this deal), the reconciliation shows **£52,240.00** in scope, **£45,900.00** booked and **£6,340.00** not booked. The allocation wires £45,000.00 to the company and invoices the £2,250.00 platform fee to the lead. The exit at £180,000 gives the lead £26,700.00 of carry. The investor list, bank file and ledger behind it are in `fixtures/senzu/`, made by the app's own export functions. The previous sample, Northwind, is no longer in the app; the tests still use it, with its expected results unchanged.
- **Guided tour rewritten for the new sample** (guide v0.4): still 12 steps. Step 10 demonstrates a £30,000 cap and the scale-back and refunds it causes. The end card's "Try next" items are now: withdraw Krillin, have the company pay the 2% lead fee, and undo a confirmation.
- **Changing who pays a fee: the Apply button counts only money paid back** (R-ALL-12.3, TC-ALL-53). When a fee moves to the company or the lead, an investor who has not paid in full owes less but gets nothing back, so they are no longer counted as a refund. On the sample, moving the lead fee to the company shows "Apply: 0 top-ups totalling £0.00 · 3 refunds totalling £600.00".

Other calculations, rounding, import and export formats and saved data are unchanged. A sample saved by an earlier version stays as it was until the sample is loaded again.

Counts at release: 594 unit tests, 285 of 285 due test-plan cases, 44 end-to-end tests covering 14 of 14 planned end-to-end cases, 358 of 358 mutants caught (full run), the Python oracle's self-check 358 of 358 and 3,000 generated cases agreeing with it (the same generated set as in v1.5.0; the new R-ALL-12.3 refund count is checked by fixed cases, TC-ALL-53).

## v1.5.1 (2026-11-26): Fields no longer zoom the page on an iPhone, and the new drop-down menus match the others

From the first check on a real iPhone (Safari). On a touch screen, every field and drop-down menu now uses text of at least 16 pixels, so tapping a field no longer makes iOS zoom the page and leave it zoomed with the figures cut off at the right (R-X-04; E2E-07 in `e2e/phone.spec.ts`). The drop-down menus added in v1.5.0 (instrument, who pays the platform fee, own fee mode, refund only) now have the same height and arrow spacing as the other menus. Every figure on the phone matched the expected sample results.

Calculations, rounding, import and export formats and saved data are unchanged.

Counts at release: 551 unit tests, 272 of 272 due test-plan cases, 41 end-to-end tests covering 14 of 14 planned end-to-end cases (one new phone test), no mutant near the changed lines (style and class changes only; the full run of 336 was at v1.5.0), the Python oracle's self-check 282 of 282.

## v1.5.0 (2026-11-26): Each investor can have their own fee and carry, with a pro-rata platform fee and an allocation hand-off file

Requirements v0.9 (decision 16). Everything below is optional: a deal that uses none of it gives the same results, exports and saved figures as v1.4.2 (checked by keeping the v1.4.2 engines in the tests and comparing 3,000 random deals field by field).

- **Own fee terms per investor** (R-REC-13, C-ALL-0): an investor can have their own fee mode (on top of the investment or deducted from the wire) and one fee (a rate or a fixed amount), in place of the deal's investor-paid fees. Import them with the optional `own_fee_mode`, `own_fee_rate` and `own_fee_fixed` columns, or set them on the investor table. While a fee payer change is active, the people it covers cannot have their terms changed (reverse it first); terms added by import void it. Tests TC-J-02 to TC-J-07, TC-J-16 to TC-J-19, TC-J-29.
- **Pro-rata platform fee** (R-ALL-13, C-ALL-9b): a rate on the total invested, with an optional minimum, maximum and add-on rate above a threshold, paid by the investors (split pro rata by largest remainder), the lead or the company. Cash due no longer includes it. Tests TC-J-08 to TC-J-14, TC-J-17, TC-J-50, TC-J-53, TC-J-55, TC-J-57, TC-J-58, TC-J-60, TC-J-61.
- **Refunds and refund-only flags** (R-REC-14, C-REC-4, C-REC-9): an optional `refunded` column makes received amounts net of refunds; `refund_only` (`withdrawn` or `closed`) moves an investor's money to refunds and out of the allocation. Tests TC-J-20 to TC-J-28, TC-J-32.
- **Instruments** (R-DEAL-06, C-ALL-5): convertible and fund-unit rounds have no share price and no share counts; exports leave the share cells blank. Tests TC-J-15, TC-J-30.
- **Allocation hand-off file** (R-ALL-14, C-ALL-12): import a JSON request with every allocation input and export the result for the same request; any input edited after the import disables the export. Format `docs/formats/allocation-handoff-v1.md` (canonical JSON with a SHA-256 hash, shared test vectors). Nothing is sent anywhere. Tests TC-J-41 to TC-J-49, TC-J-51, TC-J-52, TC-J-56, TC-J-59, E2E-13.
- **Personal carry at exit** (R-DIS-08, R-DIS-09, C-DIS-8, C-DIS-9): each holding can carry its own rate; when rates differ, proceeds are split by amount invested and each investor's waterfall is worked out on their share, shown in a per-investor table. Carry can be split between named payees, with a payees CSV. Tests TC-J-33 to TC-J-40, TC-J-54, TC-J-62, E2E-12.

Saved data moves to schema 3; data saved by v1.4.x is read and converted with the new fields empty. Names can now be up to 256 characters. The reconciliation refund list names a refund-only flag as "Refund only".

Counts at release: 551 unit tests, 272 of 272 due test-plan cases, 40 end-to-end tests covering 14 of 14 planned end-to-end cases, the Python oracle's self-check 282 of 282 and 3,000 generated cases agreeing with it, 337 of 337 mutants caught (the full run of 336 on the merged milestone, and 1 added with a release check fix).

## v1.4.2 (2026-11-24): The sample deal is no longer labelled as fictional in the app

The app no longer says "fictional" on its own pages. The sample deal is now called **Northwind Robotics — Seed SPV** (it was "… (fictional sample)"), so chase messages and confirmations copied from the sample carry the shorter name. Loading the sample logs "sample deal". The first-visit card, the empty reconciliation page and the guided tour now say "sample" where they said "fictional". The disclaimer (not investment, tax or legal advice; not affiliated with any platform) is unchanged.

Calculations, rounding, import and export formats and saved data are unchanged. A sample saved by an earlier version keeps its old name until the sample is loaded again.

For contributors: `node scripts/mutation-check.mjs --since=main` runs only the mutants a change can affect (new mutants and those within 3 lines of a changed line), and `npm run mutation:patterns` checks in seconds that every mutant's pattern occurs exactly once (it runs in CI). Stopping a run puts the source back.

Counts at release: 466 unit tests, 210 of 210 due test-plan cases, 37 end-to-end tests covering 12 of 12 planned end-to-end cases, 4 of 4 affected mutants caught (the full mutation run is weekly), the Python oracle's self-check 180 of 180.

## v1.4.1 (2026-11-20): The reconciliation hint now says a receipt may have no suggested investor

The hint under the Reconciliation heading said that every receipt not booked automatically is a suggestion. A receipt can have no suggested investor at all: only investors who score 0.30 or more are suggested (C-REC-3), so a receipt whose payer, reference and amount match nobody well enough gets none. The hint now reads: "Everything else waits for you, with scored suggestions and reasons when there are any." The user guide adds that such a receipt shows **Not matched** (or **Needs review** if an earlier decision on it was set aside) and waits for a person.

Calculations, rounding, import and export formats and saved data are unchanged.

Counts at release: 466 unit tests, 210 of 210 due test-plan cases, 37 end-to-end tests covering 12 of 12 planned end-to-end cases, 17 of 17 mutants in the changed file caught (the full mutation run is weekly), the Python oracle's self-check 180 of 180.

## v1.4.0 (2026-11-12): Saved data now uses the Goten name, so data saved by earlier versions is not carried over

The last identifiers that carried the product's earlier name now say Goten. The browser storage keys are `goten:v1` (the deal and its activity log), `goten:theme` and `goten:tour`, and the package name is `goten` (Technical design §1, §9.1; R-X-02, R-X-04; the key tests in `src/state.test.ts` and `src/theme.test.ts`, E2E-04). **Data saved by an earlier version is not carried over:** a browser that used v1.3.1 or earlier at this address opens with an empty deal, the theme following the device and the tour at its start; entries under the earlier keys are not read and stay in the browser's storage until its site data is cleared. (The app's address also changed on 2026-11-12, and a browser keeps saved data per address.) There is no migration because the tool has had no users to migrate. Document titles, code comments and the oracle's description use the current name; records of releases up to v1.2.2 keep the name they were released under.

Calculations, rounding, import and export formats and the saved-data schema (version 2) are unchanged.

Checked on the release branch on 2026-11-12: 466 unit tests pass; all 210 test-plan cases due at M6 ran and passed; 12 of 12 end-to-end cases (37 tests); 301 of 301 deliberate code breakages caught (the full run, made in three parts on 2026-11-12; three were added for the renamed keys); the Python oracle's self-check 180 of 180, and the TypeScript engines agree with it on 1,800 generated cases.

## v1.3.1 (2026-11-10): Tour end card, theme switch and exit waterfall steps fit a phone screen

Phone-width fixes from a real-phone check. The guided tour's end card now shows **Keep exploring the sample**, **Clear and start my own deal** and **Replay tour** under its title without scrolling, folds to one line (**Tour finished · Show**), closes with Esc, and leaves room for a browser toolbar at the bottom of the screen (05_GUIDED_TOUR §4; E2E-05). At 600px and narrower, the System / Light / Dark choice moves to the foot of the page with 44px buttons, the breadcrumb is hidden, and **Load sample deal** sits with the tour and clear buttons; wider screens are unchanged (R-X-04; E2E-07). On the exit page, each waterfall step's reason sits under its name on a phone instead of in a cut-off **Why** column (E2E-07). Calculations, import and export formats, and saved data are unchanged.

Counts at release: 464 unit tests, 210 of 210 due test-plan cases, 37 end-to-end tests covering 12 of 12 planned end-to-end cases, 36 of 36 mutants in the changed files caught (the full mutation run is weekly), the Python oracle's self-check 180 of 180.

## v1.3.0 (2026-11-10): Out-of-date pages no longer let you copy or export old figures

Pages marked **out of date** no longer pass on old figures. On the allocation page, **Copy closing confirmation**, **Export allocation CSV** and **Hand off to exit distribution** are disabled until you hand off again, and the page says why; on the exit page, **Export holdings CSV** and **Export distribution CSV** are disabled while the holdings or the allocation behind them are out of date (R-X-07; TC-ALL-50, TC-DIS-32).

After a fee payer change, the allocation page shows no result, refund list or confirmation until you hand off again, because those figures would mix the new fee table with the old investor amounts (R-ALL-12.3, C-ALL-11; TC-ALL-51).

Bank lines marked **Not part of this deal** no longer get the "unmatched for N days" reminder; undoing the mark brings it back, and the money still counts as not booked (R-REC-06, C-REC-5; TC-REC-58). The "Copied to the clipboard." message goes once the confirmation can no longer be copied or has changed (R-ALL-10; TC-ALL-52), and the settings-changed reminder no longer points to a preview that is not there.

Calculations, rounding, import and export formats, and saved data are unchanged.

## v1.2.5 (2026-11-09): Loading the sample deal or importing investors asks before you lose work

Two actions that can lose work now ask first. **Load sample deal** asks before replacing a deal that has anything to lose (R-X-01.3; TC-X-21, TC-X-22, TC-X-23). Importing an investor list says how many confirmed decisions, withdrawal marks and fee payer adjustments it would void, and offers **Import anyway** or **Cancel** (R-REC-01.3; TC-REC-56, TC-REC-57). Calculations, import and export formats, and saved data are unchanged.

## v1.2.4 (2026-11-07): Send feedback through a form instead of email

The footer's feedback link now opens a feedback form in a new tab, and the app no longer shows an email address (R-X-06; TC-X-02, E2E-06). Calculations, import and export formats, and saved data are unchanged.

## v1.2.3 (2026-11-04): New name: Goten — Deal Calculations

**Goten — Deal Calculations**, part of Vegeta. The app heading, breadcrumb, browser title and description, feedback email subject (R-X-06), and current product introduction use the confirmed product name. Tests: TC-X-02 and P6 branding/breadcrumb checks; existing end-to-end persistence, privacy, reconciliation, allocation and distribution cases.

The application address, package name, saved-data keys, schemas, import/export formats and calculations are unchanged. Existing browser data, theme and tour progress remain readable. Historical release records retain their original product names.

## v1.2.2 (2026-10-28): The message text box and the withdraw form fit a phone screen

Live at https://deal-ops-toolkit.vercel.app (build `index-tN1Qq31h.js`). The tag `v1.2.2` and the release commit `b5bf8f1` are in the private development repository. Production smoke test on 2026-10-28: the sample deal's figures match Test Plan §3; at phone width the copy box and the withdraw form open wholly on screen; 12 requests, all same-origin GETs without bodies or query strings; no console errors; the security headers match `vercel.json` (Tech Design §4).

A small fix for phone-width screens (PR #34 in the private development repository). No calculation, money decision, export column or saved-data format changed. Checked on `main` on 2026-10-28: all 199 test-plan cases due at M6 ran and passed; 11 of 11 end-to-end cases (32 tests); the deliberate code breakages in the changed files 18 of 18 caught (the full run was skipped at the owner's choice, as no calculation code changed); the Python oracle's self-check 178 of 178.

**Phone-width screens** (R-X-04)
- When the clipboard is unavailable, the chase or query text box is brought wholly on screen before it is selected; before, on a phone it could sit partly off the right edge of the investors table.
- The withdraw form fits the screen and appears at once, with the consent box ready to tick; before, it was wider than a phone screen and scrolled into place over about half a second.
- Test: E2E-09 (375px).

## v1.2.1 (2026-10-28): Reworded chase message for investors who have already paid

Live at https://deal-ops-toolkit.vercel.app (build `index-bxRVcwES.js`). The tag `v1.2.1` and the release commit `e19b640` are in the private development repository. Production smoke test on 2026-10-28: the sample deal's figures match Test Plan §3; the copied chase message carries the new wording word for word; withdrawing an investor and changing then reversing who pays the platform fee work as before; 12 requests, all same-origin GETs without bodies or query strings; no console errors; the security headers match `vercel.json` (Tech Design §4).

A wording change (PRD v0.8.2; PR #32 in the private development repository). No calculation, money decision, export column or saved-data format changed. Checked on `main` on 2026-10-28: 420 unit tests pass; all 199 test-plan cases due at M6 ran and passed; 11 of 11 end-to-end cases (31 tests); 267 of 267 deliberate code breakages caught; the Python oracle's self-check 178 of 178, and the TypeScript engines agree with it on 1,800 generated cases.

**Chase message** (R-REC-10, C-REC-8 template A)
- The paragraph for investors who have already paid now reads: "If you have already sent this payment, please ask your bank for the MT103 (or equivalent) for the transfer, showing its UETR, and send it to us so we can trace the payment." The Reconciliation hint says the message asks anyone who has already paid to send the bank's MT103 / UETR.
- Tests: TC-REC-42, TC-REC-43, TC-X-14, E2E-08.

## v1.2.0 (2026-10-27): Chase messages, an activity log, withdrawals and fee payer changes

Live at https://deal-ops-toolkit.vercel.app (build `index-fWQP9R2X.js`). The tag `v1.2.0` and the release commit `69f211a` are in the private development repository. Production smoke test on 2026-10-27: the sample deal's figures match Test Plan §3 (reconciliation, allocation and exit); copying a chase message, withdrawing an investor and changing then reversing who pays the platform fee work as checked before release; 12 requests, all same-origin GETs without bodies or query strings; no console errors; the security headers match `vercel.json` (Tech Design §4).

M5 and M6 (PRD v0.8 and v0.8.1; PRs #24 and #27 in the private development repository). No existing calculation rule changed. Checked on `main` on 2026-10-27: 420 unit tests pass; all 199 test-plan cases due at M6 ran and passed; 11 of 11 end-to-end cases (31 tests); 264 of 265 deliberate code breakages caught, the remaining one on redundant code that was then removed (re-run 5 of 5); the Python oracle's self-check 178 of 178, and the TypeScript engines agree with it on 1,800 generated cases.

**Messages to investors** (R-REC-10)
- "Copy message" next to each investor who is short or has not paid copies a chase email (with what to ask the bank for: the MT103 and its UETR); the chase list CSV has the same text in a `message` column.
- "Copy query" next to each suggested investor for an unmatched receipt copies a question with only the date, the amount and the currency — never the payer, the bank reference or the transaction ID.
- Nothing is sent: the text is copied for you to send; without a clipboard it is shown selected for copying by hand.
- Tests: TC-REC-42 to TC-REC-46, E2E-08.

**Activity log** (R-X-08)
- A read-only "Activity log" page: imports, every decision, voided decisions, hand-offs, copies, withdrawals, fee payer changes and exports, newest first, with your initials if you set them; export as CSV.
- Up to 5,000 entries; a reminder to export from 4,000; when the browser's storage is full the oldest entries go first so the deal data is kept, and the page says how many were removed before export.
- Tests: TC-X-05 to TC-X-11, TC-X-16 to TC-X-19.

**Withdrawal before closing** (R-REC-11, C-REC-7)
- Mark an investor withdrawn with their written consent and a date; it can be undone. They are not chased and not carried into the allocation; everything they paid is listed to refund, and the closing confirmation lists them under "Withdrawn before closing (refund in full)". The ledger CSV gains `withdrawn_on`.
- Tests: TC-REC-47 to TC-REC-54, TC-IO-47, E2E-09.

**Changing who pays a percentage fee before closing** (R-ALL-12, R-REC-12, C-ALL-10, C-ALL-11)
- A panel previews each investor's new amount due so that their investment stays the same, with the top-ups and refunds it causes and the consent the new payer needs; applying it records an adjustment beside the investor list (the list itself is not changed) and can be reversed in one step. Reconciliation, the chase list (with `committed_original` and `committed_adjustment`) and refunds use the adjusted amounts.
- Edits that no longer fit an adjustment void it for good and say so; a change of allocation settings brings a reminder and a re-check. While a change is active, the deal currency is locked until it is reversed (decision 12).
- Tests: TC-ALL-31 to TC-ALL-49, TC-REC-53, TC-REC-54, E2E-09.

**Guided tour** (R-X-01.2): still 12 steps; step 6 mentions "Copy message"; the end card points to the Activity log and offers three things to try next, each with "Take me to it" (TC-X-11, TC-X-12, TC-X-20, E2E-05).

**Saved data:** this version saves in a new format (schema 2) and reads saves from v1.1.x. Earlier versions cannot read the new format: going back to v1.1.x would start from an empty page (Tech Design §9.7).

## v1.1.1 (2026-10-23): The page tells you when your changes are not being saved

Live at https://deal-ops-toolkit.vercel.app (build `index-CZaWFdNy.js`). The tag `v1.1.1` and the release commit `8734580` are in the private development repository. Production smoke test on 2026-10-23: the sample deal's figures match Test Plan §3 (reconciliation, allocation and exit); the save-status region is present and empty while saving works; 7 requests, all same-origin GETs without bodies or query strings; no console errors; the security headers read from the production URL match `vercel.json` (Tech Design §4).

A fix found while preparing the next version (PR #18 in the private development repository; PRD v0.7.6). The tag `v1.1.1` and the release commit `8734580` are in the private development repository. No calculation rule or figure changed. Checked on `main` on 2026-10-23: 287 unit tests pass; all 150 test-plan cases due at M4 ran and passed; 9 of 9 end-to-end cases (27 tests); 141 of 141 deliberate code breakages caught; the Python oracle's self-check 139 of 139.

**Saving in the browser** (R-X-02, TC-X-04)
- When the browser's storage for the page is full, the page now says so: "This browser's storage for this page is full, so your latest changes are not being saved. Export what you need before you close the page." Before, it wrongly said storage was blocked.
- When the browser refuses storage altogether (for example when site data is blocked), the page now says "storage is blocked". Before, it said nothing, so the data looked saved but was gone when the page closed.
- The message is announced by screen readers.

## v1.1.0 (2026-10-21): Deal currency on every amount, and a light or dark theme

Live at https://deal-ops-toolkit.vercel.app (build `index-DLntVfU4.js`). The tag `v1.1.0` and the release commit `d588b56` are in the private development repository. Production smoke test on 2026-10-21: the sample deal's figures match Test Plan §3 and the confirmation names `Currency: GBP`; a Dark choice survives a reload; 12 requests, all same-origin GETs without bodies or query strings; no console errors; the security headers match Tech Design §4.

Changes since v1.0.0 after the owner's review of the live site (PR #11 in the private development repository; PRD v0.7.4 and v0.7.5). No calculation rule or figure changed. Checked on `main` on 2026-10-21: 284 unit tests pass; all 149 test-plan cases due at M4 ran and passed; 9 of 9 end-to-end cases (27 tests); 131 of 131 deliberate code breakages caught; the Python oracle's self-check 139 of 139.

**Currency** (R-DEAL-01, R-ALL-10, I-01, I-03, §5.5; decision 10)
- Every money field names the deal currency (£ / € / US$), also for screen readers; US dollars are shown as US$, and `$` or `US$` is accepted on input.
- Changing the currency converts nothing: the page says so, and when amounts exist it asks first, giving how many amounts will be recorded in the new currency.
- Every CSV export ends with a `currency` column (ISO code on each row); imports accept an optional `currency` column and refuse a different currency.
- The closing confirmation names the currency code; import messages say which currency the amounts were read in; share prices accept thousands commas.
- Tests: TC-IO-44, TC-IO-45, TC-IO-46, TC-DEAL-03, TC-ALL-30.

**Appearance and interaction** (R-X-04, R-X-05; decision 9)
- A System / Light / Dark switch, following the device by default and kept only in this browser; "Clear all data" returns it to System. Printing stays black on white in every theme (TC-X-03, E2E-07).
- Glossary explanations open under their "?" without splitting the sentence, close with Esc, a click elsewhere or moving focus away, and stay inside the window on a phone (TC-X-01, E2E-01b).
- The "Clear all data" confirmation fits the sidebar and takes keyboard focus (E2E-04); one arrow style for every select, with the native arrow in high-contrast mode; fee placeholders that do not look like values; fields in a row line up.

## v1.0.0 (2026-10-20): First release: reconciliation, closing allocation and exit distribution

Live at https://deal-ops-toolkit.vercel.app (build `index-Dav9BeIm.js`). The tag `v1.0.0` and the release commit `d54c903` are in the private development repository; the public repository is a snapshot of that release. Checked on the release commit on 2026-10-20: 271 unit tests pass; all 143 test-plan cases due at M4 ran and passed (the other 5 IDs were removed in PRD v0.7); 9 of 9 end-to-end cases (22 tests); 107 of 107 deliberate code breakages caught by the tests; the Python oracle's self-check 139 of 139. Production smoke test: the sample deal's figures match Test Plan §3, only same-origin static files are requested, and the security headers match Tech Design §4.

A browser tool for SPV deal operations: payment reconciliation → closing allocation → exit distribution. Deal data is processed in the browser and never sent by the app.

**Payment reconciliation** (R-REC-01..09)
- Import investors and bank statements by paste, CSV file or table editing; append or replace statements, with duplicate and conflict detection. Imports are all-or-nothing, and every error is listed with its row and column.
- A receipt is booked automatically only when its bank reference contains exactly one investor's payment reference. Everything else is a suggestion with a score and reasons, and a person confirms, assigns, rejects or undoes it.
- Changing or deleting a line or an investor voids the decisions made on it.
- Per-investor status (paid, underpaid, overpaid, not paid); unmatched-receipt reminders; ledger and chase-list CSV exports.
- Tests: TC-IO-*, TC-REC-*, TC-IO-20, E2E-01a, E2E-02a.

**Closing allocation** (R-ALL-01..11)
- Covers the share price, round cap, investor / company / lead fees (percentage or fixed), the minimum commitment, and pro-rata scale-back.
- Fractional shares through the nominee.
- S/EIS whole-share estimates, with the not-claimable remainder flagged.
- Blockers ("Can't close yet") with the investors named.
- A closing confirmation to copy, including over-payment refunds, and a CSV export.
- Tests: TC-ALL-*, TC-ALL-24, E2E-01a.

**Exit distribution** (R-DIS-01..07)
- Holdings handed off from the allocation, or imported and edited.
- Fixed carry with an optional compounding hurdle and catch-up, or tiered carry.
- A step-by-step waterfall with the reason for each step.
- Per-investor distribution, profit and multiple.
- A shortfall is shown when exit costs exceed proceeds.
- CSV exports.
- Tests: TC-DIS-*, TC-DIS-21, E2E-01b, E2E-02b.

**Throughout**
- Hand-offs between modules are snapshots; changes upstream mark the downstream module "out of date" (R-X-07).
- Every figure comes from exact integer arithmetic and is cross-checked against an independent Python implementation, which agrees on the hand-calculated cases and on 1,100 generated cases (400 allocations, 400 waterfalls, 300 reconciliations).
- A 3-minute guided tour on a fictional deal (R-X-01, E2E-05).
- First-open disclaimer, glossary of terms, feedback by email, local saving with a confirmed "Clear all data" (R-X-02, R-X-03, R-X-05, R-X-06; E2E-03, E2E-04, E2E-06).
- Security headers and a strict content security policy; the app makes no network requests of its own (E2E-03).
- Light and dark appearance that follows the device setting, open-licensed fonts served by the site itself, and a layout that works on a phone (E2E-07); print shows the page content only.
- List sections stay open after an import or a first row added by hand, so the result is visible; an import message disappears once the list is replaced by something else.

**Not in this release:** money movement, bank connections, legal documents, KYC/AML, tax filings, multi-currency within a deal, staged contributions or prior distributions in the exit, investor-specific carry terms, management fees, VAT (PRD §2.2).
