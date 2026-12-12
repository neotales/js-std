# neotales/js-std

Standalone extraction of the `std/` area from `neotales/js-lib`. Source packages are in `std/jsr`, generated npm twins in `std/npm`; keep all package names and versions stable. The private test harness is not publishable.

Run `bun run test` as the main gate. Focused tests use `bun run test -- std/<package>`. Run `bun run test:node` and `bun run test:deno` for runtime portability. `bun run sync:ende` regenerates Ende manifests; do not edit generated `ende.json` files directly. `bun run transpile` regenerates npm twins; do not hand-edit generated output.

No OS packages, release workflows, tag automation, registry publication, or secrets belong here. New automation must use VaelJS. Existing legacy test and transpiler scripts remain until their planned migration.
