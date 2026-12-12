# VaelJS Lite runtime matrix

Observed on Linux with VaelJS and VaelJS Lite `0.0.0-alpha.15`:

```sh
TEST_LANES=vaeljs,vaeljs-native,vaeljs-lite,vaeljs-lite-native bun run test:matrix
```

The matrix writes `.build/vael-matrix.json`, including per-cell output, even
when a lane fails. The four profile columns were exercised across all eight
packages. On both lite profiles, `args`, `chars`, `dotenv`, and `slices` pass;
`env` passes with two skips; `path` passes (native has 19 skips); and `strings`
passes (native has one skip). `process` fails on both lite profiles:

- Compatibility: streams require a Node-compatible host implementing
  `process.getBuiltinModule`.
- Native: streams require `vael:stdio` or the `node:process` builtin.

These are capability failures, not unavailable-runtime outcomes. The test
launcher invokes the actual `vjs-lite` executable for suites, profile probes,
and stdio capture; it does not substitute full `vjs`. Native probes verify
Node globals are absent and that importing `node:assert` is rejected. Each
profile also runs the opposite-profile negative control.

CI installs the pinned alpha.15 archive only after checking its entry in the
release `SHA256SUMS.txt` manifest. If the archive name or manifest entry is
missing, installation fails closed.
