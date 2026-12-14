/**
 * Serialize a `DotenvDocument` back into dotenv text, preserving comments,
 * quoting styles, and `export` prefixes.
 *
 * @module
 */
import "./_dnt.polyfills.js";
function isDocument(value) {
    return typeof value === "object" && value !== null &&
        typeof value.at === "function" &&
        typeof value.toString === "function" &&
        typeof value.keys === "function";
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
export function stringifyDocument(document, options) {
    void options;
    if (!isDocument(document))
        throw new TypeError("Argument 'document' must be a DotenvDocument.");
    return document.toString();
}
