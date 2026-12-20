import { expect, type Page } from '@playwright/test'
import { initialState, reducer, STORAGE_KEY } from '../src/state'
import * as northwind from '../src/lib/northwind'

/** Fail the test on any Content-Security-Policy violation or page error. */
export function watchConsole(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text())
  })
  page.on('pageerror', (e) => problems.push(e.message))
  return problems
}

/** The built-in sample (Senzu Labs round, Test Plan §3), loaded with the app's own button. */
export async function startSample(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'I understand', exact: true }).click()
  await page.getByRole('button', { name: 'Load sample deal' }).click()
  await expect(page.getByTestId('deal-name')).toHaveText('Senzu Labs round')
}

/** Test Plan §3 "after review": confirm b03 → Son Goku, mark b04 and b02 not part of this deal. */
export async function reviewSample(page: Page) {
  await page.getByRole('button', { name: 'Confirm Son Goku' }).click()
  await page.getByRole('button', { name: 'Mark b04 as not part of this deal' }).click()
  await page.getByRole('button', { name: 'Mark b02 as not part of this deal' }).click()
  await expect(page.getByText('Nothing to review.')).toBeVisible()
}

/**
 * Test deal N (Northwind, Test Plan §3b): the sample up to v1.5.x, which the app no longer offers. Its state is built
 * here with the app's own reducer and put in local storage before the page loads, as if it had been saved there.
 * (SampleDeal is typed from the Senzu module, whose numbers are literal types, hence the cast.) A sessionStorage flag seeds it once per test, so a reload inside the test keeps whatever the test did since.
 */
export async function startTestDealN(page: Page) {
  const state = {
    ...reducer(initialState(new Date('2026-10-16T12:00:00Z')), { type: 'loadSample', deal: northwind }),
    disclaimerAccepted: true,
  }
  await page.addInitScript(
    ([key, value]) => {
      if (sessionStorage.getItem('e2e-seeded')) return
      sessionStorage.setItem('e2e-seeded', '1')
      localStorage.setItem(key, value)
    },
    [STORAGE_KEY, JSON.stringify(state)] as const,
  )
  await page.goto('/')
  await expect(page.getByTestId('deal-name')).toHaveText('Northwind Robotics — Seed SPV')
}

/** Test Plan §3b: confirm the three suggestions, reject t11 and t14. */
export async function reviewTestDealN(page: Page) {
  for (const name of ['Confirm Chloe Martin', 'Confirm Elena Rossi', 'Confirm Kavya Iyer']) await page.getByRole('button', { name }).click()
  await page.getByRole('button', { name: 'Mark t11 as not part of this deal' }).click()
  await page.getByRole('button', { name: 'Mark t14 as not part of this deal' }).click()
  await expect(page.getByText('Nothing to review.')).toBeVisible()
}

export const row = (page: Page, investor: string) => page.locator(`[data-investor="${investor}"]`)
