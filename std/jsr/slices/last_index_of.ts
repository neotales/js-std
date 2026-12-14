/**
 * Find last occurrence in a CharBuffer (code-point indices).
 * @module
 */
import { equalFold as charEqualFold } from "@neotales/chars/equal-fold";
import { type CharBuffer, toCharSliceLike } from "./utils.ts";

function matches(s: CharSliceLikeLike, t: CharSliceLikeLike, start: number, fold: boolean): boolean {
  for (let j = 0; j < t.length; j++) {
    const sr = s.at(start + j) ?? -1;
    const tr = t.at(j) ?? -1;
    if (sr === -1 || tr === -1) return false;
    if (fold ? !charEqualFold(sr, tr) : sr !== tr) return false;
  }
  return true;
}
type CharSliceLikeLike = ReturnType<typeof toCharSliceLike>;

/**
 * Find the last case-insensitive code-point occurrence of `test` in `value`.
 *
 * @param value Buffer to search.
 * @param test Substring or character buffer to locate.
 * @param index Optional code-point bound.
 * @returns Code-point index of the last match, or `-1`.
  * @example
 * ```ts
 * import { lastIndexOfFold } from "@neotales/slices/last-index-of";
 * console.log(lastIndexOfFold("hello HELLO", "hello")); // 6
 * ```
 */
export function lastIndexOfFold(value: CharBuffer, test: CharBuffer, index = Infinity): number {
  const s = toCharSliceLike(value); const t = toCharSliceLike(test);
  if (t.length === 0 || s.length === 0 || t.length > s.length) return -1;
  const limit = index === Infinity ? s.length - t.length : Math.min(index - t.length + 1, s.length - t.length);
  for (let start = limit; start >= 0; start--) if (matches(s, t, start, true)) return start;
  return -1;
}
/**
 * Find the last code-point occurrence of `test` in `value`.
 *
 * @param value Buffer to search.
 * @param test Substring or character buffer to locate.
 * @param index Optional code-point bound.
 * @returns Code-point index of the last match, or `-1`.
  * @example
 * ```ts
 * import { lastIndexOf } from "@neotales/slices/last-index-of";
 * console.log(lastIndexOf("hello hello", "hello")); // 6
 * ```
 */
export function lastIndexOf(value: CharBuffer, test: CharBuffer, index = Infinity): number {
  const s = toCharSliceLike(value); const t = toCharSliceLike(test);
  if (t.length === 0 || s.length === 0 || t.length > s.length) return -1;
  const limit = index === Infinity ? s.length - t.length : Math.min(index - t.length + 1, s.length - t.length);
  if (limit < 0) return -1;
  for (let start = limit; start >= 0; start--) if (matches(s, t, start, false)) return start;
  return -1;
}
