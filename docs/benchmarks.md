# js-std benchmark baseline

Generated 2026-12-14T19:07:20.852Z by `vjs eng/bench.vts` (tier: `fast`).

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
| chars | classify-ascii-sweep | 440 | 6 | 199 | 575 | 480 |
| chars | classify-unicode-sweep | 3,886 | 38 | 2,621 | 4,809 | 4,717 |
| chars | case-fold-sweep | 4,841 | 111 | 4,455 | 3,431 | 5,444 |
| slices | charslice-slice-trim-indexof | 90,933 | 9,420 | 296,376 | 83,334 | 107,184 |
| slices | slice-view-indexof | 22,173,068 | 296,864 | 1,471,481 | 282,072 | 598,296 |
| slices | tochararray-tostring-64k | 508 | 57 | 411 | 467 | 637 |
| slices | builder-append-10k | 427 | 80 | 1,375 | 606 | 469 |
| strings | equalfold-indexof-astral | 180,370 | 125,545 | 15,703 | 4,236 | 5,351 |
| strings | split-ascii | 41,940 | 19,172 | 61,712 | 38,407 | 42,218 |
| strings | split-uint8-uint32 | 232,791 | 87,790 | 588,432 | 437,082 | 610,623 |
| strings | camelize-underscore-titleize | 9,421 | 2,076 | 40,202 | 12,393 | 14,381 |
| args | split-quoted | 162,765 | 19,930 | 170,905 | 140,712 | 191,737 |
| args | join-metacharacters | 34,454 | 13,647 | 157,871 | 131,012 | 45,763 |
| args | parse-flags | 520,731 | 46,812 | 342,791 | 513,926 | 841,638 |
| env | get-set-expand | 20,722 | 2,305 | 29,693 | 21,389 | 25,711 |
| dotenv | parse-50-keys | 9,937 | 7,698 | 16,065 | 8,370 | 12,057 |
| dotenv | parse-500-keys | 671 | 536 | 1,201 | 155 | 180 |
| dotenv | parsedocument-expand-500 | 132 | 83 | 166 | 63 | 94 |
| dotenv | stringify-500-keys | 879 | 480 | 5,060 | 3,289 | 6,515 |
| path | normalize-join-resolve-relative | 252,855 | 12,228 | 129,084 | 297,374 | 244,995 |
| path | glob-to-regexp-many | 479,432 | 40,513 | 96,496 | 351,885 | 461,789 |
| path | glob-redos-regression-guard | 563,382 | 23,530 | 59,886 | 455,471 | 1,102,549 |
| path | normalize-glob | 1,180,316 | 37,287 | 279,822 | 945,261 | 1,107,850 |
| process | info-accessors | 170,193 | 189,003 | 9,447,175 | 29,531,722 | 846,741 |
| process | encode-chunk-4kib | 189,582 | 52,227 | 156,015 | 93,816 | 80,682 |

## Hot cases, p50 latency µs/op (batch-normalised)

| Package | Case | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- | --- |
| chars | classify-ascii-sweep | 2273.0 | 174352.5 | 5022.5 | 1737.8 | 2083.6 |
| chars | classify-unicode-sweep | 257.3 | 26148.0 | 381.6 | 208.0 | 212.0 |
| chars | case-fold-sweep | 206.6 | 9004.7 | 224.4 | 291.4 | 183.7 |
| slices | charslice-slice-trim-indexof | 11.0 | 106.2 | 3.4 | 12.0 | 9.3 |
| slices | slice-view-indexof | 0.0 | 3.4 | 0.7 | 3.5 | 1.7 |
| slices | tochararray-tostring-64k | 1968.1 | 17402.1 | 2433.9 | 2141.9 | 1569.7 |
| slices | builder-append-10k | 2342.4 | 12498.6 | 727.1 | 1650.2 | 2133.1 |
| strings | equalfold-indexof-astral | 5.5 | 8.0 | 63.7 | 236.1 | 186.9 |
| strings | split-ascii | 23.8 | 52.2 | 16.2 | 26.0 | 23.7 |
| strings | split-uint8-uint32 | 4.3 | 11.4 | 1.7 | 2.3 | 1.6 |
| strings | camelize-underscore-titleize | 106.1 | 481.8 | 24.9 | 80.7 | 69.5 |
| args | split-quoted | 6.1 | 50.2 | 5.9 | 7.1 | 5.2 |
| args | join-metacharacters | 29.0 | 73.3 | 6.3 | 7.6 | 21.9 |
| args | parse-flags | 1.9 | 21.4 | 2.9 | 1.9 | 1.2 |
| env | get-set-expand | 48.3 | 433.8 | 33.7 | 46.8 | 38.9 |
| dotenv | parse-50-keys | 100.6 | 129.9 | 62.2 | 119.5 | 82.9 |
| dotenv | parse-500-keys | 1491.4 | 1864.4 | 832.6 | 6447.1 | 5543.3 |
| dotenv | parsedocument-expand-500 | 7567.5 | 11984.6 | 6040.0 | 15798.5 | 10623.6 |
| dotenv | stringify-500-keys | 1138.0 | 2081.4 | 197.6 | 304.1 | 153.5 |
| path | normalize-join-resolve-relative | 4.0 | 81.8 | 7.7 | 3.4 | 4.1 |
| path | glob-to-regexp-many | 2.1 | 24.7 | 10.4 | 2.8 | 2.2 |
| path | glob-redos-regression-guard | 1.8 | 42.5 | 16.7 | 2.2 | 0.9 |
| path | normalize-glob | 0.8 | 26.8 | 3.6 | 1.1 | 0.9 |
| process | info-accessors | 5.9 | 5.3 | 0.1 | 0.0 | 1.2 |
| process | encode-chunk-4kib | 5.3 | 19.1 | 6.4 | 10.7 | 12.4 |

## Cold-import latency, ms (fresh process per package)

| Package | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- |
| args | 5.71 | 24.28 | 8.24 | 32.47 | 20.60 |
| chars | 4.59 | 20.63 | 6.00 | 16.97 | 3.37 |
| dotenv | 21.69 | 81.67 | 10.26 | 58.15 | 23.39 |
| env | 19.98 | 64.43 | 10.98 | 37.27 | 21.74 |
| path | 9.84 | 32.19 | 7.64 | 44.87 | 28.89 |
| process | 2.46 | 7.15 | 17.54 | 17.97 | 1.56 |
| slices | 11.45 | 40.39 | 8.65 | 37.58 | 23.28 |
| strings | 11.61 | 33.03 | 11.65 | 52.36 | 24.35 |

Machine-readable results (per-case p95, MiB/s, heap deltas, sinks, errors) live in `.build/bench.json` (gitignored).

