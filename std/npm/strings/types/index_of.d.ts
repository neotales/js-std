import type { CharBuffer } from "@neotales/slices/utils";
/**
 * Returns the UTF-16 code-unit index of the first case-insensitive occurrence
 * of `chars` in `value` at or after `index`.
 *
 * @param value String to search.
 * @param chars Substring (or character buffer) to locate.
 * @param index Optional UTF-16 code-unit offset (`Infinity`/`-Infinity` clamp; `NaN` and fractions throw).
 * @returns UTF-16 code-unit index of the first match, or `-1` when absent.
 * @throws {TypeError} when `index` is defined and not a number.
 * @throws {RangeError} when `index` is `NaN` or a non-integer finite number.
 *
 * @example
 * ```ts
 * import { indexOfFold } from "@neotales/strings";
 *
 * indexOfFold("alpha BETA beta", "beta", 7); // 11
 * ```
 */
export declare function indexOfFold(value: string, chars: CharBuffer, index?: number): number;
/**
 * Returns the UTF-16 code-unit index of the first case-sensitive occurrence of
 * `chars` in `value` at or after `index`.
 *
 * @param value String to search.
 * @param chars Substring (or character buffer) to locate.
 * @param index Optional UTF-16 code-unit offset.
 * @returns UTF-16 code-unit index of the first match, or `-1` when absent.
 * @throws {TypeError} when `index` is defined and not a number.
 * @throws {RangeError} when `index` is `NaN` or a non-integer finite number.
 *
 * @example
 * ```ts
 * import { indexOf } from "@neotales/strings";
 *
 * indexOf("Hello World", "World"); // 6
 * ```
 */
export declare function indexOf(value: string, chars: CharBuffer, index?: number): number;
