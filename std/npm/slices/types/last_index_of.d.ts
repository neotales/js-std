import { type CharBuffer } from "./utils.js";
/**
 * Find the last case-insensitive code-point occurrence of `test` in `value`.
 *
 * @param value Buffer to search.
 * @param test Substring or character buffer to locate.
 * @param index Optional code-point bound.
 * @returns Code-point index of the last match, or `-1`.
 */
export declare function lastIndexOfFold(value: CharBuffer, test: CharBuffer, index?: number): number;
/**
 * Find the last code-point occurrence of `test` in `value`.
 *
 * @param value Buffer to search.
 * @param test Substring or character buffer to locate.
 * @param index Optional code-point bound.
 * @returns Code-point index of the last match, or `-1`.
 */
export declare function lastIndexOf(value: CharBuffer, test: CharBuffer, index?: number): number;
