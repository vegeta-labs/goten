// @vitest-environment jsdom
// Guided tour on the page (R-X-01, R-X-01.2, docs/en/05_GUIDED_TOUR.md v0.4): these cases run on the built-in sample, the
// Senzu Labs round (Test Plan §3). They were in ui.test.tsx, ui-m6.test.tsx and ui-v08.test.tsx, which now run on test deal N.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { STORAGE_KEY, initialState, reducer } from './state'
import { context, stateAt, STEPS, tryNext, DEMO_CAP_ASK } from './tour/script'

class MemoryStorage implements Storage {
  private m = new Map<string, string>()
  get length() {
    return this.m.size
  }
  clear() {
    this.m.clear()
  }
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null
  }
  removeItem(k: string) {
    this.m.delete(k)
  }
  setItem(k: string, v: string) {
    this.m.set(k, v)
  }
}

afterEach(cleanup)

/** Type into a commit-on-blur cell. */
function edit(label: string, value: string) {
  const el = screen.getByLabelText(label) as HTMLInputElement
  fireEvent.change(el, { target: { value } })
  fireEvent.blur(el)
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

function tourToStep10(storage = new MemoryStorage()) {
  render(<App storage={storage} />)
  click('I understand — take the 3-minute tour')
  fireEvent.click(screen.getByRole('button', { name: 'Jump to Allocation (steps 8–11)' }))
  click('Next')
  click('Next')
  return storage
}

describe('the tour on the page (R-X-01)', () => {
  it('R-X-01 the tour puts back only the demo cap it set, and Exit tour keeps the data', () => {
    render(<App storage={new MemoryStorage()} />)
    click('I understand — take the 3-minute tour')
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Allocation (steps 8–11)' }))
    click('Next')
    click('Next')
    expect(screen.getByTestId('tour-card').textContent).toContain('Step 10 of 12')
    click(DEMO_CAP_ASK)
    // on the sample the £30,000 cap scales everyone back and blocks nobody (Test Plan §3)
    expect(screen.getByLabelText('Round cap')).toHaveProperty('value', '30000')
    expect(screen.getByTestId('alloc-totals').textContent).toContain('£30,000.00')
    expect(screen.queryByTestId('blockers')).toBeNull()
    click('Next')
    expect(screen.getByLabelText('Round cap')).toHaveProperty('value', '250000.00')
    click('Exit tour')
    expect(screen.queryByTestId('tour-card')).toBeNull()
    expect(screen.getByTestId('alloc-totals').textContent).toContain('£45,000.00')
    expect(screen.getByRole('button', { name: 'Resume tour (step 11 of 12)' })).toBeTruthy()
  })

  it('R-X-01 after a reload in the middle of the step-10 demo, Resume and Next still put the cap back (review M3 #2)', () => {
    const storage = new MemoryStorage()
    const first = render(<App storage={storage} />)
    click('I understand — take the 3-minute tour')
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Allocation (steps 8–11)' }))
    click('Next')
    click('Next')
    click(DEMO_CAP_ASK)
    first.unmount()
    render(<App storage={storage} />)
    click('Resume tour (step 10 of 12)')
    expect(screen.getByTestId('tour-card').textContent).toContain('Next puts the cap back to £250,000.00')
    click('Next')
    expect(screen.getByLabelText('Round cap')).toHaveProperty('value', '250000.00')
    expect(screen.getByTestId('tour-card').textContent).toContain('Step 11 of 12')
  })

  it('R-X-01 keyboard: → moves on only when the step allows, never while typing; the target is described by the card', () => {
    render(<App storage={new MemoryStorage()} />)
    click('I understand — take the 3-minute tour')
    const card = () => screen.getByTestId('tour-card').textContent!
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(card()).toContain('Step 2 of 12')
    fireEvent.keyDown(document.body, { key: 'ArrowRight' }) // Son Goku not confirmed yet
    expect(card()).toContain('Step 2 of 12')
    const target = document.querySelector('[data-tour="review-b03"]')!
    expect(target.classList.contains('tour-target')).toBe(true)
    expect(document.getElementById(target.getAttribute('aria-describedby')!)?.textContent).toContain('No reference at all')
    click('Do this for me')
    fireEvent.keyDown(screen.getAllByLabelText('Paste CSV text (first line is the header)')[0], { key: 'ArrowRight' })
    expect(card()).toContain('Step 2 of 12')
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(card()).toContain('Step 3 of 12')
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    expect(card()).toContain('Step 2 of 12')
    expect(card()).toContain('Done ✓') // Back shows the decision, it does not undo it
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.queryByTestId('tour-card')).toBeNull()
  })

  it('R-X-01 the demo puts back the cap that was there before it (Codex M3 R1 #2 A)', () => {
    tourToStep10()
    edit('Round cap', '120000')
    click(DEMO_CAP_ASK)
    expect(screen.getByTestId('tour-card').textContent).toContain('Next puts the cap back to £120,000.00.')
    click('Next')
    expect(screen.getByLabelText('Round cap')).toHaveProperty('value', '120000')
  })

  it("R-X-01 after Exit tour the demo is over: a cap the person types later is never the tour's (Codex M3 R1 #2 B)", () => {
    const storage = tourToStep10()
    click(DEMO_CAP_ASK)
    click('Exit tour')
    expect(screen.getByLabelText('Round cap')).toHaveProperty('value', '250000.00')
    expect(JSON.parse(storage.getItem('goten:tour')!).demoFrom).toBeNull()
    edit('Round cap', '8000')
    click('Resume tour (step 10 of 12)')
    // the person's £8,000 blocks the allocation (Krillin falls below the minimum), so the tour asks before replaying
    expect(screen.getByTestId('tour-stale')).toBeTruthy()
    click('Cancel')
    expect(screen.getByLabelText('Round cap')).toHaveProperty('value', '8000')
  })

  it('R-X-01 resuming after the sample was edited asks first (Codex M3 R1 #3)', () => {
    render(<App storage={new MemoryStorage()} />)
    click('I understand — take the 3-minute tour')
    for (let i = 0; i < 5; i++) {
      const doIt = screen.queryByRole('button', { name: 'Do this for me' })
      if (doIt) fireEvent.click(doIt)
      click('Next')
    }
    expect(screen.getByTestId('tour-card').textContent).toContain('Step 6 of 12')
    click('Exit tour')
    fireEvent.click(screen.getByText(/^Bank statement \(8 lines\)$/))
    edit('Bank line 6 amount', '25500') // Yamcha's receipt
    click('Resume tour (step 6 of 12)')
    expect(screen.getByTestId('tour-stale').textContent).toContain('This replaces the deal currently on this page.')
  })

  it('R-X-01 a chapter jump over edited data asks first; Replace and jump replays (Codex M3 R1 #1)', () => {
    tourToStep10()
    edit('Share price', '5')
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Exit (steps 12–12)' }))
    expect(screen.getByTestId('tour-jump').textContent).toContain('This replaces the deal currently on this page.')
    expect(screen.queryByTestId('tour-card')).toBeNull()
    click('Cancel')
    expect(screen.getByLabelText('Share price')).toHaveProperty('value', '5')
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Exit (steps 12–12)' }))
    click('Replace and jump')
    expect(screen.getByTestId('tour-card').textContent).toContain('Step 12 of 12')
    expect(screen.getByTestId('exit-totals').textContent).toContain('£26,700.00')
  })

  it('R-X-01 a jump during the demo protects a cap set before or during it (Codex M3 R2 #8)', () => {
    tourToStep10()
    edit('Round cap', '120000')
    click(DEMO_CAP_ASK)
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Exit (steps 12–12)' }))
    expect(screen.getByTestId('tour-jump')).toBeTruthy()
    cleanup()
    tourToStep10()
    click(DEMO_CAP_ASK)
    edit('Round cap', '120000')
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Exit (steps 12–12)' }))
    expect(screen.getByTestId('tour-jump')).toBeTruthy()
  })

  it("R-X-01 a cap the person sets during the demo is theirs, even if they type the demo's value again (Codex M3 R3 #9)", () => {
    const storage = tourToStep10()
    click(DEMO_CAP_ASK)
    edit('Round cap', '120000')
    edit('Round cap', '30000')
    expect(JSON.parse(storage.getItem('goten:tour')!).demoFrom).toBeNull()
    click('Exit tour')
    expect(screen.getByLabelText('Round cap')).toHaveProperty('value', '30000')
  })
})

const ITEM1 = "What if Krillin withdrew? Mark Krillin withdrawn — you'll need the investor's written consent. The £5,100.00 paid moves to refunds."
const ITEM2 =
  "What if the company paid the 2% Lead fee? Change who pays it to the company: Son Goku's amount due drops from £10,200.00 to £10,000.00, so the £200.00 already paid becomes a refund."
const ITEM2_SHORT = "What if the company paid the 2% Lead fee? Change who pays it to the company, then apply and see each investor's new amount due."
const ITEM3 = "Undo a confirmed payment to see 'Copy query'."

describe('the tour does not hand on past an edit still being typed (TC-ALL-50, moved from ui-stale in M8: Codex M8 r1 #2)', () => {
  it('TC-ALL-50 the tour does not hand on past an edit that is still being typed', () => {
    render(<App storage={new MemoryStorage()} />)
    click('I understand — take the 3-minute tour')
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Allocation (steps 8–11)' }))
    click('Next')
    click('Next')
    click('Next')
    // on the Senzu sample the allocation is valid and can be handed on
    expect(screen.getByTestId('alloc-totals').textContent).toContain('£45,000.00')
    expect(screen.queryByTestId('blockers')).toBeNull()
    expect(screen.getByRole('button', { name: 'Do this for me' })).toBeTruthy()
    const cap = screen.getByLabelText('Round cap')
    fireEvent.change(cap, { target: { value: '60000' } }) // typed, not yet committed
    click('Do this for me')
    expect(screen.getByTestId('tour-card').textContent).not.toContain('Handed off')
    expect(screen.getByRole('button', { name: 'Do this for me' })).toBeTruthy()
    fireEvent.blur(cap) // committed: the tour may hand on again
    click('Do this for me')
    expect(screen.getByTestId('tour-card').textContent).toContain('Handed off')
  })
})

describe('end card "Try next" items 1 and 2 (guide v0.4 §3.2)', () => {
  const finished = () => stateAt(STEPS.length, initialState(new Date('2026-11-13T12:00:00Z')))

  it('TC-X-12 after the tour: three items in order, figures from the results; Take me to it only brings the control into focus', () => {
    expect(tryNext(context(finished())).map((t) => [t.text, t.tab, t.target])).toEqual([
      [ITEM1, 'rec', 'withdraw-s03'],
      [ITEM2, 'alloc', 'fee-payer'],
      [ITEM3, 'rec', 'undo-b03'],
    ])
    const storage = new MemoryStorage()
    render(<App storage={storage} />)
    click('I understand — take the 3-minute tour')
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Exit (steps 12–12)' }))
    click('Finish')
    const end = screen.getByTestId('tour-end')
    const links = within(end).getAllByRole('button', { name: 'Take me to it' })
    expect(links).toHaveLength(3)
    const saved = () => storage.getItem(STORAGE_KEY)!.replace(/"log":.*$/, '')
    const before = saved()
    fireEvent.click(links[0])
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mark Krillin withdrawn' }))
    fireEvent.click(within(screen.getByTestId('tour-end')).getAllByRole('button', { name: 'Take me to it' })[1])
    expect(screen.getByRole('tab', { name: /Allocation/, selected: true })).toBeTruthy()
    expect(document.activeElement).toBe(within(screen.getByRole('region', { name: /Change who pays a fee/ })).getByLabelText('Fee'))
    expect(saved()).toBe(before) // nothing changed
    // doing item 1 makes the allocation out of date; item 2 stays on the card and its panel says why (guide §8 item 2)
    fireEvent.click(within(screen.getByTestId('tour-end')).getAllByRole('button', { name: 'Take me to it' })[0])
    click('Mark Krillin withdrawn')
    fireEvent.click(screen.getByLabelText('Written consent from the investor received'))
    click('Confirm withdrawal')
    const end2 = screen.getByTestId('tour-end')
    expect(end2.textContent).toContain('Change who pays it to the company')
    expect(end2.textContent).not.toContain('Mark Krillin withdrawn') // item 1 is done
    fireEvent.click(within(end2).getAllByRole('button', { name: 'Take me to it' })[0])
    expect(screen.getByTestId('fee-payer-block').textContent).toMatch(/out of date/)
    expect(document.activeElement).toBe(screen.getByTestId('fee-payer-block')) // the reason, since the choices are disabled
  })

  it('TC-X-20 item 2 shows on the finished tour; the short text when the change refunds nobody; not when the preview cannot apply', () => {
    const s = finished()
    expect(tryNext(context(s)).map((t) => t.text)).toContain(ITEM2)
    // Son Goku, Krillin and Tien now owe £1,000 more than they paid: still short after the change, so nobody gets a refund
    // and the card uses the short text (R-ALL-12.3 v0.9.2: only money actually paid back is a refund)
    let unpaid = s
    for (const [index, rowId, value] of [
      [0, 's01', '11200'],
      [2, 's03', '6100'],
      [3, 's04', '16300'],
    ] as const)
      unpaid = reducer(unpaid, { type: 'editCommitment', index, rowId, field: 'cashDue', value })
    expect(tryNext(context(unpaid)).find((t) => t.target === 'fee-payer')?.text).toBe(ITEM2_SHORT)
    // the preview cannot apply: under the step-10 demo cap, or with a £5,001 minimum that Krillin's £5,000 falls below
    const capped = reducer(s, { type: 'setAllocation', patch: { cap: '30000' } })
    expect(tryNext(context(capped)).map((t) => t.target)).not.toContain('fee-payer')
    const minimum = reducer(s, { type: 'setDeal', patch: { minimum: '5001' } })
    expect(tryNext(context(minimum)).map((t) => t.target)).not.toContain('fee-payer')
    // an investor table edited after the hand-off hides item 2 (an out-of-date allocation does not, guide §8 item 7)
    const edited = reducer(s, { type: 'editInvestor', index: 0, rowId: s.allocation.investors[0].id, field: 'name', value: 'A' })
    expect(tryNext(context(edited)).map((t) => t.target)).not.toContain('fee-payer')
    // item 1 needs Krillin on the list, not withdrawn, with money received
    const gone = reducer(s, { type: 'markWithdrawn', investorId: 's03', on: '2026-11-12', consent: true })
    expect(tryNext(context(gone)).map((t) => t.target)).not.toContain('withdraw-s03')
  })
})

describe('v0.8 tour end card (R-X-01.2, guide v0.4 §3.2)', () => {
  it('TC-X-11 the end card names the Activity log and "Try next" item 3; Take me to it only focuses Undo', () => {
    render(<App storage={new MemoryStorage()} />)
    click('I understand — take the 3-minute tour')
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Exit (steps 12–12)' }))
    click('Finish')
    const end = screen.getByTestId('tour-end')
    expect(end.textContent).toContain('Every decision you just made is in the Activity log.')
    expect(end.textContent).toContain(ITEM3)
    const before = document.querySelectorAll('[data-tour^="undo-"]').length
    // item 3 is the last of the three (items 1 and 2 are M6, TC-X-12)
    fireEvent.click(within(end).getAllByRole('button', { name: 'Take me to it' }).at(-1)!)
    expect(screen.getByRole('tab', { name: /Reconciliation/, selected: true })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Undo decision on b03' }))
    expect(document.querySelectorAll('[data-tour^="undo-"]').length).toBeGreaterThanOrEqual(before) // nothing was undone
    expect(screen.getByTestId('tour-end')).toBeTruthy() // the card stays open
    fireEvent.click(screen.getByRole('tab', { name: /^Activity log$/ }))
    const rows = within(screen.getByRole('table', { name: 'Activity log' }))
      .getAllByRole('row')
      .slice(1)
    expect(rows.at(-1)!.children[3].textContent).toBe('sample_loaded')
    // one confirm, two "not part of this deal", two hand-offs
    expect(rows.filter((r) => r.textContent!.includes('guided tour')).length).toBe(5)
  })
})
