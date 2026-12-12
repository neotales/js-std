# @neotales/std

Portable JavaScript libraries from Neotales: eight packages, one private test harness, and generated npm twins. Source of truth is `std/jsr`; generated packages live in `std/npm`.

## Contributing

Requirements: VaelJS `0.0.0-alpha.15`, Bun, Deno, Node.js, and pnpm. Install VaelJS from the [official installation guide](https://vaeljs.com/getting-started/installation/) on Linux/macOS with:

The `test:vaeljs` lane runs the source suite after workspace imports are
rewritten, with `vael:*` builtins and Node compatibility enabled. The
`test:vaeljs-native` lane uses the same suites with Node compatibility and
Node globals disabled. Both disable config discovery, remote loading, and npm
resolution; profile probes verify the mode before package tests run.
CI runs all eight tested modules in native mode. In Node compatibility mode it
runs seven, excluding `std/process`: its stream initialization currently fails
with `Cannot read properties of undefined (reading 'bind')` in VaelJS Node
compatibility mode. The profile probes also run with the opposite settings
and require the expected rejection.

```sh
curl -fsSL https://vaeljs.com/install.sh | bash -s -- --version v0.0.0-alpha.15
export PATH="$HOME/.vael/bin:$PATH"
vjs --version
```

The version check should report `vjs 0.0.0-alpha.15`. The installer verifies the release checksum and installs to `~/.vael/bin`; add the PATH line to your shell profile for future sessions. Install dependencies with `pnpm install`, then run:

```sh
bun run test
bun run test:node
bun run test:deno
vjs eng/scripts/sync-ende.vts
SYNC_ENDE_CHECK=1 vjs eng/scripts/sync-ende.vts
vjs eng/scripts/check-packages.vts
bun run transpile
```

Use `bun run test -- std/chars` to focus a package. `sync:ende` and `check:packages` are VaelJS scripts; their direct commands above require `vjs` on `PATH`. `std/jsr/*` is the Deno workspace; `std/npm/*` is generated and should not be edited by hand. The private `@neotales/test` and `@neotales/assert` harnesses are workspace members and are not published.

This repository was extracted from `neotales/js-lib` at source commit `52239b9d281c8b5490c903e8d5a308eae842dd98` with `git subtree split --prefix=std`, preserving the path's Git history. Shared tooling was adapted for this standalone std-only repository. New automation is to be written in VaelJS; existing runtime test/transpilation tools remain for compatibility until migrated.

This repository intentionally has no OS area, release/tag automation, publication workflows, or credentials.
