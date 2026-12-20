# Review summary

How each stage of Goten — Deal Calculations (called Deal Ops Toolkit until v1.2.2) was reviewed before it was accepted, written on 2026-10-20 at release v1.0.0, updated on 2026-10-21 at release v1.1.0, on 2026-10-26 for release v1.1.1, on 2026-10-27 for release v1.2.0, on 2026-10-28 for releases v1.2.1 and v1.2.2, on 2026-11-11 for releases v1.2.3 to v1.3.1, on 2026-11-12 for v1.4.0, on 2026-11-26 for v1.5.0, and on 2026-12-21 for v1.6.0. The raw review output and the item-by-item triage notes stay in the private development repository; this summary replaces them in the public one. It is brought up to date at minor releases, not at every patch release.

## How a review works

- **Docs first.** The requirements (`docs/en/01_PRD.md`), technical design, rules and test plan were reviewed and signed off before the build began.
- **One pull request per milestone**, with automated checks: type check, lint, unit tests, a check that every test-plan case due at that milestone ran and passed, the independent Python oracle, a production build and, from M2, end-to-end browser tests.
- **Self-test gate.** After the first code review (M1, round 1), a self-test gate runs before the first Codex review of each pull request, and before every M1 round from round 2: rule-by-rule comparison with the code, hostile inputs, mutation testing (each deliberate breakage must be caught by a test), and a fresh-context reviewer agent that uses the same prompt as Codex. Its findings are fixed first. Later rounds re-run the tests and the mutation check on the fixes.
- **Codex cross-review** until it returns `READY`, or `READY AFTER FIXES` with the fixes applied. Verdicts: `REWORK` (fix and review again), `READY AFTER FIXES` (fix; a further round is optional, and was run when the fixes were substantial), `READY`.
- **From 2026-10-30**, small changes that touch only styles, copy or docs skip Codex and get the self-test gate only.
- **From 2026-11-09, risk levels.** Each change is graded first. Low (copy, style, docs): self-test and CI. Medium: one fresh-context review. High (calculations, money, rounding, import and export formats, user docs about money): a fresh-context review and Codex, plan and code reviewed separately. A round with no new blocker or major ends the review; normally at most two plan and two code rounds run (more needs the owner's OK), after which only the fixed parts are re-checked. Codex's verdicts are `READY`, `READY AFTER FIXES` and `NOT READY`. A pull request now mutates only the files it changes; the full mutation run is weekly in CI, and runs before a release when calculation, rounding or import and export rules or formats change.
- **Owner acceptance** before merge; production deploys only from the public repository's `release` branch, fast-forwarded to the checked commit after the release gate (G3) and the owner's explicit OK.

## Stages

| Stage | Codex rounds | Verdicts, in order | Self-test reviews |
|---|---|---|---|
| G0/G1 requirements and design | 6 | REWORK, REWORK, REWORK, REWORK, READY AFTER FIXES, READY AFTER FIXES | — (the gate was introduced in M1) |
| M1 calculation engines | 4 | REWORK, REWORK, REWORK, READY AFTER FIXES | 3 (from round 2 on) |
| M2 reconciliation and allocation screens | 6 | REWORK ×5, READY | 1 |
| M3 exit distribution screen and guided tour | 4 | READY AFTER FIXES ×3, READY | 1 |
| M4 release preparation and visual refresh | 1 | READY AFTER FIXES | 1 |
| G3 release fixes | 1 | READY AFTER FIXES | 1 |
| Post-release improvements (v1.1.0) | 1 | READY AFTER FIXES | 1 |
| Save-failure message fix (v1.1.1) | 1 | READY | 1 |
| v0.8 requirements: chase and query messages, activity log, withdrawal, fee payer change | 3 | READY AFTER FIXES ×3 | 1 |
| M5 chase and query messages, activity log (v1.2.0) | 5 | READY AFTER FIXES ×5 | 1 |
| M6 withdrawal before closing, changing who pays a fee (v1.2.0) | 10 | READY AFTER FIXES ×9, READY | 2 (in parallel, half the checklist each) |
| Generic wording of the chase message (v1.2.1) | 1 | READY AFTER FIXES | 1 |
| Phone-width copy box and withdraw form (v1.2.2) | 2 | READY AFTER FIXES, READY | 1 |
| Renaming to Goten (v1.2.3) | — (copy only) | — | — (self-check by the working session only) |
| Feedback form link instead of an email address (v1.2.4) | — (link and copy only) | — | 1 |
| User guide (with v1.2.5) | 1 | NOT READY (fixes applied; no second round under the risk rules) | 1 |
| Confirmations before loading the sample or importing an investor list (v1.2.5) | 1 | READY | 1 |
| Out-of-date pages, held-back figures and reminders: plan (v1.3.0) | 1 | READY AFTER FIXES | 1 |
| Same: code (v1.3.0) | 2 | READY AFTER FIXES ×2 (the planned two rounds were reached; the last fix was not reviewed again) | 1 |
| Phone layout: tour end card, theme choice, waterfall reasons (v1.3.1) | — (layout only) | — | 1 |
| Storage keys and package renamed to Goten (v1.4.0) | — (medium risk: one fresh reviewer, no Codex round) | — | 1 |
| v0.9 requirements, design, test plan and hand-off format: own fee terms, platform fee, refunds, hand-off file, personal carry | 5 (two on the requirements, then three on all the documents; the third with the owner's OK) | READY AFTER FIXES ×5 | 2 |
| M7 own terms, platform fee, refunds, hand-off file, personal carry (v1.5.0) | 3 (the third, narrowed, with the owner's OK) | READY AFTER FIXES ×3 | 1 |
| Hand-off format wording: every participant needs a name (docs only, with v1.6.0) | 1 | READY | 1 |
| M8 Senzu Labs round as the sample, rewritten tour, fee payer Apply counts only refunds (v1.6.0) | 2 | READY AFTER FIXES ×2 | 1 |
| Two more frozen what-ifs of the sample, escrow and a link with no cash fee (with v1.6.0) | 2 | READY AFTER FIXES, READY | 1 |
| **Total** | **63** | | |

One further M4 Codex run stopped at the review service's usage limit without output. It is not counted; the review was run again. In M5, while Codex was at its usage limit, a fresh-context reviewer agent ran round 5 as a stopgap; Codex then re-ran round 5 and only that run is counted.

## What the reviews found and what changed

**G0/G1 requirements and design (6 rounds).** Round 1 found 6 must-fix, 14 important and 4 minor issues; by round 5 only 2 minor remained, and round 6 checked the v0.7 scope reduction. Examples: a payment reference matched as a substring could book money to the wrong investor; several fixed fees merged and then split could no longer be traced line by line; invalid input could still produce a result; "no result when a check fails" contradicted "a review queue needs the result"; using nominee share counts truncated to six decimal places as distribution weights misallocated money; CSV headers did not check the currency. All were fixed in the documents before the build.

**M1 calculation engines (4 rounds).** Examples: a hurdle of exactly half a penny was rounded away (in both the app and the oracle); a fee whose ID was `__proto__` disappeared; a decision made on a line that later changed came back as an automatic booking; CSV rows with extra cells were silently truncated, so a malformed amount could become a different valid amount; a transaction ID with spaces could book the same payment twice; a non-breaking space at the end of a reference was trimmed and caused a wrong booking; results depended on the runtime's Unicode version. After round 1 the owner added the self-test gate, so that Codex confirms rather than finds problems first. Every finding has a regression test.

**M2 reconciliation and allocation screens (6 rounds).** None of the findings was a wrong calculation. All were cases where the figure on screen could differ from what was saved, handed on or exported. Examples: pasted text survived "Clear all data"; a set-aside decision came back when the data was changed back; renaming an investor removed an over-payment refund; a file read finishing after "Clear all data" restored the data; an edit still being typed was ignored by copy and export; a pending edit was written into another investor's row after the table was replaced; an edit made while a slow file loaded was overwritten. Each has a regression test and a mutant.

**M3 exit distribution and guided tour (4 rounds).** None was a calculation error. Most concerned the tour; others concerned holdings export validation and tier editing. Some tour entry points (start, restart, chapter jump, resume, replay, the first-visit button) could replace a person's own data with the sample without a warning, and the step-10 demonstration cap was not always put back after a reload, an exit or the person's own edit. Card texts that disagreed with the screen were also corrected. Each has a regression test and a mutant. A guided-tour design review cut the tour from 16 to 12 steps before it was built.

**M4 release preparation and visual refresh (1 round).** The visual refresh followed a design proposal approved by the owner. The self-test reviewer found one important issue (the "Clear everything" confirmation button was nearly invisible on wide screens) and four minor ones. Codex found one minor issue: some guided-tour buttons were under 44 px tall on phones. A walk through the manual checklist on the preview then found summary figures overflowing their cards and dates and names wrapping in tables. All were fixed. Four layout fixes were verified by restoring the defect and seeing an end-to-end test fail; the other changes were checked through code or visual inspection.

**G3 release fixes (1 round).** The release check's manual case M-11 (a five-investor deal built from scratch) found three usability problems: an import message hidden by a section that folded itself, the open module tab cut off on phones, and no starting hint on an empty allocation. The self-test reviewer found that adding the first row by hand still folded the section; Codex found that the first fix moved keyboard focus away from the import button. A second walk through the checklist found an import message that stayed on screen after the sample replaced the list. All were fixed with tests.

**Post-release improvements, v1.1.0 (1 round).** The owner reviewed the live site and asked for interface fixes, a light/dark switch and, after a review of common practice, professional currency handling (no conversion on a change of currency, the currency named in labels, exports and the closing confirmation). The self-test reviewer found one important issue (printing from dark mode gave light text on white) and five minor ones (keyboard focus around two confirmations, explanations opened from the keyboard, a click on an explanation inside a label changing a radio choice, an incomplete count in the currency confirmation, high-contrast mode). Codex found three minor ones (Esc in Safari, the currency not heard by screen readers, focus in the currency confirmation). All were fixed with tests; the label-click fix is proven by an end-to-end test because the unit-test environment does not model label clicks. No calculation rule or figure changed.

**Save-failure message fix, v1.1.1 (1 round).** While preparing the next version, the save message was found to name the wrong cause: a full browser store said "storage is blocked", and a browser that refused storage outright showed nothing. The fix tells the two apart and puts the message where screen readers announce it. The self-test reviewer found the silent case (storage refused as soon as it is read) and the missing announcement; Codex returned READY and suggested three more tests, which were added.

**v0.8 requirements (3 rounds).** Two areas, chasing payments and changes before closing, led to four additions that need no operator-held data: copy-only chase and payment-query messages, a local activity log, withdrawal before closing, and changing who pays a percentage fee before closing. Three research agents first looked at how SPV platforms, payment and accounting software and UK client-money rules handle these, and the owner chose from the recommendations: a fee payer change is an adjustment that leaves the original cash due untouched and can be reversed in one step, and the log holds 5,000 entries, asking for an export from 80%. A fresh-context review found 14 items and three Codex rounds 10, 7 and 2, all fixed in the documents before the build; the independent oracle was extended from the new wording only.

**M5 chase and query messages, activity log (5 rounds).** None was a calculation error; all were about the activity log staying true to what happened, mostly with damaged saves or overlapping timing. Examples: one empty log entry made the whole deal unreadable on reload; a copy finishing after "Clear all data" wrote a name back into the log; a quote in a transaction ID crashed the page; trimming the log when storage was full lost newer entries. In round 4 three patches were replaced by simpler designs instead of being patched again. Each has a regression test and a mutant.

**M6 withdrawal before closing, changing who pays a fee (10 rounds).** The major findings were of one kind: a consent, adjustment, withdrawal mark or refund staying attached after the person or fee it was given for had changed — for example a ticked consent carrying over to a different person imported under the same ID, or a settings re-check skipping an investor who was withdrawn and reinstated. The early self-test did not look for that kind on purpose, so Codex found them one by one; in round 6 every path of the kind was fixed at its cause (duplicate IDs void, the same checks run when a save is loaded, and a second check at calculation time). Round 10 returned READY. While building, the owner made decision 12: the deal currency is locked while a fee payer change is active. Every finding has a test and a mutant.

**User guide and confirmations, v1.2.5.** The fresh reviewer found 1 blocker, 3 major and 5 minor issues in the first user guide and Codex 1 blocker, 2 major and 1 minor; all were checked against the code and fixed. Two of them were product issues: loading the sample deal replaced a person's data without a warning, and a re-import could void decisions already made. Both became confirmations in v1.2.5; the reviewer found one major issue there (an earlier import warning stayed after a new attempt), which was fixed, and one minor one that was left as is; Codex returned READY.

**Out-of-date pages, v1.3.0.** After a fee payer change and before the allocation was handed on again, the allocation page mixed the new fee table with the old investor amounts. The fix hides figures until the hand-off; a page that is out of date cannot be copied, exported or handed on, and the tour cannot carry old figures or skip a pending edit. The independent oracle was updated from the new requirement wording by a separate agent. Known limits kept: a copy that is in progress for a few milliseconds while a value changes and changes back may show the old message; a blocked "Do this for me" does not say why; an investor list imported directly does not mark the allocation as out of date.

**Phone layout, v1.3.1.** From the owner's phone screenshots. The reviewer found only minor issues (focus after rotating the phone, printing the theme choice, Esc, the screen's safe area, test gaps, docs); six were fixed.

**Senzu sample, v1.6.0 (2 rounds, then 2 for two more what-ifs).** The built-in sample became the deal the other modules use; every figure was worked out again by the oracle, which a separate agent extended from the requirements and test plan alone. No calculation error was found. The fresh reviewer found 5 issues and Codex 11 (2 major: "Do this for me" in the tour could act on an automatically booked receipt in a way the page does not allow, and one tour test had stopped testing anything on the new sample), all in what the tour cards said after a person edits the data; all were fixed. For the two what-ifs, the major finding was that the tests did not pin the intermediate steps of the escrow example; they now do.

## Counts at release

From the release commit on 2026-10-20: 271 unit tests pass; all 143 test-plan cases due at release ran and passed (the other 5 IDs were removed in PRD v0.7); 22 end-to-end tests pass, covering all 9 planned end-to-end cases; 107 of 107 deliberate breakages are caught; the Python oracle passes its own 139 checks and agrees with the app field by field on the hand-calculated cases and on 1,100 generated cases.

From `main` on 2026-10-21, released as v1.1.0: 284 unit tests pass; all 149 test-plan cases due ran and passed; 27 end-to-end tests pass, covering all 9 planned end-to-end cases; 131 of 131 deliberate breakages are caught; the oracle's self-check passes 139 of 139.

From `main` on 2026-10-23, released as v1.1.1: 287 unit tests pass; all 150 test-plan cases due ran and passed; 27 end-to-end tests pass, covering all 9 planned end-to-end cases; 141 of 141 deliberate breakages are caught; the oracle's self-check passes 139 of 139.

From `main` on 2026-10-27, released as v1.2.0: 420 unit tests pass; all 199 test-plan cases due ran and passed; 31 end-to-end tests pass, covering all 11 planned end-to-end cases; 265 of 265 deliberate breakages are caught (one equivalent mutant on redundant code; the code was removed and the mutant pointed at the check that matters); the oracle's self-check passes 178 of 178 and it agrees with the app on the hand-calculated cases and on 1,800 generated cases.

From `main` on 2026-10-28, released as v1.2.1: the same counts, with 267 of 267 deliberate breakages caught (two added for the new wording).

Released as v1.2.2 on 2026-10-28: 32 end-to-end tests (a new one at phone width); the deliberate breakages of the changed files 18 of 18 caught; the full run was skipped at the owner's choice, as no calculation code changed.

Released as v1.2.3 on 2026-11-04 and v1.2.4 on 2026-11-07: 420 unit tests; all 199 test-plan cases due ran and passed; 32 end-to-end tests; 267 of 267 deliberate breakages caught; the oracle's self-check passes 178 of 178.

Released as v1.2.5 on 2026-11-09: 445 unit tests; all 205 cases due ran and passed; 33 end-to-end tests; the deliberate breakages of the changed files 167 of 167 caught.

Released as v1.3.0 and v1.3.1 on 2026-11-10: 464 unit tests; all 210 cases due ran and passed; 33 and then 37 end-to-end tests; the deliberate breakages of the changed files all caught (two that survived at first were given tests); the oracle's self-check passes 180 of 180.

Checked on 2026-11-12 for v1.4.0: 466 unit tests; all 210 cases due ran and passed; 37 end-to-end tests covering all 12 planned end-to-end cases; 301 of 301 deliberate breakages caught (the full run; three added for the renamed keys); the oracle's self-check passes 180 of 180 and it agrees with the app on the hand-calculated cases and on 1,800 generated cases.

Checked on 2026-11-26 for v1.5.0: 551 unit tests; all 272 cases due ran and passed; 40 end-to-end tests covering all 14 planned end-to-end cases; 337 of 337 deliberate breakages caught (the full run of 336, and 1 added with a fix from the release check); the oracle, extended for v0.9 by a separate agent that never reads the app's code, passes its self-check 282 of 282 and agrees with the app on 3,000 generated cases. A deal that uses none of the v0.9 inputs gives the same results as v1.4.2 on 3,000 random deals. None of the three code review rounds found a calculation error; their major findings were in the interface's handling of edits during an active fee payer change, files still being read when the data changed, and restoring saved data.

Checked on 2026-12-21 for v1.6.0: 594 unit tests; all 285 cases due ran and passed; 44 end-to-end tests covering all 14 planned end-to-end cases; 358 of 358 deliberate breakages caught (the full run, as the fee payer rule changed); the oracle's self-check passes 358 of 358.
