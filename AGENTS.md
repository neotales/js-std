# neotales/js-std

Standalone extraction of the `std/` area from `neotales/js-lib`. Source packages are in `std/jsr`, generated npm twins in `std/npm`; keep all package names and versions stable. The private test harness is not publishable.

Install VaelJS from [vaeljs.com](https://vaeljs.com) (CI pins `0.0.0-alpha.15`); `vjs` must be on `PATH`. Run `bun run test` as the main gate. Focused tests use `bun run test -- std/<package>`. Run `bun run test:node` and `bun run test:deno` for runtime portability. `vjs eng/scripts/sync-ende.vts` regenerates Ende manifests; `SYNC_ENDE_CHECK=1 vjs eng/scripts/sync-ende.vts` validates them; do not edit generated `ende.json` files directly. `vjs eng/scripts/check-packages.vts` verifies standalone package metadata. `bun run transpile` regenerates npm twins; do not hand-edit generated output.

No OS packages, release workflows, tag automation, registry publication, or secrets belong here. New automation must use VaelJS. Existing legacy test and transpiler scripts remain until their planned migration.
