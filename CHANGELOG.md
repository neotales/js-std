# Changelog

All notable changes to the `@neotales/*` std family are documented here.
This repository versions in lockstep: every family release publishes all 8
packages (`chars`, `slices`, `strings`, `args`, `env`, `dotenv`, `path`,
`process`) at one version. See `RELEASE.md` for the tag rule and publishing
procedure.

## [0.1.0-alpha.1] - Unreleased

### VaelJS v0.0.0-alpha.18 pin and dotenv single-quote parity

- CI and local automation now pin VaelJS `v0.0.0-alpha.18` (was
  `v0.0.0-alpha.16`); the `std/process` Vael input probe accepts
  `alpha.16` and every newer release. `@neotales/dotenv` pure-JS parsing
  now matches `vael:dotenv` (`neotales-dotenv 0.1.x`) POSIX single-quote
  semantics exactly: `'...'` values are strictly raw (no backslash
  escapes), so `'a\'b'` is an invalid node
  (`unexpected characters after a quoted dotenv value`) on every runtime.

### Multi-runtime dispatch: bind-once universal entrypoints and isolated runtime subpaths

- `@neotales/env` and `@neotales/process` now use **bind-once dispatch**: the
  universal entrypoint detects the host once at module initialization and
  binds functions directly, eliminating per-call `if (Vael/Deno/Bun/process)`
  chains and repeated `Vael.getBuiltInModule(...)` lookups. `@neotales/path`
  binds its `cwd` backend and `isWindows` once in `_globals.ts`.
- New true decoupled single-runtime subpaths for `env` and `process`:
  `./vael`, `./bun`, `./deno`, `./node`, `./txiki`. Each imports only pure
  shared core plus its own adapter (zero static `vael:*` imports; the H-9
  capability-denial guard is preserved) and exports the identical public API
  with explicit types and `@module` headers. A static import-graph gate in
  `eng/scripts/check-packages.vts` fails the build if a runtime entrypoint
  can transitively reach `mod.ts` or a sibling runtime entrypoint.
- Generated npm twins for `env`/`process` rewrite `exports["."]` to WinterCG
  conditional exports in strict order `vael`, `bun`, `deno`, `node`, `import`,
  `default` (with `"types"` first per condition); all explicit subpaths are
  preserved.
- **ClearScript support is retired** (host project, `test:clearscript` lane,
  npm keyword, and runtime-table rows removed) in favor of VaelJS .NET
  embedding support. Pure-JS fallbacks (UTF-8, zero-TLA, `file://`) remain for
  QuickJS-ng / JerryScript.


### VaelJS `./vael` subpaths and bind-once native acceleration

- Added an isolated `./vael` subpath to `@neotales/strings`, `@neotales/dotenv`,
  `@neotales/path`, and `@neotales/slices`. Each resolves its native built-in
  (`vael:strings`, `vael:dotenv`, `vael:path`, `vael:slices`) **once** at module
  initialization through `Vael.getBuiltInModule`, with zero static `vael:*`
  imports (H-9 capability-denial respected) and clean pure-JS fallback when the
  built-in is absent (so the subpath behaves identically on Bun, Node, Deno,
  and every other runtime).
- The root `.` entrypoints of all four packages use the same bind-once dispatch,
  so JSR root imports on VaelJS also receive the native speedup:
  - `@neotales/strings`: `equalFold`, `startsWithFold`, `endsWithFold`,
    `indexOfFold`, `lastIndexOfFold`, `trim`, `trimStart`, `trimEnd` fast-path
    string inputs to Rust.
  - `@neotales/dotenv`: `parse`, `expand`, `load`, object `stringify` delegate
    to `vael:dotenv`; `parseDocument` converts native nodes into
    `DotenvDocument`.
  - `@neotales/path`: all host path operations and constants fast-path string
    inputs to `vael:path`; `URL` inputs and glob/file-URL helpers stay JS.
  - `@neotales/slices`: `Slice`/`ReadOnlySlice` bind native `vael:slices`
    classes and augment them with the additive JS helpers.
- `eng/scripts/transpile.ts` now emits two npm conditional-export profiles:
  full runtime subpaths (`vael -> bun -> deno -> node -> import -> default`)
  and `./vael`-only packages (`vael -> import -> default`), types first.
  `eng/scripts/check-packages.vts` validates both profiles, rejects static
  `vael:`/`bun:`/`tjs:` imports, and enforces that `./vael` never imports
  `mod.ts` or sibling runtime adapters.

### ⚠️ Pre-1.0 Breaking Changes & Migration Guide

> **Read this before upgrading.** These packages are pre-1.0. SemVer
> pre-1.0 rules apply: **any release may contain breaking API changes**,
> with no compatibility promise until `1.0.0`. Pin an exact version
> (`0.1.0-alpha.1`) if that matters to you, and re-check this section on
> every upgrade.
>
> Everything below is breaking relative to the previously published
> `0.0.0` builds (and, for `chars`/`slices`, relative to `0.1.0-alpha.0`).
> Each item gives the exact old → new migration.

#### Family lockstep consolidation

All 8 packages now share one version, `0.1.0-alpha.1`, under
`neotales/js-std`, moving from `neotales/js-lib`:

```sh
# before: pinned independently, often 0.0.0 / 0.1.0-alpha.0 per package
npm install @neotales/strings@0.0.0

# after: one family version everywhere; intra-family deps are exact
npm install @neotales/strings@0.1.0-alpha.1
```

Retired from this family (split out / deferred — **not** in
`0.1.0-alpha.1`, do not expect them from `js-std`): `ansi`, `exec`, `fmt`,
`fs`, `results`, `secrets`. If you imported those, they no longer ship
here; migrate to platform APIs or the owning family repo.

#### `dotenv`

- **`DotEnvDocument` is renamed to `DotenvDocument`** (matching `vael:dotenv`
  casing); `DotEnvDocument` remains exported as a deprecated alias. The document
  model now matches `vael:dotenv`: nodes are `blank` | `comment` | `assignment` |
  `invalid` with one-based `span`s, quoting styles, inline comments, `export`
  prefixes, and recoverable invalid lines. Legacy `comment`/`newline`/`item`/
  `token` methods remain as deprecated aliases. `parse`, `parseDocument`,
  `stringify` (now also accepting a `DotenvDocument`), `stringifyDocument`,
  `expand`, and `load` follow `vael:dotenv` strict validation and quoting rules;
  `load` returns the loaded/expanded record. `ExpandOptions` accepts both
  `windowsVariables`/`unixAssignment` and legacy
  `windowsExpansion`/`variableAssignment`.

  ```ts
  // before
  const doc = new DotEnvDocument();
  doc.comment("header");
  doc.newline();
  doc.item("KEY", "value");
  // after
  const doc = new DotenvDocument()
    .addComment("header")
    .addBlank()
    .addVariable("KEY", "value")
    .addExportedVariable("MODE", "prod"); // export MODE=prod
  ```

#### `slices`

- **Bounds are half-open `[start, end)` everywhere** on `Slice`,
  `ReadOnlySlice`, `CharSlice`, `ReadOnlyCharSlice`, their constructors, and
  `.slice(start?, end?)` (default `start = 0`, `end = length`). The old
  `(offset, length)` second argument was a length and is now the exclusive end
  index:

  ```ts
  // before: new Slice(arr, 1, 2) => elements 1..2 (length 2)
  // after:  new Slice(arr, 1, 2) => element 1 only (length 1)
  const view = new Slice([10, 20, 30, 40], 1, 3); // [20, 30]
  ```

- `Slice`/`ReadOnlySlice` now accept genuine typed arrays
  (`Int8Array`..`Float64Array`, `BigInt64Array`, `BigUint64Array`) via
  `SliceTarget` and add `copy()`. `readOnlySlice` was renamed to
  `readonlySlice` (`readOnlySlice` was never exported). `at`/`set`/bounds
  validate with strict `TypeError`/`RangeError`.

#### `chars`

- **`isChar` now rejects UTF-16 surrogates** (`0xD800`–`0xDFFF`), and the
  classification predicates (`isLetter`, `isDigit`, `isSpace`, …) are
  total and strict: invalid input returns `false` instead of classifying
  garbage:

  ```ts
  // before
  isChar(0xD800); // true  (a lone surrogate is not a scalar value)
  // after
  isChar(0xD800); // false; isChar(0x1F600) === true, unchanged
  ```

- **`toLower` / `toUpper` now throw** on invalid input instead of silently
  returning a value:

  ```ts
  // before: returned something for any number
  // after
  toLower("A" as unknown as number); // throws TypeError
  toLower(0x110000);                 // throws RangeError
  toLower(0xD800);                   // throws RangeError (surrogate)
  toLower(65);                       // 97 — valid input unchanged
  ```

  Validate with `isChar` first if you accept untrusted input.
- **`isUpper` added to the default export** (additive, but noted because
  default-import destructuring code that enumerated keys changes):

  ```ts
  import chars from "@neotales/chars";
  chars.isUpper(65); // true — previously undefined on the default object
  ```

#### `slices`

- **Renamed: `captialize()` → `capitalize()`** (the old misspelling is
  gone — this is the one hard rename in this release):

  ```ts
  // before
  import { captialize } from "@neotales/slices/capitalize";
  // after
  import { capitalize } from "@neotales/slices/capitalize";
  String.fromCodePoint(...capitalize("hello")); // "Hello"
  ```
- **`Slice` / `CharSlice` length, `slice()`, and offset semantics fixed.**
  Views now respect their offset consistently (length is the view length,
  slicing is relative to the view, not the backing buffer). Audit any code
  that compensated for the old off-by-offset behaviour:

  ```ts
  // after: a slice starting at offset 2 of "abcdef" has length 4, and
  // slice(1) views from the slice's own start
  ```
- **`toString` on `Uint8Array`/`Uint16Array` now decodes correctly**
  (UTF-8 for bytes, UTF-16 for uint16) instead of mis-decoding views, and
  results are **copies, not `.subarray` views** — mutating the result no
  longer mutates your source buffer (and vice versa). Keep a reference to
  the returned array if you relied on aliasing.
- **`indexOf` overlapping-pattern fix:**

  ```ts
  import { indexOf } from "@neotales/slices/index-of";
  indexOf("aab", "ab"); // after: 1  (before: -1 or wrong for overlaps)
  ```
- **`indexOfFold` throws `RangeError` on an out-of-range index** (`index < 0`,
  or `index >= length` for a non-empty buffer), where `indexOf` instead
  clamps a negative index to `0` and returns `-1` past the end. Example:
  `indexOfFold("hello", "e", -1)` now throws (before: silently searched /
  clamped). Also, **`lastIndexOfFold` now defaults `index` to `Infinity`**
  (end of slice, matching `lastIndexOf`); previously it defaulted to `0`,
  so a default call could only match at a negative limit and always
  returned `-1`. `lastIndexOfFold("foo FOO Foo", "foo")` now returns `8`.
- **`Slice.update` / `CharSlice.update` / `CharSlice.replace` now throw
  `RangeError` on overflow** instead of writing past the end of the view:
  an out-of-range index, or a value that extends beyond the slice length,
  fails loudly (before: silently wrote out of view / truncated). Passing
  `slice.update(0, [10, 20])` on a 2-length view, or
  `charSlice.replace(7, "Deno")` on `"Hello, World!"` beyond its end, is
  now an error rather than a partial write.
- **New public surface via `export * from "./utils.ts"`** on the package
  root (additive): `codePointsToString`, `decodeUtf8`, `encodeUtf8`,
  `CODE_POINT_CHUNK` (4096), `toLowerSafe`, and `toUpperSafe` are now
  exported from `@neotales/slices` in addition to their module paths.

#### `strings`

- **`indexOf` / `lastIndexOf` now return UTF-16 code-unit indices**
  (like `String.prototype.indexOf`), not code-point indices. Results are
  directly usable with `String.prototype.slice`; astral characters count
  as 2:

  ```ts
  import { indexOf } from "@neotales/strings/index-of";
  const s = "\u{1F600}x";
  indexOf(s, "x");      // after: 2  (before: 1 code point)
  s.slice(indexOf(s, "x")); // "x" — works now, broke before
  ```
- **`isSpace("")` is now `false`** (empty string is not whitespace; use
  `isNullOrSpace` for the old null/undefined/empty/whitespace check):

  ```ts
  // before: isSpace("") === true
  isSpace("");          // after: false
  isNullOrSpace("");    // true — use this for the old meaning
  ```
- **`endsWith` multi-byte `Uint8Array` fix** — suffix matching on byte
  input now compares bytes correctly instead of truncating multi-byte
  sequences at the boundary. Expect `true` where the old build returned
  `false` for multi-byte suffixes.
- **`split` no longer requires `TextDecoder`** — a pure-JS UTF-8 fallback
  covers runtimes without it (QuickJS, JerryScript, some embedded
  hosts). No API change; behaviour is now consistent everywhere instead of
  throwing/absent on decoder-less runtimes.

#### `args`

- **`join` / `unixJoin` / `windowsJoin` now quote shell metacharacters
  and empty arguments**, and reject NUL. Output for dangerous input
  changes (that is the point — previously unquoted metacharacters were a
  shell-injection foot-gun):

  ```ts
  import { unixJoin, windowsJoin } from "@neotales/args/join";
  unixJoin(["echo", "$HOME"]);   // after: 'echo "\\$HOME"'  (before: echo $HOME)
  unixJoin(["echo", ""]);        // after: 'echo ""'        (before: echo )
  windowsJoin(["echo", "a&b"]);  // after: 'echo "a&b"'     (before: echo a&b)
  unixJoin(["echo", "a\0b"]);    // after: throws TypeError (NUL rejected)
  ```
- **`windowsJoin` is Win32 argv quoting (`CommandLineToArgvW`/MSVCRT) only,
  not `cmd.exe` safety.** It now doubles trailing backslashes before the
  closing quote (an odd count previously escaped the quote and misparsed
  under MSVCRT rules), and quotes backslashes before internal quotes. But
  inside double quotes `cmd.exe` still expands `%VAR%` (and `!VAR!` under
  delayed expansion) — that is a shell-expansion concern, not an
  argv-quoting one, and quoting cannot prevent it. Do not pass untrusted
  `%`/`!` arguments to `cmd.exe` via `windowsJoin`; use `CreateProcess`
  argv or a shell-specific escape. Earlier wording claimed cmd safety;
  that claim is withdrawn.
- **`splat()` no longer deletes `object.splat` from the caller’s object.**
  It reads the nested options without mutating your object; if you relied
  on the key disappearing, delete it yourself.
- **`parse()` is prototype-safe** — keys like `__proto__` or `constructor`
  in parsed argv no longer pollute or read through `Object.prototype`.
  Parsed objects are still plain objects; do not rely on inherited
  properties appearing in results.

#### `path`

- **Windows extended-UNC root fix:** `\\?\UNC\server\share` now parses
  with the correct root instead of collapsing to `\\?\UNC\` — in `parse`,
  `normalize`/`resolve`, and `dirname` (whose UNC root is now also
  immovable instead of being treated as a movable parent segment). If you
  hand-compensated for the broken root, remove the workaround.
- **`assertPath` rejects NUL bytes** — paths containing `\0` now throw
  instead of flowing into host APIs that truncate at NUL.
- **`globToRegExp` ReDoS hardening (scoped claim).** The glob cache is
  bounded (128 entries), directly-nested extended-glob quantifiers are
  collapsed (e.g. `+(+(a))` → `(?:a)+`, so `/+(+(a+))…` returns promptly),
  and consecutive bare `**` segments are de-duplicated. This is **not**
  a blanket “ReDoS-safe” guarantee: overlapping-alternation extglobs such
  as `+(a|aa)` still compile to `(?:a|aa)+` with catastrophic
  backtracking on adversarial input, and `****` degrades to a
  single-segment wildcard. Callers handling untrusted glob patterns
  should still impose their own length/complexity bounds. Glob semantics
  for ordinary patterns are unchanged.
- **`normalizeGlob` now throws on a private-use sentinel** (`\uE000…\uE001`)
  in the input (previously it could collide with the internal `**/..`
  protection marker), and `**/..` handling was rewritten so a run of `..`
  segments after a globstar is preserved through normalization. For example
  `a/**/../..`, `**/../..`, and `**/../x` no longer lose a `..` level; a
  `..` after an ordinary segment still collapses that segment as before.
  Ordinary patterns are unchanged.
- **File URLs work without a global `URL`** — `fromFileUrl`/`toFileUrl`
  fall back to a manual parser when `URL` is absent (embedded runtimes),
  instead of throwing `ReferenceError`.

#### `env`

- **`expand()` no longer mutates the caller’s options object:**

  ```ts
  const opts = {};
  expand("${NAME}", opts);
  opts; // after: {} — unchanged (before: silently gained defaults)
  ```
- **Full Bash parameter-expansion modifiers** now work in `expand()`:
  `${v-word}`, `${v:-word}`, `${v=word}`, `${v:=word}`, `${v?word}`,
  `${v:?word}`, `${v+word}`, `${v:+word}` (previously only a subset;
  unsupported forms now expand instead of passing through literally).
  One deliberate deviation: `${v:word}` (colon alone) is treated like
  `${v:-word}` (use `word` when `v` is unset or empty), whereas Bash
  treats `${v:word}` as substring expansion. Do not port Bash substring
  `${v:offset}` forms through `expand()` expecting Bash semantics.
- **Command-substitution timeouts and output caps are real and uniform in
  `expandAsync()`.** Async substitution streams child stdout and enforces
  `maxSize` incrementally, killing the child as soon as it exceeds the cap,
  and applies `timeout` as a real abort (Deno `AbortSignal`, Bun/Node child
  kill). The default cap is 1 MiB on every runtime (Vael, Bun, Node, Deno),
  so a template that is bounded on one runtime is bounded on all. The
  synchronous `expand()` path keeps runtime-native mechanics: Vael, Bun, and
  Node honour `timeout`/`maxSize` (`maxOutputBytes`/`maxBuffer`), while Deno
  only exposes `outputSync()`, so its timeout cannot interrupt a hung child
  and the cap is checked after buffering — use `expandAsync()` on Deno when
  a hung or over-producing command is a threat. The dead `AbortSignal`
  previously passed to the synchronous `outputSync()` was removed.
- **`UnpermittedCommandError.command` is non-enumerable** — it no longer
  appears in `Object.keys`, JSON.stringify, or spreads of the error. Read
  it directly (`err.command`) as before; don’t enumerate it.
- **Root re-exports:** `expandAsync` and `UnpermittedCommandError` are now
  exported from the package root, not only from `@neotales/env/expand`:

  ```ts
  import { expandAsync, UnpermittedCommandError } from "@neotales/env";
  ```
- **`equalFold` uses Unicode simple folding** — case-insensitive
  comparisons now follow full simple-fold rules (e.g. `ſ`/`s`, `K`/`k`)
  instead of the previous approximation. Results may differ for exotic
  fold pairs.

#### `dotenv`

- ⚠️ **`load()` defaults changed: `override: false`.** Loading no longer
  clobbers variables already present in the process environment, and it
  now **returns the record actually applied**:

  ```ts
  import { load } from "@neotales/dotenv/load";
  // before: existing env vars were overwritten; return value unused
  load("A=from-file"); // if A is already set, A keeps its old value now

  // to restore the old clobbering behaviour, opt in explicitly:
  const applied = load("A=from-file", { override: true });
  applied; // { A: "from-file" } — what was actually set
  ```
- **`stringify` validates keys and escapes `\` and `\r`** — invalid keys
  now throw instead of emitting broken `.env` text, and values round-trip
  through escaping instead of corrupting on backslash/CR.
- **`parseDocument` throws on unclosed quotes/substitutions** instead of
  silently accepting a truncated document. Malformed input that parsed
  (incorrectly) before is now an error — fix the input.

#### `process`

- **Borrowed `stdin`/`stdout`/`stderr` `close()` no longer closes the
  host’s OS fd 0/1/2 on Deno.** Closing a borrowed stream wrapper is now
  a no-op for the underlying host descriptor (previously it could close
  the real stdio fd out from under the process). Code that “closed then
  kept writing” patterns must be revisited.
- **`write` / `writeSync` accept `Uint8Array | string`** on the public
  stream interfaces — strings are UTF-8 encoded for you:

  ```ts
  stdout.write("hello\n"); // after: OK (before: Uint8Array only)
  stdout.write(new Uint8Array([104, 105])); // unchanged
  ```
- **Guarded `vael:os` / `vael:process` wiring** — VaelJS host adaptation
  (`vael:stdio`, pid/ppid/execPath) is probed capability-by-capability
  and degrades to unsupported errors on hosts without it, instead of
  assuming the builtins exist. When Vael's `getBuiltInModule` exists, its
  result is authoritative for `node:*` specifiers — including `undefined`
  in native/Lite mode (Node compat disabled), where denied modules are
  no longer resurrected via `process.getBuiltinModule` (H-9); the
  process-accessor fallback applies only on non-Vael hosts.

### Security Fixes

- `args`: shell-metacharacter quoting in `join`/`unixJoin`/`windowsJoin`
  and NUL rejection — for Unix this prevents breaking out of quoting into
  the shell. For Windows, `windowsJoin` is MSVCRT/`CommandLineToArgvW`
  argv quoting (including doubled trailing backslashes before the closing
  quote); it does not stop `cmd.exe` `%VAR%`/`!VAR!` expansion inside
  quotes, which remains a caller/shell concern.
- `path`: NUL rejection in `assertPath`; `globToRegExp` hardening —
  bounded cache, collapsed directly-nested quantifiers (e.g.
  `+(+(a))` → `(?:a)+`), and de-duplicated consecutive `**` segments.
  Overlapping-alternation extglobs such as `+(a|aa)` remain
  backtracking-prone, so untrusted patterns still warrant caller-side
  length/complexity bounds (previously over-claimed as fully
  “ReDoS-safe”).
- `env`: `UnpermittedCommandError.command` non-enumerable, so a blocked
  command line (which may contain secrets) does not leak via enumeration,
  spreading, or JSON serialisation of the error.
- `dotenv`: `load()` no longer clobbers existing environment by default;
  `stringify` key validation + `\`/`\r` escaping prevents `.env`
  injection via crafted keys/values; `parseDocument` fails closed on
  unclosed quotes/substitutions.
- `env` / `args` / `dotenv`: prototype-pollution hardening (`__proto__`
  keys are defined, not assigned; `parse` results do not inherit through
  polluted prototypes).
- `process`: borrowed-stream `close()` can no longer close host fd 0/1/2.
- `chars`: `toLower`/`toUpper` fail loudly (`TypeError`/`RangeError`) on
  invalid code points instead of returning plausible garbage.

### Performance & Memory Improvements

- New multi-runtime benchmark suite (`eng/bench.vts`, 25 cases across all
  8 packages, vjs / vjs-lite / bun / node / deno) with a committed
  baseline: see [`docs/benchmarks.md`](docs/benchmarks.md). Highlights
  from the baseline include the `path` glob ReDoS guard case and
  `slices` view/indexOf workloads; heap deltas are reported only where a
  runtime exposes them.
- `slices`: chunked code-point conversion and copy-on-`toString`/trim
  semantics replace offset-view bugs that forced callers into extra
  buffering; `indexOf`/`lastIndexOf` implementations were rewritten
  (shorter, no per-call quadratic rescans).
- `args`: `split` continuation/chunking fixes avoid rescanning; `join`
  emits backslash runs with loops instead of `push(...Array(n))`, so very
  long runs can no longer overflow the spread argument limit.
- `path`: bounded glob cache (previously unbounded growth was possible).

### Cross-Runtime Support

- VaelJS `0.0.0-alpha.16` is now the automation baseline: `vjs tasks`,
  `vjs check`, `vjs bench`, `vjs release:preflight`, `vjs release:notes`
  (see `vael.jsonc` and `README.md`).
- `env` and `process` gained native VaelJS host adaptation (`vael:env`,
  `vael:process`, `vael:stdio`, `vael:fs`, `vael:exec`, `vael:os`) with
  graceful unsupported errors on VaelJS Lite native mode, which provides
  neither stdio nor node-compat writers.
- `strings.split` works without `TextDecoder`; `path` file-URL handling
  works without a global `URL`; `path` cwd uses `vael:fs` where available.
- Runtime-matrix lanes (Bun, Node, Deno, VaelJS compat/native/Lite) are
  the release gate; per-package README runtime tables record the
  supported surface. `node >= 22` in the npm twins.

### Added

- `RELEASE.md` — tag rule, pre-tag gate, OIDC publishing rules, one-time
  npm/JSR re-binding checklist, partial-release retry, failure modes.
- `eng/release-preflight.vts` / `eng/release-notes.vts` and
  `.github/workflows/release.yml` — OIDC (`production` environment),
  tag-gated publishing in topological order. Not yet exercised by a
  pushed tag.
- `docs/benchmarks.md` — zero-dependency multi-runtime benchmark baseline
  (`vjs bench`).
- `chars`: `isUpper` on the default export; `env`: root re-exports of
  `expandAsync` and `UnpermittedCommandError`; `process`: string writes.

### Changed

- Family lockstep versioning at `0.1.0-alpha.1` (see migration guide
  above). All `std/jsr/*/deno.json`, synced `ende.json`, and generated
  `std/npm/*/package.json` twins share the version.
- Automation migrated to VaelJS alpha.16 tasks (`vael.jsonc`); stale
  cross-area (OS) scripts removed from this repo.

### Removed

- Retired packages `ansi`, `exec`, `fmt`, `fs`, `results`, `secrets` —
  not part of `js-std` (split out / deferred).
- `slices.captialize` — renamed to `capitalize`.
