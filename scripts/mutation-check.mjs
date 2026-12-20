// Self-test gate (Rules §3, step "测试有效性"): break the code on purpose; a test must fail every time.
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import { occurrenceProblems, parseDiff, parseMutants, selectSince } from './mutation-select.mjs'

const MUTANTS = [
  ['src/lib/money.ts', 'return 2n * r >= D ? q + 1n : q', 'return 2n * r > D ? q + 1n : q', 'half-up becomes half-down'],
  // Not listed: `if (W[i] > 0n)` → `>= 0n` in splitProRata is an equivalent mutant. While pennies remain,
  // some positive weight always has a larger remainder than any zero weight, so the result cannot change.
  ['src/lib/money.ts', '(rem[i] === rem[j] ? i - j :', '(rem[i] === rem[j] ? j - i :', 'ties go to the later row'],
  ['src/lib/money.ts', 'return 2n * r >= den ? q + 1n : q\n}', 'return q\n}', 'hurdle truncates'],
  [
    'src/lib/allocation.ts',
    "mulDivN(v.received - F, 10_000 - p, 10_000, 'floor')",
    "mulDivN(v.received - F, 10_000 - p, 10_000, 'halfUp')",
    'M rounded instead of floored',
  ],
  [
    'src/lib/allocation.ts',
    "return commitment < minimum ? 'below-minimum' : null",
    "return commitment <= minimum ? 'below-minimum' : null",
    'minimum becomes strict',
  ],
  ['src/lib/allocation.ts', '        I -= 1\n', '        I -= 2\n', 'refund retry steps 2p'],
  [
    'src/lib/allocation.ts',
    'if (exclusion[i]) return // every participant',
    'if (exclusion[i] || T[i] >= inM[i]) return // every participant',
    'scale-back check skips unchanged targets',
  ],
  ['src/lib/allocation.ts', 'Object.create(null) // fee ids', '{} // fee ids', 'fee map with prototype'],
  ['src/lib/waterfall.ts', 'const roc = Math.min(D, C)', 'const roc = Math.min(G, C)', 'capital returned before exit costs'],
  ['src/lib/waterfall.ts', "const Y = mulDivN(hurdlePaid, k, c - k, 'halfUp')", "const Y = mulDivN(hurdlePaid, k, c, 'halfUp')", 'catch-up formula wrong'],
  ['src/lib/waterfall.ts', "if ('h' in c || 'c' in c || 'k' in c)", 'if ((c.h ?? 0) !== 0 || (c.c ?? 0) !== 0)', 'tiered accepts h=0 and k'],
  ['src/lib/reconcile.ts', 'for (let n = 1; n <= 3 && i + n <= t.length; n++)', 'for (let n = 1; n <= 2 && i + n <= t.length; n++)', 'only 1–2 token runs'],
  ['src/lib/reconcile.ts', '!suspectedDuplicate && !staleDecision', '!suspectedDuplicate', 'stale decisions auto-book'],
  ['src/lib/reconcile.ts', '.filter((x) => x.num * 20 >= 6 * x.den)', '.filter((x) => x.num * 20 > 6 * x.den)', 'threshold 0.3 becomes exclusive'],
  [
    'src/lib/reconcile.ts',
    "return mode === 'replace' ? {} : pruneDecisions(decisions, lines)",
    'return pruneDecisions(decisions, lines)',
    'replace keeps decisions',
  ],
  ['src/lib/reconcile.ts', 'if (line.date > asOf) return', 'if (line.date >= asOf) return', 'as-of day treated as future'],
  ['src/lib/reconcile.ts', 'aged: d.ageDays > thresholdDays', 'aged: d.ageDays >= thresholdDays', 'aged at exactly the threshold'],
  ['src/lib/csv.ts', "return /^[=+\\-@\\t\\r']/.test(v) ? `'${v}` : v", "return /^[=+\\-@']/.test(v) ? `'${v}` : v", 'tab-prefixed formulas not escaped'],
  ['src/lib/csv.ts', 'if (r.cells.length !== header.length)', 'if (r.cells.length < header.length)', 'extra cells allowed'],
  [
    'src/lib/exports.ts',
    "filter((c) => c.status === 'partial' || c.status === 'outstanding')",
    "filter((c) => c.status !== 'paid')",
    'chase list includes overpaid',
  ],
  [
    'src/lib/allocation.ts',
    "feeBasis === 'deducted' ? mulDivN(I, rate, 10_000 - p, 'halfUp')",
    "feeBasis === 'deducted' ? mulDivN(I, 2 * rate, 10_000 - p, 'halfUp')",
    'percentage fee doubled (caught by the fee-rate invariant)',
  ],
  ['src/lib/reconcile.ts', 'Object.hasOwn(decisions, line.id) ? decisions[line.id] : undefined', 'decisions[line.id]', 'decisions read inherited members'],
  ['src/lib/waterfall.ts', 'hurdlePaid = P < BigInt(rem) ? toNum(P) : rem', 'hurdlePaid = Math.min(rem, toNum(P))', 'hurdle converted before clamping'],
  [
    'src/lib/csv.ts',
    "return /^[=+\\-@\\t\\r']/.test(v) ? `'${v}` : v",
    "return /^[=+\\-@\\t\\r]/.test(v) ? `'${v}` : v",
    'literal apostrophe not doubled on export',
  ],
  [
    'src/lib/reconcile.ts',
    'return a === b || (A.length === 1 && B[0] === A[0]) || (B.length === 1 && A[0] === B[0])',
    'return a === b || (a.length === 1 && b[0] === a) || (b.length === 1 && a[0] === b)',
    'initials compared by UTF-16 unit',
  ],
  ['src/lib/allocation.ts', "  e.count(input.fees.length, MAX_FEES, 'fees')\n", '', 'fee count limit removed'],
  ['src/lib/reconcile.ts', '  const a = Array.from(x)\n  const b = Array.from(y)', '  const a = x\n  const b = y', 'edit distance by UTF-16 unit'],
  ['src/lib/reconcile.ts', 'LIMITS.txnId + 2, true)', 'LIMITS.txnId, true)', 'line key limit ignores the t: prefix'],
  [
    'src/lib/reconcile.ts',
    'if (!/^[A-Za-z0-9]+(?:[ \\-/_.][A-Za-z0-9]+){0,2}$/.test(ref))',
    'if (!/^[A-Za-z0-9 \\-/_.]+$/.test(ref))',
    'loose investor reference format',
  ],
  ['src/lib/csv.ts', 'return [k, ids.has(k) ? trimAscii(v) : v]', 'return [k, v.trim()]', 'free text trimmed on import (R3-1)'],
  ['src/lib/csv.ts', 'return [k, ids.has(k) ? trimAscii(v) : v]', 'return [k, v]', 'identifier fields not trimmed'],
  ['src/lib/csv.ts', "    if (!quoted && ch === '\\r') {", '    if (false) {', 'mixed line endings not normalised (R4-1)'],
  [
    'src/lib/money.ts',
    "export const trimAscii = (s: string) => s.replace(/^[ \\t\\r\\n]+|[ \\t\\r\\n]+$/g, '')",
    'export const trimAscii = (s: string) => s.trim()',
    'parsers trim non-ASCII whitespace (R4-2)',
  ],
  ['src/lib/allocation.ts', "'This estimate uses whole shares in the final allocation.", "'This estimate uses whole shares.", 'S/EIS hint wording changed'],
  // ---- M2: state, derive and interface (killed by src/state.test.ts and src/ui.test.tsx) ----
  [
    'src/state.ts',
    'return bump(s, { bank, decisions: pruneDecisions(s.decisions, bank) })',
    'return bump(s, { bank })',
    'deleted bank line keeps its decision (R-REC-04.4)',
  ],
  ['src/state.ts', 'handoffVersion: s.recVersion,', 'handoffVersion: s.recVersion - 1,', 'hand-off recorded against an older version'],
  [
    'src/state.ts',
    'return bump(s, { decisions: { ...s.decisions, [a.lineId]: a.decision } })',
    'return { ...s, decisions: { ...s.decisions, [a.lineId]: a.decision } }',
    'a decision does not mark the allocation stale',
  ],
  [
    'src/state.ts',
    '{ investors: a.rows, excess: [], handoffVersion: null, editedSinceHandoff: false })',
    '{ investors: a.rows })',
    'direct import keeps the old hand-off link',
  ],
  [
    'src/state.ts',
    "return 'asOf' in a.patch || 'currency' in a.patch ? bump(next, {}) : next",
    'return next',
    'as-of date change does not mark the allocation stale',
  ],
  [
    'src/state.ts',
    'const decisions: Decisions = Object.create(null)\n  for (const [k, x] of Object.entries(v.decisions))',
    'const decisions: Decisions = {}\n  for (const [k, x] of Object.entries(v.decisions))',
    'saved "__proto__" decision becomes a prototype',
  ],
  ['src/state.ts', "if (f.payer === 'investors' && f.kind === 'fixed') f.kind = 'perInvestor'", '', 'fee kind not corrected when payer changes'],
  [
    'src/state.ts',
    "s.commitments[a.index]?.id)) return s\n      const value = a.field === 'id' ? idOrNew(a.value, 'inv') : a.value", // pattern updated in M7 (own-terms lock line above it)
    "s.commitments[a.index]?.id)) return s\n      const value = a.value",
    'blank investor ID not regenerated',
  ],
  [
    'src/derive.ts',
    'const errors = [...c.errors, ...validateReconcile(input).map(friendly)]',
    'const errors = [...validateReconcile(input).map(friendly)]',
    'unparseable text silently replaced by a placeholder (I-07)',
  ],
  ['src/derive.ts', "return trimAscii(d.minimum) === '' ? 0 :", "return 0; trimAscii(d.minimum) === '' ? 0 :", 'minimum commitment ignored'],
  [
    'src/components/Allocation.tsx',
    'const canSend = Boolean(result) && !pending && !isBlocked && refundsToCheck.length === 0 && !stale',
    'const canSend = Boolean(result) && !pending && refundsToCheck.length === 0 && !stale',
    'copy allowed while the close is blocked',
  ],
  [
    'src/components/Reconciliation.tsx',
    'disabled={handoffBlock !== null || !result}',
    'disabled={!result}',
    'hand-off allowed with suggestions pending (R-REC-08)',
  ],
  ['src/derive.ts', "const cap = trimAscii(a.cap) === '' ? null :", "const cap = a.cap.trim() === '' ? null :", 'NBSP cap read as "no cap" (I-09)'],
  ['src/App.tsx', '<main key={generation}>', '<main>', 'clear leaves pasted text on screen'],
  // ---- M2 Codex round 1 fixes ----
  // pattern updated in M5: the void check now also returns what it voided, for the log
  [
    'src/state.ts',
    "UPSTREAM_DATA.has(a.type)\n      ? voidChangedDecisions(applied, a.type === 'editCommitment' && a.field === 'id')\n      : { state: applied, voided: [] }",
    '{ state: applied, voided: [] as Voided[] }',
    'voided decision revives when data is changed back (Codex M2 #1)',
  ],
  ['src/state.ts', "if (field === 'name') return { ...x, name: value }", '', 'rename flags or loses the refund (Codex M2 #2)'],
  // pattern made unique on 2026-11-24: it had matched the Codex M6 r5 line above it since that line was added
  [
    'src/state.ts',
    "if (field === 'name') return { ...x, name: value }\n    return { ...x, needsCheck: true }",
    "if (field === 'name') return { ...x, name: value }\n    return x",
    'amount edit leaves refund unflagged (Codex M2 #2)',
  ],
  [
    'src/components/Allocation.tsx',
    'const canSend = Boolean(result) && !pending && !isBlocked && refundsToCheck.length === 0 && !stale',
    'const canSend = Boolean(result) && !pending && !isBlocked && !stale',
    'copy allowed with a flagged refund',
  ],
  ['src/state.ts', '((x as Record<string, unknown>).amount as number) > 0 &&', '', 'negative saved refund accepted (Codex M2 #5)'],
  [
    'src/components/common.tsx',
    'if (alive.current) latestImport.current(content)',
    'latestImport.current(content)',
    'late file read restores data after clear (Codex M2 #3)',
  ],
  [
    'src/components/common.tsx',
    "holdBlank && v.trim() === '' ? null : setTimeout(() => commit(v), COMMIT_DELAY_MS)",
    'null',
    'typed value only counts after blur (Codex M2 #4)',
  ],
  ['src/components/common.tsx', "holdBlank && v.trim() === '' ? null :", 'false ? null :', 'blank ID regenerated mid-typing'],
  ['src/components/common.tsx', '<ErrorItems errors={errors.slice(50)} />', '', 'errors after the first 50 unreachable (Codex M2 #6)'],
  // ---- M2 Codex round 2 fixes ----
  [
    'src/components/Allocation.tsx',
    'const canSend = Boolean(result) && !pending && !isBlocked && refundsToCheck.length === 0 && !stale',
    'const canSend = Boolean(result) && !isBlocked && refundsToCheck.length === 0 && !stale',
    'copy allowed while a typed value is not yet calculated',
  ],
  ['src/components/Reconciliation.tsx', "? 'Finish your edit first.'", '? null', 'hand-off allowed during a pending edit'],
  ['src/state.ts', 'if (targetMoved(s, a)) return s', '', 'edit lands on the row that replaced its target (Codex R2 #7)'],
  // Not listed: dropping `[value]` from the Cell timer-cancel effect (common.tsx) is now an equivalent mutant.
  // Every asynchronous list replacement also bumps `tables.*`, which remounts the rows and clears their timers
  // (killed by the round-3 mutant below), and every other value change starts with a click, whose blur commits
  // the draft first. The effect stays as a second guard for any future asynchronous path.
  // ---- M2 Codex round 3 fix ----
  [
    'src/components/Allocation.tsx',
    'const listKey = state.tables.investors',
    'const listKey = 0',
    'draft survives a same-amount replacement by another investor (Codex R3 #7)',
  ],
  // ---- M2 Codex round 4 fixes ----
  [
    'src/components/common.tsx',
    'if (alive.current) latestImport.current(content)',
    'if (alive.current) onImport(content)',
    'late import merges against stale data (Codex R4 #9)',
  ],
  ['src/state.ts', "tables: a.mode === 'replace' ? renew(s, 'bank') : s.tables,", "tables: renew(s, 'bank'),", 'append resets rows being edited (Codex R4 #9)'],
  [
    'src/components/Allocation.tsx',
    '<FeeEditor key={`${state.tables.fees}:${f.id}`}',
    '<FeeEditor key={`${state.tables.investors}:${f.id}`}',
    'investor import resets fee rows (Codex R4 #8)',
  ],
  // ---- M2 Codex round 5 fix ----
  [
    'src/components/Reconciliation.tsx',
    "rows: bankMode === 'append' ? [...state.bank, ...added] : added",
    'rows: r.value.lines.map(bankRow)',
    'append re-formats existing rows and resets an edit in progress (Codex R5 #9)',
  ],
  // ---- M3: exit distribution, allocation-to-exit hand-off, guided tour, Clear all data confirmation ----
  [
    'src/state.ts',
    '  allocation: { ...s.allocation, ...patch },\n  allocVersion: s.allocVersion + 1,\n',
    '  allocation: { ...s.allocation, ...patch },\n',
    'allocation edits do not mark the exit stale (R-X-07)',
  ],
  [
    'src/state.ts',
    "if ('feeBasis' in a.patch || 'minimum' in a.patch || 'currency' in a.patch)",
    "if ('currency' in a.patch)",
    'fee basis / minimum changes do not mark the exit stale',
  ],
  ['src/state.ts', 'handoffVersion: s.allocVersion, instrument:', 'handoffVersion: s.allocVersion - 1, instrument:', 'exit hand-off recorded against an older allocation (pattern updated in M7)'],
  ['src/state.ts', "? { mode: 'tiered', carry: '', hurdle: '', catchUp: '',", "? { mode: 'tiered',", 'switching to tiered keeps fixed-mode fields (C-DIS)'],
  ['src/state.ts', '[...t.slice(0, -1), fresh, t[t.length - 1]]', '[...t, fresh]', 'new tier added after the open-ended last one'],
  ['src/derive.ts', "trimAscii(x.exitCosts) === '' ? 0 :", 'true ? 0 :', 'exit costs ignored'],
  ['src/derive.ts', "c: pct(x.catchUp, 'Exit, catch-up', true)", "c: pct(x.catchUp, 'Exit, catch-up', true) * 0", 'catch-up ignored'],
  [
    'src/App.tsx',
    'allocOutcome?.ok && !blocked(allocOutcome.checks) && allocDerived.input && !pending && !allocationStale(state)',
    'allocOutcome?.ok && allocDerived.input && !pending && !allocationStale(state)',
    'blocked allocation can be handed off to exit (C-03)',
  ],
  [
    'src/components/Distribution.tsx',
    'disabled={!result || pending || isBlocked || stale}',
    'disabled={!result || pending || stale}',
    'distribution exported despite a shortfall (R-DIS-07)',
  ],
  [
    'src/tour/script.ts',
    "return l?.status === 'confirmed' && l.assignedTo === investorId",
    "return l?.status === 'confirmed'",
    'tour accepts a line booked to the wrong investor',
  ],
  [
    'src/tour/script.ts',
    'if (step.action && !step.action.done(context(s))) s = step.action.perform(s)',
    'if (false) s = step.action!.perform(s)',
    'tour replay skips the actions',
  ],
  ['src/App.tsx', 'if (tour?.demoFrom != null && state.allocation.cap === DEMO_CAP_TEXT)', 'if (false)', 'tour leaves the demo cap in place'],
  ['src/App.tsx', 'onClick={() => setConfirmClear(true)}', 'onClick={clearAll}', 'Clear all data without confirmation'],
  // ---- M3 self-test review fixes ----
  ['src/tour/script.ts', '{ ...x.exit, handoffVersion: null },', '', 'typed exit terms not counted as something to lose (review M3 #1)'],
  [
    'src/tour/script.ts',
    '(c.alloc?.blockers.length || s.allocation.cap === DEMO_CAP_TEXT)',
    '(c.alloc?.blockers.length)',
    'resume past the demo while the demo cap is still set (review M3 #2; pattern updated in M8: the Senzu demo blocks nobody)',
  ],
  [
    'src/App.tsx',
    'const demoFrom = saved.demoFrom !== null && state.allocation.cap === DEMO_CAP_TEXT ? saved.demoFrom : null',
    'const demoFrom = null',
    'demo cap not put back after a reload (review M3 #2)',
  ],
  [
    'src/state.ts',
    'tiers: openEnded(removeAt(s.exit.tiers, a.index))',
    'tiers: removeAt(s.exit.tiers, a.index)',
    'new last tier keeps a hidden ceiling (review M3 #3)',
  ],
  [
    'src/derive.ts',
    "upTo100: i === x.tiers.length - 1 || trimAscii(t.upTo) === ''",
    "upTo100: trimAscii(t.upTo) === ''",
    'hidden ceiling on the last tier is parsed',
  ],
  ['src/tour/script.ts', 'r && terms && carryIsFullShare(r, terms.k)', 'r && terms', 'exit card claims "exactly" whatever the result (review M3 #4)'],
  ['src/components/Distribution.tsx', 'disabled={!holdingList || pending || stale}', 'disabled={true}', 'holdings export waits for the exit terms (review M3 #6)'],
  // ---- M3 Codex round 1 fixes ----
  [
    'src/App.tsx',
    'if (tour && tourIntact(tour.step, state, tour.demoFrom)) beginAt(n)',
    'if (tour) beginAt(n)',
    'chapter jump replaces edits without asking (Codex M3 R1 #1)',
  ],
  ['src/App.tsx', '|| !tourIntact(saved.step, state, demoFrom)', '', 'resume ignores edits to the sample (Codex M3 R1 #3)'],
  ['src/App.tsx', 'patch: { cap: tour.demoFrom } })', "patch: { cap: '150000.00' } })", 'demo puts back the sample cap, not the previous one (Codex M3 R1 #2)'],
  ['src/App.tsx', 'if (tour) remember(tour.step)', 'if (false) remember(tour.step)', 'demo ownership survives Exit tour (Codex M3 R1 #2)'],
  [
    'src/tour/script.ts',
    "(lineOf(c, txn)?.status === 'suggested' ? `review-${txn}` : `line-${txn}`)",
    '`review-${txn}`',
    'completed confirmation points at a vanished row (Codex M3 R1 #5)',
  ],
  ['src/tour/script.ts', 'if (r && r.returnOfCapital < r.capital)', 'if (false)', 'exit card claims capital back on a loss (Codex M3 R1 #4)'],
  ['src/tour/script.ts', "if (r.status === 'overpaid') return", 'if (false) return', 'step 6 misdescribes an overpayment (Codex M3 R1 #3)'],
  ['src/tour/script.ts', 'Object.entries(x.decisions).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))', 'Object.entries(x.decisions)', 'tour data check depends on decision order'],
  [
    'src/components/Distribution.tsx',
    'const holdingList = deriveHoldings(state).input',
    'const holdingList = capitals.every((v) => v !== null) ? x.holdings.map((h, i) => ({ id: h.id, name: h.name, capital: capitals[i]! })) : null',
    'holdings export skips the full validation (Codex M3 R1 #6)',
  ],
  // ---- M3 Codex round 2 fixes ----
  ['src/App.tsx', 'if (tourIntact(STEPS.length, state)) beginAt(0)', 'if (true) beginAt(0)', 'Replay discards edits made after the tour (Codex M3 R2 #7)'],
  [
    'src/tour/script.ts',
    '? demoFrom : s.allocation.cap',
    '? SAMPLE_CAP_TEXT : s.allocation.cap',
    'demo hides the cap it replaced from the edit check (Codex M3 R2 #8)',
  ],
  ['src/tour/script.ts', '|| (n < STEPS.length && mine === tourData(stateAt(n + 1, s)))', '', 'tour warns about its own completed action'],
  ['src/App.tsx', 'replaces={wouldLoseEdits}', 'replaces={false}', 'start card never warns'],
  // ---- M3 Codex round 3 fixes ----
  [
    'src/App.tsx',
    'if (tour?.demoFrom != null) setTour({ ...tour, demoFrom: null })',
    '',
    "person's cap during the demo still treated as the tour's (Codex M3 R3 #9)",
  ],
  ['src/App.tsx', 'if (saved?.demoFrom != null) remember(saved.step)', '', 'saved demo ownership survives a person editing the cap (Codex M3 R3 #9)'],
  // R-X-01.3 / R-REC-01.3: two confirmations before data is lost
  ['src/App.tsx', 'if (pending || !sampleLosesNothing(state)) setConfirmSample(true)', 'if (false) setConfirmSample(true)', 'sample replaces the deal without asking'],
  ['src/App.tsx', 'onClick={tour ? startTour : onLoadSample}', 'onClick={onLoadSample}', 'reloading the sample during the tour no longer restarts it'],
  ['src/tour/script.ts', 'truncated === null && entries.length <= 1', 'entries.length <= 1', 'removed log entries do not count as something to lose'],
  ['src/tour/script.ts', "entries.every((e) => e.event === 'sample_loaded') && nothingToLose(s)", 'nothingToLose(s)', 'a log entry other than the sample load does not count'],
  ['src/state.ts', '|| s.decisions[lineId].lineFp === VOID) continue', ') continue', 'a decision already void is counted as lost'],
  ['src/state.ts', '|| s.feePayerChanges[i].lines[j].voided) return', ') return', 'an adjustment already void is counted as lost'],
  ['src/state.ts', 'return !kept.has(id) && row !== undefined && blankRefs.has(normRef(row.reference))', 'return !kept.has(id)', 'blank IDs blamed when a blank row is someone else'],
  ['src/components/Reconciliation.tsx', 'if (importLossCount(loss) === 0) return applyInvestors(rows, r.ignoredColumns)', 'if (true) return applyInvestors(rows, r.ignoredColumns)', 'import voids data without asking'],
  ['src/components/Reconciliation.tsx', 'heldImport?.basis === state ? heldImport : null', 'heldImport', 'a held import applies counts from data that has since changed'],
  ['src/App.tsx', 'if (nothingToLose(state)) beginAt(0)', 'if (true) beginAt(0)', 'first-visit tour button replaces typed data (Codex M3 R3 #10)'],
  // ---- G3 fixes (M-11) ----
  [
    'src/components/common.tsx',
    'if (state.resetKey !== resetKey) setState({ resetKey, open: startOpen || keepOpen })',
    'if (state.resetKey !== resetKey) setState({ resetKey, open: startOpen })',
    'import message hidden in a folded section (G3 M-11)',
  ],
  ['src/components/Reconciliation.tsx', 'startOpen={state.commitments.length === 0}', 'startOpen={false}', 'empty investor list starts folded (G3 M-11)'],
  [
    'src/components/Reconciliation.tsx',
    '<Section resetKey={state.tables.commitments} ',
    '<Section resetKey={0} ',
    'a whole new list keeps the old open state (G3 M-11)',
  ],
  [
    'src/components/common.tsx',
    'if (state.resetKey !== resetKey) setState({ resetKey, open: startOpen || keepOpen })',
    '',
    'a whole new list keeps the old open state, inside Section (G3 M-11)',
  ],
  ['src/components/Allocation.tsx', "{a.price.trim() === '' && (", '{false && (', 'no starting hint on an empty allocation (G3 M-11)'],
  [
    'src/components/listMessage.ts',
    'msg !== null && msg.list === listKey ? msg.value : null',
    'msg !== null ? msg.value : null',
    'an import message outlives its list (G3 acceptance)',
  ],
  // ---- UI polish (owner review 2026-10-20; PRD v0.7.4 decision 9) ----
  ['src/theme.ts', "return v === 'light' || v === 'dark' ? v : 'system'", "return (v as Theme) ?? 'system'", 'any stored text is taken as a theme'],
  [
    'src/theme.ts',
    "if (theme === 'system') storage?.removeItem(THEME_KEY)",
    'if (false) storage?.removeItem(THEME_KEY)',
    'System is stored instead of removed',
  ],
  [
    'src/theme.ts',
    "if (theme === 'system') root.removeAttribute('data-theme')",
    "if (false) root.removeAttribute('data-theme')",
    'System leaves the old theme mark on the page',
  ],
  ['src/App.tsx', "    remember(null)\n    chooseTheme('system')\n", '    remember(null)\n', 'Clear all data keeps the theme choice'],
  ['src/components/common.tsx', 'if (!root.current?.contains(e.target as Node)) setOpen(false)', '', 'a click elsewhere leaves the explanation open'],
  [
    'src/components/common.tsx',
    '        e.stopPropagation() // closes the explanation, not the tour\n        setOpen(false)',
    '        e.stopPropagation() // closes the explanation, not the tour',
    'Esc does not close the explanation',
  ],
  ['src/components/common.tsx', '        e.stopPropagation() // closes the explanation, not the tour\n', '', 'Esc on an explanation also ends the tour'],
  // ---- currency (PRD v0.7.5 decision 10) ----
  ['src/lib/money.ts', "sym === SYMBOL[currency] || (currency === 'USD' && sym === '$')", 'sym === SYMBOL[currency]', 'a bare $ refused in a USD deal'],
  [
    'src/lib/money.ts',
    "sym === SYMBOL[currency] || (currency === 'USD' && sym === '$')",
    "sym === SYMBOL[currency] || sym === '$'",
    'a bare $ accepted in any deal',
  ],
  ['src/lib/money.ts', "Number(m[2].replace(/,/g, '')) * 1_000_000", 'Number(m[2]) * 1_000_000', 'share price commas not removed'],
  ['src/lib/csv.ts', "if (c !== '' && c.toUpperCase() !== currency)", "if (c !== '' && c !== currency)", 'lower-case currency code refused'],
  ['src/lib/csv.ts', "if (c !== '' && c.toUpperCase() !== currency)", 'if (false)', 'a wrong currency column is accepted'],
  ['src/lib/csv.ts', '      currencyCol = idx\n      return\n', '      currencyCol = idx\n', 'the currency column is also listed as ignored'],
  ['src/lib/exports.ts', '    `Currency: ${currency}`,\n', '', 'closing confirmation without the currency code'],
  [
    'src/lib/exports.ts',
    "plainPct(h.carryBps), // v0.9: personal carry (C-DIS-8)\n      currency,", // pattern updated in M7 (carry column)
    "plainPct(h.carryBps), // v0.9: personal carry (C-DIS-8)\n      '',",
    'holdings export without the currency',
  ],
  ['src/components/DealSettings.tsx', 'if (amounts > 0) return setAskCurrency(c)', '', 'currency changes over amounts without asking'],
  ['src/state.ts', '...s.commitments.map((c) => c.cashDue),', '', 'investor amounts not counted before a currency change'],
  // ---- UI polish self-test fixes ----
  [
    'src/components/common.tsx',
    'if (open && !root.current?.contains(e.relatedTarget as Node | null)) setOpen(false)',
    '',
    'moving focus away leaves the explanation open (#3)',
  ],
  // Not listed: removing `onClick={(e) => e.preventDefault()}` from the explanation (#4). jsdom does not run a <label>'s
  // activation for clicks on its descendants, so no unit test can see it; the E2E case "E2E-01b a click on the hurdle
  // explanation …" in e2e/m4.spec.ts does, and was checked on 2026-10-20 to fail without the line and pass with it.
  [
    'src/state.ts',
    '    a.excess.length + // over-payments listed for refund at hand-off (UI polish self-test #5)\n',
    '',
    'refunds not counted before a currency change (#5)',
  ],
  ['src/App.tsx', 'if (confirmClear) cancelClearBtn.current?.focus()', 'if (confirmClear) void 0', 'focus left behind when the clear confirmation opens (#2)'],
  // ---- Codex UI polish review ----
  [
    'src/components/common.tsx',
    '    setOpen(!open)\n    // Safari does not focus a clicked button: without this, Esc would reach the tour instead of the explanation (Codex UI polish #1)\n    button.current?.focus()\n',
    '    setOpen(!open)\n',
    'opening an explanation leaves focus outside it (#1)',
  ],
  ['src/components/common.tsx', '      aria-describedby={describedBy}\n', '', 'money fields lose their currency for screen readers (#2)'],
  [
    'src/components/DealSettings.tsx',
    'if (askCurrency) cancelCurrency.current?.focus()',
    'if (askCurrency) void 0',
    'focus left on the select when the currency confirmation opens (#3)',
  ],
  [
    'src/App.tsx',
    'onClick={() => setConfirmClear(true)} disabled={confirmClear}',
    'onClick={() => setConfirmClear(true)}',
    'Clear all data stays active under its own confirmation',
  ],
  // v1.1.1 (PRD v0.7.6 R-X-02): a failed save names the right cause
  [
    'src/state.ts',
    "if (!isQuotaError(e)) return { result: 'blocked', log: null }",
    "return { result: 'blocked', log: null }",
    'full storage reported as blocked',
  ],
  ['src/state.ts', "name === 'QuotaExceededError' || ", '', 'standard quota error not recognised'],
  ['src/state.ts', "name === 'NS_ERROR_DOM_QUOTA_REACHED' || ", '', 'Firefox quota error not recognised'],
  ['src/state.ts', 'code === 22 || ', '', 'legacy quota code 22 not recognised'],
  ['src/state.ts', ' || code === 1014', '', 'legacy quota code 1014 not recognised'],
  ['src/state.ts', "if (typeof e !== 'object' || e === null) return false", 'if (e === null) return false', 'non-object errors inspected'],
  [
    'src/state.ts',
    "  if (!storage) return { result: 'blocked', log: null }\n",
    "  if (!storage) return { result: 'saved', log: null }\n",
    'no storage at all counted as saved (self-test #1)',
  ],
  [
    'src/App.tsx',
    '<div role="status" aria-label="Save status" className="save-status">',
    '<div className="save-status">',
    'save failure not announced (self-test #2)',
  ],
  ['src/App.tsx', "{saveResult === 'full' && (", "{saveResult !== 'saved' && (", 'full-storage message shown for blocked storage'],
  ['src/App.tsx', "{saveResult === 'blocked' && (", "{saveResult !== 'saved' && (", 'blocked-storage message shown for full storage'],
  // ---- M5 (PRD v0.8): messages to investors and the activity log ----
  ['src/lib/messages.ts', 'r.received === 0', 'r.received < 0', 'unpaid investor told they paid £0.00'],
  // pattern updated in M6: the template uses the effective cash due (C-ALL-11)
  ['src/lib/messages.ts', 'so ${a(r.due - r.received)} is still outstanding', 'so ${a(r.received)} is still outstanding', 'outstanding amount wrong'],
  ['src/lib/messages.ts', 'of the ${a(r.due)} due from you', 'of the ${a(r.commitment.cashDue)} due from you', 'chase text uses the list cash due, not the adjusted one'],
  ['src/lib/messages.ts', 'MONTHS[m - 1]', 'MONTHS[m]', 'month name off by one'],
  // PRD v0.8.2: generic MT103 wording
  ['src/lib/messages.ts', 'showing its UETR, and send it to us', 'showing its UETR. A screenshot is not enough, and send it to us', 'platform-specific MT103 wording back in template A'],
  ['src/components/Reconciliation.tsx', 'anyone who has already paid to send the', 'anyone who paid some time ago to send the', 'a waiting period back in the reconciliation hint'],
  ['src/lib/messages.ts', 'on ${longDate(payment.date)} that', 'on ${payment.date} that', 'query date not written out'],
  ['src/lib/exports.ts', '        chaseMessage(dealName, currency, c),\n', "        '',\n", 'chase list CSV without the message'],
  ['src/lib/activity.ts', 'const over = next.entries.length - LOG_CAP', 'const over = next.entries.length - LOG_CAP - 1', 'log holds 5,001 entries'],
  [
    'src/lib/activity.ts',
    'gone.filter((e) => e.seq > log.lastExportedSeq)',
    'gone.filter((e) => e.seq >= log.lastExportedSeq)',
    'last exported entry counted as unexported',
  ],
  ['src/lib/activity.ts', 'nearFull: log.entries.length >= LOG_WARN_AT', 'nearFull: log.entries.length > LOG_WARN_AT', '80% warning one entry late'],
  ['src/lib/activity.ts', 'appendEvents({ ...log, lastExportedSeq: last }', 'appendEvents({ ...log }', 'export not remembered'],
  ['src/lib/activity.ts', 'fromSeq: t ? t.fromSeq : gone[0].seq', 'fromSeq: gone[0].seq', 'truncated range forgets earlier removals'],
  ['src/lib/activity.ts', "const sign = offsetMinutes < 0 ? '-' : '+'", "const sign = '+'", 'negative time-zone offset written as positive'],
  ['src/lib/activity.ts', 'return v.length <= 10 &&', 'return v.length <= 11 &&', 'initials allow 11 characters'],
  ['src/lib/activity.ts', "if (t) rows.push(['', '', '', 'truncated'", "if (false) rows.push(['', '', '', 'truncated'", 'CSV hides removed entries'],
  [
    'src/state.ts',
    '      log = dropOldest(log, TRIM_STEP)\n',
    "      return { result: 'full', log: null }\n",
    'full store not trimmed before giving up (R-X-08.5)',
  ],
  [
    'src/state.ts',
    "return { result: 'saved', log: log === s.log ? null : log }",
    "return { result: 'saved', log: null }",
    'trimmed log not handed back to memory',
  ],
  ['src/App.tsx', '    if (trim) dispatch(trim)\n', '', 'memory keeps entries the save dropped'],
  [
    'src/state.ts',
    "const tourNote = (a: { tour?: boolean }) => (a.tour ? ' · guided tour' : '')",
    "const tourNote = (a: { tour?: boolean }) => (a.tour ? '' : '')",
    "tour's decisions not marked",
  ],
  [
    'src/state.ts',
    "if (a.type === 'importBank' || a.type === 'replaceCommitments' || a.type === 'setDeal') {",
    'if (false) {',
    'a replacing import logs every voided decision',
  ],
  ['src/state.ts', "a.type === 'importBank' && a.mode === 'replace'\n", 'false\n', 'replacing statement voids decisions silently'],
  ['src/state.ts', "gone && d && d.lineFp !== VOID ? [{ lineId: gone.id, reason: 'line deleted', decision: d }] : []", '[]', 'deleted decided line not logged'],
  ['src/state.ts', "const assign = a.via === 'any'", 'const assign = false', 'assign logged as confirm'],
  [
    'src/state.ts',
    'deal: { ...dealText(SAMPLE_SETTINGS), initials: prev.deal.initials },',
    'deal: dealText(SAMPLE_SETTINGS),',
    'loading the sample clears the initials',
  ],
  ['src/state.ts', 'if (withdrawals === null || feePayerChanges === null) return null', '', 'damaged money fields read anyway (Codex v0.8 #4)'],
  ['src/state.ts', 'nextSeq: Math.min(top + 1, Number.MAX_SAFE_INTEGER),', 'nextSeq: 1,', 'damaged log restarts the numbering'],
  ['src/state.ts', 'editedSinceHandoff: old ? true :', 'editedSinceHandoff: old ? false :', 'old save allows a fee payer change without a new hand-off'],
  ['src/state.ts', '    } catch {\n      return next\n    }', '    } catch (e) {\n      throw e\n    }', 'a log failure stops the action'],
  ['src/state.ts', "initials: parseInitials(next.deal.initials) ?? ''", 'initials: next.deal.initials', 'invalid initials written to the log'],
  ['src/state.ts', '.filter((id) => !before.has(id)).length} auto-booked', '.length} auto-booked', 'investor import counts receipts booked before it'],
  ['src/tour/script.ts', 'const copy = chase ?', 'const copy = true ?', 'step 6 points at Copy message when nobody is chased'],
  [
    'src/tour/script.ts',
    "let s: AppState = { ...reducer(base, { type: 'loadSample' }), disclaimerAccepted: true }",
    'let s: AppState = { ...sampleState(base), disclaimerAccepted: true }',
    'tour replay does not restart the log',
  ],
  ['src/tour/script.ts', "{ ...x.deal, initials: '' },", 'x.deal,', 'initials count as a change to the sample'],
  [
    'src/tour/script.ts',
    "c.rec?.lines.find((l) => l.status === 'confirmed')",
    "c.rec?.lines.find((l) => l.status === 'auto')",
    'Try next points at a line with no Undo',
  ],
  ['src/components/CopyMessage.tsx', '      state.report(true)\n', '', 'manual copy not logged'],
  ['src/components/CopyMessage.tsx', '      box.current.focus({ preventScroll: true })\n', '', 'manual-copy text not focused'],
  [
    'src/components/Reconciliation.tsx',
    "{(c.status === 'partial' || c.status === 'outstanding') && (",
    "{c.status !== 'paid' && (",
    'overpaid investor offered a chase message',
  ],
  ['src/App.tsx', '{logInfo.removedUnexported > 0 ? (', '{false ? (', 'removed-before-export count not shown'],
  // M5 self-test fixes
  [
    'src/state.ts',
    "reason = row || idEdited ? 'investor changed' : 'investor deleted'",
    "reason = row ? 'investor changed' : 'investor deleted'",
    'an edited investor ID logged as a deletion (self-test #2)',
  ],
  [
    'src/state.ts',
    "detail: `${void_ ? 'old decision cleared · ' : ''}${was} → ${after}${tourNote(a)}`",
    'detail: `${was} → back to review${tourNote(a)}`',
    'clearing a void decision logged as an undo (self-test #1)',
  ],
  ['src/state.ts', 'next > trunc.toSeq', 'true', 'removed seq numbers reused (self-test #3)'],
  [
    'src/state.ts',
    'next === null ? 0 : next - 1, tt ?? 0, tf ?? 0, count, maxSeq',
    'tt ?? 0, tf ?? 0, count, maxSeq',
    'damaged log forgets the saved numbering (self-test #3)',
  ],
  ['src/state.ts', 'targets: Object.assign(Object.create(null), c.targets)', 'targets: c.targets', 'saved targets keep a prototype (self-test #4)'],
  ['src/state.ts', '!arrOf(st.fees, feeOk)', '!Array.isArray(st.fees)', 'saved fee list not checked (self-test #4)'],
  // M5 Codex round 1 fixes
  ['src/state.ts', 'const lastSeq = allOk && entries.length ?', 'const lastSeq = entries.length ?', 'a null log entry throws and loses the deal (Codex M5 #1)'],
  [
    'src/state.ts',
    'next === null ? 0 : next - 1, tt ?? 0, tf ?? 0, count, maxSeq',
    'next === null ? 0 : next - 1, tt ?? 0, tf ?? 0, maxSeq',
    'recovered log rejected again on reload (Codex M5 #2)',
  ],
  ['src/components/ActivityLog.tsx', '{log.truncated && (', '{false && (', 'truncated line hidden (Codex M5 #4)'],
  // M5 Codex round 2 fixes
  ['src/components/CopyMessage.tsx', '      report(false)\n', '', 'successful copy not logged'],
  [
    'src/state.ts',
    "const oneOf = (v: unknown, list: readonly string[]) => typeof v === 'string' && list.includes(v)",
    'const oneOf = (v: unknown, list: readonly string[]) => list.includes(String(v))',
    'saved enums coerced (Codex M5 r2 #3)',
  ],
  [
    'src/state.ts',
    'return at === -1 ? now : dropOldest(now, at + 1)',
    'return at === -1 ? now : dropOldest(now, now.entries.length)',
    'trim acknowledgement drops newer entries (Codex M5 r2 #4)',
  ],
  // M5 Codex round 3 fixes
  [
    'src/tour/anchor.ts',
    "for (const el of document.querySelectorAll<HTMLElement>('[data-tour]')) if (el.dataset.tour === anchor) return el\n  return null",
    'return document.querySelector<HTMLElement>(`[data-tour="${anchor}"]`)',
    'tour anchor put into a CSS selector (Codex M5 r3 #1)',
  ],
  ['src/state.ts', '    exported < next &&\n', '', 'export mark ahead of the log trusted (Codex M5 r3 #4)'],
  ['src/state.ts', 'tu <= tc ? tu : (tc ?? 0)', 'tu <= tc ? tu : 0', 'damaged unexported count taken as none (Codex M5 r3 #3)'],
  [
    'src/state.ts',
    'next === null ? 0 : next - 1, tt ?? 0, tf ?? 0, count, maxSeq',
    'next === null ? 0 : next - 1, tf ?? 0, count, maxSeq',
    'removed range forgotten when one field is damaged (Codex M5 r3 #3)',
  ],
  ['src/lib/activity.ts', ' || log.nextSeq + events.length >= Number.MAX_SAFE_INTEGER', '', 'sequence numbers near the float limit accepted (Codex M5 r3 #5)'],
  // M5 Codex round 5 fixes
  [
    'src/state.ts',
    'const d = gone && Object.hasOwn(prev.decisions, gone.id) ? prev.decisions[gone.id] : undefined',
    'const d = gone ? prev.decisions[gone.id] : undefined',
    'inherited value read as a decision on delete (Codex M5 r5 #1)',
  ],
  ['src/state.ts', 'tt ?? 0, tf ?? 0, count, maxSeq', 'tt ?? 0, count, maxSeq', 'readable fromSeq ignored in recovery (Codex M5 r5 #2)'],
  // M5 Codex round 4 (redesign: trim by the last dropped entry, copy gate in App, no artificial seq ceiling)
  [
    'src/components/Reconciliation.tsx',
    'if (copyGate.current === gen) dispatch(',
    'if (true) dispatch(',
    'copy logged after the data was cleared (Codex M5 r2 #1, r4 #2)',
  ],
  // ---- M6 (PRD v0.8): withdrawal before closing and changing who pays a fee ----
  [
    'src/lib/reconcile.ts',
    '(isOut(c.commitment) ? Math.max(0, c.received) : Math.max(0, c.received - due(c.commitment)))', // pattern updated in M7
    'Math.max(0, c.received - due(c.commitment))',
    'refunds-tie leaves out withdrawn investors',
  ],
  ['src/lib/reconcile.ts', "            : on !== null\n              ? 'withdrawn'\n              : received === 0", "            : received === 0", 'withdrawn investor keeps a payment status (pattern updated in M7)'],
  ['src/lib/reconcile.ts', 'const refund = isOut(c) ? Math.max(0, received) : Math.max(0, difference)', 'const refund = Math.max(0, difference)', 'withdrawn investor not refunded in full (pattern updated in M7)'],
  ['src/lib/reconcile.ts', 'cashDue: sum(commitments.filter((c) => !isOut(c)).map(due)),', 'cashDue: sum(commitments.map(due)),', 'receivable counts withdrawn investors (pattern updated in M7)'],
  ['src/lib/reconcile.ts', '.filter((c) => c.withdrawnOn === null && c.refundOnly === null)', '.filter((c) => c.refundOnly === null)', 'withdrawn investor handed off (pattern updated in M7)'],
  ['src/lib/reconcile.ts', 'if (r.notCovered.length > 0) return', 'if (false) return', 'hand-off allowed with investors not covered'],
  ['src/lib/reconcile.ts', 'if (d.line.amount === due(c) ||', 'if (d.line.amount === c.cashDue ||', 'candidate amount match uses the list cash due'],
  ['src/lib/reconcile.ts', 'const difference = received - due(c)', 'const difference = received - c.cashDue', 'status uses the list cash due'],
  ['src/lib/feePayer.ts', "mulDivN(T, 10_000, 10_000 - p, 'ceil')", "mulDivN(T, 10_000, 10_000 - p, 'floor')", 'lower bound floored (deducted)'],
  ['src/lib/feePayer.ts', "mulDivN(T, 10_000 + p, 10_000, 'ceil')", "mulDivN(T, 10_000 + p, 10_000, 'floor')", 'lower bound floored (on top)'],
  // Not listed: starting the search one penny below the bound is equivalent — below R_lo, M < T, so I < T (PRD C-ALL-10 step 2)
  ['src/lib/feePayer.ts', 'const hi = lo + Math.ceil(pct.length / 2)', 'const hi = lo', 'search window shrunk to the bound'],
  ['src/lib/feePayer.ts', 'if (I >= T) return I === T ?', 'if (I >= T - 1) return I === T ?', 'search stops a penny short'],
  ['src/lib/feePayer.ts', 'if (r1.scaledBack) blockers.push', 'if (false) blockers.push', 'over-cap commitment allocation not blocked'],
  ['src/lib/feePayer.ts', "if (row.participating) blockers.push({ code: 'would-join'", "if (false) blockers.push({ code: 'would-join'", 'joining investor not blocked'],
  ['src/lib/feePayer.ts', '} else if (row.preFeeInvested !== T) {', '} else if (false) {', 'investment below T_i not blocked (pattern updated in M7: T before the platform fee)'],
  ['src/lib/feePayer.ts', "row.exclusion === 'below-minimum'\n", "row.exclusion === 'no-funds'\n", 'below-minimum reason lost'],
  ['src/lib/feePayer.ts', 'if (after.length) return', 'if (false) return', "Fees' not validated"],
  ['src/lib/adjust.ts', 'line.baseCashDue === listCashDue && ', '', 'effective due ignores a changed list amount'],
  ['src/lib/adjust.ts', ' && line.reference === normRef(listReference)', '', 'effective due ignores a changed reference'],
  // retired in M6 round 10: notCovered now asks effectiveDue only, which already refuses a voided line (the separate filter
  // was redundant, so its mutant was equivalent); the voided case is still killed through effectiveDue below
  ['src/lib/adjust.ts', 'if (line && !line.voided && line.baseCashDue', 'if (line && line.baseCashDue', 'voided line still counts as covered'],
  // pattern updated in round 6: notCovered takes the investors themselves
  ['src/lib/adjust.ts', '!Object.hasOwn(withdrawals, v.id) && ', '', 'withdrawn investor flagged as not covered'],
  ['src/state.ts', 'if (l.voided) return l', 'if (l.voided) return { ...l, voided: false, voidReason: null }', 'voided adjustment revives when changed back'],
  [
    'src/state.ts',
    'return alloc(bump(s, { feePayerChanges: [...s.feePayerChanges, change] }), { fees })',
    'return alloc({ ...s, feePayerChanges: [...s.feePayerChanges, change] }, { fees })',
    'applying a fee payer change does not make the allocation stale',
  ],
  ['src/state.ts', '(needsConsent(a.to) && a.consent !== true)', 'false', 'applied without consent'],
  ['src/state.ts', 'if (!o.ok || !o.result.canApply) return s', 'if (!o.ok) return s', 'blocked change applied'],
  ['src/state.ts', 'if (!canReverse(s, a.changeId)) return s', 'if (!canReverse(s, a.changeId) || feePayerChangeBlock(s) !== null) return s', 'reverse needs a fresh hand-off (Codex v0.8 #1)'],
  ['src/state.ts', ': s.deal.feeBasis !== c.feeAtApply.basis', ': false', 'fee basis change does not void the change'],
  ['src/state.ts', '!rate?.ok || rate.value !== c.feeAtApply.rateBps', 'f.value !== String(c.feeAtApply.rateBps / 100)', 'rate compared as text, not by value'],
  ['src/state.ts', 'normRef(people.get(id)!.reference) !== w.reference', 'people.get(id)!.reference !== w.reference', 'withdrawal voided by a reformatted reference'],
  ['src/state.ts', 'if (a.consent !== true || ', 'if (', 'withdrawal marked without consent'],
  [
    'src/state.ts',
    '      withdrawals[a.investorId] = { on: on.value, consent: true, reference: normRef(row.reference) }\n      return bump(s, { withdrawals })\n',
    '      withdrawals[a.investorId] = { on: on.value, consent: true, reference: normRef(row.reference) }\n      return { ...s, withdrawals }\n',
    'withdrawal does not make the allocation stale',
  ],
  ['src/state.ts', "const feeVoid = FEE_DATA.has(a.type) ? voidChangedFeeChange(marked.state)", "const feeVoid = false ? voidChangedFeeChange(marked.state)", 'fee edits never void the change (pattern updated in M7)'],
  ['src/derive.ts', 'if (e.due !== x.cashDue) due[x.id] = e.due', '', 'adjusted cash due not passed to reconciliation'],
  ['src/derive.ts', 'if (Object.hasOwn(withdrawals, x.id)) withdrawn[x.id] = withdrawals[x.id].on', '', 'withdrawals not passed to reconciliation'],
  ['src/lib/exports.ts', "l.assignedTo ? (withdrawnOn.get(l.assignedTo) ?? '') : ''", "''", 'ledger without withdrawn_on'],
  ['src/lib/exports.ts', '        plainMoney(c.due),\n', '        plainMoney(c.commitment.cashDue),\n', 'chase list committed is the list cash due'],
  ['src/lib/exports.ts', "const over = excess.filter((x) => x.reason !== 'Withdrawn' && x.reason !== 'Refund only')", 'const over = excess', 'withdrawn refund listed as an over-payment (pattern updated in M7)'],
  ['src/components/Reconciliation.tsx', ': result && result.notCovered.length > 0', ': false && result.notCovered.length > 0', 'hand-off button not held for investors not covered'],
  // M8 (guide v0.4): the lowered-minimum branch of item 2 was dropped; item 1 is Krillin
  ['src/tour/script.ts', 'if (!d.input || !o?.ok || !o.result.canApply) return null', 'if (!d.input || !o?.ok) return null', 'Try next item 2 offered when the preview cannot apply'],
  ['src/tour/script.ts', 'o.result.rows.find((x) => x.refund > 0)', 'o.result.rows.find((x) => x.difference < 0)', 'Try next item 2 names someone the change refunds nothing'],
  ['src/tour/script.ts', 'krillin && krillin.withdrawnOn === null && krillin.refundOnly', 'krillin && krillin.refundOnly', 'Try next item 1 offered after Krillin withdrew'],
  ['src/tour/script.ts', 'krillin.refundOnly === null && krillin.received > 0', 'krillin.received > 0', 'Try next item 1 offered with a refund-only flag (Codex M8 r1 #5)'],
  ['src/tour/script.ts', "if (l.status !== 'suggested' && l.status !== 'unmatched') return s", '', '"Do this for me" decides a line the page offers no decision on (Codex M8 r1 #1)'],
  ['src/tour/script.ts', "l && (l.status === 'confirmed' || l.status === 'rejected') ?", 'l ?', '"Do this for me" undoes a line that has no decision (Codex M8 r1 #1)'],
  ['src/tour/script.ts', "charge?.status === 'skipped' ?", 'charge ?', 'step 5 calls an in-scope line money out (Codex M8 r1 #4)'],
  ['src/tour/script.ts', "late?.status === 'future' ?", 'late ?', 'step 5 says a line in scope came after the as-of date (Codex M8 r1 #4)'],
  ['src/tour/script.ts', 'short && y && short.due > y.received', 'short && y && short.commitment.cashDue > y.received', 'step 8 quotes the listed due, not the due now (Codex M8 r1 #3)'],
  ['src/tour/script.ts', 'paid > g.received ? ` The other', 'false ? ` The other', 'step 8 hides the refund of money that reached the bank (Codex M8 r1 #3)'],
  ['src/lib/feePayer.ts', 'refund: Math.max(0, Math.max(0, R - N) - Math.max(0, R - v.cashDue)),', 'refund: Math.max(0, v.cashDue - N),', 'fee payer button counts a lower due on unpaid money as a refund (R-ALL-12.3 v0.9.2)'],
  ['src/lib/feePayer.ts', 'const R = v.received ?? v.cashDue', 'const R = v.received ?? 0', 'no reconciliation data counts as nothing received (R-ALL-12.3 v0.9.2)'],
  ['src/derive.ts', 'for (const v of investors) if (received.has(v.id)) Object.assign(v, { received: received.get(v.id)! })', '', 'the fee payer preview ignores what reconciliation received (R-ALL-12.3 v0.9.2)'],
  ['src/derive.ts', "&& !Object.hasOwn(s.withdrawals, r.id) && trimAscii(r.refundOnly) === '')", '&& !Object.hasOwn(s.withdrawals, r.id))', 'fee payer preview includes a refund-only investor (Codex M8 r2 #1)'],
  ['src/derive.ts', "if (received === null) return { input: null, errors: [{ where: 'Reconciliation'", "if (false) return { input: null, errors: [{ where: 'Reconciliation'", 'fee payer preview guesses paid in full on a broken reconciliation (Codex M8 r2 #2)'],
  ['src/lib/feePayer.ts', 'v.received !== undefined && !Number.isSafeInteger(v.received)', 'false', 'fee payer preview accepts a non-integer received (Codex M8 r2 #5)'],
  ['src/tour/script.ts', "c.allocInput?.feeBasis === 'onTop' && g && investorFees(g) === 0", "c.allocInput?.feeBasis === 'onTop' && g", 'step 8 says no investor fee when a fixed fee is charged (Codex M8 r2 #4)'],
  ['src/tour/script.ts', "k?.status === 'auto' && k.assignedTo === KRILLIN && ref !== undefined", 'ref !== undefined', "step 1 claims Krillin's reference still matches when it no longer does"],
  ['src/tour/script.ts', "return st === 'partial' || st === 'outstanding' ? [", 'return true ? [', 'step 6 highlights the chase button when nobody is on the list'],
  ['src/tour/script.ts', 'if (c.alloc && c.alloc.blockers.length === 0) {\n        const g', 'if (false) {\n        const g', 'step 10 demo without a blocker told as a blocker'],
  ['src/tour/script.ts', 'c.alloc.blockers.length === 0 && !c.alloc.scaledBack)', 'c.alloc.blockers.length === 0 && false)', 'step 10 demo claims a scale-back when the round fits the cap'],
  ['src/tour/script.ts', '` at ${formatPrice(price, c.state.deal.currency)}`', '` at ${money(c, Math.round(price / 10_000))}`', 'step 9 rounds the share price to the penny'],
  // M6 self-test review fixes
  ['src/components/Reconciliation.tsx', '    refocus.current = withdrawing\n', '', 'focus lost when the withdraw form closes (self-test B#1)'],
  ['src/components/Reconciliation.tsx', '    box.current?.focus({ preventScroll: true })\n', '', 'withdraw form opens without focus (self-test B#1, B#2)'],
  ['src/components/FeeChange.tsx', "                    moveFocus.current = 'reverse'\n", '', 'focus lost after Apply (self-test B#1)'],
  ['src/components/FeeChange.tsx', "onReversed={() => (moveFocus.current = 'heading')}", 'onReversed={() => undefined}', 'focus lost after Reverse (self-test B#1)'],
  ['src/tour/script.ts', 'if (feePayerChangeBlock(s, { ignoreStale: true }) !== null) return null', '', 'Try next item 2 offered while the panel is blocked (edited table, own terms: Codex M8 r1 #5)'],
  ['src/state.ts', 'if (!ignoreStale && allocationStale(s)) return', 'if (allocationStale(s)) return', 'Try next item 2 hidden on an out-of-date allocation (guide §8 item 2)'],
  // M6 Codex round 1
  ['src/components/FeeChange.tsx', 'consentKey !== null && consentFor === consentKey', 'consentFor !== null', 'consent carries over to another payer (Codex M6 #1)'],
  ['src/components/FeeChange.tsx', '<div role="status" aria-label="Fee payer change re-check">', '<div aria-label="Fee payer change re-check">', 're-check not announced (Codex M6 #2)'],
  // M6 Codex round 2. Not listed: the end card moving to the top when it covers a target needs real layout (jsdom has
  // no boxes); E2E-05 "end card Try next" checks it at the default size and at 375px.
  ['src/App.tsx', "(el?.hasAttribute('tabindex') ? el : null)", 'null', 'Try next item 2 focuses nothing on an unavailable panel (Codex M6 r2 #1)'],
  // M6 Codex round 3
  ['src/derive.ts', 'change.to, (id) => lines.has(id))', 'change.to)', 're-check limited to the allocation table (Codex M6 r3 #1)'],
  // M6 Codex round 4
  ['src/state.ts', '(a.name !== undefined && a.name !== row.name) || ', '', 'withdrawal consent accepted for a different name (Codex M6 r4 #1)'],
  ['src/state.ts', ' || (a.reference !== undefined && normRef(a.reference) !== normRef(row.reference))) return s', ') return s', 'withdrawal consent accepted for a different reference (Codex M6 r4 #1)'],
  ['src/components/Reconciliation.tsx', 'const withdrawing = open?.gen === gen ? open.id : null', 'const withdrawing = open?.id ?? null', 'withdraw form survives a replaced list (Codex M6 r4 #1)'],
  ['src/components/Reconciliation.tsx', '    setConsent(false)\n    setProblem(', '    setProblem(', 'tick kept after a rename (Codex M6 r4 #1)'],
  // M6 Codex round 5
  ['src/state.ts', "    if (field === 'id' && x.id === value && x.id !== id) return { ...x, needsCheck: true }\n", '', 'a row taking a refunded investor’s ID leaves the refund unflagged (Codex M6 r5 #1)'],
  ['src/state.ts', 'x.id === a.changeId && x.status === \'active\')!', 'x.id === a.changeId)!', 'Reverse picks a historical record (Codex M6 r5 #2)'],
  ['src/state.ts', '  if (new Set(x.map((c) => (c as FeePayerChange).id)).size !== x.length) return null\n', '', 'saved changes with the same ID accepted (Codex M6 r5 #2)'],
  // M6 Codex round 6 and decision 12
  ['src/state.ts', "    if ((count.get(id) ?? 0) > 1) return 'ID duplicated'\n", '', 'a duplicate investor ID stands in for the original (Codex M6 r6 #1)'],
  ['src/state.ts', 'const f = same.length === 1 ? same[0] : undefined', 'const f = same[0]', 'a duplicate fee hides the applied one (Codex M6 r6 #2)'],
  ['src/state.ts', 'needsConsent(c.to) && c.consent !== true', 'false', 'a saved change without the consent it needs stays active (Codex M6 r6 #2)'],
  // pattern updated in round 7
  ['src/state.ts', '  const marks = voidChangedMarks(loaded, loaded, false)\n', '  const marks = { state: loaded, voided: [] }\n', 'saved records that no longer fit are trusted (Codex M6 r6 #2 #3)'],
  ['src/state.ts', 'marks.voided.length ? bump(marks.state, {}) : marks.state', 'marks.state', 'a void found on load leaves the allocation current (Codex M6 r7 #1)'],
  // M6 Codex round 8
  ['src/components/Reconciliation.tsx', '<div role="status" aria-label="Fee payer change coverage">', '<div aria-label="Fee payer change coverage">', 'investors not covered are not announced (Codex M6 r8 #1)'],
  // M6 Codex round 9
  ['src/components/Reconciliation.tsx', '.filter((l) => l.voided && byId.has(l.investorId))', '.filter(() => false)', 'voided lines of withdrawn investors not announced (Codex M6 r9 #1)'],
  ['src/components/FeeChange.tsx', '<div role="status" aria-label="Fee payer change status">', '<div aria-label="Fee payer change status">', 'whole-change void not announced (Codex M6 r9 #2)'],
  ['src/lib/adjust.ts', 'effectiveDue(change, v.id, v.cashDue, v.reference).line === null)', 'false)', 'coverage and effective due disagree (Codex M6 r6 #3)'],
  ['src/derive.ts', ' && withdrawalStands(saved[x.id], x.reference)', '', 'a withdrawal counts after its reference changed (Codex M6 r6 #3)'],
  ['src/state.ts', ' && currencyLocked(s)) return s', ' && false) return s', 'currency changes while a fee payer change is active (decision 12)'],
  // ---- fix/post-v125: out-of-date pages, mixed figures, reminders (PRD v0.8.9) ----
  ['src/components/Allocation.tsx', ' && refundsToCheck.length === 0 && !stale', ' && refundsToCheck.length === 0', 'copy and export allowed while out of date (R-X-07)'],
  ['src/App.tsx', 'allocDerived.input && !pending && !allocationStale(state)', 'allocDerived.input && !pending', 'an out-of-date allocation can be handed off to exit (R-X-07)'],
  ['src/components/Distribution.tsx', 'disabled={!holdingList || pending || stale}', 'disabled={!holdingList || pending}', 'holdings export allowed while out of date (R-X-07)'],
  ['src/components/Distribution.tsx', 'disabled={!result || pending || isBlocked || stale}', 'disabled={!result || pending || isBlocked}', 'distribution export allowed while out of date (R-X-07)'],
  ['src/components/Distribution.tsx', '{stale && <p className="hint">Export is disabled until you hand off again, so old holdings are not sent on.</p>}', '', 'holdings export gives no reason while out of date'],
  ['src/components/Distribution.tsx', 'data-testid="exit-stale-actions"', 'hidden', 'distribution export reason hidden'],
  ['src/state.ts', 'allocationStale(s) && s.feePayerChanges.length > 0', 'false', 'mixed figures shown after a fee payer change (C-ALL-11)'],
  ['src/state.ts', 'allocationStale(s) && s.feePayerChanges.length > 0', 's.feePayerChanges.length > 0', 'figures hidden after the fresh hand-off too'],
  ['src/state.ts', 'allocationStale(s) && s.feePayerChanges.length > 0', 'allocationStale(s)', 'figures hidden on every stale allocation'],
  ['src/components/Allocation.tsx', '{!heldBack && <Checks', '{<Checks', 'checks still shown with the figures held back'],
  ['src/components/Allocation.tsx', 'if (copyMsg && (!canSend || copyMsg.copied !== confirmation)) setCopyMsg(null)', 'if (copyMsg && copyMsg.copied !== confirmation) setCopyMsg(null)', 'copied message stays once copying is off'],
  ['src/components/Allocation.tsx', 'if (copyMsg && (!canSend || copyMsg.copied !== confirmation)) setCopyMsg(null)', 'if (copyMsg && !canSend) setCopyMsg(null)', 'copied message stays when the text changes'],
  ['src/components/Allocation.tsx', 'data-testid="stale-actions"', 'hidden', 'copy and export give no reason while out of date'],
  ['src/lib/reconcile.ts', "candidates: [], aged: false }", "candidates: [], aged: d.status === 'rejected' && d.ageDays > thresholdDays }", 'a line marked not part of this deal keeps the reminder (C-REC-5)'],
  ['src/App.tsx', 'exitStale(state) || (state.exit.handoffVersion !== null && stale)', 'exitStale(state)', 'holdings from an out-of-date allocation not marked (R-X-07)'],
  ['src/App.tsx', 'exitStale(state) || (state.exit.handoffVersion !== null && stale)', 'exitStale(state) || stale', 'imported holdings marked out of date'],
  ['src/tour/script.ts', 'blocked(o.checks) || allocationStale(s)) return s', 'blocked(o.checks)) return s', 'the tour hands on from an out-of-date allocation (R-X-07)'],
  ['src/components/Allocation.tsx', '{a.excess.length > 0 && !heldBack && (', '{a.excess.length > 0 && (', 'refund list shown with the figures held back (C-ALL-11)'],
  ['src/tour/script.ts', 'alloc: ao?.ok && !figuresHeldBack(state) ? ao.result : null', 'alloc: ao?.ok ? ao.result : null', 'tour cards show mixed figures (C-ALL-11)'],
  ['src/App.tsx', 'if (!tour || !fn || pending) return', 'if (!tour || !fn) return', 'the tour hands on past an edit in progress (C-03)'],
  ['src/tour/script.ts', "${c.alloc ? names.join(', ') || 'Nobody' : MISSING} would fall", "${names.join(', ') || 'Nobody'} would fall", 'tour says nobody is affected when the figures are held back'],
  ['src/lib/adjust.ts', '— any problems are listed here', '— check the preview', 'reminder points at a preview that is not shown'],
  // v1.4.0: the three browser storage keys were renamed with no migration; each literal is pinned by a test
  ['src/state.ts', "export const STORAGE_KEY = 'goten:v1'", "export const STORAGE_KEY = 'deal-ops-toolkit:v1'", 'deal saved under the earlier key'],
  ['src/theme.ts', "export const THEME_KEY = 'goten:theme'", "export const THEME_KEY = 'deal-ops-toolkit:theme'", 'theme stored under the earlier key'],
  ['src/tour/progress.ts', "export const TOUR_KEY = 'goten:tour'", "export const TOUR_KEY = 'deal-ops-toolkit:tour'", 'tour progress stored under the earlier key'],
  // ---- M7 (PRD v0.9, decision J; Tech Design §10.4) ----
  ["src/lib/allocation.ts", "      pctFees: [],\n      perInvFees: [],\n      own: t,", "      pctFees: dealPct,\n      perInvFees: dealPerInv,\n      own: t,", "own terms stack on the deal investor fees (C-ALL-0)"],
  ["src/lib/allocation.ts", "      feeBasis: t.mode,", "      feeBasis: input.feeBasis,", "own fee mode ignored (C-ALL-0)"],
  ["src/lib/allocation.ts", "BigInt(T[i]) * 10_000n < BigInt(minimum - F) * BigInt(10_000 - p)", "BigInt(T[i]) < BigInt(minimum)", "scale-back minimum compares T itself (C-ALL-3, R30)"],
  ["src/lib/allocation.ts", "  if (pf && B > 0) {", "  if (pf) {", "platform fee worked out with no participants (C-ALL-9b)"],
  ["src/lib/allocation.ts", "if (S[i] >= r.preFeeInvested) platformBlocked.push(r)", "if (S[i] > r.preFeeInvested) platformBlocked.push(r)", "S = T does not block (C-ALL-9b)"],
  ["src/lib/allocation.ts", "        r.invested = r.preFeeInvested - S[i]", "        r.invested = r.preFeeInvested", "platform fee share not taken from the investment (C-ALL-9b)"],
  ["src/lib/allocation.ts", "platformFee.payer === 'investors' && (platformFee.amount > B", "(platformFee.amount > B", "a lead-paid platform fee above B blocks (C-ALL-9b)"],
  ["src/lib/money.ts", "  if (x < lo) x = lo\n", "", "platform fee minimum ignored"],
  ["src/lib/money.ts", "  const first = mulDiv(x, 1, 10_000, 'halfUp')", "  const first = mulDiv(x, 1, 10_000, 'floor')", "platform fee truncated instead of half-up"],
  ["src/lib/money.ts", "mulDiv(over, pf.addOnBps, 10_000, 'halfUp')", "mulDiv(over, pf.addOnBps, 10_000, 'floor')", "add-on truncated instead of half-up"],
  ["src/lib/waterfall.ts", "return ks.every((x) => x === ks[0]) ? { kind: 'common', k: ks[0] } : { kind: 'perInvestor', ks }", "return { kind: 'perInvestor', ks }", "equal carry still takes the per-investor path (C-DIS preamble)"],
  ["src/lib/waterfall.ts", "const shares = splitProRata(D, holdings.map((x) => x.capital))", "const shares = splitProRata(D, holdings.map(() => 1))", "proceeds split equally, not by capital (C-DIS-8)"],
  ["src/lib/waterfall.ts", "ks[i] > 0 && c.c <= ks[i]", "ks[i] > 0 && c.c <= c.k", "catch-up checked against the deal carry (C-DIS preamble)"],
  ["src/lib/waterfall.ts", "  const parts = splitProRata(carry, payees.map((p) => p.shareBps))", "  const parts = splitProRata(carry, payees.map(() => 1))", "payees split equally (C-DIS-9)"],
  ["src/lib/reconcile.ts", "    const received = sum(mine.map((r) => r.line.amount)) - refunded(c)", "    const received = sum(mine.map((r) => r.line.amount))", "received is gross, not net (C-REC-4)"],
  ["src/lib/reconcile.ts", "((bookedSoFar.get(c.id) ?? 0) - refunded(c))", "(bookedSoFar.get(c.id) ?? 0)", "C-REC-3 outstanding on gross received"],
  ["src/lib/reconcile.ts", "      received < 0\n        ? 'check-refunds'", "      received < -1_000_000_000\n        ? 'check-refunds'", "negative net not flagged (C-REC-4)"],
  ["src/lib/reconcile.ts", ".filter((c) => c.withdrawnOn === null && c.refundOnly === null)", ".filter((c) => c.withdrawnOn === null)", "refund-only investors carried into the allocation (C-REC-9)"],
  ["src/lib/csv.ts", "else if (flag === 'closed' || flag === 'yes')", "else if (flag === 'closed')", "Bulma 0.1.0's yes not read as closed (C-REC-9)"],
  ["src/lib/handoff.ts", "Object.keys(o)\n      .sort()", "Object.keys(o)", "canonical JSON keys not sorted (format §4)"],
  ["src/lib/handoff.ts", "  if (r.engine !== RULES_VERSION)", "  if (false)", "engine version not compared (format §2)"],
  ["src/lib/handoff.ts", "if (!required.includes(k) && !optional.includes(k)) this.add(", "if (false) this.add(", "unknown fields ignored (format §2)"],
  ["src/lib/handoff.ts", "    else if (pj.currency !== ctx.currency) {", "    else if (false) {", "request currency not compared (C-ALL-12)"],
  ["src/state.ts", "  return { ...s, allocation: { ...s.allocation, editedSinceRequest: true } }", "  return s", "result still exportable after an input edit (R-ALL-14)"],
  ["src/state.ts", "if (OWN_FEE_FIELDS.has(a.field) && ownTermsLocked(s, s.commitments[a.index]?.id)) return s", "if (false) return s", "own fee terms editable during an active fee payer change (C-ALL-10)"],
  ["src/lib/feePayer.ts", "target.set(row.id, row.preFeeInvested)", "target.set(row.id, row.invested)", "fee payer change targets T after the platform fee (C-ALL-10)"],
  // M7 Codex round 1
  ["src/state.ts", "'deleteInvestor', 'applyFeePayerChange', 'reverseFeePayerChange'])", "'deleteInvestor'])", "reversing a fee payer change keeps the result exportable (Codex M7 #1)"],
  ["src/state.ts", "  const covered = new Set(c.lines.map((l) => l.investorId))", "  const covered = new Set(c.lines.filter((l) => !l.voided).map((l) => l.investorId))", "own-terms scope skips lines voided in the same import (Codex M7 #3)"],
  ["src/derive.ts", "    ...(trimAscii(h.carry ?? '') ? { carryBps: c.take(parsePercent(h.carry), `Holdings row ${i + 1}, carry`, 0) } : {}),\n  }))\n  const errors = [...c.errors, ...validateHoldings", "  }))\n  const errors = [...c.errors, ...validateHoldings", "holdings export drops personal carry (Codex M7 #2)"],
  ["src/state.ts", "if (req && !readSavedRequest(req.text, req.hash).ok) return null", "if (false) return null", "saved request not re-read (Codex M7 #5)"],
  // M7 Codex round 3
  ["src/components/AllocationExtras.tsx", "    if (!alive.current || gate.current !== start) return", "    if (!alive.current) return", "request read after the sample loaded still imports (Codex M7 r3 #1)"],
  ["src/components/AllocationExtras.tsx", "    if (!alive.current || gate.current !== start || now.block !== null || now.hash !== req.hash || now.result !== result) return", "    if (false) return", "export finished after clear still downloads and logs (Codex M7 r3 #4)"],
  ["src/components/AllocationExtras.tsx", "ok: hash === req.hash }))", "ok: true }))", "restored request shown without its hash checked (Codex M7 r3 #3)"],
  ["src/state.ts", "  return voidChangeForOwnTerms(voidChangedFeeChange(marks.voided.length ? bump(marks.state, {}) : marks.state).state).state", "  return voidChangedFeeChange(marks.voided.length ? bump(marks.state, {}) : marks.state).state", "restore skips the own-terms void (Codex M7 r3 #2)"],
  ["src/lib/exports.ts", "boolean => (instrument ?? 'equity') !== 'equity'", "boolean => false", "non-equity exit exports show share cells (Codex M7 r3 #6)"],
  // G3 v1.5.0 walkthrough
  ["src/components/Reconciliation.tsx", "{x.name}: {m(x.amount)} ({x.reason})", "{x.name}: {m(x.amount)} ({x.reason === 'Withdrawn' ? 'Withdrawn' : 'Over-paid'})", "refund-only refund labelled as an over-payment (G3 v1.5.0)"],
]

// Usage (DEV_PROCESS_RULES §5):
//   --check-only          every pattern occurs exactly once in its file; seconds, no tests run
//   --since=<commit>      only the mutants a change since <commit> can affect (see scripts/mutation-select.mjs)
//   --files=a.ts,b.tsx    only the mutants in these files
//   --list                print the chosen mutants and why, run nothing
//   --budget=<minutes>    estimate the run from one clean test run; over the budget, print the list and stop (exit 2)
// A clean test run comes first: if it fails, no mutant result means anything. While a mutant is in place its file's
// original text is kept in RESTORE; a run that was killed puts it back at the start of the next run.
const arg = (name) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ??
  (process.argv.includes(`--${name}`) ? (process.argv[process.argv.indexOf(`--${name}`) + 1] ?? '') : null)
const flag = (name) => process.argv.includes(`--${name}`)

const RESTORE = '.mutation-restore.json'
if (existsSync(RESTORE)) {
  // put the original back only if the file still holds exactly the mutated text; anything else means someone has
  // already restored or edited it, and writing the old copy would lose their work
  let saved = null
  try {
    saved = JSON.parse(readFileSync(RESTORE, 'utf8'))
  } catch {
    console.log(`${RESTORE} is unreadable; deleted. Check the source with git diff`)
  }
  if (saved) {
    const now = existsSync(saved.file) ? readFileSync(saved.file, 'utf8') : null
    if (now === saved.mutated) {
      writeFileSync(saved.file, saved.orig)
      console.log(`restored ${saved.file}: a previous run stopped with a mutant in place`)
    } else console.log(`${saved.file} has changed since a previous run stopped; left as it is. Check it with git diff`)
  }
  unlinkSync(RESTORE)
}

const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : null)
const problems = occurrenceProblems(MUTANTS, read)
for (const p of problems) console.log(`${p.count === 0 ? 'MISSING ' : 'AMBIGUOUS'} ${p.label}: pattern found ${p.count} times in ${p.file}`)
if (flag('check-only')) {
  console.log(
    problems.length ? `${problems.length} of ${MUTANTS.length} patterns not found exactly once` : `${MUTANTS.length} patterns, each found exactly once`,
  )
  process.exit(problems.length ? 1 : 0)
}

let RUN = MUTANTS.map((m) => ({ mutant: m, reasons: [] }))
const filesArg = arg('files')
if (filesArg) {
  const only = new Set(
    filesArg
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean),
  )
  RUN = RUN.filter(({ mutant: [file] }) => only.has(file))
  if (RUN.length === 0) {
    console.log(`no mutants in ${[...only].join(', ')}`)
    process.exit(1)
  }
}
const since = arg('since')
if (since) {
  const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] })
  const readOld = (ref, f) => {
    try {
      return git(['show', `${ref}:${f}`])
    } catch {
      return null
    }
  }
  // from where this branch left <since>, so later commits on <since> do not show up as changes here
  const base = git(['merge-base', since, 'HEAD']).trim()
  const chosen = selectSince({
    mutants: RUN.map((r) => r.mutant),
    oldMutants: parseMutants(readOld(base, 'scripts/mutation-check.mjs') ?? 'const MUTANTS = [\n]\n'),
    diff: parseDiff(git(['diff', '-U0', '--no-color', '--no-renames', base, '--'])),
    readFile: read,
  })
  RUN = chosen
}
const scope = [filesArg && `files ${filesArg}`, since && `since ${since}`].filter(Boolean).join(', ')
console.log(`${RUN.length} of ${MUTANTS.length} mutants chosen${scope ? ` (${scope})` : ''}`)
const printList = () => {
  for (const { mutant, reasons } of RUN) console.log(`  ${mutant[0]}  ${mutant[3]}${reasons.length ? `  [${reasons.join('; ')}]` : ''}`)
}
if (flag('list')) {
  printList()
  process.exit(0)
}
if (RUN.length === 0) process.exit(problems.length ? 1 : 0)

const TEST = ['vitest', 'run', '--exclude', 'src/lib/perf.test.ts']
let child = null
let inPlace = null
const putBack = () => {
  if (inPlace) writeFileSync(inPlace.file, inPlace.orig)
  if (existsSync(RESTORE)) unlinkSync(RESTORE)
  inPlace = null
}
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(sig, () => {
    child?.kill('SIGTERM')
    putBack()
    console.log(`stopped by ${sig}; source restored`)
    process.exit(130)
  })
}
const runTests = () =>
  new Promise((done) => {
    child = spawn('npx', TEST, { stdio: 'ignore' })
    child.on('exit', (code, signal) => {
      child = null
      done({ code, signal })
    })
  })

const t0 = Date.now()
if ((await runTests()).code !== 0) {
  console.log('the unit tests fail without any mutant: fix them first')
  process.exit(1)
}
const perRun = (Date.now() - t0) / 1000
const estimate = Math.ceil((perRun * RUN.length) / 60)
console.log(`one clean run took ${perRun.toFixed(0)} s; about ${estimate} min for ${RUN.length} mutants`)
const budget = arg('budget')
if (budget && estimate > Number(budget)) {
  printList()
  console.log(`over the ${budget} min budget: not run. Report the count and reasons; the owner decides`)
  process.exit(2)
}

let survived = 0
let ran = 0
for (const { mutant } of RUN) {
  const [file, find, repl, label] = mutant
  const orig = read(file)
  if (orig === null || !orig.includes(find)) continue
  ran++
  const mutated = orig.replace(find, repl)
  inPlace = { file, orig }
  writeFileSync(RESTORE, JSON.stringify({ file, orig, mutated }))
  writeFileSync(file, mutated)
  const { code, signal } = await runTests()
  putBack()
  // only a test failure counts as caught; a test run stopped from outside says nothing about the mutant
  if (code === null) {
    console.log(`the test run for "${label}" was stopped by ${signal}; run again`)
    process.exit(1)
  }
  const passed = code === 0
  console.log(`${passed ? 'SURVIVED' : 'killed  '} ${label}`)
  if (passed) survived++
}
console.log(`${ran - survived}/${ran} mutants killed${scope ? ` (${scope}; full run: ${MUTANTS.length})` : ''}`)
if (problems.length) console.log(`${problems.length} patterns not found exactly once: see above`)
process.exit(survived || problems.length ? 1 : 0)
