import { type CharBuffer } from "./utils.js";
/**
 * Find the first case-insensitive code-point occurrence of `test` in `value`.
 *
 * @param value Buffer to search.
 * @param test Substring or character buffer to locate.
 * @param index Optional code-point start offset.
 * @returns Code-point index of the first match, or `-1`.
 */
export declare function indexOfFold(value: CharBuffer, test: CharBuffer, index?: number): number;
/**
 * Find the first code-point occurrence of `test` in `value`.
 *
 * @param value Buffer to search.
 * @param test Substring or character buffer to locate.
 * @param index Optional code-point start offset.
 * @returns Code-point index of the first match, or `-1`.
 */
export declare function indexOf(value: CharBuffer, test: CharBuffer, index?: number): number;
