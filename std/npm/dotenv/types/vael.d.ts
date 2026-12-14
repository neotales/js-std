/**
 * `@neotales/dotenv/vael` — the same public API as `@neotales/dotenv`, with
 * every operation delegated to the native Rust `vael:dotenv` built-in when the
 * runtime exposes it.
 *
 * The built-in is resolved once at module initialization (see `./_vael.ts`)
 * and there are no static `vael:*` imports. On every other runtime the
 * identical pure-JS implementation is used.
 *
 * @example
 * ```ts
 * import { load, parse, parseDocument, stringify } from "@neotales/dotenv/vael";
 *
 * console.log(parse("HOST=localhost\nPORT=8080\n"));
 *
 * const doc = parseDocument("# app config\nNAME='vael'\n");
 * doc.set("NAME", "vaeljs");
 * console.log(stringify(doc));
 * ```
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
