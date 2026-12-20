// Test Plan §4 E2E-05 (guided tour on the Senzu sample, docs/en/05_GUIDED_TOUR.md v0.4) and E2E-07 (375px, P1).
import { expect, test, type Page } from '@playwright/test'
import { reviewSample, reviewTestDealN, startSample, startTestDealN, watchConsole } from './helpers'

const card = (page: Page) => page.getByTestId('tour-card')

/**
 * Every highlighted target exists and is visible; the first one starts inside the viewport and its start
 * (the top 40px, or all of it if shorter) is not covered by the card.
 */
async function checkTargets(page: Page, step: number) {
  const targets = page.locator('.tour-target')
  expect(await targets.count(), `step ${step}: highlighted targets`).toBeGreaterThan(0)
  for (const t of await targets.all()) await expect(t, `step ${step}: target visible`).toBeVisible()
  const t = await targets.first().boundingBox()
  const c = await card(page).boundingBox()
  const vp = page.viewportSize()!
  expect(t && c, `step ${step}: boxes`).toBeTruthy()
  expect(t!.y, `step ${step}: target starts in the viewport`).toBeGreaterThanOrEqual(0)
  expect(t!.y + Math.min(40, t!.height), `step ${step}: target starts in the viewport`).toBeLessThanOrEqual(vp.height)
  const h = Math.min(40, t!.height)
  const overlap = t!.x < c!.x + c!.width && t!.x + t!.width > c!.x && t!.y < c!.y + c!.height && t!.y + h > c!.y
  expect(overlap, `step ${step}: target not under the card`).toBe(false)
}

async function walkTour(page: Page) {
  const problems = watchConsole(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'I understand — take the 3-minute tour' }).click()
  for (let i = 1; i <= 12; i++) {
    await expect(card(page)).toContainText(`Step ${i} of 12`)
    await checkTargets(page, i)
    // an action step: Enter does it for me, then the result shows and Enter moves on
    const doIt = card(page).getByRole('button', { name: 'Do this for me' })
    if (await doIt.isVisible()) {
      await expect(doIt).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(card(page)).toContainText('Done for you — in a real deal, this is your decision.')
      await checkTargets(page, i) // the completed step still points at something real
    }
    await expect(card(page).getByRole('button', { name: i === 12 ? 'Finish' : 'Next' })).toBeFocused()
    await page.keyboard.press('Enter')
  }
  await expect(page.getByTestId('tour-end')).toBeVisible()
  await expect(page.getByTestId('exit-totals')).toContainText('£26,700.00')
  await expect(page.getByTestId('exit-totals')).toContainText('£151,800.00')
  expect(problems).toEqual([])
}

test('E2E-05 guided tour: pressing Enter walks all 12 steps; every target is there; the exit matches Test Plan §3', async ({ page }) => {
  await walkTour(page)
})

// the sidebar layout starts at 1024px; a short window leaves the least room above the card (M4 self-test #3)
test.describe('1024×640', () => {
  test.use({ viewport: { width: 1024, height: 640 } })
  test('E2E-05 at 1024×640 with the sidebar every step starts in view and clear of the card', async ({ page }) => {
    await walkTour(page)
  })
})

test('E2E-05 step 10 demo cap is put back; Esc keeps the data and Resume returns to the same step; chapter jump replays', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'I understand — take the 3-minute tour' }).click()
  await card(page).getByRole('button', { name: 'Jump to Allocation (steps 8–11)' }).click()
  await expect(card(page)).toContainText('Step 8 of 12')
  await expect(page.getByTestId('alloc-totals')).toContainText('Total invested£45,000.00')
  await card(page).getByRole('button', { name: 'Next' }).click()
  await card(page).getByRole('button', { name: 'Next' }).click()
  await expect(card(page)).toContainText('Step 10 of 12')
  await card(page).getByRole('button', { name: 'What if the cap were £30,000?' }).click()
  // everyone is scaled back and nobody falls below the minimum, so nothing is blocked (Test Plan §3.1 W3)
  await expect(page.getByTestId('alloc-totals')).toContainText('Total invested£30,000.00')
  await expect(page.getByTestId('blockers')).toHaveCount(0)
  await expect(card(page)).toContainText('Everyone is scaled back by the same share')
  await expect(card(page)).toContainText('Next puts the cap back to £250,000.00')
  await card(page).getByRole('button', { name: 'Next' }).click()
  await expect(page.getByLabel('Round cap')).toHaveValue('250000.00')
  await expect(page.getByTestId('alloc-totals')).toContainText('Total invested£45,000.00')

  await page.keyboard.press('Escape')
  await expect(card(page)).toHaveCount(0)
  await expect(page.getByTestId('alloc-totals')).toContainText('Total invested£45,000.00')
  await page.reload()
  await page.getByRole('button', { name: 'Resume tour (step 11 of 12)' }).click()
  await expect(card(page)).toContainText('Step 11 of 12')

  await card(page).getByRole('button', { name: 'Jump to Exit (steps 12–12)' }).click()
  await expect(card(page)).toContainText('Step 12 of 12')
  await expect(page.getByTestId('exit-totals')).toContainText('£26,700.00')
})

test('E2E-05 a wrong decision during the tour is named and "Fix it for me" restores it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'I understand — take the 3-minute tour' }).click()
  await card(page).getByRole('button', { name: 'Next' }).click()
  await card(page).getByRole('button', { name: 'Do this for me' }).click()
  await card(page).getByRole('button', { name: 'Next' }).click()
  await expect(card(page)).toContainText('Step 3 of 12')
  await page.getByLabel('Assign b04 to an investor').first().selectOption({ label: 'Tien (BU-QUEKC7)' })
  await expect(card(page)).toContainText('That booked £4,000.00 to Tien')
  await card(page).getByRole('button', { name: 'Fix it for me' }).click()
  await expect(card(page)).toContainText('Done. The line stays in scope but counts for nobody: not booked is £6,340.00 in total.')
})

test.describe('375px', () => {
  test.use({ viewport: { width: 375, height: 760 } })

  test('E2E-05 at 375px the shares target of step 9 is visible above the drawer', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'I understand — take the 3-minute tour' }).click()
    await card(page).getByRole('button', { name: 'Jump to Allocation (steps 8–11)' }).click()
    await card(page).getByRole('button', { name: 'Next' }).click()
    await expect(card(page)).toContainText('Step 9 of 12')
    await checkTargets(page, 9)
  })

  test('E2E-07 at 375px the open module tab is scrolled into the tab bar (G3 M-11)', async ({ page }) => {
    await startSample(page)
    await page.evaluate(() => window.scrollTo(0, 400))
    for (const name of [/Exit distribution/, /Allocation/, /Reconciliation/, 'Deal settings', /Exit distribution/]) {
      const tab = page.getByRole('tab', { name })
      await tab.evaluate((el: HTMLElement) => el.click()) // a plain click: Playwright's own click would scroll the bar for us
      const [t, bar] = await Promise.all([tab.boundingBox(), page.getByRole('tablist', { name: 'Modules' }).boundingBox()])
      expect(t!.x, `${name}: left edge inside the bar`).toBeGreaterThanOrEqual(bar!.x - 0.5)
      expect(t!.x + t!.width, `${name}: right edge inside the bar`).toBeLessThanOrEqual(bar!.x + bar!.width + 0.5)
      // only the bar moves: the page keeps its place, since the guided tour positions its card from the page scroll
      expect(await page.evaluate(() => window.scrollY), `${name}: page did not scroll`).toBe(400)
    }
  })

  test('E2E-05 at 375px every tour control is at least 44px tall, folded or not (05_GUIDED_TOUR.md §4; Codex M4 #1)', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'I understand — take the 3-minute tour' }).click()
    await expect(card(page)).toContainText('Step 1 of 12')
    const heights = async () =>
      Promise.all((await card(page).getByRole('button').all()).map(async (b) => [await b.innerText(), (await b.boundingBox())?.height ?? 0] as const))
    for (const [name, h] of await heights()) expect(h, `${name}: height`).toBeGreaterThanOrEqual(43.5) // 44px, give or take sub-pixel rounding
    await card(page).getByRole('button', { name: 'Hide' }).click()
    const folded = card(page).getByRole('button', { name: /Show$/ })
    expect((await folded.boundingBox())!.height).toBeGreaterThanOrEqual(43.5)
  })

  test('E2E-05 at 375px the end card shows its actions without scrolling and folds to one line (05_GUIDED_TOUR.md §4)', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'I understand — take the 3-minute tour' }).click()
    for (let i = 1; i <= 12; i++) {
      const doIt = card(page).getByRole('button', { name: 'Do this for me' })
      if (await doIt.isVisible()) await doIt.click()
      await card(page)
        .getByRole('button', { name: i === 12 ? 'Finish' : 'Next' })
        .click()
    }
    const end = page.getByTestId('tour-end')
    const keep = end.getByRole('button', { name: 'Keep exploring the sample' })
    const [k, e] = [(await keep.boundingBox())!, (await end.boundingBox())!]
    // inside the drawer's visible part without scrolling it, and inside the screen
    expect(k.y + k.height).toBeLessThanOrEqual(e.y + (await end.evaluate((el) => el.clientHeight)))
    expect(k.y + k.height).toBeLessThanOrEqual(760)
    expect(k.height).toBeGreaterThanOrEqual(43.5)
    await end.getByRole('button', { name: 'Hide' }).click()
    const shown = end.getByRole('button', { name: 'Tour finished · Show' })
    expect((await shown.boundingBox())!.height).toBeGreaterThanOrEqual(43.5)
    expect((await end.boundingBox())!.height).toBeLessThan(100)
    await expect(keep).toBeHidden()
    await shown.click()
    await expect(end.getByRole('button', { name: 'Hide' })).toBeFocused() // the fold button keeps the focus
    await expect(keep).toBeVisible()
    await page.keyboard.press('Escape') // Esc leaves the end card as on the step cards (§4)
    await expect(end).toBeHidden()
  })

  test('E2E-07 at 375px the theme choice is at the foot of the page, 44px tall, and the header has no breadcrumb (R-X-04)', async ({ page }) => {
    await startSample(page)
    await expect(page.locator('header.top').getByRole('group', { name: 'Theme' })).toHaveCount(0)
    await expect(page.locator('.crumb')).toBeHidden()
    await expect(page.locator('.side-actions').getByRole('button', { name: 'Load sample deal' })).toBeVisible()
    const theme = page.locator('footer').getByRole('group', { name: 'Theme' })
    for (const name of ['System', 'Light', 'Dark']) expect((await theme.getByRole('button', { name }).boundingBox())!.height).toBeGreaterThanOrEqual(43.5)
    await theme.getByRole('button', { name: 'Dark' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.setViewportSize({ width: 1280, height: 800 }) // wider than a phone: back in the header, once
    await expect(page.locator('header.top').getByRole('group', { name: 'Theme' })).toBeVisible()
    await expect(page.getByRole('group', { name: 'Theme' })).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
    await page.setViewportSize({ width: 768, height: 800 }) // a tablet, between the phone and sidebar layouts
    await expect(page.locator('header.top').getByRole('group', { name: 'Theme' })).toBeVisible()
    await expect(page.locator('.crumb')).toBeVisible()
  })

  test('E2E-07 at 375px the Load sample deal confirmation takes the focus and gives it back, and keeps it when the phone turns (R-X-01.3)', async ({
    page,
  }) => {
    await startSample(page)
    await reviewSample(page) // something to lose, so Load sample deal asks first
    const load = page.locator('.side-actions').getByRole('button', { name: 'Load sample deal' })
    await load.click()
    const ask = page.getByRole('alertdialog')
    await expect(ask.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.setViewportSize({ width: 844, height: 390 }) // turned: the confirmation moves to the header
    await expect(page.locator('header.top').getByRole('alertdialog').getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.setViewportSize({ width: 375, height: 760 })
    await ask.getByRole('button', { name: 'Cancel' }).click()
    await expect(load).toBeFocused()
  })

  test('E2E-07 at 375px each waterfall step gives its reason under its name, with no sideways scroll in the table', async ({ page }) => {
    await startSample(page)
    await reviewSample(page)
    await page.getByRole('button', { name: 'Hand off to allocation' }).click()
    await page.getByRole('button', { name: 'Hand off to exit distribution' }).click()
    const steps = page.getByRole('table', { name: 'Waterfall steps' })
    await expect(steps.getByRole('columnheader', { name: 'Why' })).toBeHidden()
    await expect(steps.locator('tr', { hasText: 'Return of capital' }).locator('.why-inline')).toBeVisible()
    expect(await steps.evaluate((t) => t.scrollWidth - t.parentElement!.clientWidth)).toBeLessThanOrEqual(0)
  })

  test('E2E-07 at 375px the M-01 to M-07 operations work on the sample Senzu without horizontal page scroll (P1)', async ({ page }) => {
    const problems = watchConsole(page)
    await startSample(page)
    const noPageScroll = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    await expect(page.getByTestId('rec-totals')).toContainText('£52,240.00') // M-01
    await expect(page.getByTestId('rec-totals')).toContainText('£35,700.00')
    await noPageScroll()
    await reviewSample(page) // M-02
    await expect(page.getByTestId('rec-totals')).toContainText('£45,900.00')
    await expect(page.locator('.check-list li:not(.pass)')).toHaveCount(0)
    await page.getByRole('button', { name: 'Hand off to allocation' }).click() // M-03
    await expect(page.getByTestId('alloc-totals')).toContainText('Wire to company£45,000.00')
    await expect(page.getByTestId('alloc-totals')).toContainText('Pro-rata platform fee (the lead)£2,250.00')
    await expect(page.locator('[data-investor="Son Goku"]')).toContainText('6666.666666')
    await expect(page.locator('[data-investor="Yamcha"]')).toContainText('£15,000.00')
    await expect(page.locator('.check-list li.fail')).toHaveCount(0)
    await noPageScroll()
    await page.getByLabel('Round cap').fill('30000') // M-04: scaled back, nobody below the minimum (Test Plan §3.1 W3)
    await page.getByLabel('Round cap').press('Enter')
    await expect(page.getByTestId('alloc-totals')).toContainText('Total invested£30,000.00')
    await expect(page.getByTestId('blockers')).toHaveCount(0)
    await page.getByLabel('Round cap').fill('250000')
    await page.getByLabel('Round cap').press('Enter')
    await page.getByRole('tab', { name: 'Deal settings' }).click() // M-05
    await expect(page.getByTestId('holding-structure')).toBeVisible()
    await page.getByRole('tab', { name: /Allocation/ }).click()
    await page.getByLabel('Share price').fill('abc') // M-06
    await page.getByLabel('Share price').press('Enter')
    await expect(page.getByTestId('checks-status')).toContainText('Unavailable')
    await page.getByLabel('Share price').fill('1.50')
    await page.getByLabel('Share price').press('Enter')
    await page.getByRole('button', { name: 'Hand off to exit distribution' }).click() // M-07
    await expect(page.getByTestId('exit-totals')).toContainText('£26,700.00')
    await expect(page.getByTestId('exit-totals')).toContainText('£151,800.00')
    await page.getByLabel(/Tiered/).check()
    await page.getByRole('button', { name: 'Add tier' }).click()
    await page.getByLabel('Tier 1 up to multiple').fill('3')
    await page.getByLabel('Tier 1 carry rate').fill('20')
    await page.getByLabel('Tier 2 carry rate').fill('30')
    await page.getByLabel('Tier 2 carry rate').press('Enter')
    const steps = page.getByRole('table', { name: 'Waterfall steps' })
    await expect(steps).toContainText('Profit from 1.00x to 3.00x')
    await expect(steps).toContainText('Profit above 3.00x')
    await expect(steps).toContainText('carry on the profit in this band only')
    await noPageScroll()
    expect(problems).toEqual([])
  })

  test('E2E-07 at 375px M-04 on test deal N: a £80,000 cap blocks the allocation and names who falls below the minimum', async ({ page }) => {
    const problems = watchConsole(page)
    await startTestDealN(page)
    await reviewTestDealN(page)
    await page.getByRole('button', { name: 'Hand off to allocation' }).click()
    await expect(page.getByTestId('alloc-totals')).toContainText('£98,895.00')
    await page.getByLabel('Round cap').fill('80000')
    await page.getByLabel('Round cap').press('Enter')
    await expect(page.getByTestId('blockers')).toContainText('Isla Campbell')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    expect(problems).toEqual([])
  })
})

/** The focused element is visible, starts inside the viewport, and its start is not under the end card (guide v0.3 §3.2, §7). */
async function focusedInView(page: Page, what: string) {
  const f = page.locator(':focus')
  await expect(f, `${what}: something has focus`).toHaveCount(1)
  await expect(f, `${what}: visible`).toBeInViewport()
  const t = (await f.boundingBox())!
  const c = (await page.getByTestId('tour-end').boundingBox())!
  const h = Math.min(40, t.height)
  const overlap = t.x < c.x + c.width && t.x + t.width > c.x && t.y < c.y + c.height && t.y + h > c.y
  expect(overlap, `${what}: not under the end card`).toBe(false)
}

for (const viewport of [undefined, { width: 375, height: 800 }]) {
  test.describe(viewport ? '375px' : 'default size', () => {
    if (viewport) test.use({ viewport })
    test('E2E-05 end card "Try next": each Take me to it focuses its control in view; item 2 still leads somewhere after item 1', async ({ page }) => {
      await walkTour(page)
      const end = page.getByTestId('tour-end')
      const links = end.getByRole('button', { name: 'Take me to it' })
      await expect(links).toHaveCount(3)
      await links.nth(0).click()
      await expect(page.getByRole('button', { name: 'Mark Krillin withdrawn' })).toBeFocused()
      await focusedInView(page, 'item 1')
      await links.nth(1).click()
      await expect(page.locator('[data-tour="fee-payer"] select').first()).toBeFocused()
      await focusedInView(page, 'item 2')
      await links.nth(2).click()
      await expect(page.getByRole('button', { name: 'Undo decision on b03' })).toBeFocused()
      await focusedInView(page, 'item 3')
      // do item 1: item 2 stays, and now lands on the reason the panel is unavailable (Codex M6 r2 #1)
      await links.nth(0).click()
      await page.getByRole('button', { name: 'Mark Krillin withdrawn' }).click()
      await page.getByLabel('Written consent from the investor received').check()
      await page.getByRole('button', { name: 'Confirm withdrawal' }).click()
      await end.getByRole('button', { name: 'Take me to it' }).first().click()
      await expect(page.getByTestId('fee-payer-block')).toBeFocused()
      await focusedInView(page, 'item 2 after item 1')
    })
  })
}
