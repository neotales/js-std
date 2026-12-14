/**
 * Serialize a key-value record or `DotenvDocument` into dotenv text.
 *
 * Values are quoted only when required, matching `vael:dotenv`.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { type DotenvDocument } from "./document.js";
/**
 * Options for stringifying a plain record.
 */
export interface StringifyOptions {
    /**
     * Accepted for backwards compatibility; output always uses `\n`, matching
     * `vael:dotenv`.
     * @default true
     */
    onlyLineFeed?: boolean;
}
/**
 * Serialize a key-value record (skipping `undefined` values) or a
 * `DotenvDocument` into dotenv text.
 *
 * @param data Record of string values or a `DotenvDocument`.
 * @param options Optional settings (accepted for compatibility).
 * @returns Dotenv-formatted string.
 * @throws {TypeError} when `data` is neither a document nor a plain object of string/`undefined` values.
 *
 * @example
 * ```ts
 * import { stringify } from "@neotales/dotenv";
 *
 * console.log(stringify({ HOST: "localhost", PORT: "8080" })); // "HOST=localhost\nPORT=8080"
 * ```
 */
export declare function stringify(data: Record<string, string | undefined> | DotenvDocument, options?: StringifyOptions): string;
