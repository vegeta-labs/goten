// Test Plan §3 and §2.7: the built-in sample, the Senzu Labs round, end to end from an empty downstream (v0.9.2).
import { describe, expect, it } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import { decide, handoffToAllocation, reconcile, type Decisions } from './reconcile'
import { allocate } from './allocation'
import { distribute } from './waterfall'
import { holdingsFromAllocation } from './snapshot'
import { formatMicroShares, plainMoney } from './money'
import { importBank, importCommitments, toCsv } from './csv'
import { ledgerCsv } from './exports'
import { chaseMessage } from './messages'
import { applyLabel, previewFeePayerChange } from './feePayer'
import { SAMPLE_BANK, SAMPLE_CAP, SAMPLE_COMMITMENTS, SAMPLE_EXIT, SAMPLE_FEES, SAMPLE_PLATFORM_FEE, SAMPLE_PRICE_MICROS, SAMPLE_SETTINGS } from './sample'

const rec = (decisions: Decisions) => {
  const o = reconcile({
    commitments: SAMPLE_COMMITMENTS,
    lines: SAMPLE_BANK,
    decisions,
    asOf: SAMPLE_SETTINGS.asOf,
    thresholdDays: SAMPLE_SETTINGS.agedThresholdDays,
  })
  if (!o.ok) throw new Error(JSON.stringify(o.errors))
  return o
}
const line = (id: string) => SAMPLE_BANK.find((l) => l.id === id)!
const who = (id: string) => SAMPLE_COMMITMENTS.find((x) => x.id === id)!
/** Test Plan §3 "reviewed": b03 confirmed for Son Goku, b02 and b04 not part of this deal. */
export const REVIEWED: Decisions = { b03: decide(line('b03'), who('s01')), b02: decide(line('b02'), null), b04: decide(line('b04'), null) }

const allocInput = (investors: Parameters<typeof allocate>[0]['investors']) => ({
  feeBasis: SAMPLE_SETTINGS.feeBasis,
  minimum: SAMPLE_SETTINGS.minimum,
  cap: SAMPLE_CAP,
  priceMicros: SAMPLE_PRICE_MICROS,
  fees: SAMPLE_FEES,
  platformFee: SAMPLE_PLATFORM_FEE,
  investors,
})

function chain(decisions: Decisions = REVIEWED) {
  const r = rec(decisions)
  const h = handoffToAllocation(r.result)
  if (!h.ok) throw new Error(h.reason)
  const a = allocate(allocInput(h.value.investors))
  if (!a.ok) throw new Error(JSON.stringify(a.errors))
  const w = distribute({ holdings: holdingsFromAllocation(a.result, SAMPLE_PRICE_MICROS, 1).data.rows, ...SAMPLE_EXIT })
  if (!w.ok) throw new Error(JSON.stringify(w.errors))
  return { r, h: h.value, a: a.result, w: w.result }
}

describe('sample deal: Senzu Labs round (Test Plan §3)', () => {
  it('TC-S-01 reconciliation before review', () => {
    const { result: r } = rec({})
    const s = (st: string) => r.lines.filter((l) => l.status === st).map((l) => l.line.id)
    expect(s('auto')).toEqual(['b01', 'b05', 'b06'])
    expect(s('suggested')).toEqual(['b03'])
    expect(s('unmatched')).toEqual(['b02', 'b04'])
    expect(s('skipped')).toEqual(['b07'])
    expect(s('future')).toEqual(['b08'])
    const b03 = r.lines.find((l) => l.line.id === 'b03')!
    expect(b03.candidates.map((x) => [x.commitmentId, x.score])).toEqual([['s01', 0.55]])
    const sum = (st: string) => r.lines.filter((l) => l.status === st).reduce((a, l) => a + l.line.amount, 0)
    expect([r.totals.bank, r.totals.booked, sum('suggested'), sum('unmatched'), r.totals.unbooked, r.totals.cashDue]).toEqual([
      5_224_000, 3_570_000, 1_020_000, 634_000, 1_654_000, 5_610_000,
    ])
    expect(r.lines.filter((l) => l.aged).map((l) => [l.line.id, l.ageDays])).toEqual([['b02', 14]])
    const st = Object.fromEntries(r.commitments.map((x) => [x.commitment.id, [x.status, x.difference]]))
    expect(st).toEqual({ s01: ['outstanding', -1_020_000], s02: ['partial', -1_020_000], s03: ['paid', 0], s04: ['paid', 0] })
  })

  it('TC-S-02 after review: three totals, checks pass, only Yamcha to chase', () => {
    const o = rec(REVIEWED)
    expect([o.result.totals.bank, o.result.totals.booked, o.result.totals.unbooked]).toEqual([5_224_000, 4_590_000, 634_000])
    expect(o.checks.filter((x) => !x.pass).map((x) => x.id)).toEqual([])
    expect(o.result.lines.some((l) => l.aged)).toBe(false)
    expect(o.result.commitments.filter((x) => x.status === 'partial' || x.status === 'outstanding').map((x) => [x.commitment.id, x.received])).toEqual([
      ['s02', 1_530_000],
    ])
  })

  it('TC-S-03 the allocation: £45,000 to the company, the platform fee invoiced to the lead', () => {
    const { h, a } = chain()
    expect(h.excess).toEqual([])
    expect(a.blockers).toEqual([])
    expect(a.totals).toMatchObject({
      received: 4_590_000,
      invested: 4_500_000,
      investorFees: 90_000,
      refunds: 0,
      companyFees: 0,
      leadInvoice: 225_000,
      wire: 4_500_000,
    })
    expect(a.totals.platformFee).toEqual({ amount: 225_000, base: 4_500_000, payer: 'lead' })
    const row = (id: string) => a.rows.find((x) => x.id === id)!
    expect(
      ['s01', 's02', 's03', 's04'].map((id) => [row(id).received, row(id).invested, row(id).fees.f1, row(id).refund, formatMicroShares(row(id).microShares!)]),
    ).toEqual([
      [1_020_000, 1_000_000, 20_000, 0, '6666.666666'],
      [1_530_000, 1_500_000, 30_000, 0, '10000.000000'],
      [510_000, 500_000, 10_000, 0, '3333.333333'],
      [1_530_000, 1_500_000, 30_000, 0, '10000.000000'],
    ])
  })

  it('TC-S-04 the exit: hurdle, catch-up, carry of exactly 20% of the profit', () => {
    const { w } = chain()
    expect(w).toMatchObject({
      capital: 4_500_000,
      costsPaid: 150_000,
      returnOfCapital: 4_500_000,
      hurdlePaid: 2_111_976,
      catchUpToLead: 527_994,
      carry: 2_670_000,
      investorsTotal: 15_180_000,
    })
    expect(w.rows.map((x) => [x.id, x.distribution, x.multiple100])).toEqual([
      ['s01', 3_373_333, 337],
      ['s02', 5_060_000, 337],
      ['s03', 1_686_667, 337],
      ['s04', 5_060_000, 337],
    ])
  })

  it('TC-S-07 a deal fee gives the same result as every investor carrying own terms on top 2% and carry 20%', () => {
    const { h, a, w } = chain()
    const own = allocate({
      ...allocInput(h.investors.map((x) => ({ ...x, ownTerms: { mode: 'onTop' as const, fee: { kind: 'percent' as const, bps: 200 } }, carryBps: 2000 }))),
      fees: [],
    })
    if (!own.ok) throw new Error('own terms')
    const pick = (x: typeof a) => x.rows.map((r) => [r.id, r.received, r.invested, r.refund, r.microShares])
    expect(pick(own.result)).toEqual(pick(a))
    expect({ ...own.result.totals, byScheme: null }).toEqual({ ...a.totals, byScheme: null })
    const w2 = distribute({ holdings: holdingsFromAllocation(own.result, SAMPLE_PRICE_MICROS, 1).data.rows, ...SAMPLE_EXIT })
    if (!w2.ok) throw new Error('waterfall')
    expect(w2.result.rows.map((x) => x.distribution)).toEqual(w.rows.map((x) => x.distribution))
    expect(w2.result.carry).toBe(w.carry)
  })

  it("TC-S-12 the deal name and Yamcha's chase message", () => {
    expect(SAMPLE_SETTINGS.name).toBe('Senzu Labs round')
    const y = rec(REVIEWED).result.commitments.find((x) => x.commitment.id === 's02')!
    expect(chaseMessage(SAMPLE_SETTINGS.name, 'GBP', y)).toContain('For Senzu Labs round, we have received £15,300.00 GBP of the £25,500.00 GBP due from you')
  })
})

// ---------- frozen output and the shared files (Test Plan §3, TC-S-05, TC-S-09 to TC-S-11) ----------
// Regenerate only with FREEZE=1, after the oracle agrees and the owner's spot check passes.

function frozen() {
  const { r, a, w } = chain()
  return {
    reconcile: r.result.commitments.map((x) => ({ id: x.commitment.id, received: x.received, status: x.status })),
    allocation: a.rows.map((x) => ({
      id: x.id,
      invested: x.invested,
      fees: x.fees,
      refund: x.refund,
      shares: formatMicroShares(x.microShares!),
      claimableShares: x.claimableShares,
      claimableAmount: x.claimableAmount,
    })),
    exit: w.rows.map((x) => ({ id: x.id, capital: x.capital, distribution: x.distribution, multiple100: x.multiple100 })),
  }
}

const fixture = (name: string) => new URL(`../../fixtures/senzu/${name}`, import.meta.url)
const freeze = process.env.FREEZE === '1'
/** The three files Trunks and the website use (website plan 50): generated here, compared byte for byte. */
const files = {
  'commitments.csv': () =>
    toCsv(
      ['investor_id', 'name', 'email', 'reference', 'cash_due', 'scheme'],
      SAMPLE_COMMITMENTS.map((x) => [x.id, x.name, x.email, x.reference, plainMoney(x.cashDue), x.scheme]),
      ['cash_due'],
    ),
  'bank.csv': () =>
    toCsv(
      ['transaction_id', 'date', 'amount', 'payer', 'reference'],
      SAMPLE_BANK.map((l) => [l.txnId ?? '', l.date, plainMoney(l.amount), l.payer, l.reference]),
      ['amount'],
    ),
  'ledger.csv': () => ledgerCsv(rec(REVIEWED).result, SAMPLE_SETTINGS.currency),
}

describe('frozen sample (Test Plan §3)', () => {
  const file = new URL('./sample.expected.json', import.meta.url)
  it('TC-S-05 every row matches the frozen, oracle-agreed result', () => {
    const now = frozen()
    if (freeze) writeFileSync(file, JSON.stringify(now, null, 2) + '\n')
    expect(now).toEqual(JSON.parse(readFileSync(file, 'utf8')))
  })

  for (const [name, make] of Object.entries(files))
    it(`TC-S-${name === 'commitments.csv' ? '09' : name === 'bank.csv' ? '10' : '11'} fixtures/senzu/${name} is what Goten generates`, () => {
      if (freeze) writeFileSync(fixture(name), make())
      expect(readFileSync(fixture(name), 'utf8')).toBe(make())
    })

  it('TC-S-09 the investor list file imports back as the sample', () => {
    const o = importCommitments(readFileSync(fixture('commitments.csv'), 'utf8'), 'GBP')
    if (!o.ok) throw new Error(JSON.stringify(o.errors))
    expect(o.rows.map((x) => ({ ...x, ownTerms: x.ownTerms ?? null, carryBps: x.carryBps ?? null }))).toEqual(
      SAMPLE_COMMITMENTS.map((x) => ({ ...x, ownTerms: null, carryBps: null })),
    )
  })

  it('TC-S-10 the bank file imports back as the sample', () => {
    const o = importBank(readFileSync(fixture('bank.csv'), 'utf8'), 'GBP', 'replace', [])
    if (!o.ok) throw new Error(JSON.stringify(o.errors))
    expect(o.value.lines.map(({ id: _id, ...l }) => l)).toEqual(SAMPLE_BANK.map(({ id: _id, ...l }) => l))
  })

  it('TC-S-11 the ledger: one decision by a person per reviewed line, the same investor IDs as the list', () => {
    const rows = readFileSync(fixture('ledger.csv'), 'utf8').trim().split(/\r?\n/)
    expect(rows[0]).toBe('transaction_id,date,amount,payer,reference,status,investor_id,investor_name,decided_by,withdrawn_on,currency')
    const by = Object.fromEntries(rows.slice(1).map((r) => [r.split(',')[0], r.split(',')]))
    expect([by.b03[5], by.b03[6], by.b03[8]]).toEqual(['confirmed', 's01', 'person'])
    expect([by.b02[5], by.b02[8], by.b04[5], by.b04[8]]).toEqual(['rejected', 'person', 'rejected', 'person'])
    expect([by.b07[2], by.b07[5], by.b08[5]]).toEqual(['-45.00', 'skipped', 'future'])
    const ids = new Set(SAMPLE_COMMITMENTS.map((x) => x.id))
    for (const r of rows.slice(1)) expect(r.split(',')[6] === '' || ids.has(r.split(',')[6])).toBe(true)
  })
})

// ---------- the independent oracle (Test Plan §3 and §3.1, TC-S-05 and TC-S-06) ----------
// scripts/oracle/senzu_expected.json is written by the Python oracle from the PRD and the test plan alone.

const oracle = JSON.parse(readFileSync(new URL('../../scripts/oracle/senzu_expected.json', import.meta.url), 'utf8'))
type Alloc = ReturnType<typeof chain>['a']
type Exit = ReturnType<typeof chain>['w']

const allocView = (a: Alloc) => ({
  investors: Object.fromEntries(
    a.rows
      .filter((x) => x.participating)
      .map((x) => [
        x.id,
        {
          invested: x.invested,
          fee: Object.values(x.fees).reduce((s, v) => s + v, 0) + (x.ownFee ?? 0),
          refund: x.refund,
          microShares: Number(x.microShares),
          claimableShares: x.claimableShares,
          claimableAmount: x.claimableAmount,
        },
      ]),
  ),
  totals: {
    totalInvested: a.totals.invested,
    investorFees: a.totals.investorFees,
    refunds: a.totals.refunds,
    companyFees: a.totals.companyFees,
    leadInvoice: a.totals.leadInvoice,
    wire: a.totals.wire,
    platformFee: a.totals.platformFee?.amount ?? 0,
  },
  blockers: a.blockers.length,
})
const oAlloc = (o: { investors: Record<string, Record<string, number>>; totals: Record<string, number>; blockers: unknown[] }) => ({
  investors: Object.fromEntries(
    Object.entries(o.investors)
      .filter(([, v]) => v.participating)
      .map(([id, v]) => [
        id,
        {
          invested: v.invested,
          fee: v.fee,
          refund: v.refund,
          microShares: v.microShares,
          claimableShares: v.claimableShares,
          claimableAmount: v.claimableAmount,
        },
      ]),
  ),
  totals: {
    totalInvested: o.totals.totalInvested,
    investorFees: o.totals.investorFees,
    refunds: o.totals.refunds,
    companyFees: o.totals.companyFees,
    leadInvoice: o.totals.leadInvoice,
    wire: o.totals.wire,
    platformFee: o.totals.platformFee,
  },
  blockers: o.blockers.length,
})
const exitView = (w: Exit) => ({
  steps: { returnOfCapital: w.returnOfCapital, hurdlePaid: w.hurdlePaid, catchUpToLead: w.catchUpToLead, carry: w.carry, investorsTotal: w.investorsTotal },
  investors: Object.fromEntries(w.rows.map((x) => [x.id, { distribution: x.distribution, multiple100: x.multiple100 }])),
})
const oExit = (o: { steps: Record<string, number>; investors: Record<string, Record<string, number>> }) => ({
  steps: {
    returnOfCapital: o.steps.returnOfCapital,
    hurdlePaid: o.steps.hurdlePaid,
    catchUpToLead: o.steps.catchUpToLead,
    carry: o.steps.carry,
    investorsTotal: o.steps.investorsTotal,
  },
  investors: Object.fromEntries(Object.entries(o.investors).map(([id, v]) => [id, { distribution: v.distribution, multiple100: v.multiple100 }])),
})
const allocFrom = (investors: Parameters<typeof allocate>[0]['investors'], patch: Partial<ReturnType<typeof allocInput>> = {}) => {
  const a = allocate({ ...allocInput(investors), ...patch })
  if (!a.ok) throw new Error(JSON.stringify(a.errors))
  return a.result
}
const exitFrom = (a: Alloc, patch: Partial<typeof SAMPLE_EXIT> | { carry: unknown } = {}) => {
  const w = distribute({ holdings: holdingsFromAllocation(a, SAMPLE_PRICE_MICROS, 1).data.rows, ...SAMPLE_EXIT, ...(patch as object) } as Parameters<
    typeof distribute
  >[0])
  if (!w.ok) throw new Error(JSON.stringify(w.errors))
  return w.result
}
const handoff = (r: ReturnType<typeof rec>['result']) => {
  const h = handoffToAllocation(r)
  if (!h.ok) throw new Error(h.reason)
  return h.value
}

describe('the sample against the independent oracle (Test Plan §3, §3.1)', () => {
  it('TC-S-05 the main line: reconciliation, allocation and exit equal the oracle', () => {
    const { r, a, w } = chain()
    const o = oracle.main
    expect([r.result.totals.bank, r.result.totals.booked, r.result.totals.unbooked]).toEqual([
      o.reconcile.totals.inScope,
      o.reconcile.totals.booked,
      o.reconcile.totals.notBooked,
    ])
    for (const l of r.result.lines)
      expect([l.line.id, l.status, l.assignedTo ?? null]).toEqual([l.line.id, o.reconcile.lines[l.line.id].status, o.reconcile.lines[l.line.id].assignedTo])
    expect(allocView(a)).toEqual(oAlloc(o.allocation))
    expect(exitView(w)).toEqual(oExit(o.exit))
  })

  it('TC-S-06 W1 a second £5,100 from Krillin: an overpayment to refund, the allocation unchanged', () => {
    const extra = { id: 'b09', txnId: 'b09', date: '2026-11-11', amount: 510_000, payer: 'KRILLIN', reference: 'BU-V68WUZ' }
    const o = reconcile({ commitments: SAMPLE_COMMITMENTS, lines: [...SAMPLE_BANK, extra], decisions: REVIEWED, asOf: SAMPLE_SETTINGS.asOf, thresholdDays: 10 })
    if (!o.ok) throw new Error('rec')
    const W = oracle.whatIf.W1
    expect([o.result.totals.bank, o.result.totals.booked]).toEqual([W.reconcile.totals.inScope, W.reconcile.totals.booked])
    const k = o.result.commitments.find((x) => x.commitment.id === 's03')!
    expect([k.status, k.difference]).toEqual([W.reconcile.investors.s03.status, W.reconcile.investors.s03.difference])
    const h = handoff(o.result)
    expect(h.excess.map((x) => [x.id, x.amount])).toEqual(W.reconcile.refunds.map((x: { id: string; amount: number }) => [x.id, x.amount]))
    expect(allocView(allocFrom(h.investors))).toEqual(oAlloc(W.allocation))
  })

  it('TC-S-06 W2 Krillin withdrawn: £5,100 to refund, three investors close', () => {
    const o = reconcile({
      commitments: SAMPLE_COMMITMENTS,
      lines: SAMPLE_BANK,
      decisions: REVIEWED,
      asOf: SAMPLE_SETTINGS.asOf,
      thresholdDays: 10,
      withdrawn: { s03: '2026-11-13' },
    })
    if (!o.ok) throw new Error('rec')
    expect(o.result.commitments.find((x) => x.commitment.id === 's03')!.refund).toBe(510_000)
    expect(allocView(allocFrom(handoff(o.result).investors))).toEqual(oAlloc(oracle.whatIf.W2.allocation))
  })

  it('TC-S-06 W3 a £30,000 cap: everyone scaled back, nobody blocked', () => {
    expect(allocView(allocFrom(handoff(rec(REVIEWED).result).investors, { cap: 3_000_000 }))).toEqual(oAlloc(oracle.whatIf.W3.allocation))
  })

  it('TC-S-06 W4 Son Goku under SEIS: 6,666 shares claimable, £1.00 not', () => {
    const inv = handoff(rec(REVIEWED).result).investors.map((x) => (x.id === 's01' ? { ...x, scheme: 'SEIS' as const } : x))
    const a = allocFrom(inv)
    expect(allocView(a)).toEqual(oAlloc(oracle.whatIf.W4.allocation))
    expect(a.rows.find((x) => x.id === 's01')!.nonClaimable).toBe(100)
  })

  it('TC-S-06 W5 the 2% Lead fee moved to the company: the preview, then the allocation handed off again', () => {
    const W = oracle.whatIf.W5
    const p = previewFeePayerChange({
      ...allocInput([]),
      feeId: 'f1',
      to: 'company',
      // the reviewed reconciliation's net received (R-ALL-12.3 v0.9.2: only money actually paid back counts as a refund)
      investors: SAMPLE_COMMITMENTS.map((x) => ({
        id: x.id,
        name: x.name,
        cashDue: x.cashDue,
        scheme: x.scheme,
        reference: x.reference,
        received: rec(REVIEWED).result.commitments.find((k) => k.commitment.id === x.id)!.received,
      })),
    })
    if (!p.ok) throw new Error('preview')
    expect(p.result.canApply).toBe(true)
    expect(Object.fromEntries(p.result.rows.map((x) => [x.id, { cashDue: x.currentDue, newCashDue: x.newDue, difference: x.difference }]))).toEqual(
      Object.fromEntries(
        Object.entries(W.feePayerChange.investors as Record<string, Record<string, number>>).map(([id, v]) => [
          id,
          { cashDue: v.cashDue, newCashDue: v.newCashDue, difference: v.difference },
        ]),
      ),
    )
    expect(applyLabel(p.result, 'GBP')).toBe(W.feePayerChange.applySummary)
    expect(applyLabel(p.result, 'GBP')).toBe('Apply: 0 top-ups totalling £0.00 · 3 refunds totalling £600.00') // TC-ALL-53 ①
    const due = Object.fromEntries(p.result.rows.map((x) => [x.id, x.newDue]))
    const o = reconcile({ commitments: SAMPLE_COMMITMENTS, lines: SAMPLE_BANK, decisions: REVIEWED, asOf: SAMPLE_SETTINGS.asOf, thresholdDays: 10, due })
    if (!o.ok) throw new Error('rec')
    const a = allocFrom(handoff(o.result).investors, { fees: SAMPLE_FEES.map((f) => ({ ...f, payer: 'company' as const })) })
    expect(allocView(a)).toEqual(oAlloc(W.allocation))
  })

  it('TC-S-06 W6 tiered carry 10% to 2.00x, 20% to 3.00x, 25% above', () => {
    const tiers = [
      { upTo100: 200n, rate: 1000 },
      { upTo100: 300n, rate: 2000 },
      { upTo100: null, rate: 2500 },
    ]
    const w = exitFrom(chain().a, { carry: { mode: 'tiered', tiers } })
    expect(exitView(w)).toEqual(oExit(oracle.whatIf.W6.exit))
  })

  it('TC-S-06 W7 proceeds of £30,000: a loss, no carry', () => {
    expect(exitView(exitFrom(chain().a, { proceeds: 3_000_000 }))).toEqual(oExit(oracle.whatIf.W7.exit))
  })

  it('TC-S-06 W8 £18,000 in escrow: the first distribution, and the release as the main line minus it', () => {
    const W = oracle.whatIf.W8
    const main = chain().w
    const first = exitFrom(chain().a, { proceeds: 16_200_000 })
    expect(exitView(first)).toEqual(oExit(W.exit))
    expect([first.carry, first.investorsTotal]).toEqual([2_310_000, 13_740_000])
    expect(first.rows.map((x) => [x.distribution, x.multiple100])).toEqual([
      [3_053_333, 305],
      [4_580_000, 305],
      [1_526_667, 305],
      [4_580_000, 305],
    ])
    // the intermediate figures the row states: distributable, catch-up, the 80/20 split of the remainder
    const split = first.steps.find((x) => x.label === 'Carried interest split')!
    const mid = {
      distributable: 16_200_000 - first.costsPaid,
      catchUpTranche: first.catchUpTranche,
      residual: split.toInvestors + split.toLead,
      residualToInvestors: split.toInvestors,
      residualToLead: split.toLead,
    }
    const o = W.exit.steps
    expect(mid).toEqual({
      distributable: o.distributable,
      catchUpTranche: o.catchUpTranche,
      residual: o.residual,
      residualToInvestors: o.residualToInvestors,
      residualToLead: o.residualToLead,
    })
    expect(Object.values(mid)).toEqual([16_050_000, 527_994, 8_910_030, 7_128_024, 1_782_006])
    // the release is not a Goten screen: the main line minus the first distribution (cumulative method, Test Plan §3.1 W8)
    const release = {
      carry: main.carry - first.carry,
      investorsTotal: main.investorsTotal - first.investorsTotal,
      investors: Object.fromEntries(main.rows.map((x, i) => [x.id, { distribution: x.distribution - first.rows[i].distribution }])),
    }
    expect(release).toEqual(W.escrowRelease)
    expect([release.carry, release.investorsTotal, ...Object.values(release.investors).map((x) => x.distribution)]).toEqual([
      360_000, 1_440_000, 320_000, 480_000, 160_000, 480_000,
    ])
  })

  it('TC-S-06 W9 Son Goku through a link with no cash fee: £10,000 due and paid, £700 of fees, the exit unchanged', () => {
    const W = oracle.whatIf.W9
    const commitments = SAMPLE_COMMITMENTS.map((x) => (x.id === 's01' ? { ...x, cashDue: 1_000_000, ownTerms: { mode: 'onTop' as const, fee: null } } : x))
    const bank = SAMPLE_BANK.map((l) => (l.id === 'b03' ? { ...l, amount: 1_000_000 } : l))
    const b = (id: string) => bank.find((l) => l.id === id)!
    const run = (decisions: Decisions) => {
      const o = reconcile({ commitments, lines: bank, decisions, asOf: SAMPLE_SETTINGS.asOf, thresholdDays: 10 })
      if (!o.ok) throw new Error('rec')
      return o.result
    }
    const view = (r: ReturnType<typeof run>) => ({
      totals: [r.totals.bank, r.totals.booked, r.totals.unbooked, r.totals.cashDue],
      lines: r.lines.map((l) => [l.line.id, l.status, l.assignedTo ?? null, l.candidates.map((x) => [x.commitmentId, x.score])]),
      investors: r.commitments.map((x) => [x.commitment.id, x.status, x.received, x.difference]),
    })
    const oView = (o: {
      totals: Record<string, number>
      lines: Record<string, { status: string; assignedTo: string | null; candidates: { id: string; score: number }[] }>
      investors: Record<string, { status: string; received: number; difference: number }>
    }) => ({
      totals: [o.totals.inScope, o.totals.booked, o.totals.notBooked, o.totals.cashDueTotal],
      lines: Object.entries(o.lines).map(([id, l]) => [id, l.status, l.assignedTo, l.candidates.map((x) => [x.id, x.score])]),
      investors: Object.entries(o.investors).map(([id, v]) => [id, v.status, v.received, v.difference]),
    })
    const before = run({})
    expect(view(before)).toEqual(oView(W.reconcileBeforeReview))
    expect(before.lines.find((l) => l.line.id === 'b03')!.candidates.map((x) => [x.commitmentId, x.score])).toEqual([['s01', 0.55]])
    const after = run({ b03: decide(b('b03'), commitments[0]), b02: decide(b('b02'), null), b04: decide(b('b04'), null) })
    expect(view(after)).toEqual(oView(W.reconcile))
    expect([after.totals.bank, after.totals.booked, after.totals.unbooked, after.totals.cashDue]).toEqual([5_204_000, 4_570_000, 634_000, 5_590_000])
    // the rest of the oracle's reconciliation: aged lines, the chase list, the hand-off amounts and refunds
    const aged = (r: ReturnType<typeof run>) => r.lines.filter((l) => l.aged).map((l) => l.line.id)
    expect([aged(before), aged(after)]).toEqual([W.reconcileBeforeReview.aged, W.reconcile.aged])
    expect(
      after.commitments.filter((x) => x.status === 'partial' || x.status === 'outstanding').map((x) => ({ id: x.commitment.id, outstanding: -x.difference })),
    ).toEqual(W.reconcile.chase)
    const h = handoff(after)
    expect(Object.fromEntries(h.investors.map((x) => [x.id, x.received]))).toEqual(W.reconcile.handoff)
    expect(h.excess).toEqual(W.reconcile.refunds)
    expect(h.excess).toEqual([])
    const a = allocFrom(h.investors)
    expect(allocView(a)).toEqual(oAlloc(W.allocation))
    const goku = a.rows.find((x) => x.id === 's01')!
    expect([goku.invested, goku.ownFee, goku.microShares]).toEqual([1_000_000, 0, 6_666_666_666n])
    expect([a.totals.investorFees, a.totals.invested, a.totals.platformFee?.amount, a.totals.wire]).toEqual([70_000, 4_500_000, 225_000, 4_500_000])
    expect(a.totals.platformFee?.payer).toBe(W.allocation.totals.platformFeePayer)
    expect(a.totals.platformFee?.payer).toBe('lead')
    const w = exitFrom(a)
    expect(exitView(w)).toEqual(oExit(W.exit))
    expect(exitView(w)).toEqual(exitView(chain().w))
  })
})
