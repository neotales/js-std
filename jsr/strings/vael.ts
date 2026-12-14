/**
 * `@neotales/strings/vael` — the same public API as `@neotales/strings`, with
 * the eight Unicode fold/trim operations dispatched to the native Rust
 * `vael:strings` built-in when it is available.
 *
 * The built-in is resolved once at module initialization (see `./_vael.ts`);
 * there are no static `vael:*` imports, so the module stays publishable to
 * JSR. Callers that import this subpath on another runtime get the identical
 * pure-JS behavior as the root entrypoint.
 *
 * @example
 * ```ts
 * import { equalFold, trim } from "@neotales/strings/vael";
 *
 * equalFold("GoLang", "golang"); // true
 * trim("///path/to/file///", "/"); // "path/to/file"
 * ```
 *
 * @module
 */
import type { CharBuffer } from "@neotales/slices/utils";
import { equalFold as jsEqualFold } from "./equal.ts";
import { startsWithFold as jsStartsWithFold } from "./starts_with.ts";
import { endsWithFold as jsEndsWithFold } from "./ends_with.ts";
import { indexOfFold as jsIndexOfFold } from "./index_of.ts";
import { lastIndexOfFold as jsLastIndexOfFold } from "./last_index_of.ts";
import { trim as jsTrim, trimEnd as jsTrimEnd, trimStart as jsTrimStart } from "./trim.ts";
import { vaelStrings, validateTrimInput } from "./_vael.ts";

/**
 * Compares two strings under Unicode simple case folding.
 *
 * @param text First string to compare.
 * @param other Second string to compare.
 * @returns `true` when both strings match under case folding.
 *
 * @example
 * ```ts
 * import { equalFold } from "@neotales/strings/vael";
 *
 * equalFold("Kelvin", "Kelvin"); // true
 * ```
 */
export function equalFold(text: string, other: CharBuffer): boolean {
  if (typeof other === "string" && vaelStrings !== undefined) {
    return vaelStrings.equalFold(text, other);
  }
  return jsEqualFold(text, other);
}

/**
 * Returns `true` when `text` starts with `prefix` under case folding.
 *
 * @param text Input string.
 * @param prefix Prefix to match.
 * @returns `true` when the folded prefix matches.
 *
 * @example
 * ```ts
 * import { startsWithFold } from "@neotales/strings/vael";
 *
 * startsWithFold("Bearer token", "bearer "); // true
 * ```
 */
export function startsWithFold(text: string, prefix: CharBuffer): boolean {
  if (typeof prefix === "string" && vaelStrings !== undefined) {
    return vaelStrings.startsWithFold(text, prefix);
  }
  return jsStartsWithFold(text, prefix);
}

/**
 * Returns `true` when `text` ends with `suffix` under case folding.
 *
 * @param text Input string.
 * @param suffix Suffix to match.
 * @returns `true` when the folded suffix matches.
 *
 * @example
 * ```ts
 * import { endsWithFold } from "@neotales/strings/vael";
 *
 * endsWithFold("README.MD", ".md"); // true
 * ```
 */
export function endsWithFold(text: string, suffix: CharBuffer): boolean {
  if (typeof suffix === "string" && vaelStrings !== undefined) {
    return vaelStrings.endsWithFold(text, suffix);
  }
  return jsEndsWithFold(text, suffix);
}

/**
 * Returns the UTF-16 code-unit index of the first folded occurrence of
 * `search`, or `-1`.
 *
 * @param text Input string.
 * @param search Substring to locate.
 * @param fromIndex Optional UTF-16 offset (clamped; `NaN`/fractions throw).
 * @returns Index of the first folded match, or `-1`.
 * @throws {TypeError} when `fromIndex` is defined and not a number.
 * @throws {RangeError} when `fromIndex` is `NaN` or a non-integer finite number.
 *
 * @example
 * ```ts
 * import { indexOfFold } from "@neotales/strings/vael";
 *
 * indexOfFold("alpha BETA beta", "beta", 7); // 11
 * ```
 */
export function indexOfFold(text: string, search: CharBuffer, fromIndex?: number): number {
  return jsIndexOfFold(text, search, fromIndex);
}

/**
 * Returns the UTF-16 code-unit index of the last folded occurrence of
 * `search`, or `-1`.
 *
 * @param text Input string.
 * @param search Substring to locate.
 * @param fromIndex Optional UTF-16 offset (defaults to `text.length`).
 * @returns Index of the last folded match, or `-1`.
 * @throws {TypeError} when `fromIndex` is defined and not a number.
 * @throws {RangeError} when `fromIndex` is `NaN` or a non-integer finite number.
 *
 * @example
 * ```ts
 * import { lastIndexOfFold } from "@neotales/strings/vael";
 *
 * lastIndexOfFold("foo FOO foo", "FOO", 7); // 4
 * ```
 */
export function lastIndexOfFold(text: string, search: CharBuffer, fromIndex?: number): number {
  return jsLastIndexOfFold(text, search, fromIndex);
}

/**
 * Removes leading and trailing code points contained in `chars`.
 *
 * @param text Input string to trim.
 * @param chars Optional cutset of code points to strip from both ends.
 * @returns Trimmed string.
 * @throws {TypeError} when `text` is not a string, or `chars` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trim } from "@neotales/strings/vael";
 *
 * trim("--hello--", "-"); // "hello"
 * ```
 */
export function trim(text: string, chars?: string): string {
  validateTrimInput(text, chars);
  if (chars === undefined && vaelStrings !== undefined) return vaelStrings.trim(text);
  if (chars !== undefined && vaelStrings !== undefined) return vaelStrings.trim(text, chars);
  return jsTrim(text, chars);
}

/**
 * Removes leading code points contained in `chars`.
 *
 * @param text Input string to trim.
 * @param chars Optional cutset of code points to strip from the start.
 * @returns Trimmed string.
 * @throws {TypeError} when `text` is not a string, or `chars` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trimStart } from "@neotales/strings/vael";
 *
 * trimStart("///usr/bin", "/"); // "usr/bin"
 * ```
 */
export function trimStart(text: string, chars?: string): string {
  validateTrimInput(text, chars);
  if (chars === undefined && vaelStrings !== undefined) return vaelStrings.trimStart(text);
  if (chars !== undefined && vaelStrings !== undefined) return vaelStrings.trimStart(text, chars);
  return jsTrimStart(text, chars);
}

/**
 * Removes trailing code points contained in `chars`.
 *
 * @param text Input string to trim.
 * @param chars Optional cutset of code points to strip from the end.
 * @returns Trimmed string.
 * @throws {TypeError} when `text` is not a string, or `chars` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trimEnd } from "@neotales/strings/vael";
 *
 * trimEnd("hello!!!", "!"); // "hello"
 * ```
 */
export function trimEnd(text: string, chars?: string): string {
  validateTrimInput(text, chars);
  if (chars === undefined && vaelStrings !== undefined) return vaelStrings.trimEnd(text);
  if (chars !== undefined && vaelStrings !== undefined) return vaelStrings.trimEnd(text, chars);
  return jsTrimEnd(text, chars);
}

export { camelize } from "./camelize.ts";
export { capitalize } from "./capitalize.ts";
export { dasherize } from "./dasherize.ts";
export { endsWith } from "./ends_with.ts";
export { equal } from "./equal.ts";
export { indexOf } from "./index_of.ts";
export { inflect, pluralize, singularize } from "./inflect.ts";
export { isEmpty, isNullOrEmpty } from "./is_empty.ts";
export { isNull } from "./is_null.ts";
export { isNullOrSpace } from "./is_space.ts";
export { isSpace } from "./is_space.ts";
export { isUndefined } from "./is_undefined.ts";
export { lastIndexOf } from "./last_index_of.ts";
export { pascalize } from "./pascalize.ts";
export { split } from "./split.ts";
export { startsWith } from "./starts_with.ts";
export { StringBuilder } from "./string_builder.ts";
export { titleize } from "./titleize.ts";
export { toCharArray } from "./to_char_array.ts";
export { toString } from "./to_char_array.ts";
export {
  trimChar,
  trimEndChar,
  trimEndSlice,
  trimSlice,
  trimStartChar,
  trimStartSlice,
} from "./trim.ts";
export { underscore } from "./underscore.ts";
export type { CharBuffer, CharSequence, CharSliceLike } from "@neotales/slices/utils";
export type { CamelizeOptions } from "@neotales/slices/camelize";
export type { CapitalizeOptions } from "@neotales/slices/capitalize";
export type { DasherizeOptions } from "@neotales/slices/dasherize";
export type { UnderScoreOptions } from "@neotales/slices/underscore";
export type { CharArrayBuilder } from "@neotales/slices/char-array-builder";
