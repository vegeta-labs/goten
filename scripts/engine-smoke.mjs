// Decision K: the packed engine (release/deal-calc/*.tgz, unpacked) passes the shared hand-off vectors exactly as
// src/lib does in TC-J-41/45, run in plain Node with no bundler, so the built files are what the tests checked.
// It installs the tarball the way a consumer sees it (node_modules/@vegeta/deal-calc, the locked papaparse beside it),
// loads every module through the package's exports map and calls each function Bulma uses.
// Usage: node scripts/engine-smoke.mjs   (after node scripts/build-engine.mjs)
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

const tgz = readdirSync('release/deal-calc').filter((f) => f.endsWith('.tgz'))
if (tgz.length !== 1) throw new Error(`expected one tarball in release/deal-calc, found ${tgz.length}`)
const dir = mkdtempSync(join(tmpdir(), 'deal-calc-'))
let failed = 0
try {
  const home = join(dir, 'node_modules/@vegeta/deal-calc')
  mkdirSync(home, { recursive: true })
  execFileSync('tar', ['xzf', join('release/deal-calc', tgz[0]), '-C', home, '--strip-components=1'])
  symlinkSync(join(process.cwd(), 'node_modules/papaparse'), join(dir, 'node_modules/papaparse'), 'dir')
  // a module inside the consumer's folder, so the bare specifier resolves through node_modules and the exports map
  writeFileSync(join(dir, 'load.mjs'), 'export const load = (m) => import(`@vegeta/deal-calc/${m}`)\n')
  const { load } = await import(pathToFileURL(join(dir, 'load.mjs')).href)
  const fail = (msg) => {
    failed++
    console.error(`FAIL ${msg}`)
  }
  const modules = JSON.parse(readFileSync('packages/deal-calc/tsconfig.json', 'utf8')).files.map((f) => f.split('/').pop().replace(/\.ts$/, ''))
  const lib = {}
  for (const m of modules) lib[m] = await load(m).catch((e) => fail(`${m} does not load: ${e.message}`))
  const { allocate } = lib.allocation
  const { buildResult, canonicalJson, hashProjection, parseRequest } = lib.handoff
  const { RULES_VERSION } = lib.version
  const { normRef, tokenRuns } = lib.reconcile
  const { importCommitments } = lib.csv
  // C-REC-1 normalisation (TC-IO-14) and the roster import through papaparse (TC-IO-10, TC-IO-03)
  if (normRef('nw 001 a') !== 'NW001A') fail(`normRef gave ${normRef('nw 001 a')}`)
  if (!isDeepStrictEqual(tokenRuns('nw-001 a'), ['NW', 'NW001', 'NW001A', '001', '001A', 'A'])) fail(`tokenRuns gave ${tokenRuns('nw-001 a')}`)
  const good = importCommitments('Investor Name,Payment Reference,Cash Due (£)\nA,NW-001,10\n', 'GBP')
  if (!good.ok || good.rows[0].name !== 'A' || good.rows[0].reference !== 'NW-001' || good.rows[0].cashDue !== 1_000) fail('importCommitments good file')
  const bad = importCommitments('name,cash_due\nA,10\n', 'GBP')
  if (bad.ok || !bad.errors.some((e) => e.message === 'missing required column "reference"')) fail('importCommitments missing column')
  const importText = async (text) => {
    let hash = null
    try {
      const raw = JSON.parse(text)
      if (raw && typeof raw === 'object' && 'projection' in raw) hash = await hashProjection(raw.projection)
    } catch {
      /* parseRequest reports invalid JSON */
    }
    return parseRequest(text, { currency: 'GBP', currencyLocked: false, hash })
  }
  const pkg = JSON.parse(readFileSync(join(home, 'package.json'), 'utf8'))
  if (RULES_VERSION !== `goten-rules/${pkg.version.split('.').slice(0, 2).join('.')}`) fail(`RULES_VERSION ${RULES_VERSION} vs package ${pkg.version}`)
  const { vectors } = JSON.parse(readFileSync('docs/formats/allocation-handoff-v1.vectors.json', 'utf8'))
  let n = 0
  for (const v of vectors) {
    n++
    if (v.kind === 'canonical') {
      if (Buffer.from(canonicalJson(v.projection), 'utf8').toString('hex') !== v.canonical_utf8_hex) fail(`${v.name} canonical bytes`)
      if ((await hashProjection(v.projection)) !== v.projection_hash) fail(`${v.name} hash`)
    } else if (v.kind === 'accept') {
      const o = await importText(v.request_text)
      if (!o.ok) fail(`${v.name} refused: ${o.errors.join(' | ')}`)
    } else if (v.kind === 'refuse') {
      if ((await importText(v.request_text)).ok) fail(`${v.name} accepted (${v.reason})`)
    } else if (v.kind === 'result') {
      const o = await importText(v.request_text)
      if (!o.ok) fail(`${v.name} refused: ${o.errors.join(' | ')}`)
      else {
        const a = allocate(o.value.input)
        if (!a.ok) fail(`${v.name} allocation failed`)
        else if (!isDeepStrictEqual(JSON.parse(buildResult(o.value, a.result)), v.expected_result)) fail(`${v.name} result differs`)
      }
    } else fail(`${v.name} unknown kind ${v.kind}`)
  }
  console.log(
    `${failed ? 'FAILED' : 'ok'}: ${modules.length} modules through the exports map, Bulma's calls, ${n} vectors through ${tgz[0]} (${RULES_VERSION})`,
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
process.exit(failed ? 1 : 0)
