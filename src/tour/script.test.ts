// Guided tour script (R-X-01, docs/en/05_GUIDED_TOUR.md v0.4: the Senzu Labs sample): replay, card figures, recovery.
import { describe, expect, it } from 'vitest'
import {
  MISSING,
  context,
  tourIntact,
  nothingToLose,
  sampleLosesNothing,
  prerequisitesMet,
  stateAt,
  STEPS,
  firstStepOf,
  DEMO_CAP_TEXT,
  SAMPLE_CAP_TEXT,
  tryNext,
} from './script'
import { allocationStale, initialState, reducer, type AppState } from '../state'
import { handoffToAllocation } from '../lib/reconcile'
import { carryIsFullShare, distribute } from '../lib/waterfall'

// the sample's as-of date (Test Plan §3)
const base = initialState(new Date('2026-11-13T12:00:00Z'))

describe('carryIsFullShare', () => {
  it('TC-DIS-04 with a 100% catch-up the carry is 20% of all profit; TC-DIS-05 without one it is not', () => {
    const holdings = [
      { id: 'a', name: 'A', capital: 6_000_000 },
      { id: 'b', name: 'B', capital: 4_000_000 },
    ]
    const run = (c: number) => distribute({ holdings, proceeds: 30_000_000, exitCosts: 0, years100: 500, carry: { mode: 'fixed', k: 2000, h: 800, c } })
    const full = run(10_000)
    const none = run(0)
    if (!full.ok || !none.ok) throw new Error('engine failed')
    expect(carryIsFullShare(full.result, 2000)).toBe(true)
    expect(carryIsFullShare(none.result, 2000)).toBe(false)
  })
})

/** Step 10 with the demo cap set: on the sample, everyone is scaled back and nobody is blocked (Test Plan §3). */
const demoAt = (i: number) => reducer(stateAt(i, base), { type: 'setAllocation', patch: { cap: DEMO_CAP_TEXT } })
/** The same demo with the minimum raised to £4,000, so Krillin's £3,333.33 falls below it: the blocker branch. */
const blockedDemoAt = (i: number) => reducer(demoAt(i), { type: 'setDeal', patch: { minimum: '4000' } })

describe('guided tour script', () => {
  it('R-X-01 has the 12 approved steps in three chapters', () => {
    expect(STEPS).toHaveLength(12)
    expect([firstStepOf('Reconciliation'), firstStepOf('Allocation'), firstStepOf('Exit')]).toEqual([0, 7, 11])
  })

  it('R-X-01 replaying every action reaches the Test Plan §3 exit figures', () => {
    const c = context(stateAt(STEPS.length, base))
    expect(c.rec?.totals.booked).toBe(4_590_000)
    expect(c.alloc?.totals.invested).toBe(4_500_000)
    expect(c.alloc?.totals.refunds).toBe(0)
    expect(c.alloc?.totals.wire).toBe(4_500_000)
    expect(c.alloc?.totals.platformFee).toEqual({ amount: 225_000, base: 4_500_000, payer: 'lead' })
    expect(c.exit?.carry).toBe(2_670_000)
    expect(c.exit?.investorsTotal).toBe(15_180_000)
    expect(c.state.exit.holdings).toHaveLength(4)
  })

  it('R-X-01 every card quotes real figures from the engines (nothing missing)', () => {
    const texts = STEPS.map((step, i) => {
      const c = context(stateAt(i, base))
      return [step.text(c, false), ...(step.id === 'scale-back' ? [step.text(context(demoAt(i)), true), step.text(context(blockedDemoAt(i)), true)] : [])]
    }).flat()
    for (const t of texts) expect(t).not.toContain(MISSING)
    const all = texts.join('\n')
    for (const figure of [
      '4 investors, 8 bank lines. 3 receipts were booked automatically',
      "Krillin wrote 'BUV68WUZ SENZU' and it still matches",
      'Son Goku is suggested (score 0.55)',
      "The reference BU-QUEKC79 contains Tien's BU-QUEKC7",
      'The £45.00 bank charge is money out',
      'The payer, PILAF, is not an investor in this round.',
      "WESTBRIDGE SUPPLIES 'INV 4471'",
      'after 14 days unmatched',
      '£52,240.00 arrived in scope, £45,900.00 is booked to investors, £6,340.00 is not booked',
      'the £3,000.00 on 16 November 2026 came after the as-of date',
      'Yamcha is £10,200.00 short',
      'Son Goku paid £10,200.00, so £10,000.00 buys shares and £200.00 is the 2% Lead fee',
      'Yamcha is in on £15,000.00 from the £15,300.00 that arrived, not the £25,500.00 due',
      'The £2,250.00 pro-rata platform fee is invoiced to the lead',
      "Son Goku's £10,000.00 at £1.50 is 6666.666666 shares",
      "6,666 could be claimed and £1.00 couldn't",
      '£30,000.00 invested and £15,300.00 refunded — Son Goku keeps £6,666.67 and gets £3,400.00 back',
      'Nobody falls below the £1,000.00 minimum',
      'Krillin would fall below the £4,000.00 minimum',
      'back to £250,000.00',
      'before £45,000.00 goes to the company',
      '£180,000.00 back, £1,500.00 costs, after 5 years',
      'their £45,000.00 back first, then a hurdle of 8% a year, then the lead catches up',
      'exactly 20% of the profit: £26,700.00',
    ])
      expect(all).toContain(figure)
  })

  it('TC-ALL-50 the tour does not hand on to exit from an allocation that is out of date', () => {
    const i = STEPS.findIndex((x) => x.id === 'confirmation')
    // an as-of date before Yamcha's receipt changes reconciliation after the hand-off
    const stale = reducer(stateAt(i, base), { type: 'setDeal', patch: { asOf: '2026-11-08' } })
    expect(allocationStale(stale)).toBe(true)
    expect(STEPS[i].action!.perform(stale).exit.handoffVersion).toBeNull()
  })

  it('TC-ALL-51 the tour cards show no allocation figures while they are held back after a fee payer change', () => {
    const i = STEPS.findIndex((x) => x.id === 'allocated')
    const ready = stateAt(i, base)
    expect(context(ready).alloc).not.toBeNull()
    const moved = reducer(ready, { type: 'applyFeePayerChange', feeId: 'f1', to: 'company', consent: true })
    expect(moved.feePayerChanges.length).toBe(1)
    expect(context(moved).alloc).toBeNull()
    expect(STEPS[i].text(context(ready), false)).toContain('£10,000.00 buys shares')
    expect(STEPS[i].text(context(moved), false)).not.toContain('£10,000.00 buys shares')
    expect(STEPS[i + 1].text(context(moved), false)).toContain(MISSING)
    const scale = STEPS.find((x) => x.id === 'scale-back')!
    expect(scale.text(context(moved), true)).toContain(MISSING)
    expect(scale.text(context(moved), true)).not.toContain('Nobody')
  })

  it('R-X-01 each action step is not done before its action and done after it', () => {
    STEPS.forEach((step, i) => {
      if (!step.action) return
      const before = stateAt(i, base)
      expect(step.action.done(context(before))).toBe(false)
      expect(step.action.done(context(step.action.perform(before)))).toBe(true)
    })
  })

  it('R-X-01 a wrong decision is named, and "Fix it for me" restores the right one', () => {
    const i = STEPS.findIndex((s) => s.id === 'no-reference')
    let s = stateAt(i, base)
    const c = context(s)
    const line = c.rec!.lines.find((l) => l.line.txnId === 'b03')!.line
    const ben = c.rec!.commitments.find((x) => x.commitment.id === 's02')!.commitment
    s = reducer(s, {
      type: 'decide',
      lineId: line.id,
      decision: {
        kind: 'assign',
        commitmentId: ben.id,
        lineFp: JSON.stringify([line.id, line.txnId, line.date, line.amount, line.payer, line.reference]),
        commitmentFp: JSON.stringify([ben.id, ben.name, ben.email, ben.reference, ben.cashDue, ben.scheme]),
      },
    })
    const action = STEPS[i].action!
    expect(action.done(context(s))).toBe(false) // booked, but to the wrong person
    expect(action.wrong!(context(s))).toBe("That booked £10,200.00 to Yamcha. In this sample it's Son Goku's — undo it, then confirm Son Goku.")
    expect(action.done(context(action.fix!(s)))).toBe(true)
  })

  it('R-X-01 resume needs every earlier action to still hold', () => {
    const s = stateAt(5, base)
    expect(prerequisitesMet(5, s)).toBe(true)
    expect(prerequisitesMet(5, reducer(s, { type: 'undoDecision', lineId: 'b03' }))).toBe(false)
    expect(prerequisitesMet(1, base)).toBe(false) // no sample loaded
  })

  it('R-X-01 starting the tour only asks first when there is something to lose', () => {
    // a fresh page is one made today: `base` is pinned to 2026-11-13, so it only counts as fresh on that day (G3 v1.1.0 check)
    expect(nothingToLose(initialState())).toBe(true)
    expect(nothingToLose(reducer(base, { type: 'loadSample' }))).toBe(true)
    expect(nothingToLose(stateAt(3, base))).toBe(false) // decisions made
    expect(nothingToLose(reducer(base, { type: 'addCommitment' }))).toBe(false)
  })

  it('the demo cap and the sample cap are what step 10 sets and restores', () => {
    expect([DEMO_CAP_TEXT, SAMPLE_CAP_TEXT]).toEqual(['30000', '250000.00'])
  })

  it('R-X-01 anything a person typed counts as something to lose, not just the tables (review M3 #1)', () => {
    const yesterday = initialState(new Date('2026-11-12T12:00:00Z'))
    expect(nothingToLose(yesterday)).toBe(false) // a page from another day: its date may have been set on purpose, so ask (Codex M3 R3 #11)
    expect(nothingToLose(reducer(base, { type: 'setDeal', patch: { name: 'My real deal' } }))).toBe(false)
    expect(nothingToLose(reducer(base, { type: 'setAllocation', patch: { price: '1.5' } }))).toBe(false)
    expect(nothingToLose(reducer(base, { type: 'addFee' }))).toBe(false)
    expect(nothingToLose(reducer(base, { type: 'setExit', patch: { proceeds: '2500000' } }))).toBe(false)
  })

  it('R-X-01 a demo cap left behind stops resuming past step 10 (review M3 #2)', () => {
    // on the sample the demo blocks nobody, so the minimum is raised too: the check is about a blocked allocation
    const at10 = stateAt(9, base)
    const demo = blockedDemoAt(9)
    expect(context(demo).alloc?.blockers.length).toBeGreaterThan(0)
    expect(prerequisitesMet(10, at10)).toBe(true)
    expect(prerequisitesMet(10, demo)).toBe(false)
    expect(prerequisitesMet(9, demo)).toBe(true) // at the demo step itself the tour can still put it back
  })

  it('R-X-01 the Senzu demo cap left behind stops resuming past step 10 even though it blocks nobody', () => {
    const demo = demoAt(9)
    expect(context(demo).alloc?.blockers).toHaveLength(0)
    expect(prerequisitesMet(10, demo)).toBe(false)
    expect(prerequisitesMet(10, stateAt(9, base))).toBe(true)
  })

  it('R-X-01 the step-10 demo points at the scaled-back totals, or at the blockers when someone is blocked', () => {
    const i = STEPS.findIndex((st) => st.id === 'scale-back')
    expect(STEPS[i].targets(context(stateAt(i, base)), false)).toEqual(['cap'])
    expect(STEPS[i].targets(context(demoAt(i)), true)).toEqual(['alloc-totals', 'alloc-s01'])
    const blockedC = context(blockedDemoAt(i))
    expect(STEPS[i].targets(blockedC, true)).toEqual(['blockers'])
    expect(STEPS[i].text(blockedC, true)).toBe(
      "Krillin would fall below the £4,000.00 minimum, so the allocation is blocked and named — the tool won't fix it quietly. Next puts the cap back to £250,000.00.",
    )
  })

  it('R-X-01 the step-10 demo claims a scale-back only when there is one (M8 self-test #3)', () => {
    const i = STEPS.findIndex((st) => st.id === 'scale-back')
    const fits = reducer(stateAt(i, base), { type: 'setAllocation', patch: { cap: '60000' } })
    const c = context(fits)
    expect(c.alloc?.scaledBack).toBe(false)
    expect(STEPS[i].text(c, true)).toBe('The round fits within the £60,000.00 cap, so nobody is scaled back. Next puts the cap back to £250,000.00.')
    expect(STEPS[i].text(context(demoAt(i)), true)).toContain('Everyone is scaled back by the same share')
  })

  it('R-X-01 step 9 quotes the share price as the app shows it, not rounded to the penny (M8 self-test #2)', () => {
    const i = STEPS.findIndex((st) => st.id === 'fractional-shares')
    expect(STEPS[i].text(context(stateAt(i, base)), false)).toContain(' at £1.50 is ')
    const odd = reducer(stateAt(i, base), { type: 'setAllocation', patch: { price: '2.4137' } })
    expect(STEPS[i].text(context(odd), false)).toContain(' at £2.4137 is ')
  })

  it('R-X-01 the exit card only says what the engine shows when the terms are changed (review M3 #4)', () => {
    const i = STEPS.findIndex((st) => st.id === 'exit')
    // £60,000 back: a profit, but below the hurdle, so no catch-up and no carry
    const changed = reducer(stateAt(i, base), { type: 'setExit', patch: { proceeds: '60000' } })
    const t = STEPS[i].text(context(changed), false)
    expect(t).not.toContain('exactly')
    expect(t).not.toContain('catches up')
    expect(t).toContain('Carry to the lead: £0.00.')
  })

  it('R-X-01 a confirmation step, once done, points at the booked row and no longer says "not booked" (Codex M3 R1 #5)', () => {
    const i = STEPS.findIndex((st) => st.id === 'no-reference')
    const before = stateAt(i, base)
    expect(STEPS[i].targets(context(before), false)).toEqual(['review-b03'])
    const after = STEPS[i].action!.perform(before)
    expect(STEPS[i].targets(context(after), false)).toEqual(['line-b03'])
    const t = STEPS[i].text(context(after), false)
    expect(t).toBe('£10,200.00 from SON GOKU is now booked to Son Goku — by you, not by a guess.')
  })

  it('R-X-01 step 6 tells each payment as it now stands (Codex M3 R1 #3)', () => {
    const i = STEPS.findIndex((st) => st.id === 'chase')
    const at = stateAt(i, base)
    const yamcha = (value: string) => reducer(at, { type: 'editBank', index: at.bank.findIndex((b) => b.id === 'b06'), field: 'amount', value })
    expect(STEPS[i].text(context(yamcha('30000')), false)).toBe('Yamcha paid £4,500.00 more than due — listed as a refund, not invested.')
    expect(STEPS[i].text(context(yamcha('25500')), false)).toBe('Yamcha has paid in full.')
  })

  it('R-X-01 the exit card tells a loss and a shortfall as they are (Codex M3 R1 #4)', () => {
    const i = STEPS.findIndex((st) => st.id === 'exit')
    const at = stateAt(i, base)
    const loss = STEPS[i].text(context(reducer(at, { type: 'setExit', patch: { proceeds: '40000' } })), false)
    expect(loss).toContain('Investors get back £38,500.00 of the £45,000.00 they put in. There is no profit, so no carry.')
    const short = STEPS[i].text(context(reducer(at, { type: 'setExit', patch: { proceeds: '1000' } })), false)
    expect(short).toContain('The costs are more than the proceeds by £500.00, so nothing can be paid out.')
  })

  it('R-X-01 the tour data check ignores the order of decisions and only the demo cap during the demo (Codex M3 R1 #1, #3)', () => {
    const at6 = stateAt(5, base)
    expect(tourIntact(5, at6)).toBe(true)
    expect(tourIntact(1, STEPS[1].action!.perform(stateAt(1, base)))).toBe(true) // step 2 with its own action done
    expect(tourIntact(1, stateAt(3, base))).toBe(false) // two actions ahead is not where step 2 left it
    // the same decisions made in another order are still the tour's state
    const reordered = { ...at6, decisions: Object.fromEntries(Object.entries(at6.decisions).reverse()) }
    expect(tourIntact(5, reordered)).toBe(true)
    expect(tourIntact(5, reducer(at6, { type: 'editBank', index: 3, field: 'amount', value: '3000' }))).toBe(false)
    const at10 = stateAt(9, base)
    const demo = reducer(at10, { type: 'setAllocation', patch: { cap: DEMO_CAP_TEXT } })
    expect(tourIntact(9, demo, SAMPLE_CAP_TEXT)).toBe(true) // the demo replaced the sample's own cap
    expect(tourIntact(9, demo)).toBe(false)
    expect(tourIntact(9, demo, '120000')).toBe(false) // Codex M3 R2 #8 A: the demo replaced the person's cap
    expect(tourIntact(9, reducer(at10, { type: 'setAllocation', patch: { cap: '120000' } }), SAMPLE_CAP_TEXT)).toBe(false) // B: edited during the demo
  })

  it('R-ALL-11 "Do this for me" cannot hand off a blocked allocation', () => {
    const i = STEPS.findIndex((st) => st.id === 'confirmation')
    // the demo cap alone blocks nobody on the sample; with the minimum at £4,000 Krillin is blocked
    const blockedState = blockedDemoAt(i)
    expect(context(blockedState).alloc?.blockers.length).toBeGreaterThan(0)
    expect(allocationStale(blockedState)).toBe(false)
    const after = STEPS[i].action!.perform(blockedState)
    expect(after).toBe(blockedState)
    expect(STEPS[i].action!.done(context(after))).toBe(false)
  })

  it('R-X-01 the demo card names the cap it will put back', () => {
    const i = STEPS.findIndex((st) => st.id === 'scale-back')
    const s = reducer(stateAt(i, base), { type: 'setAllocation', patch: { cap: DEMO_CAP_TEXT } })
    expect(STEPS[i].text(context(s, '120000'), true)).toContain('Next puts the cap back to £120,000.00.')
    expect(STEPS[i].text(context(s, ''), true)).toContain('Next puts the cap back to no cap.')
  })
})

describe('guided tour v0.3 (PRD v0.8 R-X-01.2)', () => {
  const COPY = " 'Copy message' next to the name gives you the chase email to send yourself."
  it('TC-X-11 still 12 steps; step 6 adds the Copy message sentence and target, step 2 is unchanged', () => {
    expect(STEPS).toHaveLength(12)
    const six = STEPS[5]
    const c = context(stateAt(5, base))
    expect(six.text(c, false)).toBe(
      'Yamcha is £10,200.00 short — on the chase list you can export.' +
        COPY +
        ' Chasing the rest or closing on what arrived is your decision, agreed with the investor.',
    )
    expect(six.targets(c, false)).toEqual(['status-s02', 'chase-export', 'copy-message-s02'])
    expect(STEPS[1].text(context(stateAt(1, base)), false)).not.toContain('Copy')
    // nobody left on the chase list: the sentence goes, so it never points at a missing button
    let paid = stateAt(5, base)
    paid = reducer(paid, { type: 'editBank', index: paid.bank.findIndex((b) => b.id === 'b06'), field: 'amount', value: '25500' })
    expect(six.text(context(paid), false)).not.toContain('Copy message')
    expect(six.targets(context(paid), false)).toEqual(['status-s02'])
  })

  it('R-X-01 step 1 names Krillin only while his differently written reference is still booked automatically', () => {
    const one = STEPS[0]
    const at = stateAt(0, base)
    expect(one.text(context(at), false)).toContain("Krillin wrote 'BUV68WUZ SENZU' and it still matches")
    const unmatched = reducer(at, { type: 'editBank', index: at.bank.findIndex((b) => b.id === 'b05'), field: 'reference', value: 'SENZU' })
    expect(context(unmatched).rec?.lines.find((l) => l.line.id === 'b05')?.status).not.toBe('auto')
    expect(one.text(context(unmatched), false)).not.toContain('Krillin wrote')
  })

  it('TC-X-11 the end card offers item 3 (undo a confirmed payment) and focuses its Undo', () => {
    const items = tryNext(context(stateAt(STEPS.length, base)))
    // item 3 comes last, after the two M6 items (TC-X-12)
    expect(items.at(-1)).toEqual({ text: "Undo a confirmed payment to see 'Copy query'.", tab: 'rec', target: 'undo-b03' })
    // nothing confirmed by hand: the item is left out
    expect(tryNext(context(stateAt(0, base))).map((t) => t.target)).not.toContain('undo-b03')
  })

  it("TC-X-11 the tour's own decisions are logged as the tour's; a replay starts the log again without doubles", () => {
    const end = stateAt(STEPS.length, base)
    const ev = end.log.entries.map((e) => e.event)
    expect(ev).toEqual(['sample_loaded', 'confirm', 'not_in_deal', 'not_in_deal', 'handoff_allocation', 'handoff_exit'])
    for (const e of end.log.entries.slice(1)) expect(e.detail).toMatch(/ · guided tour$/)
    expect(end.log.entries.map((e) => e.seq)).toEqual([1, 2, 3, 4, 5, 6])
    // jump back to chapter 1 from the finished tour, and replay to the end again
    const again = stateAt(STEPS.length, stateAt(firstStepOf('Reconciliation'), end))
    expect(again.log.entries.map((e) => e.event)).toEqual(ev)
    // the log and the initials are not data the tour compares
    expect(tourIntact(STEPS.length, { ...end, deal: { ...end.deal, initials: 'HY' }, log: { ...end.log, entries: [] } })).toBe(true)
    // a fresh page with only initials typed has nothing to lose: starting the tour does not ask first
    const today = initialState()
    expect(nothingToLose({ ...today, deal: { ...today.deal, initials: 'HY' } })).toBe(true)
  })
})

describe('Load sample deal: is there anything to lose? (R-X-01.3)', () => {
  const sample = () => reducer(initialState(), { type: 'loadSample' })

  it('TC-X-21 a fresh page and the untouched sample lose nothing', () => {
    expect(sampleLosesNothing(initialState())).toBe(true)
    expect(sampleLosesNothing(sample())).toBe(true)
  })

  it('TC-X-23 a log entry other than the sample load is something to lose, even when the deal data is untouched', () => {
    const s = sample()
    const other = { ...s.log.entries[0], event: 'import' as const }
    expect(sampleLosesNothing({ ...s, log: { ...s.log, entries: [other] } })).toBe(false)
    expect(sampleLosesNothing({ ...s, log: { ...s.log, entries: [s.log.entries[0], s.log.entries[0]] } })).toBe(false)
  })

  it('TC-X-23 a record of removed log entries is something to lose', () => {
    const s = sample()
    expect(sampleLosesNothing({ ...s, log: { ...s.log, truncated: { count: 1, unexported: 1 } as typeof s.log.truncated } })).toBe(false)
  })

  it('TC-X-22 changed deal data is something to lose', () => {
    const s = sample()
    expect(sampleLosesNothing(reducer(s, { type: 'setAllocation', patch: { cap: '1' } }))).toBe(false)
    expect(sampleLosesNothing({ ...initialState(), commitments: s.commitments })).toBe(false)
  })
})

describe('Codex M8 round 1: the tour on edited data', () => {
  const step = (id: string) => STEPS.findIndex((st) => st.id === id)
  const handOff = (s: AppState) => {
    const h = handoffToAllocation(context(s).rec!)
    if (!h.ok) throw new Error(h.reason)
    return reducer(s, { type: 'handoff', handoff: h.value })
  }

  it('R-X-01 "Do this for me" only does what the page offers: an auto-booked line is not marked (#1)', () => {
    const i = step('long-reference')
    const at = stateAt(i, base)
    const s = reducer(at, { type: 'editBank', index: at.bank.findIndex((b) => b.id === 'b04'), field: 'reference', value: 'BU-QUEKC7' })
    expect(context(s).rec?.lines.find((l) => l.line.id === 'b04')?.status).toBe('auto')
    const after = STEPS[i].action!.perform(s)
    expect(after).toBe(s)
    expect(STEPS[i].action!.fix!(s)).toBe(s) // no Undo either: the page offers none on an auto-booked line
  })

  it('R-X-01 step 8 after the Lead fee moved to the company: what reached the bank, the due now, no missing fee (#3)', () => {
    const i = step('allocated')
    let s = reducer(stateAt(i, base), { type: 'applyFeePayerChange', feeId: 'f1', to: 'company', consent: true })
    s = handOff(s)
    const text = STEPS[i].text(context(s), false)
    expect(text).not.toContain(MISSING)
    expect(text).toContain('Son Goku paid £10,200.00, so £10,000.00 buys shares; no fee is paid by investors. The other £200.00 is listed for refund.')
    expect(text).toContain('not the £25,000.00 due')
    // Yamcha paid £25,200: once the fee moves, £25,000 is due and he is overpaid, so he is not "in on less than due"
    let paid = stateAt(i, base)
    paid = reducer(paid, { type: 'editBank', index: paid.bank.findIndex((b) => b.id === 'b06'), field: 'amount', value: '25200' })
    paid = handOff(reducer(handOff(paid), { type: 'applyFeePayerChange', feeId: 'f1', to: 'company', consent: true }))
    expect(STEPS[i].text(context(paid), false)).toContain('no fee is paid by investors')
    expect(STEPS[i].text(context(paid), false)).not.toContain('Yamcha is in on')
  })

  it('R-X-01 step 5 tells only the lines still out of scope (#4)', () => {
    const i = step('out-of-scope')
    const at = stateAt(i, base)
    const later = reducer(at, { type: 'setDeal', patch: { asOf: '2026-11-16' } })
    const text = STEPS[i].text(context(later), false)
    expect(text).toContain('£55,240.00 arrived in scope')
    expect(text).toContain('The £45.00 bank charge is money out, so it is not in scope.')
    expect(text).not.toContain('after the as-of date')
    expect(STEPS[i].text(context(at), false)).toContain('so neither is in scope.')
    // the bank charge edited into a receipt is in scope: no "money out" sentence for it
    const receipt = reducer(at, { type: 'editBank', index: at.bank.findIndex((b) => b.id === 'b07'), field: 'amount', value: '45' })
    const t2 = STEPS[i].text(context(receipt), false)
    expect(t2).not.toContain('money out')
    expect(t2).toContain('came after the as-of date, so it is not in scope.')
  })

  it('R-X-01 step 8 with a fixed per-investor Lead fee quotes the fee the engine charges (Codex M8 r2 #4)', () => {
    const i = step('allocated')
    const s = handOff(reducer(stateAt(i, base), { type: 'editFee', index: 0, patch: { kind: 'perInvestor', value: '200' } }))
    const text = STEPS[i].text(context(s), false)
    expect(text).not.toContain('no fee is paid by investors')
    expect(text).toContain('so £10,000.00 buys shares and £200.00 is fees.')
  })

  it('TC-X-12 item 2 leaves out a refund-only investor before the hand-off again, and hides on broken reconciliation (Codex M8 r2 #1, #2)', () => {
    const s = stateAt(STEPS.length, base)
    const flagged = reducer(s, { type: 'editCommitment', index: 0, rowId: 's01', field: 'refundOnly', value: 'closed' })
    const item = tryNext(context(flagged)).find((t) => t.target === 'fee-payer')
    expect(item?.text).toContain("Krillin's amount due drops")
    const broken = reducer(s, { type: 'editBank', index: s.bank.findIndex((b) => b.id === 'b06'), field: 'amount', value: 'abc' })
    expect(tryNext(context(broken)).map((t) => t.target)).not.toContain('fee-payer')
  })

  it('TC-X-12 item 1 is left out when Krillin has a refund-only flag; item 2 when someone has own fee terms (#5)', () => {
    const s = stateAt(STEPS.length, base)
    const k = s.commitments.findIndex((r) => r.id === 's03')
    const flagged = reducer(s, { type: 'editCommitment', index: k, rowId: 's03', field: 'refundOnly', value: 'closed' })
    expect(tryNext(context(flagged)).map((t) => t.target)).not.toContain('withdraw-s03')
    const own = handOff(reducer(s, { type: 'editCommitment', index: k, rowId: 's03', field: 'ownFeeMode', value: 'on_top' }))
    expect(tryNext(context(own)).map((t) => t.target)).not.toContain('fee-payer')
    expect(tryNext(context(s)).map((t) => t.target)).toEqual(['withdraw-s03', 'fee-payer', 'undo-b03'])
  })
})
