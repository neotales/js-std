# js-std benchmark baseline

Generated 2026-12-14T03:03:06.791Z by `vjs eng/bench.vts` (tier: `fast`).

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
| chars | classify-ascii-sweep | 607 | 8 | 251 | 500 | 222 |
| chars | classify-unicode-sweep | 5,862 | 25 | 1,290 | 2,395 | 2,001 |
| chars | case-fold-sweep | 6,721 | 195 | 2,138 | 2,220 | 4,447 |
| slices | charslice-slice-trim-indexof | 151,409 | 17,300 | 304,683 | 46,386 | 92,915 |
| slices | slice-view-indexof | 653,096 | 155,796 | 1,336,752 | 242,037 | 630,042 |
| slices | tochararray-tostring-64k | 714 | 58 | 512 | 284 | 590 |
| slices | builder-append-10k | 468 | 62 | 1,468 | 662 | 396 |
| strings | equalfold-indexof-astral | 4,305 | 562 | 9,108 | 1,996 | 4,054 |
| strings | split-ascii | 49,846 | 18,086 | 53,717 | 24,969 | 40,191 |
| strings | split-uint8-uint32 | 300,060 | 59,137 | 485,413 | 278,896 | 558,355 |
| strings | camelize-underscore-titleize | 16,018 | 1,457 | 22,969 | 11,323 | 13,789 |
| args | split-quoted | 174,161 | 14,597 | 176,134 | 176,166 | 150,608 |
| args | join-metacharacters | 72,368 | 12,192 | 217,710 | 145,812 | 31,450 |
| args | parse-flags | 583,754 | 43,019 | 405,606 | 340,004 | 603,501 |
| env | get-set-expand | 18,455 | 1,126 | 29,621 | 8,995 | 22,317 |
| dotenv | parse-50-keys | 2,502 | 51 | 4,693 | 1,768 | 1,887 |
| dotenv | parse-500-keys | 241 | 9 | 184 | 215 | 185 |
| dotenv | parsedocument-expand-500 | 83 | 6 | 53 | 114 | 84 |
| dotenv | stringify-500-keys | 212 | 31 | 182 | 234 | 179 |
| path | normalize-join-resolve-relative | 85,763 | 14,746 | 79,788 | 284,848 | 166,061 |
| path | glob-to-regexp-many | 371,770 | 41,921 | 35,068 | 351,827 | 340,681 |
| path | glob-redos-regression-guard | 490,164 | 31,408 | 22,829 | 339,763 | 883,703 |
| path | normalize-glob | 715,575 | 21,477 | 511,134 | 246,437 | 931,425 |
| process | info-accessors | 170,417 | 72,783 | 12,649,846 | 7,398,806 | 635,092 |
| process | encode-chunk-4kib | 158,221 | 34,624 | 129,184 | 60,235 | 53,628 |

## Hot cases, p50 latency µs/op (batch-normalised)

| Package | Case | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- | --- |
| chars | classify-ascii-sweep | 1647.9 | 132515.5 | 3987.8 | 2001.6 | 4496.9 |
| chars | classify-unicode-sweep | 170.6 | 40127.2 | 775.1 | 417.5 | 499.8 |
| chars | case-fold-sweep | 148.8 | 5125.7 | 467.8 | 450.5 | 224.9 |
| slices | charslice-slice-trim-indexof | 6.6 | 57.8 | 3.3 | 21.6 | 10.8 |
| slices | slice-view-indexof | 1.5 | 6.4 | 0.7 | 4.1 | 1.6 |
| slices | tochararray-tostring-64k | 1400.8 | 17102.6 | 1954.0 | 3525.6 | 1694.2 |
| slices | builder-append-10k | 2137.7 | 16199.4 | 681.0 | 1510.6 | 2524.2 |
| strings | equalfold-indexof-astral | 232.3 | 1780.3 | 109.8 | 500.9 | 246.7 |
| strings | split-ascii | 20.1 | 55.3 | 18.6 | 40.0 | 24.9 |
| strings | split-uint8-uint32 | 3.3 | 16.9 | 2.1 | 3.6 | 1.8 |
| strings | camelize-underscore-titleize | 62.4 | 686.4 | 43.5 | 88.3 | 72.5 |
| args | split-quoted | 5.7 | 68.5 | 5.7 | 5.7 | 6.6 |
| args | join-metacharacters | 13.8 | 82.0 | 4.6 | 6.9 | 31.8 |
| args | parse-flags | 1.7 | 23.2 | 2.5 | 2.9 | 1.7 |
| env | get-set-expand | 54.2 | 888.3 | 33.8 | 111.2 | 44.8 |
| dotenv | parse-50-keys | 399.7 | 19655.8 | 213.1 | 565.6 | 530.0 |
| dotenv | parse-500-keys | 4145.6 | 109779.5 | 5433.9 | 4653.7 | 5414.6 |
| dotenv | parsedocument-expand-500 | 11976.1 | 174746.1 | 18692.3 | 8739.4 | 11960.6 |
| dotenv | stringify-500-keys | 4713.9 | 32730.3 | 5489.0 | 4272.8 | 5579.4 |
| path | normalize-join-resolve-relative | 11.7 | 67.8 | 12.5 | 3.5 | 6.0 |
| path | glob-to-regexp-many | 2.7 | 23.9 | 28.5 | 2.8 | 2.9 |
| path | glob-redos-regression-guard | 2.0 | 31.8 | 43.8 | 2.9 | 1.1 |
| path | normalize-glob | 1.4 | 46.6 | 2.0 | 4.1 | 1.1 |
| process | info-accessors | 5.9 | 13.7 | 0.1 | 0.1 | 1.6 |
| process | encode-chunk-4kib | 6.3 | 28.9 | 7.7 | 16.6 | 18.6 |

## Cold-import latency, ms (fresh process per package)

| Package | vjs | vjs-lite | bun | node | deno |
| --- | --- | --- | --- | --- | --- |
| args | 8.82 | 15.18 | 25.38 | 22.75 | 25.22 |
| chars | 5.05 | 8.03 | 19.78 | 22.46 | 4.68 |
| dotenv | 30.06 | 35.05 | 49.12 | 48.33 | 35.77 |
| env | 20.81 | 27.31 | 15.23 | 22.73 | 37.30 |
| path | 8.22 | 8.81 | 7.92 | 38.00 | 31.35 |
| process | 2.70 | 2.98 | 37.85 | 12.93 | 1.84 |
| slices | 10.80 | 14.23 | 22.19 | 28.22 | 34.05 |
| strings | 10.76 | 17.74 | 23.69 | 39.98 | 47.75 |

Machine-readable results (per-case p95, MiB/s, heap deltas, sinks, errors) live in `.build/bench.json` (gitignored).

