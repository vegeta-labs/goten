// The built-in sample deal (Test Plan §3, v0.9.2): the Senzu Labs round that Bulma, Goten, Trunks and the website share
// (website plan 50). Names, terms and references are copied from the Bulma 0.4.0 demo package; the bank statement,
// dates and transaction IDs are Goten's, checked by Bulma against its demo timeline. All of it is fictional.
// Test deal N (the sample up to v1.5.x) is in ./northwind and is used only by tests.
import type { Commitment, BankLine } from './reconcile'
import type { Fee, PlatformFee } from './allocation'
import type { DealSettings } from './deal'

export const SAMPLE_SETTINGS: DealSettings = {
  name: 'Senzu Labs round',
  currency: 'GBP',
  asOf: '2026-11-13',
  feeBasis: 'onTop',
  minimum: 100_000,
  agedThresholdDays: 10,
}

export const SAMPLE_PRICE_MICROS: number = 1_500_000
export const SAMPLE_CAP: number = 25_000_000

/** One link, one fee: 2% on top of the commitment, as a deal fee (Test Plan §3: same result as own terms, and the fee payer panel works). */
export const SAMPLE_FEES: Fee[] = [{ id: 'f1', label: 'Lead fee', kind: 'percent', value: 200, payer: 'investors' }]

/** Pro-rata platform fee, paid by the lead (invoiced to the lead; no investor's amount changes). */
export const SAMPLE_PLATFORM_FEE: PlatformFee | null = { rateBps: 500, minimum: 50_000, maximum: 2_500_000, addOnThreshold: null, addOnBps: 0, payer: 'lead' }

// the addresses agreed by Goten, Trunks and the website (Trunks' public checks accept only .example domains)
const people: [string, string, string, string, number][] = [
  ['s01', 'Son Goku', 'son.goku@investors.example', 'BU-HFMGTC', 10_200],
  ['s02', 'Yamcha', 'yamcha@investors.example', 'BU-GTBER3', 25_500],
  ['s03', 'Krillin', 'krillin@investors.example', 'BU-V68WUZ', 5_100],
  ['s04', 'Tien', 'tien@investors.example', 'BU-QUEKC7', 15_300],
]

export const SAMPLE_COMMITMENTS: Commitment[] = people.map(([id, name, email, reference, pounds]) => ({
  id,
  name,
  email,
  reference,
  cashDue: pounds * 100,
  scheme: 'none',
}))

const line = (id: string, date: string, pounds: number, payer: string, reference: string): BankLine => ({
  id,
  txnId: id,
  date,
  amount: Math.round(pounds * 100),
  payer,
  reference,
})

export const SAMPLE_BANK: BankLine[] = [
  line('b01', '2026-10-30', 15_300, 'TIEN SHINHAN', 'BU-QUEKC7'),
  line('b02', '2026-10-30', 2_340, 'WESTBRIDGE SUPPLIES', 'INV 4471'),
  line('b03', '2026-11-04', 10_200, 'SON GOKU', ''),
  line('b04', '2026-11-05', 4_000, 'PILAF', 'BU-QUEKC79'),
  line('b05', '2026-11-06', 5_100, 'KRILLIN', 'BUV68WUZ SENZU'),
  line('b06', '2026-11-09', 15_300, 'YAMCHA', 'BU-GTBER3'),
  line('b07', '2026-11-10', -45, 'BANK CHARGE', 'FEE'),
  line('b08', '2026-11-16', 3_000, 'MR POPO', 'INV 5520'),
]

/** Exit terms used by the sample (Test Plan §3). */
export const SAMPLE_EXIT: { proceeds: number; exitCosts: number; years100: number; carry: { mode: 'fixed'; k: number; h: number; c: number } } = {
  proceeds: 18_000_000,
  exitCosts: 150_000,
  years100: 500,
  carry: { mode: 'fixed', k: 2000, h: 800, c: 10_000 },
}
