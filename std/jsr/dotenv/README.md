# @neotales/dotenv

## Overview

A dotenv module that can parse .env files into a document,
or normal object, expand variables, and stringify documents
or objects into a .env content.

This module does not load documents from files and that
is by design to avoid taking a fs module dependency so that
the module can be used in the brower similar to JSON, or yaml
modules.

The parseDocument and stringifyDocument methods exists enable
control over modifying and managing dotenv content, including
preseving comments and newlines when writing a .env to string

![logo](https://raw.githubusercontent.com/neotales/js-std/refs/heads/dev/eng/assets/logo.png)

[![JSR](https://jsr.io/badges/@neotales/dotenv)](https://jsr.io/@neotales/dotenv)
[![npm version](https://badge.fury.io/js/@neotales%2Fdotenv.svg)](https://badge.fury.io/js/@neotales%2Fdotenv)

## Runtime support

The module README table is the support claim. Parsing, serialising, and
expansion are pure JavaScript and run on every lane.

| Runtime | Supported | Generated from the TypeScript |
| --- | --- | --- |
| Deno | ✅ | source |
| Node.js | ✅ | published npm ESM twin (node >= 22) |
| Bun | ✅ | source |
| Ende | ✅ | source |
| QuickJS-ng | ✅ | one ESM bundle |
| workerd | ✅ | one ESM bundle |
| txiki.js | ✅ | one ESM bundle |
| browsers | ✅ | one ESM bundle |
| JerryScript | ✅ | IIFE bundle; the ES2020 pass rewrites private fields |

## Documentation

Documentation is available on [jsr.io](https://jsr.io/@neotales/dotenv/doc)

A list of other modules can be found at [github.com/neotales/js-std](https://github.com/neotales/js-std/tree/dev/std/jsr)

## Installation

```bash
# Deno
deno add jsr:@neotales/dotenv

# npm from jsr
npx jsr add @neotales/dotenv

# from npmjs.org
npm install @neotales/dotenv
```

## Usage

```typescript
import { parse, parseDocument, stringify, expand, load } from "@neotales/dotenv";

const content = `
# your comment

FOO="bar"
test='test'
MY_HOME="${HOME:-/home}"`

// parse doc parses .env content and turns into
// a document of tokens
const doc = parseDocument(content);
console.log(doc.length); // 5 items
console.log(doc.at(0)); // prints the comment token { 'kind': 'your comment' }
console.log(doc.at(1)); // { kind: 'blank', span: ... }


const tokens = doc.toArray(); // gets all the tokens
console.log(tokens); // view all the tokens

const data = doc.toObject(); // gets only the key value pairs
console.log(data.FOO); //bar
console.log(data.MY_HOME); // "${HOME:-/home}"

// expand variables
const expanded = expand(data);
console.log(data.MY_HOME); // /home/user

const env  = parse(content);
console.log(env.FOO); // bar

// `export KEY=value` is also accepted. Load variables, expand them, and set
// the environment variables in the current process
load(env);

const g = globalThis as { Deno?: unknown, process?: unknown }

if (g.Deno) {
    // deno
    console.log(Deno.env.get("MY_HOME"));
} else if(g.process) {
    // node/bun
    console.log(process.env["MY_HOME"]);
}
```

## VaelJS native acceleration (`./vael`)

On VaelJS (`vjs` / `vjs-lite`) the root entrypoint binds the native
`vael:dotenv` built-in once at module initialization and delegates `parse`,
`expand`, `load`, and object `stringify` to Rust; `parseDocument` converts the
native node list into `DotenvDocument`. Comments, blank lines, quoting styles,
`export ` prefixes, inline comments, one-based spans, and recoverable invalid
lines round-trip identically on every runtime. The `@neotales/dotenv/vael`
subpath exposes the same public API with no static `vael:*` imports and clean
JS fallback elsewhere (npm conditional export `"vael" -> "import" -> "default"`).

## License

[MIT License](./LICENSE.md)
