import { type CharBuffer } from "./utils.js";
/**
 * Find the first case-insensitive code-point occurrence of `test` in `value`.
 *
 * @param value Buffer to search.
 * @param test Substring or character buffer to locate.
 * @param index Optional code-point start offset.
 * @returns Code-point index of the first match, or `-1`.
  * @throws {RangeError} When `index` is out of range for `value`.
 * @example
 * ```ts
 * import { indexOfFold } from "@neotales/slices/index-of";
 * console.log(indexOfFold("Hello World", "world")); // 6
 * ```
 */
export declare function indexOfFold(value: CharBuffer, test: CharBuffer, index?: number): number;
/**
 * Find the first code-point occurrence of `test` in `value`.
 *
 * @param value Buffer to search.
 * @param test Substring or character buffer to locate.
 * @param index Optional code-point start offset.
 * @returns Code-point index of the first match, or `-1`.
  * @example
 * ```ts
 * import { indexOf } from "@neotales/slices/index-of";
 * console.log(indexOf("hello world", "world")); // 6
 * ```
 */
export declare function indexOf(value: CharBuffer, test: CharBuffer, index?: number): number;
