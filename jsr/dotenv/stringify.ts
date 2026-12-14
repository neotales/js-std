/**
 * Serialize a key-value record or `DotenvDocument` into dotenv text.
 *
 * Values are quoted only when required, matching `vael:dotenv`.
 *
 * @module
 */
import { autoQuote, type DotenvDocument, renderValue } from "./document.ts";
import { vaelDotenv } from "./_vael.ts";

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

function isDocument(value: unknown): value is DotenvDocument {
  return typeof value === "object" && value !== null &&
    typeof (value as { at?: unknown }).at === "function" &&
    typeof (value as { keys?: unknown }).keys === "function";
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
export function stringify(
  data: Record<string, string | undefined> | DotenvDocument,
  options?: StringifyOptions,
): string {
  void options;
  if (typeof data !== "object" || data === null) {
    throw new TypeError("Argument 'data' must be a plain object or a DotenvDocument.");
  }
  const document = isDocument(data);
  if (document && typeof (data as { toString?: unknown }).toString === "function") {
    return (data as DotenvDocument).toString();
  }
  if (document) throw new TypeError("Argument 'data' is not a DotenvDocument.");
  if (vaelDotenv !== undefined) {
    return vaelDotenv.stringify(data as Record<string, string | undefined>);
  }

  const entries = Object.entries(data as Record<string, string | undefined>);
  const lines: string[] = [];
  for (const [key, value] of entries) {
    if (value === undefined) continue;
    if (typeof value !== "string") {
      throw new TypeError(`Value for dotenv key ${JSON.stringify(key)} must be a string or undefined.`);
    }
    lines.push(`${key}=${renderValue(value, autoQuote(value))}`);
  }
  return lines.join("\n");
}
