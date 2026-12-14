/**
 * Source-preserving dotenv parsing into a {@linkcode DotenvDocument}.
 *
 * Mirrors `vael:dotenv` `parseDocument`: blank lines, comments, inline
 * comments, single/double/raw quoting, `export ` prefixes, multiline quoted
 * values, one-based spans, and recoverable invalid lines.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { DotenvDocument } from "./document.js";
/**
 * Parses dotenv `content` into a source-preserving `DotenvDocument`.
 *
 * @param content Raw dotenv text.
 * @returns Parsed `DotenvDocument`.
 * @throws {TypeError} when `content` is not a string.
 *
 * @example
 * ```ts
 * import { parseDocument } from "@neotales/dotenv";
 *
 * const doc = parseDocument("# config\nPORT=8080\n");
 * console.log(doc.get("PORT")); // "8080"
 * ```
 */
export declare function parseDocument(content: string): DotenvDocument;
