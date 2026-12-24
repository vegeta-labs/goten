# @vegeta/deal-calc

Goten's calculation engine as a versioned package (decision K): reconciliation, closing allocation, exit
distribution, CSV formats and the allocation hand-off (`docs/formats/allocation-handoff-v1.md`). It is Goten's
`src/lib` compiled unchanged to ES modules with type declarations; the Goten web app imports the same source files,
so both run one engine.

- Version: `major.minor` is the rules version (`0.9.x` = `goten-rules/0.9`, exported as `RULES_VERSION` from
  `@vegeta/deal-calc/version`). Any change to the packed files is a new patch version; a rule change is a new minor.
- Modules: import each by name, e.g. `@vegeta/deal-calc/handoff`, `@vegeta/deal-calc/allocation`,
  `@vegeta/deal-calc/reconcile`. They are pure functions with no I/O; `hashProjection` uses Web Crypto
  (`globalThis.crypto.subtle`, Node 20 or newer).
- Not published to a registry. `npm run engine:build` packs `release/deal-calc/vegeta-deal-calc-<version>.tgz` and
  writes its SHA-256 to `release/deal-calc/SHA256SUMS`; a consumer copies that tarball and checks the hash.
  `npm run engine:check` (in CI) fails when the committed tarball does not hold exactly what `src/lib` builds to, and
  runs the shared hand-off vectors through the packed files in plain Node.

Licence: Apache-2.0.
