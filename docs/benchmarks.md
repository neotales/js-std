# js-std benchmark baseline

Generated 2026-12-14T02:53:51.397Z by `vjs eng/bench.vts` (tier: `fast`).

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
| chars | classify-ascii-sweep | 483 | 4 | 308 | 456 | 388 |
| chars | classify-unicode-sweep | 4,026 | 48 | 2,443 | 3,383 | 4,095 |
| chars | case-fold-sweep | 5,333 | 119 | 4,046 | 3,326 | 4,513 |
| slices | charslice-slice-trim-indexof | 89,625 | 9,099 | 321,075 | 73,419 | 75,896 |
| slices | slice-view-indexof | 409,903 | 81,783 | 1,449,216 | 425,418 | 551,926 |
| slices | tochararray-tostring-64k | 580 | 34 | 313 | 333 | 521 |
| slices | builder-append-10k | 431 | 46 | 1,058 | 718 | 352 |
| strings | equalfold-indexof-astral | 3,440 | 389 | 7,084 | 4,220 | 3,463 |
| strings | split-ascii | 38,864 | 11,635 | 39,211 | 45,911 | 43,033 |
| strings | split-uint8-uint32 | 236,240 | 44,675 | 397,644 | 677,421 | 457,997 |
| strings | camelize-underscore-titleize | 10,139 | 945 | 20,895 | 19,195 | 7,651 |
| args | split-quoted | 92,728 | 10,347 | 184,872 | 148,352 | 110,678 |
| args | join-metacharacters | 40,089 | 7,986 | 164,862 | 168,832 | 39,372 |
| args | parse-flags | 574,213 | 25,961 | 312,179 | 548,674 | 615,942 |
| env | get-set-expand | 12,350 | 1,589 | 22,920 | 18,143 | 16,773 |
| dotenv | parse-50-keys | 1,912 | 112 | 2,184 | 2,210 | 1,206 |
| dotenv | parse-500-keys | 229 | 11 | 177 | 212 | 173 |
| dotenv | parsedocument-expand-500 | 82 | 7 | 130 | 112 | 75 |
| dotenv | stringify-500-keys | 111 | 27 | 384 | 197 | 203 |
| path | normalize-join-resolve-relative | 64,849 | 15,660 | 217,530 | 171,642 | 199,808 |
| path | glob-to-regexp-many | 307,811 | 43,647 | 221,215 | 249,120 | 328,080 |
| path | glob-redos-regression-guard | 432,123 | 45,583 | 238,662 | 305,057 | 880,104 |
| path | normalize-glob | 853,884 | 39,216 | 656,228 | 599,505 | 685,119 |
| process | info-accessors | 93,185 | 169,759 | 38,997,310 | 27,824,361 | 533,797 |
| process | encode-chunk-4kib | 109,917 | 56,803 | 140,327 | 197,996 | 38,467 |

## Hot cases, p50 latency µs/op (batch-normalised)

| Package | Case | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- | --- |
| chars | classify-ascii-sweep | 2068.7 | 257201.5 | 3241.7 | 2193.0 | 2574.1 |
| chars | classify-unicode-sweep | 248.4 | 20912.4 | 409.3 | 295.6 | 244.2 |
| chars | case-fold-sweep | 187.5 | 8403.8 | 247.1 | 300.7 | 221.6 |
| slices | charslice-slice-trim-indexof | 11.2 | 109.9 | 3.1 | 13.6 | 13.2 |
| slices | slice-view-indexof | 2.4 | 12.2 | 0.7 | 2.4 | 1.8 |
| slices | tochararray-tostring-64k | 1724.5 | 29338.2 | 3194.7 | 3006.5 | 1918.4 |
| slices | builder-append-10k | 2322.8 | 21726.4 | 945.5 | 1393.0 | 2843.2 |
| strings | equalfold-indexof-astral | 290.7 | 2567.5 | 141.2 | 237.0 | 288.8 |
| strings | split-ascii | 25.7 | 85.9 | 25.5 | 21.8 | 23.2 |
| strings | split-uint8-uint32 | 4.2 | 22.4 | 2.5 | 1.5 | 2.2 |
| strings | camelize-underscore-titleize | 98.6 | 1057.7 | 47.9 | 52.1 | 130.7 |
| args | split-quoted | 10.8 | 96.6 | 5.4 | 6.7 | 9.0 |
| args | join-metacharacters | 24.9 | 125.2 | 6.1 | 5.9 | 25.4 |
| args | parse-flags | 1.7 | 38.5 | 3.2 | 1.8 | 1.6 |
| env | get-set-expand | 81.0 | 629.2 | 43.6 | 55.1 | 59.6 |
| dotenv | parse-50-keys | 522.9 | 8938.1 | 458.0 | 452.5 | 829.4 |
| dotenv | parse-500-keys | 4374.1 | 91795.8 | 5654.2 | 4717.7 | 5768.7 |
| dotenv | parsedocument-expand-500 | 12146.6 | 142241.8 | 7690.1 | 8950.8 | 13317.9 |
| dotenv | stringify-500-keys | 9034.3 | 36371.0 | 2601.2 | 5081.6 | 4918.1 |
| path | normalize-join-resolve-relative | 15.4 | 63.9 | 4.6 | 5.8 | 5.0 |
| path | glob-to-regexp-many | 3.2 | 22.9 | 4.5 | 4.0 | 3.0 |
| path | glob-redos-regression-guard | 2.3 | 21.9 | 4.2 | 3.3 | 1.1 |
| path | normalize-glob | 1.2 | 25.5 | 1.5 | 1.7 | 1.5 |
| process | info-accessors | 10.7 | 5.9 | 0.0 | 0.0 | 1.9 |
| process | encode-chunk-4kib | 9.1 | 17.6 | 7.1 | 5.1 | 26.0 |

## Cold-import latency, ms (fresh process per package)

| Package | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- |
| args | 11.26 | 11.87 | 7.12 | 20.23 | 42.56 |
| chars | 7.50 | 10.29 | 5.95 | 13.96 | 9.13 |
| dotenv | 45.98 | 44.63 | 21.92 | 42.01 | 68.68 |
| env | 29.94 | 38.63 | 17.65 | 30.05 | 63.90 |
| path | 13.07 | 16.08 | 9.91 | 37.24 | 49.68 |
| process | 5.34 | 7.05 | 24.21 | 14.76 | 62.41 |
| slices | 16.96 | 21.97 | 12.57 | 31.44 | 46.99 |
| strings | 18.08 | 20.69 | 20.50 | 31.05 | 58.68 |

Machine-readable results (per-case p95, MiB/s, heap deltas, sinks, errors) live in `.build/bench.json` (gitignored).

