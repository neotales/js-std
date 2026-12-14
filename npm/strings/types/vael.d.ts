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
export declare function equalFold(text: string, other: CharBuffer): boolean;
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
export declare function startsWithFold(text: string, prefix: CharBuffer): boolean;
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
export declare function endsWithFold(text: string, suffix: CharBuffer): boolean;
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
export declare function indexOfFold(text: string, search: CharBuffer, fromIndex?: number): number;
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
export declare function lastIndexOfFold(text: string, search: CharBuffer, fromIndex?: number): number;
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
export declare function trim(text: string, chars?: string): string;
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
export declare function trimStart(text: string, chars?: string): string;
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
export declare function trimEnd(text: string, chars?: string): string;
export { camelize } from "./camelize.js";
export { capitalize } from "./capitalize.js";
export { dasherize } from "./dasherize.js";
export { endsWith } from "./ends_with.js";
export { equal } from "./equal.js";
export { indexOf } from "./index_of.js";
export { inflect, pluralize, singularize } from "./inflect.js";
export { isEmpty, isNullOrEmpty } from "./is_empty.js";
export { isNull } from "./is_null.js";
export { isNullOrSpace } from "./is_space.js";
export { isSpace } from "./is_space.js";
export { isUndefined } from "./is_undefined.js";
export { lastIndexOf } from "./last_index_of.js";
export { pascalize } from "./pascalize.js";
export { split } from "./split.js";
export { startsWith } from "./starts_with.js";
export { StringBuilder } from "./string_builder.js";
export { titleize } from "./titleize.js";
export { toCharArray } from "./to_char_array.js";
export { toString } from "./to_char_array.js";
export { trimChar, trimEndChar, trimEndSlice, trimSlice, trimStartChar, trimStartSlice, } from "./trim.js";
export { underscore } from "./underscore.js";
export type { CharBuffer, CharSequence, CharSliceLike } from "@neotales/slices/utils";
export type { CamelizeOptions } from "@neotales/slices/camelize";
export type { CapitalizeOptions } from "@neotales/slices/capitalize";
export type { DasherizeOptions } from "@neotales/slices/dasherize";
export type { UnderScoreOptions } from "@neotales/slices/underscore";
export type { CharArrayBuilder } from "@neotales/slices/char-array-builder";
