/**
 * Serialize a `DotenvDocument` back into dotenv text, preserving comments,
 * quoting styles, and `export` prefixes.
 *
 * @module
 */
import type { DotenvDocument } from "./document.ts";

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

function isDocument(value: unknown): value is DotenvDocument {
  return typeof value === "object" && value !== null &&
    typeof (value as { at?: unknown }).at === "function" &&
    typeof (value as { toString?: unknown }).toString === "function" &&
    typeof (value as { keys?: unknown }).keys === "function";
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
export function stringifyDocument(
  document: DotenvDocument,
  options?: StringifyDocumentOptions,
): string {
  void options;
  if (!isDocument(document)) throw new TypeError("Argument 'document' must be a DotenvDocument.");
  return document.toString();
}
