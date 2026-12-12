# @neotales/std

Portable JavaScript libraries from Neotales: eight packages, one private test harness, and generated npm twins. Source of truth is `std/jsr`; generated packages live in `std/npm`.

## Contributing

Requirements: Bun, Deno, Node.js, and pnpm. Install dependencies with `pnpm install`, then run:

```sh
bun run test
bun run test:node
bun run test:deno
bun run sync:ende
bun run transpile
```

Use `bun run test -- std/chars` to focus a package. `std/jsr/*` is the Deno workspace; `std/npm/*` is generated and should not be edited by hand. The private `@neotales/test` and `@neotales/assert` harnesses are workspace members and are not published.

This repository was extracted from `neotales/js-lib` at source commit `52239b9d281c8b5490c903e8d5a308eae842dd98` with `git subtree split --prefix=std`, preserving the path's Git history. Shared tooling was adapted for this standalone std-only repository. New automation is to be written in VaelJS; existing runtime test/transpilation tools remain for compatibility until migrated.

This repository intentionally has no OS area, release/tag automation, publication workflows, or credentials.
