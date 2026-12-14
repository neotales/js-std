# @neotales/std

Portable JavaScript libraries from Neotales: eight packages, one private test harness, and generated npm twins. Source of truth is `std/jsr`; generated packages live in `std/npm`.

> **Pre-1.0 stability notice:** these packages are pre-1.0
> (`0.1.0-alpha.1`). Any release may contain breaking API changes — see the
> “Pre-1.0 Breaking Changes & Migration Guide” section in
> [`CHANGELOG.md`](CHANGELOG.md) before upgrading, and pin an exact version if you need
> stability. Retired packages (`ansi`, `exec`, `fmt`, `fs`, `results`,
> `secrets`) are not part of this family release.

Releases: [`CHANGELOG.md`](CHANGELOG.md) ·
[`RELEASE.md`](RELEASE.md) (tag rule, OIDC publishing, pre-tag gate) ·
benchmarks: [`docs/benchmarks.md`](docs/benchmarks.md)

## Contributing

Requirements: VaelJS `0.0.0-alpha.16`, Bun, Deno, Node.js, and pnpm.

## VaelJS tasks

Automation runs on VaelJS (`vjs`, pinned `0.0.0-alpha.16`); tasks live in
`vael.jsonc`:

```sh
vjs tasks              # list all tasks
vjs check              # manifest drift, pins, readmes, types, Bun/Node/Deno/async/VaelJS+Lite lanes
vjs bench              # multi-runtime benchmarks -> docs/benchmarks.md (.build/bench.json)
vjs release:preflight  # pre-tag gate: lockstep manifests, packing, and registry state (--allow-missing-tag, or a release tag)
vjs release:notes      # preview release notes from git history since the previous SemVer tag
```

Run `vjs check`, `vjs release:preflight`, and `vjs release:notes` as the
local pre-tag gate — see `RELEASE.md` for the full procedure (`vjs bench`
rewrites `docs/benchmarks.md`; commit the baseline only when you mean to).

The `test:vaeljs` lane runs the source suite after workspace imports are
rewritten, with `vael:*` builtins and Node compatibility enabled. The
`test:vaeljs-native` lane uses the same suites with Node compatibility and
Node globals disabled. VaelJS Lite profiles use `vjs-lite`; CI focuses those
lanes on `std/process`. The `test:async` lane runs the Bun suites with async
I/O enabled, including the `env` command-substitution timeout/cap
regressions; `vjs check` and CI run it. All profiles disable config
discovery, remote loading, and npm resolution; profile probes verify the mode
before package tests run.
Process streams use `vael:stdio` when available, then Node process writers when
available; native Lite, which provides neither, reports stream operations as
unsupported.

### Runtime matrix

`bun run test:matrix` executes each production package against all 15 lanes
sequentially. `TEST_LANES` and `TEST_PACKAGES` accept comma-separated exact
names to filter the run; omitted or empty values select the full matrix.
`TEST_TIMEOUT_MS` defaults to 60000 per package/lane invocation. Missing
completion summaries, all-skipped results, nonzero exits, and timeouts fail
the matrix; capability skips are reported separately from failures.
Machine-readable results are written to `.build/test-matrix.json`.

Host observation on this Linux run (8 packages per lane; counts are package
outcomes, not individual tests):

| Lane | Passed | Passed with skips | Failed | Unavailable |
| --- | ---: | ---: | ---: | ---: |
| Bun | 6 | 2 | 0 | 0 |
| Async Bun | 8 | 0 | 0 | 0 |
| Node | 6 | 2 | 0 | 0 |
| Deno | 6 | 2 | 0 | 0 |
| Ende | 6 | 2 | 0 | 0 |
| QuickJS-ng | 4 | 4 | 0 | 0 |
| workerd | 6 | 2 | 0 | 0 |
| txiki.js | 5 | 3 | 0 | 0 |
| ClearScript | 4 | 4 | 0 | 0 |
| JerryScript | 3 | 5 | 0 | 0 |
| Chromium | 5 | 3 | 0 | 0 |
| Firefox | 5 | 3 | 0 | 0 |
| WebKit | 0 | 0 | 0 | 8 |
| VaelJS compatibility | 6 | 2 | 0 | 0 |
| VaelJS native | 4 | 4 | 0 | 0 |
| VaelJS Lite compatibility | 6 | 2 | 0 | 0 |
| VaelJS Lite native | 4 | 4 | 0 | 0 |

The Ende process-pipe probe runs with `--no-config --no-lock`, preventing
unrelated workspace config and lockfile warnings from entering its exact
stderr assertion; the `ERR\n` byte check remains unchanged. VaelJS process
streams use `vael:stdio` when available, then `node:process` byte writers when
available; sync writes and stdin reads remain unsupported in Lite's
process-writer fallback. Filesystem cwd uses `vael:fs`; env operations use
`vael:env`. VaelJS opt-in command substitution uses `vael:exec` when available;
non-Vael runtimes retain their existing execution paths. WebKit was
classified unavailable because the browser launch reports missing `libicu74`
and `libxml2`; the matrix exits nonzero for unavailable cells. The optional
native-runtime skips (for example URL/TextDecoder, command execution, and
async-runner-only tests) remain reported in the per-run JSON output.

The matrix is the locally installed host's observed result, not a universal
support promise. On the Linux verification host (Bun 1.4.5, Node 26.15.0,
Deno 2.9.9, Ende 2026.11.06, QuickJS-ng 0.18.0, workerd 1.20261109.1,
txiki.js 26.11.0, JerryScript 3.0.0, ClearScript on .NET SDK 11.0.100,
VaelJS 0.0.0-alpha.15 at the time of that run, and Playwright 1.65.0; historical observation, not the current alpha.16 pin). The full run found WebKit's executable
but could not launch it because host `libicu74` and `libxml2` dependencies
are absent; this is reported as unavailable and remains nonzero, never a
green matrix. Firefox and Chromium executed. CI runs all eight tested modules
in both VaelJS profiles and focuses the Lite profiles on `std/process`. The
profile probes also run with the opposite settings and require the expected
rejection. The actual per-package counts and skips are recorded only in the
generated JSON, not asserted as a package support guarantee.

Install VaelJS from the [official installation guide](https://vaeljs.com/getting-started/installation/) on Linux/macOS with:

```sh
curl -fsSL https://vaeljs.com/install.sh | bash -s -- --version v0.0.0-alpha.16
export PATH="$HOME/.vael/bin:$PATH"
vjs --version
```

The version check should report `vjs 0.0.0-alpha.16`. The installer verifies the release checksum and installs to `~/.vael/bin`; add the PATH line to your shell profile for future sessions. Install dependencies with `pnpm install`, then run:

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

This repository intentionally has no OS area or credentials. Release automation (`.github/workflows/release.yml`, `eng/release-preflight.vts`) publishes only from a bare annotated SemVer tag over OIDC — see `RELEASE.md`; nothing here publishes from a branch or a working tree.
