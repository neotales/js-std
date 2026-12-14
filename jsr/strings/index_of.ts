/**
 * Index-of for strings: returns UTF-16 code-unit indices (like
 * `String.prototype.indexOf`).
 *
 * String arguments use the native `vael:strings` implementation once at init;
 * character buffers keep the pure-JS code-point implementation.
 *
 * @module
 */
import { indexOf as og, indexOfFold as ogFold } from "@neotales/slices/index-of";
import type { CharBuffer } from "@neotales/slices/utils";
import { normalizeFromIndex, vaelStrings } from "./_vael.ts";

function cpToUtf16(value: string, cpIndex: number): number {
  let utf16 = 0;
  let cp = 0;
  for (const ch of value) {
    if (cp >= cpIndex) break;
    utf16 += ch.length;
    cp++;
  }
  return utf16;
}
function utf16ToCp(value: string, utf16Index: number): number {
  let utf16 = 0;
  let cp = 0;
  for (const ch of value) {
    if (utf16 >= utf16Index) break;
    utf16 += ch.length;
    cp++;
  }
  return cp;
}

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
export function indexOfFold(value: string, chars: CharBuffer, index = 0): number {
  const fromIndex = normalizeFromIndex(value, index, 0);
  if (typeof chars === "string") {
    if (vaelStrings !== undefined) return vaelStrings.indexOfFold(value, chars, fromIndex);
    if (chars === "") return fromIndex;
  }
  if (fromIndex >= value.length) return -1;
  const cpIndex = utf16ToCp(value, fromIndex);
  const r = ogFold(value, chars, cpIndex);
  return r === -1 ? -1 : cpToUtf16(value, r);
}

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
export function indexOf(value: string, chars: CharBuffer, index = 0): number {
  const fromIndex = normalizeFromIndex(value, index, 0);
  if (typeof chars === "string") {
    if (chars === "") return -1;
    return value.indexOf(chars, fromIndex);
  }
  const cpIndex = utf16ToCp(value, fromIndex);
  const r = og(value, chars, cpIndex);
  return r === -1 ? -1 : cpToUtf16(value, r);
}
