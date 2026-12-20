// The tour's activity log entries on the built-in sample, the Senzu Labs round (Test Plan §3, C-X-1). Moved from
// state-log.test.ts, which now runs on test deal N.
import { describe, expect, it } from 'vitest'
import { initialState, reducer, type AppState } from './state'
import { context, stateAt, STEPS } from './tour/script'
import { deriveChangeRecheck } from './derive'
import { handoffToAllocation } from './lib/reconcile'

const fresh = () => initialState(new Date('2026-11-13T12:00:00Z'))

describe('M5 Codex round 2 fixes', () => {
  it('TC-X-05 the exit hand-off entry has the snapshot version, the number of holdings and their total', () => {
    const end = stateAt(STEPS.length, fresh())
    const exit = end.log.entries.find((e) => e.event === 'handoff_exit')!
    expect(exit.detail).toMatch(/^snapshot v\d+ · 4 holdings · guided tour$/)
    expect(end.exit.holdings).toHaveLength(4) // all four investors are in this close
    expect(exit.amount).toBe(end.exit.holdings.reduce((a, h) => a + Math.round(Number(h.capital) * 100), 0))
    expect(exit.amount).toBe(4_500_000)
  })
})

describe('R-ALL-12.3 v0.9.2 on the Senzu sample (Codex M8 r2 #3)', () => {
  it('TC-ALL-53 the re-check of an applied change counts refunds from what reconciliation received', () => {
    const handOff = (s: AppState) => {
      const h = handoffToAllocation(context(s).rec!)
      if (!h.ok) throw new Error(h.reason)
      return reducer(s, { type: 'handoff', handoff: h.value })
    }
    let s = stateAt(8, fresh())
    s = handOff(reducer(s, { type: 'applyFeePayerChange', feeId: 'f1', to: 'company', consent: true }))
    s = reducer(s, { type: 'setAllocation', patch: { cap: '240000' } })
    // as App.tsx calls it: with the bank and the decisions, so the counts follow R-ALL-12.3
    const r = deriveChangeRecheck({ deal: s.deal, commitments: s.commitments, allocation: s.allocation, withdrawals: s.withdrawals, feePayerChanges: s.feePayerChanges, bank: s.bank, decisions: s.decisions })
    expect(r?.changed).toBe(true)
    if (!r?.recheck?.ok) throw new Error('recheck')
    expect([r.recheck.result.totals.refunds, r.recheck.result.totals.refundTotal]).toEqual([3, 60_000])
  })
})
