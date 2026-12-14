/**
 * Find first occurrence in a CharBuffer (code-point indices).
 * @module
 */
import { equalFold as charEqualFold } from "@neotales/chars/equal-fold";
import { toCharSliceLike } from "./utils.js";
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
export function indexOfFold(value, test, index = 0) {
    const s = toCharSliceLike(value);
    const t = toCharSliceLike(test);
    if (index < 0 || (index > 0 && index >= s.length)) {
        throw new RangeError(`Argument index (${index}) out of range`);
    }
    if (t.length === 0 || s.length === 0 || t.length > s.length)
        return -1;
    for (let start = index; start <= s.length - t.length; start++) {
        let ok = true;
        for (let j = 0; j < t.length; j++) {
            const sr = s.at(start + j) ?? -1;
            const tr = t.at(j) ?? -1;
            if (sr === -1 || tr === -1 || !charEqualFold(sr, tr)) {
                ok = false;
                break;
            }
        }
        if (ok)
            return start;
    }
    return -1;
}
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
export function indexOf(value, test, index = 0) {
    const s = toCharSliceLike(value);
    const t = toCharSliceLike(test);
    if (t.length === 0 || s.length === 0 || t.length > s.length)
        return -1;
    const from = index < 0 ? 0 : index;
    for (let start = from; start <= s.length - t.length; start++) {
        let ok = true;
        for (let j = 0; j < t.length; j++) {
            if (s.at(start + j) !== t.at(j)) {
                ok = false;
                break;
            }
        }
        if (ok)
            return start;
    }
    return -1;
}
