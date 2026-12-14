/**
 * ## Overview
 *
 * A dotenv module that can parse .env files into a document,
 * or normal object, expand variables, and stringify documents
 * or objects into a .env content.
 *
 * This module does not load documents from files and that
 * is by design to avoid taking a fs module dependency so that
 * the module can be used in the brower similar to JSON, or yaml
 * modules.
 *
 * The parseDocument and stringifyDocument methods exists enable
 * control over modifying and managing dotenv content, including
 * preseving comments and newlines when writing a .env to string
 *
 * ![logo](https://raw.githubusercontent.com/neotales/js-std/refs/heads/dev/eng/assets/logo.png)
 *
 * [![JSR](https://jsr.io/badges/@neotales/dotenv)](https://jsr.io/@neotales/dotenv)
 * [![npm version](https://badge.fury.io/js/@neotales%2Fdotenv.svg)](https://badge.fury.io/js/@neotales%2Fdotenv)
 *
 * ## Documentation
 *
 * Documentation is available on [jsr.io](https://jsr.io/@neotales/dotenv/doc)
 *
 * A list of other modules can be found at [js-std repository](https://github.com/neotales/js-std/tree/dev/std/jsr)
 *
 * ## Installation
 *
 * ```bash
 * # Deno
 * deno add jsr:@neotales/dotenv
 *
 * # npm from jsr
 * npx jsr add @neotales/dotenv
 *
 * # from npmjs.org
 * npm install @neotales/dotenv
 * ```
 *
 * ## Usage
 *
 * ```typescript
 * import { parse, parseDocument, stringify, expand, load } from "@neotales/dotenv";
 *
 * const content = `
 * # your comment
 *
 * FOO="bar"
 * test='test'
 * MY_HOME="${HOME:-/home}"`
 *
 * // parse doc parses .env content and turns into
 * // a document of tokens
 * const doc = parseDocument(content);
 * console.log(doc.length); // 5 items
 * console.log(doc.at(0)); // prints the comment token { 'kind': 'your comment' }
 * console.log(doc.at(1)); // { 'kind' : 'newline' }
 *
 * const tokens = doc.toArray(); // gets all the tokens
 * console.log(tokens); // view all the tokens
 *
 * const data = doc.toObject(); // gets only the key value pairs
 * console.log(data.FOO); //bar
 * console.log(data.MY_HOME); // "${HOME:-/home}"
 *
 * // expand variables
 * const expanded = expand(data);
 * console.log(data.MY_HOME); // /home/user
 *
 * const env  = parse(content);
 * console.log(env.FOO); // bar
 *
 * // takes the variables, expands them, and sets
 * // the environment variables in the current process
 * load(env);
 *
 * const g = globalThis as { Deno?: unknown, process?: unknown }
 *
 * if (g.Deno) {
 *     // deno
 *     console.log(Deno.env.get("MY_HOME"));
 * } else if(g.process) {
 *     // node/bun
 *     console.log(process.env["MY_HOME"]);
 * }
 * ```
 *
 * ## License
 *
 * [MIT License](./LICENSE.md)
 *
 * @module
 */
import "./_dnt.polyfills.js";
export { DotenvDocument, DotEnvDocument, type CommentToken, type DocumentToken, type DotenvInvalid, type DotenvNode, type DotenvQuoteStyle, type DotenvSpan, type ItemToken, type NewlineToken, type Token, } from "./document.js";
export { parse } from "./parse.js";
export { stringify, type StringifyOptions } from "./stringify.js";
export { expand, type CommandsOptions, type ExpandOptions } from "./expand.js";
export { parseDocument } from "./parse_document.js";
export { stringifyDocument, type StringifyDocumentOptions } from "./stringify_document.js";
export { load, type LoadOptions, type LoadSource } from "./load.js";
