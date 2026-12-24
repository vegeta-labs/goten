// Decision K: build the calculation engine package @vegeta/deal-calc from src/lib, unchanged.
// The web app keeps importing src/lib directly, so its production build does not change; the package is the
// same source compiled to plain ES modules with type declarations, packed to release/deal-calc/ with its SHA-256.
// Usage: node scripts/build-engine.mjs          build, pack, write SHA256SUMS
//        node scripts/build-engine.mjs --check  build again, fail if the committed tarball does not hold exactly this build
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'

const pkgDir = 'packages/deal-calc'
const dist = join(pkgDir, 'dist')
const out = 'release/deal-calc'
const check = process.argv.includes('--check')
const unknown = process.argv.slice(2).filter((a) => a !== '--check')
if (unknown.length) throw new Error(`unknown argument: ${unknown.join(' ')}`)

const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
const rules = readFileSync('src/lib/version.ts', 'utf8').match(/RULES_VERSION = 'goten-rules\/(\d+\.\d+)'/)
if (!rules) throw new Error('RULES_VERSION not found in src/lib/version.ts')
// the package's major.minor is the rules version: a rule change needs a new minor
if (!pkg.version.startsWith(`${rules[1]}.`)) throw new Error(`package version ${pkg.version} does not follow goten-rules/${rules[1]}`)

// the package pins the CSV parser the tests ran: the lockfile's resolved papaparse
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
const locked = lock.packages['node_modules/papaparse']?.version
if (pkg.dependencies?.papaparse !== locked) throw new Error(`${pkgDir} papaparse ${pkg.dependencies?.papaparse} is not the locked ${locked}`)

// every non-test module of src/lib except the sample deals (sample.ts, northwind.ts) is in the package; a new module must be listed.
// src/lib/legacy (the v0.8 engines kept for the compatibility test) is left out; any other folder must be decided first
const listed = JSON.parse(readFileSync(join(pkgDir, 'tsconfig.json'), 'utf8')).files.map((f) => f.split('/').pop())
const entries = readdirSync('src/lib', { withFileTypes: true })
const folders = entries.filter((e) => e.isDirectory() && e.name !== 'legacy').map((e) => e.name)
if (folders.length) throw new Error(`src/lib has folders the package does not cover: ${folders.join(', ')}`)
const modules = entries.filter((e) => e.isFile() && e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') && e.name !== 'sample.ts' && e.name !== 'northwind.ts').map((e) => e.name)
const missing = modules.filter((m) => !listed.includes(m))
if (missing.length) throw new Error(`src/lib modules not in ${pkgDir}/tsconfig.json: ${missing.join(', ')}`)

rmSync(dist, { recursive: true, force: true })
execFileSync('npx', ['tsc', '-p', join(pkgDir, 'tsconfig.json')], { stdio: 'inherit' })

// a listed module that imported from a folder would compile into one; the package is flat
const nested = readdirSync(dist, { withFileTypes: true }).filter((e) => !e.isFile())
if (nested.length) throw new Error(`${dist} must hold files only, found: ${nested.map((e) => e.name).join(', ')}`)

// Node needs the file extension on relative imports; src/lib leaves it out (bundler resolution)
const relative = /(\bfrom\s+|\bimport\s*\(\s*)'(\.\.?\/[^']+?)'/g
for (const f of readdirSync(dist)) {
  const p = join(dist, f)
  const text = readFileSync(p, 'utf8')
  const fixed = text.replace(relative, (_, lead, spec) => `${lead}'${spec.endsWith('.js') ? spec : `${spec}.js`}'`)
  writeFileSync(p, fixed)
}
copyFileSync('LICENSE', join(pkgDir, 'LICENSE'))
const built = ['package.json', 'LICENSE', 'README.md', ...readdirSync(dist).map((f) => join('dist', f))].sort()

// what the package holds, independent of gzip: each file's path and SHA-256. VERSIONS keeps one line per version
// ever packed, so the same version can never name two different engines (a content change needs a new patch number)
const sha256 = (b) => createHash('sha256').update(b).digest('hex')
const contentHash = (read) => sha256(built.map((f) => `${f}\0${sha256(read(f))}\n`).join(''))
const versionsFile = join(out, 'VERSIONS')
const versions = new Map()
for (const line of existsSync(versionsFile) ? readFileSync(versionsFile, 'utf8').split('\n').filter(Boolean) : []) {
  const [v, h] = line.split(' ')
  if (!h || versions.has(v)) throw new Error(`${versionsFile}: bad or repeated line "${line}"`)
  versions.set(v, h)
}

// npm installs every regular file of the archive with its first folder removed and skips links, so the archive must
// hold exactly the built files, as regular files under package/, each once
function tarEntries(gz) {
  const b = gunzipSync(gz)
  const str = (o, n) => b.toString('utf8', o, o + n).replace(/\0.*$/s, '')
  const names = []
  for (let o = 0; o + 512 <= b.length;) {
    if (b.subarray(o, o + 512).every((x) => x === 0)) break
    const type = String.fromCharCode(b[o + 156] || 48)
    const prefix = str(o + 345, 155)
    const name = (prefix ? `${prefix}/` : '') + str(o, 100)
    if (type !== '0') throw new Error(`archive entry ${name} is not a regular file (type ${type})`)
    names.push(name)
    o += 512 + Math.ceil(parseInt(str(o + 124, 12).trim() || '0', 8) / 512) * 512
  }
  return names
}

if (check) {
  // gzip bytes depend on the Node and npm that packed them, so compare what is inside: the committed tarball must hold
  // exactly the files this build makes (compiled modules, declarations, package.json, LICENSE, README)
  const tgz = readdirSync(out).filter((f) => f.endsWith('.tgz'))
  if (tgz.length !== 1) throw new Error(`expected one tarball in ${out}, found ${tgz.length}`)
  const sums = readFileSync(join(out, 'SHA256SUMS'), 'utf8')
  const gz = readFileSync(join(out, tgz[0]))
  const sha = sha256(gz)
  if (sums !== `${sha}  ${tgz[0]}\n`) throw new Error(`${tgz[0]} does not match ${out}/SHA256SUMS`)
  if (tgz[0] !== `vegeta-deal-calc-${pkg.version}.tgz`) throw new Error(`${tgz[0]} is not version ${pkg.version}`)
  const names = tarEntries(gz)
  const expected = built.map((f) => `package/${f}`)
  if (new Set(names).size !== names.length || names.length !== expected.length || !expected.every((f) => names.includes(f)))
    throw new Error(`${tgz[0]} entries are not exactly the built files under package/: ${names.join(', ')}`)
  const tmp = mkdtempSync(join(tmpdir(), 'deal-calc-check-'))
  try {
    execFileSync('tar', ['xzf', join(out, tgz[0]), '-C', tmp])
    const packed = (d, rel = '') =>
      readdirSync(join(d, rel), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? packed(d, join(rel, e.name)) : [join(rel, e.name)]))
    const inTar = packed(join(tmp, 'package')).sort()
    const differ = [...new Set([...inTar, ...built])].filter(
      (f) => !inTar.includes(f) || !built.includes(f) || !readFileSync(join(tmp, 'package', f)).equals(readFileSync(join(pkgDir, f))),
    )
    if (differ.length) {
      console.error(`${tgz[0]} differs from this build: ${differ.join(', ')}. Run node scripts/build-engine.mjs and commit the result.`)
      process.exit(1)
    }
    const content = contentHash((f) => readFileSync(join(pkgDir, f)))
    if (versions.get(pkg.version) !== content) throw new Error(`${versionsFile} has no line "${pkg.version} ${content}": run node scripts/build-engine.mjs`)
    console.log(`${tgz[0]} (${sha}) holds exactly this build: ${built.length} files, content ${content}`)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
} else {
  const content = contentHash((f) => readFileSync(join(pkgDir, f)))
  if (versions.has(pkg.version) && versions.get(pkg.version) !== content)
    throw new Error(`version ${pkg.version} was already packed with other content: raise the patch number in ${pkgDir}/package.json`)
  mkdirSync(out, { recursive: true })
  for (const f of readdirSync(out).filter((f) => f.endsWith('.tgz'))) rmSync(join(out, f))
  const tmp = join(out, '.pack')
  rmSync(tmp, { recursive: true, force: true })
  mkdirSync(tmp)
  const name = execFileSync('npm', ['pack', '--pack-destination', resolve(tmp), '--silent'], { cwd: pkgDir, encoding: 'utf8' })
    .trim()
    .split('\n')
    .pop()
  const sha = createHash('sha256')
    .update(readFileSync(join(tmp, name)))
    .digest('hex')
  copyFileSync(join(tmp, name), join(out, name))
  rmSync(tmp, { recursive: true, force: true })
  // one tarball at a time: the package version names it, older versions stay in git history and on their tags
  writeFileSync(join(out, 'SHA256SUMS'), `${sha}  ${name}\n`)
  if (!versions.has(pkg.version)) appendFileSync(versionsFile, `${pkg.version} ${content}\n`)
  console.log(`${sha}  ${name}`)
}
