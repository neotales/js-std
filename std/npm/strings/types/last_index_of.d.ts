import type { CharBuffer } from "@neotales/slices/utils";
/**
 * Returns the UTF-16 code-unit index of the last case-insensitive occurrence
 * of `chars` in `value` starting at or before `index`.
 *
 * @param value String to search.
 * @param chars Substring (or character buffer) to locate.
 * @param index Optional UTF-16 code-unit offset (defaults to `value.length`; `Infinity`/`-Infinity` clamp; `NaN` and fractions throw).
 * @returns UTF-16 code-unit index of the last match, or `-1` when absent.
 * @throws {TypeError} when `index` is defined and not a number.
 * @throws {RangeError} when `index` is `NaN` or a non-integer finite number.
 *
 * @example
 * ```ts
 * import { lastIndexOfFold } from "@neotales/strings";
 *
 * lastIndexOfFold("foo FOO foo", "FOO", 7); // 4
 * ```
 */
export declare function lastIndexOfFold(value: string, chars: CharBuffer, index?: number): number;
/**
 * Returns the UTF-16 code-unit index of the last case-sensitive occurrence of
 * `chars` in `value` starting at or before `index`.
 *
 * @param value String to search.
 * @param chars Substring (or character buffer) to locate.
 * @param index Optional UTF-16 code-unit offset (defaults to `value.length`).
 * @returns UTF-16 code-unit index of the last match, or `-1` when absent.
 * @throws {TypeError} when `index` is defined and not a number.
 * @throws {RangeError} when `index` is `NaN` or a non-integer finite number.
 *
 * @example
 * ```ts
 * import { lastIndexOf } from "@neotales/strings";
 *
 * lastIndexOf("foo bar foo", "foo"); // 8
 * ```
 */
export declare function lastIndexOf(value: string, chars: CharBuffer, index?: number): number;
