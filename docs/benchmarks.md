# js-std benchmark baseline

Generated 2026-12-13T23:49:29.532Z by `vjs eng/bench.vts` (tier: `fast`).

## Reproduction

```sh
vjs eng/bench.vts                          # all five runtimes, fast tier (<30 s per runtime)
BENCH_TIER=slow vjs eng/bench.vts          # larger calibration/measurement budgets
BENCH_RUNTIMES=vjs,bun vjs eng/bench.vts   # subset of runtimes
BENCH_PACKAGES=chars,path vjs eng/bench.vts
```

## Machine

- OS: `Linux 7.3.6-17-omarchy x86_64`
- CPU: `Intel(R) Core(TM) i7-9750H CPU @ 2.60GHz`

## Runtimes

| Runtime | Version |
| --- | --- |
| vjs | vjs 0.0.0-alpha.16 |
| vjs-lite | vjs-lite 0.0.0-alpha.16 |
| bun | 1.4.5 |
| node | v26.15.0 |
| deno | deno 2.9.9 (stable, release, x86_64-unknown-linux-gnu) |

Method: warmup (>=30 ms), batch calibration to >=50 ms per batch (fast tier), median of 5 batches; p50/p95 are batch-normalised per-op latencies. Every case folds results into a sink checksum (see `.build/bench.json` for sinks, batch sizes, payload bytes, and MiB/s). Heap deltas are `null` where the runtime exposes no heap API (vjs/vjs-lite in the default profile); they are never estimated. The orchestrator materialises the shipped npm ESM twins under `.build/bench` with bare `@neotales/*` specifiers rewritten to relative paths (the same rewriting `eng/scripts/test-lane.ts` performs), because bare specifiers resolve on none of the five runtimes from an unpublished checkout; the benchmarked code paths are identical on every runtime.

## Hot cases, ops/sec (median)

| Package | Case | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- | --- |
| chars | classify-ascii-sweep | 490 | 5 | 296 | 490 | 471 |
| chars | classify-unicode-sweep | 4,544 | 46 | 2,411 | 4,142 | 4,171 |
| chars | case-fold-sweep | 4,621 | 142 | 2,483 | 6,173 | 5,257 |
| slices | charslice-slice-trim-indexof | 93,485 | 12,532 | 194,380 | 144,024 | 82,460 |
| slices | slice-view-indexof | 366,514 | 113,644 | 1,371,820 | 311,146 | 429,791 |
| slices | tochararray-tostring-64k | 517 | 48 | 230 | 680 | 552 |
| slices | builder-append-10k | 359 | 63 | 692 | 489 | 358 |
| strings | equalfold-indexof-astral | 2,824 | 307 | 4,942 | 1,651 | 3,616 |
| strings | split-ascii | 28,127 | 13,631 | 35,694 | 18,799 | 44,770 |
| strings | split-uint8-uint32 | 212,162 | 50,110 | 342,628 | 340,372 | 416,544 |
| strings | camelize-underscore-titleize | 8,808 | 1,350 | 10,699 | 10,956 | 9,094 |
| args | split-quoted | 138,891 | 12,811 | 140,823 | 183,518 | 129,335 |
| args | join-metacharacters | 31,340 | 7,732 | 180,677 | 164,868 | 33,500 |
| args | parse-flags | 460,723 | 30,321 | 604,041 | 716,681 | 385,261 |
| env | get-set-expand | 14,564 | 1,723 | 35,309 | 16,731 | 8,375 |
| dotenv | parse-50-keys | 1,347 | 107 | 4,821 | 1,799 | 954 |
| dotenv | parse-500-keys | 134 | 4 | 615 | 199 | 88 |
| dotenv | parsedocument-expand-500 | 79 | 7 | 223 | 96 | 77 |
| dotenv | stringify-500-keys | 124 | 29 | 664 | 258 | 95 |
| path | normalize-join-resolve-relative | 74,822 | 12,436 | 351,764 | 347,127 | 167,820 |
| path | glob-to-regexp-many | 335,099 | 38,436 | 250,817 | 354,215 | 346,486 |
| path | glob-redos-regression-guard | 451,685 | 38,195 | 195,138 | 549,259 | 697,550 |
| path | normalize-glob | 670,179 | 35,052 | 991,274 | 884,705 | 839,152 |
| process | info-accessors | 120,467 | 142,868 | 32,550,136 | 6,087,948 | 511,152 |
| process | encode-chunk-4kib | 197,221 | 57,992 | 229,568 | 179,572 | 54,396 |

## Hot cases, p50 latency µs/op (batch-normalised)

| Package | Case | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- | --- |
| chars | classify-ascii-sweep | 2039.7 | 200446.0 | 3373.2 | 2041.1 | 2124.2 |
| chars | classify-unicode-sweep | 220.1 | 21532.8 | 414.8 | 241.4 | 239.7 |
| chars | case-fold-sweep | 216.4 | 7052.2 | 402.7 | 162.0 | 190.2 |
| slices | charslice-slice-trim-indexof | 10.7 | 79.8 | 5.1 | 6.9 | 12.1 |
| slices | slice-view-indexof | 2.7 | 8.8 | 0.7 | 3.2 | 2.3 |
| slices | tochararray-tostring-64k | 1934.7 | 20767.4 | 4344.6 | 1470.5 | 1810.0 |
| slices | builder-append-10k | 2783.3 | 15974.8 | 1445.3 | 2043.5 | 2794.8 |
| strings | equalfold-indexof-astral | 354.1 | 3252.1 | 202.3 | 605.6 | 276.5 |
| strings | split-ascii | 35.6 | 73.4 | 28.0 | 53.2 | 22.3 |
| strings | split-uint8-uint32 | 4.7 | 20.0 | 2.9 | 2.9 | 2.4 |
| strings | camelize-underscore-titleize | 113.5 | 740.7 | 93.5 | 91.3 | 110.0 |
| args | split-quoted | 7.2 | 78.1 | 7.1 | 5.4 | 7.7 |
| args | join-metacharacters | 31.9 | 129.3 | 5.5 | 6.1 | 29.9 |
| args | parse-flags | 2.2 | 33.0 | 1.7 | 1.4 | 2.6 |
| env | get-set-expand | 68.7 | 580.5 | 28.3 | 59.8 | 119.4 |
| dotenv | parse-50-keys | 742.6 | 9331.5 | 207.4 | 555.9 | 1048.7 |
| dotenv | parse-500-keys | 7453.1 | 222390.1 | 1624.8 | 5022.2 | 11382.3 |
| dotenv | parsedocument-expand-500 | 12697.4 | 140778.1 | 4481.3 | 10415.9 | 12933.8 |
| dotenv | stringify-500-keys | 8035.4 | 34074.1 | 1505.6 | 3880.8 | 10509.4 |
| path | normalize-join-resolve-relative | 13.4 | 80.4 | 2.8 | 2.9 | 6.0 |
| path | glob-to-regexp-many | 3.0 | 26.0 | 4.0 | 2.8 | 2.9 |
| path | glob-redos-regression-guard | 2.2 | 26.2 | 5.1 | 1.8 | 1.4 |
| path | normalize-glob | 1.5 | 28.5 | 1.0 | 1.1 | 1.2 |
| process | info-accessors | 8.3 | 7.0 | 0.0 | 0.2 | 2.0 |
| process | encode-chunk-4kib | 5.1 | 17.2 | 4.4 | 5.6 | 18.4 |

## Cold-import latency, ms (fresh process per package)

| Package | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- |
| args | 7.49 | 16.48 | 7.47 | 34.59 | 8.53 |
| chars | 5.32 | 10.60 | 4.91 | 26.13 | 5.15 |
| dotenv | 15.14 | 20.49 | 16.02 | 72.95 | 30.32 |
| env | 9.63 | 15.88 | 6.74 | 37.72 | 15.43 |
| path | 8.17 | 11.78 | 4.94 | 51.65 | 9.87 |
| process | 6.32 | 4.18 | 16.70 | 30.83 | 7.11 |
| slices | 14.12 | 15.75 | 8.03 | 41.89 | 15.08 |
| strings | 13.44 | 20.54 | 9.39 | 57.56 | 15.93 |

Machine-readable results (per-case p95, MiB/s, heap deltas, sinks, errors) live in `.build/bench.json` (gitignored).

