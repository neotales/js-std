/**
 * Serialize a `DotenvDocument` back into dotenv text, preserving comments,
 * quoting styles, and `export` prefixes.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import type { DotenvDocument } from "./document.js";
/**
 * Options for stringifying a `DotenvDocument`.
 */
export interface StringifyDocumentOptions {
    /**
     * Accepted for backwards compatibility; output always uses `\n`, matching
     * `vael:dotenv`.
     * @default true
     */
    onlyLineFeed?: boolean;
}
/**
 * Converts a `DotenvDocument` into a dotenv-formatted string.
 *
 * @param document Document to serialize.
 * @param options Optional settings (accepted for compatibility).
 * @returns Dotenv-formatted string.
 * @throws {TypeError} when `document` is not a `DotenvDocument`.
 *
 * @example
 * ```ts
 * import { DotenvDocument, stringifyDocument } from "@neotales/dotenv";
 *
 * const doc = new DotenvDocument().addComment("API").addBlank().addVariable("KEY", "value");
 * console.log(stringifyDocument(doc));
 * ```
 */
export declare function stringifyDocument(document: DotenvDocument, options?: StringifyDocumentOptions): string;
