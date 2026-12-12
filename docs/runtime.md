# Runtime support

Each package README has the supported-runtime table for that package. The table
states intended support and how the package is consumed; test-lane results do
not change that support claim.

## Loading packages

- Deno and Ende load the TypeScript source from `std/jsr`.
- Bun loads that source and rewrites `@neotales/` workspace imports to relative
  paths.
- Node.js uses the generated ESM package in `std/npm` (Node.js 22 or newer).
- QuickJS-ng, workerd, txiki.js, and browsers load the generated ESM bundle.
- ClearScript loads the TypeScript dependency graph after transpilation to
  JavaScript.
- JerryScript loads the generated IIFE after the documented ES2020 pass.

Regenerate npm twins with `bun run transpile`; do not edit generated packages
directly. The test suite exercises the available runtime lanes separately from
the published support claim.
