/**
 * Portable, zero-dependency benchmark core for the eight std packages.
 *
 * Runs unchanged on vjs, vjs-lite, bun, node, and deno. The file is
 * deliberately written in the erasable-syntax subset (plain JavaScript
 * with JSDoc types) so every runtime executes the identical source:
 * vjs/vjs-lite/bun/deno run TypeScript directly and Node >= 22 strips
 * types. Package imports use relative paths into the transpiled npm
 * twins (`std/npm/<pkg>/esm/mod.js`); the VaelJS orchestrator
 * (`eng/bench.vts`) materialises a copy of this tree under `.build/bench`
 * with the twins' bare `@neotales/*` specifiers rewritten to relative
 * paths (the same rewriting `eng/scripts/test-lane.ts` performs for its
 * lanes), because bare specifiers resolve on none of the five runtimes
 * from an unpublished checkout. The code paths benchmarked are exactly
 * the shipped npm ESM files either way.
 *
 * Runner semantics (fast tier): warmup until >= 30 ms elapsed, calibrate
 * batch size by doubling until a batch takes >= 50 ms, then measure
 * K = 5 batches. Headline rate is the median batch ops/sec; p50/p95 are
 * batch-normalised per-op latencies in microseconds. Every run's return
 * value is folded into a sink checksum so engines cannot dead-code
 * eliminate pure functions. Memory deltas are reported only where the
 * runtime genuinely exposes heap usage (Node/Bun/Deno via
 * `process.memoryUsage()`); everywhere else the field is `null`, never
 * fabricated.
 *
 * Modes are selected with environment variables (VaelJS trailing CLI
 * args are unreliable, issue 0001):
 *   BENCH_MODE=hot                 measure all cases (default)
 *   BENCH_MODE=cold BENCH_PKG=<p>  import one package and print its
 *                                  cold-import wall time as `BENCH_COLD …`
 *                                  (the orchestrator spawns a fresh
 *                                  process per package per runtime)
 *   BENCH_PACKAGES=chars,path      restrict to named packages
 *   BENCH_TIER=fast|slow           slow raises calibration/K budgets
 */

// ---------------------------------------------------------------------------
// Small portable helpers (no imports at all in this file by design).
// ---------------------------------------------------------------------------

const PACKAGE_PATHS = {
  chars: "../std/npm/chars/esm/mod.js",
  slices: "../std/npm/slices/esm/mod.js",
  strings: "../std/npm/strings/esm/mod.js",
  args: "../std/npm/args/esm/mod.js",
  env: "../std/npm/env/esm/mod.js",
  dotenv: "../std/npm/dotenv/esm/mod.js",
  path: "../std/npm/path/esm/mod.js",
  process: "../std/npm/process/esm/mod.js",
};

/**
 * Read one environment variable on every supported runtime: Deno's own
 * API, the Node-compat `process` global (node/bun/deno), or VaelJS's
 * built-in `vael:env` module via the sanctioned `getBuiltInModule`
 * lookup (vjs/vjs-lite have no `process` global by default).
 *
 * @param {string} name
 * @returns {string | undefined}
 */
function envGet(name) {
  const g = globalThis;
  const deno = g.Deno;
  if (deno && typeof deno.env?.get === "function") {
    try {
      const value = deno.env.get(name);
      if (value !== undefined) return value;
    } catch {
      // fall through to the other channels
    }
  }
  const proc = g.process;
  if (proc && typeof proc === "object" && proc.env) {
    const value = proc.env[name];
    if (value !== undefined) return value;
  }
  const vael = g.Vael;
  if (vael && typeof vael.getBuiltInModule === "function") {
    try {
      const mod = vael.getBuiltInModule("vael:env");
      if (mod && typeof mod.get === "function") {
        const value = mod.get(name);
        if (typeof value === "string") return value;
      }
    } catch {
      // not a VaelJS runtime; nothing more to try
    }
  }
  return undefined;
}

/**
 * Identify the executing runtime for the report header. Version fields
 * are filled only from APIs the runtime itself publishes.
 *
 * @returns {{ name: string, version: string | null }}
 */
function detectRuntime() {
  const g = globalThis;
  if (g.Bun && typeof g.Bun === "object") {
    return { name: "bun", version: typeof g.Bun.version === "string" ? g.Bun.version : null };
  }
  if (g.Deno && typeof g.Deno === "object") {
    return { name: "deno", version: typeof g.Deno.version?.deno === "string" ? g.Deno.version.deno : null };
  }
  if (g.Vael && typeof g.Vael === "object") {
    // vjs and vjs-lite are indistinguishable from inside (by design);
    // the orchestrator, which spawned this process, labels the lane.
    return { name: "vjs", version: null };
  }
  const proc = g.process;
  if (proc && typeof proc === "object" && typeof proc.version === "string") {
    return { name: "node", version: proc.version };
  }
  return { name: "unknown", version: null };
}

/**
 * Current JS heap usage in bytes where the runtime exposes it, else
 * `null`. Never estimated.
 *
 * @returns {number | null}
 */
function heapUsedBytes() {
  const g = globalThis;
  const proc = g.process;
  if (proc && typeof proc.memoryUsage === "function") {
    try {
      const usage = proc.memoryUsage();
      if (usage && typeof usage.heapUsed === "number") return usage.heapUsed;
    } catch {
      // try the next channel
    }
  }
  const deno = g.Deno;
  if (deno && typeof deno.memoryUsage === "function") {
    try {
      const usage = deno.memoryUsage();
      if (usage && typeof usage.heapUsed === "number") return usage.heapUsed;
    } catch {
      // fall through
    }
  }
  const heap = g.performance?.memory?.usedJSHeapSize;
  return typeof heap === "number" ? heap : null;
}

/**
 * Cheap, allocation-free hash of a case result for the sink checksum.
 * Strings are sampled (length + first/middle/last code units) so the
 * sink cannot dominate string-producing cases.
 *
 * @param {unknown} value
 * @returns {number}
 */
function hashValue(value) {
  if (typeof value === "number") return value | 0;
  if (typeof value === "string") {
    const len = value.length;
    if (len === 0) return 0;
    return (len ^ value.charCodeAt(0) ^ value.charCodeAt(len >> 1) ^ value.charCodeAt(len - 1)) | 0;
  }
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value !== null && typeof value === "object") {
    const len = value.length;
    if (typeof len === "number") {
      let hash = len | 0;
      if (len > 0) {
        const first = value[0];
        if (typeof first === "number") hash ^= first | 0;
      }
      return hash;
    }
  }
  return 0x9e3779b9;
}

/**
 * Fold one result into the sink accumulator.
 *
 * @param {number} acc
 * @param {unknown} value
 * @returns {number}
 */
function fold(acc, value) {
  return (((acc << 5) - acc) ^ hashValue(value)) >>> 0;
}

/**
 * Median of a numeric array (input is copied before sorting).
 *
 * @param {number[]} values
 * @returns {number}
 */
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Nearest-rank percentile of a numeric array.
 *
 * @param {number[]} values
 * @param {number} percentile 0..100
 * @returns {number}
 */
function percentile(values, percentile) {
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.min(sorted.length - 1, Math.max(0, Math.ceil((percentile / 100) * sorted.length) - 1));
  return sorted[rank];
}

/**
 * Build a realistic `.env` payload with `count` keys.
 *
 * @param {number} count
 * @returns {string}
 */
function dotenvPayload(count) {
  const lines = ["# benchmark fixture"];
  for (let i = 0; i < count; i++) {
    lines.push(`BENCH_KEY_${i}=value-${i}-with-some-text`);
  }
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Case registry. Each case: { pkg, name, bytes, setup(mods) -> state,
// run(state) -> sink value }. `bytes` is the payload size per op used
// for MiB/s (string length in code units / UTF-8 bytes where relevant).
// ---------------------------------------------------------------------------

/**
 * @param {Record<string, any>} mods package name -> module namespace
 * @returns {Array<{ pkg: string, name: string, bytes: number | null, setup: (mods: any) => any, run: (state: any) => unknown }>}
 */
function buildCases(mods) {
  const cases = [];
  const add = (pkg, name, bytes, setup, run) => cases.push({ pkg, name, bytes, setup, run });

  // -- chars ---------------------------------------------------------------
  add(
    "chars",
    "classify-ascii-sweep",
    null,
    (m) => {
      const cps = new Uint32Array(10_000);
      for (let i = 0; i < cps.length; i++) cps[i] = 32 + ((i * 37) % 95 * 7 + i) % 0x300;
      return { cps, m: m.chars };
    },
    (s) => {
      let n = 0;
      for (let i = 0; i < s.cps.length; i++) {
        const cp = s.cps[i];
        if (s.m.isLetter(cp)) n++;
        if (s.m.isDigit(cp)) n += 2;
        if (s.m.isUpper(cp)) n += 3;
        if (s.m.isLower(cp)) n += 5;
        if (s.m.isSpace(cp)) n += 7;
        if (s.m.isControl(cp)) n += 11;
      }
      return n;
    },
  );
  add(
    "chars",
    "classify-unicode-sweep",
    null,
    (m) => {
      // ASCII + Latin-1 + Greek + Cyrillic + CJK + astral emoji/planes.
      const ranges = [
        [0x20, 0x7e], [0xa0, 0xff], [0x370, 0x3ff], [0x400, 0x4ff],
        [0x3040, 0x309f], [0x4e00, 0x4e3f], [0x1f600, 0x1f64f], [0x20000, 0x2003f],
      ];
      const cps = [];
      for (const [lo, hi] of ranges) for (let cp = lo; cp <= hi; cp++) cps.push(cp);
      return { cps: Uint32Array.from(cps), m: m.chars };
    },
    (s) => {
      let n = 0;
      for (let i = 0; i < s.cps.length; i++) {
        const cp = s.cps[i];
        if (s.m.isLetter(cp)) n++;
        if (s.m.isLetterOrDigit(cp)) n += 2;
        if (s.m.isUpper(cp)) n += 3;
        if (s.m.isLower(cp)) n += 5;
        if (s.m.isSymbol(cp)) n += 7;
        if (s.m.isPunc(cp)) n += 11;
      }
      return n;
    },
  );
  add(
    "chars",
    "case-fold-sweep",
    null,
    (m) => {
      const cps = [];
      for (let cp = 0x41; cp <= 0x5a; cp++) cps.push(cp);
      for (let cp = 0x61; cp <= 0x7a; cp++) cps.push(cp);
      for (let cp = 0xc0; cp <= 0x2af; cp++) cps.push(cp);
      for (let cp = 0x391; cp <= 0x3c9; cp++) cps.push(cp);
      for (let cp = 0x410; cp <= 0x44f; cp++) cps.push(cp);
      return { cps: Uint32Array.from(cps), m: m.chars };
    },
    (s) => {
      let n = 0;
      for (let i = 0; i < s.cps.length; i++) {
        const cp = s.cps[i];
        n += s.m.simpleFold(cp);
        n += s.m.toLower(cp);
        n += s.m.toUpper(cp);
        if (s.m.equalFold(cp, s.m.toUpper(cp))) n += 1;
      }
      return n;
    },
  );

  // -- slices --------------------------------------------------------------
  add(
    "slices",
    "charslice-slice-trim-indexof",
    null,
    (m) => ({ cs: m.slices.charSlice("  Hello Benchmark World, this is a long slice of text  "), m: m.slices }),
    (s) => {
      const part = s.cs.slice(2, 20);
      const trimmed = s.cs.trim();
      return part.length + trimmed.length + s.cs.indexOf("Benchmark") + s.m.indexOf("World", "Benchmark");
    },
  );
  add(
    "slices",
    "slice-view-indexof",
    null,
    (m) => ({ view: m.slices.slice([10, 20, 30, 40, 50, 60, 70, 80], 2, 5), m: m.slices }),
    (s) => s.view.slice(1).length + s.view.indexOf(50) + s.view.at(0),
  );
  add(
    "slices",
    "tochararray-tostring-64k",
    65_536,
    (m) => ({ text: ("The quick brown fox jumps over the lazy dog 😀 0123456789. ").repeat(1024).slice(0, 65_536), m: m.slices }),
    (s) => s.m.toString(s.m.toCharArray(s.text)),
  );
  add(
    "slices",
    "builder-append-10k",
    10_000,
    (m) => ({ chunk: "abcdefghij", m: m.slices }),
    (s) => {
      const builder = new s.m.CharArrayBuilder();
      for (let i = 0; i < 1_000; i++) builder.append(s.chunk);
      return builder.toString();
    },
  );

  // -- strings -------------------------------------------------------------
  const astralText = ("Hello WÖrLD 😀 benchmark-string ").repeat(40);
  add(
    "strings",
    "equalfold-indexof-astral",
    astralText.length,
    (m) => ({ text: astralText, lower: astralText.toLowerCase(), m: m.strings }),
    (s) => (s.m.equalFold(s.text, s.lower) ? 1 : 0) + s.m.indexOf(s.text, "😀") + s.m.lastIndexOf(s.text, "😀") + s.m.indexOf(s.text, "benchmark-string", 100),
  );
  add(
    "strings",
    "split-ascii",
    null,
    (m) => ({ text: Array.from({ length: 500 }, (_, i) => `token-${i}`).join(","), m: m.strings }),
    (s) => s.m.split(s.text, ",").length,
  );
  add(
    "strings",
    "split-uint8-uint32",
    null,
    (m) => ({
      u8: new TextEncoder().encode("alpha,beta,gamma,delta,epsilon,zeta"),
      u32: Uint32Array.from("one,two,three,four", (ch) => ch.codePointAt(0)),
      m: m.strings,
    }),
    (s) => s.m.split(s.u8, ",").length + s.m.split(s.u32, ",").length,
  );
  add(
    "strings",
    "camelize-underscore-titleize",
    null,
    (m) => ({
      snake: "hello_benchmark_world",
      camel: "helloBenchmarkWorld",
      words: "the quick brown fox",
      astral: "héllo😀world_example",
      m: m.strings,
    }),
    (s) => s.m.camelize(s.snake).length + s.m.underscore(s.camel).length + s.m.titleize(s.words).length + s.m.camelize(s.astral).length + s.m.underscore("a😀bCdef"),
  );

  // -- args ----------------------------------------------------------------
  add(
    "args",
    "split-quoted",
    null,
    (m) => ({ cmd: "deploy --name \"my app\" --path=C:\\\\tools\\\\x --msg=$HOME -q --label 'it works'", m: m.args }),
    (s) => s.m.split(s.cmd).length,
  );
  add(
    "args",
    "join-metacharacters",
    null,
    (m) => ({ argv: ["echo", "hello world", "x$y", "a\\b", 'say "hi"', "it's", "--flag=value", ""], m: m.args }),
    (s) => s.m.join(s.argv),
  );
  add(
    "args",
    "parse-flags",
    null,
    (m) => ({ argv: ["--out", "dist", "-v", "--tag=a", "--tag=b", "--minify", "input.txt", "output.txt"], m: m.args }),
    (s) => {
      const parsed = s.m.parse(s.argv);
      return parsed._.length + Object.keys(parsed).length;
    },
  );

  // -- env -----------------------------------------------------------------
  add(
    "env",
    "get-set-expand",
    64,
    (m) => {
      m.env.set("BENCH_AA", "hello");
      m.env.set("BENCH_AB", "world");
      return { template: "${BENCH_AA} ${BENCH_AB} ${BENCH_MISSING:-fallback} ${BENCH_AC:=assigned} ${BENCH_AA:+alt}", m: m.env };
    },
    (s) => {
      const got = (s.m.get("BENCH_AA") ?? "").length + (s.m.has("BENCH_AB") ? 1 : 0);
      // := assigns BENCH_AC on first pass; subsequent passes read it back.
      return got + s.m.expand(s.template).length;
    },
  );

  // -- dotenv --------------------------------------------------------------
  add(
    "dotenv",
    "parse-50-keys",
    null,
    (m) => ({ payload: dotenvPayload(50), m: m.dotenv }),
    (s) => Object.keys(s.m.parse(s.payload)).length,
  );
  add(
    "dotenv",
    "parse-500-keys",
    null,
    (m) => ({ payload: dotenvPayload(500), m: m.dotenv }),
    (s) => Object.keys(s.m.parse(s.payload)).length,
  );
  add(
    "dotenv",
    "parsedocument-expand-500",
    null,
    (m) => ({ payload: dotenvPayload(500), m: m.dotenv }),
    (s) => {
      const doc = s.m.parseDocument(s.payload);
      const expanded = s.m.expand(doc.toObject());
      return doc.length + Object.keys(expanded).length;
    },
  );
  add(
    "dotenv",
    "stringify-500-keys",
    null,
    (m) => {
      const obj = {};
      for (let i = 0; i < 500; i++) obj[`BENCH_KEY_${i}`] = `value-${i}-with-some-text`;
      return { obj, m: m.dotenv };
    },
    (s) => s.m.stringify(s.obj),
  );

  // -- path ----------------------------------------------------------------
  add(
    "path",
    "normalize-join-resolve-relative",
    null,
    (m) => ({ m: m.path }),
    (s) =>
      s.m.normalize("a//b/./c/../d").length +
      s.m.join("home", "user", "docs", "..", "file.txt").length +
      s.m.resolve("a", "b", "c").length +
      s.m.relative("/a/b/c", "/a/x/y/z").length,
  );
  add(
    "path",
    "glob-to-regexp-many",
    null,
    (m) => ({
      patterns: ["/src/**/*.ts", "/a/*/b/**/c?.txt", "/**/*.test.js", "/+(a|b)/x", "**/*.@(js|ts)", "a/{b,c}/d"],
      m: m.path,
    }),
    (s) => {
      let n = 0;
      for (const pattern of s.patterns) {
        const re = s.m.globToRegExp(pattern);
        n += re.source.length + (re.test("/src/foo/bar.ts") ? 1 : 0);
      }
      return n;
    },
  );
  add(
    "path",
    "glob-redos-regression-guard",
    null,
    (m) => {
      // Security-audit H-3 regression guard: this pattern took ~1.27 s on
      // Node before the fix. The case must stay fast on every runtime;
      // both compilations and non-matching tests are timed.
      const adversarial = "/+(+(a))".repeat(26);
      return { adversarial, probe: `/${"a".repeat(500)}!`, match: `/${"a".repeat(26)}`, m: m.path };
    },
    (s) => {
      const re = s.m.globToRegExp(s.adversarial);
      return re.source.length + (re.test(s.probe) ? 1 : 0) + (re.test(s.match) ? 2 : 0);
    },
  );
  add(
    "path",
    "normalize-glob",
    null,
    (m) => ({ patterns: ["a/**/b/../c", "/a//b/**", "**/x", "a/**/**/b"], m: m.path }),
    (s) => s.patterns.reduce((n, pattern) => n + s.m.normalizeGlob(pattern).length, 0),
  );

  // -- process -------------------------------------------------------------
  add(
    "process",
    "info-accessors",
    null,
    (m) => ({ m: m.process }),
    (s) => s.m.cwd().length + s.m.pid + s.m.args.length + s.m.execPath().length,
  );
  add(
    "process",
    "encode-chunk-4kib",
    4_096,
    (m) => ({ text: "héllo😀 benchmark stream chunk ".repeat(128), m: m.process }),
    (s) => s.m.encodeChunk(s.text).length,
  );

  return cases;
}

/**
 * Run one case through warmup, calibration, and measurement.
 *
 * @param {{ pkg: string, name: string, bytes: number | null, setup: Function, run: Function }} benchCase
 * @param {Record<string, any>} mods
 * @param {{ calibMs: number, batches: number }} budget
 */
function runCase(benchCase, mods, budget) {
  const state = benchCase.setup(mods);
  const run = benchCase.run;
  let sink = 0;

  // Warmup: >= 30 ms elapsed or 200 iterations, whichever comes first.
  const warmupStart = performance.now();
  for (let i = 0; i < 200; i++) {
    sink = fold(sink, run(state));
    if (performance.now() - warmupStart >= 30) break;
  }

  // Calibrate: double the batch until it takes at least calibMs.
  let batch = 1;
  for (;;) {
    const start = performance.now();
    for (let i = 0; i < batch; i++) sink = fold(sink, run(state));
    const elapsed = performance.now() - start;
    if (elapsed >= budget.calibMs || batch >= 1 << 22) break;
    batch *= 2;
  }

  const heapBefore = heapUsedBytes();
  const opsPerSecSamples = [];
  const perOpUsSamples = [];
  for (let b = 0; b < budget.batches; b++) {
    const start = performance.now();
    for (let i = 0; i < batch; i++) sink = fold(sink, run(state));
    const elapsedMs = performance.now() - start;
    opsPerSecSamples.push((batch / elapsedMs) * 1000);
    perOpUsSamples.push((elapsedMs * 1000) / batch);
  }
  const heapAfter = heapUsedBytes();

  const opsPerSec = median(opsPerSecSamples);
  return {
    package: benchCase.pkg,
    case: benchCase.name,
    status: "ok",
    opsPerSec,
    p50Us: percentile(perOpUsSamples, 50),
    p95Us: percentile(perOpUsSamples, 95),
    mibPerSec: benchCase.bytes ? (opsPerSec * benchCase.bytes) / 1_048_576 : null,
    payloadBytes: benchCase.bytes,
    heapDeltaBytes: heapBefore !== null && heapAfter !== null ? heapAfter - heapBefore : null,
    batchSize: batch,
    sink,
  };
}

/**
 * Entry point. See the file header for mode selection.
 */
async function main() {
  const mode = envGet("BENCH_MODE") ?? "hot";
  const tier = envGet("BENCH_TIER") ?? "fast";
  if (tier !== "fast" && tier !== "slow") throw new Error("BENCH_TIER must be fast or slow");

  if (mode === "cold") {
    const pkg = envGet("BENCH_PKG");
    if (!pkg || !(pkg in PACKAGE_PATHS)) throw new Error(`BENCH_PKG must be one of: ${Object.keys(PACKAGE_PATHS).join(", ")}`);
    const start = performance.now();
    const mod = await import(PACKAGE_PATHS[pkg]);
    const ms = performance.now() - start;
    console.log(`BENCH_COLD ${JSON.stringify({ package: pkg, coldImportMs: ms, exports: Object.keys(mod).length })}`);
    return;
  }
  if (mode !== "hot") throw new Error("BENCH_MODE must be hot or cold");

  const wanted = (envGet("BENCH_PACKAGES") ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
  const packages = wanted.length > 0 ? wanted : Object.keys(PACKAGE_PATHS);
  for (const pkg of packages) {
    if (!(pkg in PACKAGE_PATHS)) throw new Error(`unknown BENCH_PACKAGES entry: ${pkg}`);
  }

  const mods = {};
  for (const pkg of packages) {
    mods[pkg] = await import(PACKAGE_PATHS[pkg]);
  }

  const budget = tier === "slow" ? { calibMs: 200, batches: 9 } : { calibMs: 50, batches: 5 };
  const results = [];
  for (const benchCase of buildCases(mods)) {
    if (!packages.includes(benchCase.pkg)) continue;
    try {
      results.push(runCase(benchCase, mods, budget));
    } catch (error) {
      results.push({
        package: benchCase.pkg,
        case: benchCase.name,
        status: "error",
        error: error instanceof Error ? `${error.name}: ${error.message}`.slice(0, 300) : String(error).slice(0, 300),
        opsPerSec: null,
        p50Us: null,
        p95Us: null,
        mibPerSec: null,
        payloadBytes: benchCase.bytes,
        heapDeltaBytes: null,
        batchSize: null,
        sink: null,
      });
    }
  }

  console.log(
    `BENCH_JSON ${JSON.stringify({
      schema: 1,
      tier,
      runtime: detectRuntime(),
      packages,
      results,
    })}`,
  );
}

await main();
