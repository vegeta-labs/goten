// Guided tour script (PRD R-X-01, docs/en/05_GUIDED_TOUR.md v0.4: the Senzu Labs sample; v0.2 approved 2026-10-20, v0.3 with PRD v0.8).
// Pure: every step reads figures from the engines' results and acts only through the reducer, so the tour can
// never book, move or show money differently from the rest of the interface.
import { decide, handoffToAllocation, reconcile, type ReconcileResult } from '../lib/reconcile'
import { allocate, type AllocationInput, type AllocationResult } from '../lib/allocation'
import { carryIsFullShare, distribute, type WaterfallInput, type WaterfallResult } from '../lib/waterfall'
import { holdingsFromAllocation } from '../lib/snapshot'
import { blocked } from '../lib/outcome'
import { formatMicroShares, formatMoney, formatPercent, formatPrice, parseMoney, plainMoney } from '../lib/money'
import { SAMPLE_CAP, SAMPLE_COMMITMENTS, SAMPLE_FEES } from '../lib/sample'
import { longDate } from '../lib/messages'
import { previewFeePayerChange } from '../lib/feePayer'
import { deriveAllocation, deriveDistribution, deriveFeePayerInput, deriveReconcile } from '../derive'
import { allocationStale, exitStale, feePayerChangeBlock, figuresHeldBack, initialState, reducer, sampleState, type AppState } from '../state'

/** Shown in place of a figure the engines could not provide (a test asserts it never appears on the sample). */
export const MISSING = '(unavailable)'

export type Chapter = 'Reconciliation' | 'Allocation' | 'Exit'
export type TourTab = 'rec' | 'alloc' | 'exit'
export const CHAPTERS: Chapter[] = ['Reconciliation', 'Allocation', 'Exit']

/** What the engines say about the current state; the cards quote these figures. */
export interface Ctx {
  state: AppState
  rec: ReconcileResult | null
  alloc: AllocationResult | null
  exit: WaterfallResult | null
  allocInput: AllocationInput | null
  exitInput: WaterfallInput | null
  /** the cap as it was before the step-10 demo, which is what the tour puts back (review M3 R1 #2) */
  demoFrom: string | null
}

export function context(state: AppState, demoFrom: string | null = null): Ctx {
  const r = deriveReconcile(state)
  const ro = r.input ? reconcile(r.input) : null
  const a = deriveAllocation(state)
  const ao = a.input ? allocate(a.input) : null
  const e = deriveDistribution(state)
  const eo = e.input ? distribute(e.input) : null
  return {
    state,
    rec: ro?.ok ? ro.result : null,
    alloc: ao?.ok && !figuresHeldBack(state) ? ao.result : null,
    exit: eo?.ok ? eo.result : null,
    allocInput: a.input,
    exitInput: e.input,
    demoFrom,
  }
}

const money = (c: Ctx, v: number | undefined) => (v === undefined ? MISSING : formatMoney(v, c.state.deal.currency))
const lineOf = (c: Ctx, txn: string) => c.rec?.lines.find((l) => l.line.txnId === txn)
const nameOf = (c: Ctx, id: string | null) => c.rec?.commitments.find((x) => x.commitment.id === id)?.commitment.name ?? 'someone else'
const recRow = (c: Ctx, id: string) => c.rec?.commitments.find((x) => x.commitment.id === id)
const allocRow = (c: Ctx, id: string) => c.alloc?.rows.find((x) => x.id === id)

export interface Action {
  /** what the person is asked to do, shown as the card's instruction */
  ask: string
  done(c: Ctx): boolean
  /** "Do this for me": only what the person could do themselves (never past a blocker) */
  perform(s: AppState): AppState
  /** shown once done, so the person sees the effect before moving on */
  result(c: Ctx): string
  /** a different decision was made on this step's data: what happened, and a way back */
  wrong?(c: Ctx): string | null
  fix?(s: AppState): AppState
}

export interface Step {
  id: string
  chapter: Chapter
  tab: TourTab
  /** data-tour anchors to highlight; the first one is scrolled into view */
  targets(c: Ctx, demo: boolean): string[]
  text(c: Ctx, demo: boolean): string
  action?: Action
}

// ---------- reducer-driven actions ----------

function decideOn(s: AppState, txn: string, investorId: string | null): AppState {
  const c = context(s)
  const l = lineOf(c, txn)
  const line = l?.line
  const who = investorId ? (recRow(c, investorId)?.commitment ?? null) : null
  if (!line || (investorId && !who)) return s
  // only what the page itself offers: a decision on a suggested or unmatched line, never on an auto-booked, out-of-scope
  // or already decided one (Codex M8 r1 #1)
  if (l.status !== 'suggested' && l.status !== 'unmatched') return s
  // logged like the person's own decision, marked as the tour's (C-X-1)
  return reducer(s, { type: 'decide', lineId: line.id, decision: decide(line, who), via: 'candidate', prevStatus: lineOf(c, txn)?.status, tour: true })
}

function undoOn(s: AppState, txn: string): AppState {
  const l = lineOf(context(s), txn)
  // the page offers Undo only on a decision (Codex M8 r1 #1)
  return l && (l.status === 'confirmed' || l.status === 'rejected') ? reducer(s, { type: 'undoDecision', lineId: l.line.id, prevStatus: l.status, tour: true }) : s
}

function handOffToAllocation(s: AppState): AppState {
  const c = context(s)
  if (!c.rec) return s
  const h = handoffToAllocation(c.rec)
  return h.ok ? reducer(s, { type: 'handoff', handoff: h.value, tour: true }) : s
}

function handOffToExit(s: AppState): AppState {
  const d = deriveAllocation(s)
  const o = d.input ? allocate(d.input) : null
  if (!d.input || !o?.ok || blocked(o.checks) || allocationStale(s)) return s
  const snap = holdingsFromAllocation(o.result, d.input.priceMicros, s.allocVersion)
  return reducer(s, { type: 'handoffToExit', holdings: snap.data.rows, sharePriceMicros: snap.data.sharePriceMicros!, tour: true })
}

/** Confirm one suggested line for the expected investor (step 2). */
function confirmStep(txn: string, investorId: string, first: string): Action {
  return {
    ask: `Confirm ${first}.`,
    done: (c) => {
      const l = lineOf(c, txn)
      return l?.status === 'confirmed' && l.assignedTo === investorId
    },
    perform: (s) => decideOn(s, txn, investorId),
    result: (c) => `Booked. Booked to investors is now ${money(c, c.rec?.totals.booked)}.`,
    wrong: (c) => {
      const l = lineOf(c, txn)
      if (l?.status === 'confirmed' && l.assignedTo !== investorId)
        return `That booked ${money(c, l.line.amount)} to ${nameOf(c, l.assignedTo)}. In this sample it's ${first}'s — undo it, then confirm ${first}.`
      if (l?.status === 'rejected') return `That marked it as not part of this deal. In this sample it's ${first}'s — undo it, then confirm ${first}.`
      return null
    },
    fix: (s) => decideOn(undoOn(s, txn), txn, investorId),
  }
}

const rejected = (c: Ctx, txn: string) => lineOf(c, txn)?.status === 'rejected'

/** Mark one line "not part of this deal" (steps 3 and 4). */
function rejectStep(txn: string): Action {
  return {
    ask: "Mark it 'Not part of this deal'.",
    done: (c) => rejected(c, txn),
    perform: (s) => decideOn(s, txn, null),
    result: (c) => `Done. The line stays in scope but counts for nobody: not booked is ${money(c, c.rec?.totals.unbooked)} in total.`,
    wrong: (c) => {
      const l = lineOf(c, txn)
      return l?.status === 'confirmed'
        ? `That booked ${money(c, l.line.amount)} to ${nameOf(c, l.assignedTo)}. In this sample it isn't part of the deal — undo it, then mark it.`
        : null
    },
    fix: (s) => decideOn(undoOn(s, txn), txn, null),
  }
}

/** The sample's people and lines the cards talk about (Test Plan §3). */
const GOKU = 's01'
const YAMCHA = 's02'
const KRILLIN = 's03'
const TIEN = 's04'

/** what one investor pays in fees, whatever kind (deal fees, own terms, a platform fee share): from the engine (Codex M8 r2 #4) */
const investorFees = (g: AllocationResult['rows'][number]) => Object.values(g.fees).reduce((t, v) => t + v, 0) + (g.ownFee ?? 0) + g.platformShare

// ---------- the 12 steps ----------

export const STEPS: Step[] = [
  {
    id: 'auto',
    chapter: 'Reconciliation',
    tab: 'rec',
    // b05 is last, so the first target still decides the scroll position
    targets: () => ['rec-summary', 'rec-rule', 'line-b05'],
    text: (c) => {
      const auto = c.rec?.lines.filter((l) => l.status === 'auto').length ?? 0
      // only while Krillin's differently written reference is still booked automatically (guide v0.4 step 1)
      const k = lineOf(c, 'b05')
      const ref = recRow(c, KRILLIN)?.commitment.reference
      const written = k?.status === 'auto' && k.assignedTo === KRILLIN && ref !== undefined && k.line.reference !== ref
      const krillin = written ? ` — ${nameOf(c, KRILLIN)} wrote '${k.line.reference}' and it still matches` : ''
      return `${c.state.deal.name} is the sample: ${c.state.commitments.length} investors, ${c.state.bank.length} bank lines. ${auto} receipts were booked automatically because their reference names exactly one investor${krillin}. Everything else waits for you — nothing is booked on a guess.`
    },
  },
  {
    id: 'no-reference',
    chapter: 'Reconciliation',
    tab: 'rec',
    targets: (c) => [reviewOrLine(c, 'b03')],
    text: (c) =>
      booked(c, 'b03') ??
      `No reference at all. The payer name and amount match ${nameOf(c, GOKU)}, so ${nameOf(c, GOKU)} is suggested${score(c, 'b03', GOKU)} — but not booked. In a real deal, check the paying account is the investor's own.`,
    action: confirmStep('b03', GOKU, 'Son Goku'),
  },
  {
    id: 'long-reference',
    chapter: 'Reconciliation',
    tab: 'rec',
    targets: () => ['line-b04'],
    text: (c) => {
      const l = lineOf(c, 'b04')?.line
      return `The reference ${l?.reference ?? MISSING} contains ${nameOf(c, TIEN)}'s ${recRow(c, TIEN)?.commitment.reference ?? MISSING}, but it is a different reference — so it was never booked to ${nameOf(c, TIEN)}. The payer, ${l?.payer ?? MISSING}, is not an investor in this round.`
    },
    action: rejectStep('b04'),
  },
  {
    id: 'aged-unmatched',
    chapter: 'Reconciliation',
    tab: 'rec',
    targets: () => ['line-b02'],
    text: (c) => {
      const l = lineOf(c, 'b02')
      return `${l?.line.payer ?? MISSING} '${l?.line.reference ?? MISSING}' looks like a misdirected supplier payment, flagged after ${l?.ageDays ?? MISSING} days unmatched. The flag is a warning, not a decision. Sending money back is your call, outside this tool.`
    },
    action: rejectStep('b02'),
  },
  {
    id: 'out-of-scope',
    chapter: 'Reconciliation',
    tab: 'rec',
    targets: () => ['rec-summary', 'line-b07', 'line-b08'],
    text: (c) => {
      const t = c.rec?.totals
      // each out-of-scope sentence only while the line is still out of scope for that reason (Codex M8 r1 #4)
      const charge = lineOf(c, 'b07')
      const late = lineOf(c, 'b08')
      const out = [
        charge?.status === 'skipped' ? `The ${money(c, Math.abs(charge.line.amount))} bank charge is money out` : null,
        late?.status === 'future' ? `the ${money(c, late.line.amount)} on ${longDate(late.line.date)} came after the as-of date` : null,
      ].filter((x): x is string => x !== null)
      const scope =
        out.length === 2
          ? ` ${out[0]}, and ${out[1]}, so neither is in scope.`
          : out.length === 1
            ? ` ${out[0][0].toUpperCase()}${out[0].slice(1)}, so it is not in scope.`
            : ''
      return `Three totals, not one: ${money(c, t?.bank)} arrived in scope, ${money(c, t?.booked)} is booked to investors, ${money(c, t?.unbooked)} is not booked.${scope}`
    },
  },
  {
    id: 'chase',
    chapter: 'Reconciliation',
    tab: 'rec',
    // v0.3: the "Copy message" button is last, so the first target still decides the scroll position; the chase list and
    // its button are highlighted only while Yamcha is on it, so the card never points at a button that is not there
    targets: (c) => {
      const st = recRow(c, YAMCHA)?.status
      return st === 'partial' || st === 'outstanding' ? [`status-${YAMCHA}`, 'chase-export', `copy-message-${YAMCHA}`] : [`status-${YAMCHA}`]
    },
    text: (c) => {
      // only while someone is on the chase list, so the card never points at a button that is not there (guide v0.3 §3.1)
      const chase = c.rec?.commitments.some((x) => x.status === 'partial' || x.status === 'outstanding')
      const copy = chase ? " 'Copy message' next to the name gives you the chase email to send yourself." : ''
      const decide = recRow(c, YAMCHA)?.status === 'partial' ? ' Chasing the rest or closing on what arrived is your decision, agreed with the investor.' : ''
      return `${paymentStory(c, YAMCHA, nameOf(c, YAMCHA))}${copy}${decide}`
    },
  },
  {
    id: 'hand-off',
    chapter: 'Reconciliation',
    tab: 'rec',
    targets: () => ['rec-checks', 'handoff'],
    text: () =>
      "Every suggestion is decided, so hand-off unlocks — and every figure has passed its self-checks. Hand-off takes a snapshot: if you change reconciliation later, Allocation says 'out of date' instead of changing silently.",
    action: {
      ask: 'Hand off to allocation.',
      done: (c) => c.state.allocation.handoffVersion !== null && !allocationStale(c.state),
      perform: handOffToAllocation,
      result: (c) => `Handed off: ${c.state.allocation.investors.length} investors are now in Allocation.`,
    },
  },
  {
    id: 'allocated',
    chapter: 'Allocation',
    tab: 'alloc',
    targets: () => ['alloc-totals', `alloc-${GOKU}`, `alloc-${YAMCHA}`],
    text: (c) => {
      const fee = c.allocInput?.fees.find((f) => f.payer === 'investors' && f.kind === 'percent')
      const g = allocRow(c, GOKU)
      const y = allocRow(c, YAMCHA)
      const feeWords = fee ? `the ${formatPercent(fee.value)} ${fee.label}` : 'fees'
      // what reached the bank (reconciliation), not what was carried into allocation: they differ after a refund (Codex M8 r1 #3)
      const paid = recRow(c, GOKU)?.received
      const back = g && paid !== undefined && paid > g.received ? ` The other ${money(c, paid - g.received)} is listed for refund.` : ''
      const basis =
        c.allocInput?.feeBasis === 'onTop' && fee && g
          ? `Fees are on top in this round: ${nameOf(c, GOKU)} paid ${money(c, paid)}, so ${money(c, g.invested)} buys shares and ${money(c, g.fees[fee.id])} is ${feeWords}.${back}`
          : c.allocInput?.feeBasis === 'onTop' && g && investorFees(g) === 0
            ? `${nameOf(c, GOKU)} paid ${money(c, paid)}, so ${money(c, g.invested)} buys shares; no fee is paid by investors.${back}`
            : c.allocInput?.feeBasis === 'onTop' && g
              ? `Fees are on top in this round: ${nameOf(c, GOKU)} paid ${money(c, paid)}, so ${money(c, g.invested)} buys shares and ${money(c, investorFees(g))} is fees.${back}`
            : `Fees come out of the payment in this round: ${nameOf(c, GOKU)} paid ${money(c, paid)}, so ${money(c, g?.invested)} buys shares.${back}`
      const short = recRow(c, YAMCHA)
      const yamcha =
        short && y && short.due > y.received
          ? ` ${nameOf(c, YAMCHA)} is in on ${money(c, y.invested)} from the ${money(c, y.received)} that arrived, not the ${money(c, short.due)} due — in this sample the lead chose to close without the rest.`
          : ''
      const pf = c.alloc?.totals.platformFee
      const platform =
        pf && pf.payer === 'lead' ? ` The ${money(c, pf.amount)} pro-rata platform fee is invoiced to the lead, so no investor's amount changes.` : ''
      return `${basis}${yamcha}${platform}`
    },
  },
  {
    id: 'fractional-shares',
    chapter: 'Allocation',
    tab: 'alloc',
    targets: () => [`shares-${GOKU}`],
    text: (c) => {
      const a = allocRow(c, GOKU)
      const price = c.allocInput?.priceMicros
      const shares = a?.microShares != null ? formatMicroShares(a.microShares) : MISSING
      const at = price != null ? ` at ${formatPrice(price, c.state.deal.currency)}` : ''
      return `Investors hold fractional shares through the nominee: ${nameOf(c, GOKU)}'s ${money(c, a?.invested)}${at} is ${shares} shares, never rounded up. S/EIS relief needs whole shares — if ${nameOf(c, GOKU)} claimed it, ${a?.claimableShares?.toLocaleString('en-GB') ?? MISSING} could be claimed and ${money(c, a?.nonClaimable ?? undefined)} couldn't. The tool flags it; it doesn't judge eligibility.`
    },
  },
  {
    id: 'scale-back',
    chapter: 'Allocation',
    tab: 'alloc',
    targets: (c, demo) => (demo ? (c.alloc && c.alloc.blockers.length === 0 ? ['alloc-totals', `alloc-${GOKU}`] : ['blockers']) : ['cap']),
    text: (c, demo) => {
      if (!demo) return 'What if the round were capped? When a round is oversubscribed, everyone is scaled back pro rata.'
      if (c.alloc && c.alloc.blockers.length === 0 && !c.alloc.scaledBack)
        return `The round fits within the ${money(c, c.allocInput?.cap ?? undefined)} cap, so nobody is scaled back. Next puts the cap back to ${capWords(c)}.`
      if (c.alloc && c.alloc.blockers.length === 0) {
        const g = allocRow(c, GOKU)
        return `Everyone is scaled back by the same share: ${money(c, c.alloc.totals.invested)} invested and ${money(c, c.alloc.totals.refunds)} refunded — ${nameOf(c, GOKU)} keeps ${money(c, g?.invested)} and gets ${money(c, g?.refund)} back. Nobody falls below the ${money(c, c.allocInput?.minimum)} minimum, so nothing is blocked. Next puts the cap back to ${capWords(c)}.`
      }
      const names = c.alloc?.blockers.find((b) => b.code === 'scale-back-below-minimum')?.names ?? []
      return `${c.alloc ? names.join(', ') || 'Nobody' : MISSING} would fall below the ${money(c, c.allocInput?.minimum)} minimum, so the allocation is blocked and named — the tool won't fix it quietly. Next puts the cap back to ${capWords(c)}.`
    },
  },
  {
    id: 'confirmation',
    chapter: 'Allocation',
    tab: 'alloc',
    targets: () => ['confirmation', 'handoff-exit'],
    text: (c) =>
      `This is the summary the lead confirms before ${c.alloc?.totals.wire != null ? money(c, c.alloc.totals.wire) : 'money'} goes to the company: totals, fees, refunds, every investor. Copy it into your email. Then carry the holdings into the exit.`,
    action: {
      ask: 'Hand off to exit distribution.',
      done: (c) => c.state.exit.handoffVersion !== null && !exitStale(c.state),
      perform: handOffToExit,
      result: (c) => `Handed off: ${c.state.exit.holdings.length} holdings are now in Exit distribution.`,
    },
  },
  {
    id: 'exit',
    chapter: 'Exit',
    tab: 'exit',
    targets: () => ['exit-steps'],
    text: (c) => {
      const x = c.exitInput
      const terms = x?.carry.mode === 'fixed' ? x.carry : null
      const r = c.exit
      const head = `Exit: ${money(c, x?.proceeds)} back, ${money(c, x?.exitCosts)} costs, after ${x ? x.years100 / 100 : MISSING} years.`
      // every clause is read off the engine's result, so the card stays true if the terms are changed (review M3 #4, R1 #4)
      if (r && r.shortfall > 0) return `${head} The costs are more than the proceeds by ${money(c, r.shortfall)}, so nothing can be paid out.`
      if (r && r.returnOfCapital < r.capital)
        return `${head} Investors get back ${money(c, r.returnOfCapital)} of the ${money(c, r.capital)} they put in. There is no profit, so no carry.`
      const hurdle =
        terms && terms.h > 0 && r?.steps.some((st) => st.label === 'Preferred return (hurdle)') ? `, then a hurdle of ${formatPercent(terms.h)} a year` : ''
      const catchUp = r?.steps.some((st) => st.label === 'Lead catch-up') ? ', then the lead catches up' : ''
      const ending =
        r && terms && carryIsFullShare(r, terms.k)
          ? `Carry ends at exactly ${formatPercent(terms.k)} of the profit: ${money(c, r.carry)}.`
          : `Carry to the lead: ${money(c, r?.carry)}.`
      return `${head} Investors get their ${money(c, r?.returnOfCapital)} back first${hurdle}${catchUp}. ${ending}`
    },
  },
]

function capWords(c: Ctx): string {
  const from = c.demoFrom ?? SAMPLE_CAP_TEXT
  if (from.trim() === '') return 'no cap'
  const p = parseMoney(from, c.state.deal.currency)
  return p.ok ? money(c, p.value) : `"${from}"`
}

/** The sample's round cap, as the tour restores it after the step-10 demo. */
export const SAMPLE_CAP_TEXT = plainMoney(SAMPLE_CAP)
export const DEMO_CAP_TEXT = '30000'
/** The step-10 card button (guide v0.4): a what-if, so it says so. */
export const DEMO_CAP_ASK = 'What if the cap were £30,000?'

/** " (score 0.55)", or nothing once the line is no longer a suggestion (review M3 R1 #5). */
function score(c: Ctx, txn: string, investorId: string): string {
  const s = lineOf(c, txn)?.candidates.find((x) => x.commitmentId === investorId)?.score
  return s === undefined ? '' : ` (score ${s.toFixed(2)})`
}

/** While a line waits in the review queue the card points there; once decided, at its row in the bank lines table. */
const reviewOrLine = (c: Ctx, txn: string) => (lineOf(c, txn)?.status === 'suggested' ? `review-${txn}` : `line-${txn}`)

/** Card text once the line has been booked by hand, so the card never says "not booked" next to "Booked". */
function booked(c: Ctx, txn: string): string | null {
  const l = lineOf(c, txn)
  return l?.status === 'confirmed'
    ? `${money(c, l.line.amount)} from ${l.line.payer} is now booked to ${nameOf(c, l.assignedTo)} — by you, not by a guess.`
    : null
}

/** Describe one investor's payment as reconciliation sees it now (review M3 R1 #3: live edits keep the card true). */
function paymentStory(c: Ctx, id: string, first: string): string {
  const r = recRow(c, id)
  if (!r) return ''
  if (r.status === 'partial') return `${first} is ${money(c, -r.difference)} short — on the chase list you can export.`
  if (r.status === 'outstanding') return `${first} has not paid — on the chase list you can export.`
  if (r.status === 'overpaid') return `${first} paid ${money(c, r.difference)} more than due — listed as a refund, not invested.`
  return `${first} has paid in full.`
}

export const firstStepOf = (ch: Chapter) => STEPS.findIndex((s) => s.chapter === ch)

/**
 * Deterministic replay: the sample plus the actions of every step before `n` (resume, chapter jumps, E2E-05). It loads
 * the sample through the reducer, so the log starts again at sample_loaded and the replayed decisions are not doubled (C-X-1).
 */
export function stateAt(n: number, base: AppState): AppState {
  let s: AppState = { ...reducer(base, { type: 'loadSample' }), disclaimerAccepted: true }
  for (const step of STEPS.slice(0, n)) if (step.action && !step.action.done(context(s))) s = step.action.perform(s)
  return s
}

/** Can the tour continue at step `n` on this data? Every earlier action must still hold, and the sample must be intact. */
export function prerequisitesMet(n: number, s: AppState): boolean {
  const c = context(s)
  if (!c.rec || s.commitments.length !== SAMPLE_COMMITMENTS.length) return false
  // past the scale-back demo the sample's cap must be back, or later steps would sit on a blocked or scaled-back allocation
  // (review M3 #2; on the Senzu sample the demo cap blocks nobody, so the demo value itself counts too)
  if (
    n > STEPS.findIndex((st) => st.id === 'scale-back') &&
    c.state.allocation.handoffVersion !== null &&
    (c.alloc?.blockers.length || s.allocation.cap === DEMO_CAP_TEXT)
  )
    return false
  return STEPS.slice(0, n).every((step) => !step.action || step.action.done(c))
}

/** The data a person can change, in a form that does not depend on the order decisions were made in. */
function tourData(x: AppState): string {
  const decisions = Object.entries(x.decisions).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  // the log and the initials are not deal data: counting them, the page would never look unchanged (Tech Design §9.3)
  return JSON.stringify([
    { ...x.deal, initials: '' },
    x.commitments,
    x.bank,
    decisions,
    x.allocation.price,
    x.allocation.cap,
    x.allocation.fees,
    x.allocation.investors,
    x.allocation.excess,
    // v0.9 allocation settings and the imported request (Codex M7 r2 #3)
    x.allocation.instrument,
    x.allocation.platformFee,
    x.allocation.handoffRequest,
    { ...x.exit, handoffVersion: null },
    Object.entries(x.withdrawals).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    x.feePayerChanges,
  ])
}

/**
 * Is the page exactly where the tour would have it at step `n` (the sample plus the tour's actions)? Resume, chapter
 * jumps and Replay only go ahead silently when it is; otherwise the person's edits would be replaced (Codex M3 R1 #1, #3).
 */
export function tourIntact(n: number, s: AppState, demoFrom: string | null = null): boolean {
  // while the demo's value is still on screen, the person's cap is the one the demo replaced; otherwise what is on screen
  // (Codex M3 R2 #8: a cap set before or during the demo is a person's edit, not the tour's)
  const cap = demoFrom !== null && s.allocation.cap === DEMO_CAP_TEXT ? demoFrom : s.allocation.cap
  const mine = tourData({ ...s, allocation: { ...s.allocation, cap } })
  // the current step's own action may already be done, so the page can be one action ahead of the replay point
  return mine === tourData(stateAt(n, s)) || (n < STEPS.length && mine === tourData(stateAt(n + 1, s)))
}

/** True when the page holds nothing a person would lose by starting the tour. */
export function nothingToLose(s: AppState): boolean {
  // everything a person can type counts: settings, terms and fees as well as the tables (review M3 #1)
  // a fresh page (its as-of date is just "today"), or the untouched sample
  // the as-of date counts too: an edited date is data, and an old untouched page errs on the side of asking (Codex M3 R3 #11)
  return tourData(s) === tourData(initialState()) || tourData(s) === tourData(sampleState(s))
}

/**
 * R-X-01.3: loading the sample goes ahead without asking only when it would lose nothing: the deal data is a fresh page or
 * the untouched sample, and the activity log holds no more than the entry that loading the sample writes.
 */
export function sampleLosesNothing(s: AppState): boolean {
  const { entries, truncated } = s.log
  return truncated === null && entries.length <= 1 && entries.every((e) => e.event === 'sample_loaded') && nothingToLose(s)
}

// ---------- end card "Try next" (guide v0.3 §3.2) ----------

export interface TryNext {
  text: string
  tab: TourTab
  /** data-tour anchor that "Take me to it" brings into view and focuses; it never acts (§1: the person decides) */
  target: string
}

/** The sample's fee for item 2 (guide v0.4 §3.2); item 1 is Krillin. */
const PLATFORM_FEE = SAMPLE_FEES[0].id

/**
 * Item 2: what if the company paid the sample's investor fee? Shown only when the preview can be applied (guide v0.4
 * dropped v0.3's lowered-minimum branch: no sample state reaches it). Names the first investor who has paid in full.
 */
function feePayerItem(c: Ctx): TryNext | null {
  const s = c.state
  const fee = s.allocation.fees.find((f) => f.id === PLATFORM_FEE)
  if (!fee || fee.payer !== 'investors' || fee.kind !== 'percent' || !c.allocInput) return null
  // the panel must be usable — except that an out-of-date allocation still counts: after item 1 the item stays and the
  // panel says to hand off again (guide v0.3 §8 item 2)
  // (v0.4: the same checks as the panel, own fee terms included — Codex M8 r1 #5)
  if (feePayerChangeBlock(s, { ignoreStale: true }) !== null) return null
  const d = deriveFeePayerInput(s, fee.id, 'company')
  const o = d.input ? previewFeePayerChange(d.input) : null
  if (!d.input || !o?.ok || !o.result.canApply) return null
  const lead = `What if the company paid the ${formatPercent(Number(fee.value) * 100)} ${fee.label}? Change who pays it to the company`
  // the first investor for whom the change creates a refund (R-ALL-12.3 v0.9.2: money actually paid back)
  const paid = o.result.rows.find((x) => x.refund > 0)
  const text = paid
    ? `${lead}: ${paid.name}'s amount due drops from ${money(c, paid.currentDue)} to ${money(c, paid.newDue)}, so the ${money(c, paid.refund)} already paid becomes a refund.`
    : `${lead}, then apply and see each investor's new amount due.`
  return { text, tab: 'alloc', target: 'fee-payer' }
}

/** Items whose premise does not hold on the current data are left out, never shown as unavailable. */
export function tryNext(c: Ctx): TryNext[] {
  const items: TryNext[] = []
  const krillin = recRow(c, KRILLIN)
  // the page offers "Mark … withdrawn" only without a refund-only flag (Codex M8 r1 #5)
  if (krillin && krillin.withdrawnOn === null && krillin.refundOnly === null && krillin.received > 0)
    items.push({
      text: `What if ${krillin.commitment.name} withdrew? Mark ${krillin.commitment.name} withdrawn — you'll need the investor's written consent. The ${money(c, krillin.received)} paid moves to refunds.`,
      tab: 'rec',
      target: `withdraw-${KRILLIN}`,
    })
  const fp = feePayerItem(c)
  if (fp) items.push(fp)
  const confirmed = c.rec?.lines.find((l) => l.status === 'confirmed')
  if (confirmed) items.push({ text: "Undo a confirmed payment to see 'Copy query'.", tab: 'rec', target: `undo-${confirmed.line.txnId ?? confirmed.line.id}` })
  return items
}
