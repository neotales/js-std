/**
 * Last index-of for strings: returns UTF-16 code-unit indices.
 *
 * String arguments use the native `vael:strings` implementation once at init;
 * character buffers keep the pure-JS code-point implementation.
 *
 * @module
 */
import { lastIndexOf as og, lastIndexOfFold as ogFold } from "@neotales/slices/last-index-of";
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
  if (!Number.isFinite(utf16Index)) return Number.POSITIVE_INFINITY;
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
export function lastIndexOfFold(
  value: string,
  chars: CharBuffer,
  index: number = Number.POSITIVE_INFINITY,
): number {
  const fromIndex = normalizeFromIndex(value, index, value.length);
  if (typeof chars === "string") {
    if (vaelStrings !== undefined) return vaelStrings.lastIndexOfFold(value, chars, fromIndex);
    if (chars === "") return fromIndex;
  }
  const cpIndex = utf16ToCp(value, fromIndex);
  const r = ogFold(value, chars, cpIndex);
  return r === -1 ? -1 : cpToUtf16(value, r);
}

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
export function lastIndexOf(
  value: string,
  chars: CharBuffer,
  index: number = Number.POSITIVE_INFINITY,
): number {
  const fromIndex = normalizeFromIndex(value, index, value.length);
  if (typeof chars === "string") {
    if (chars === "") return -1;
    return value.lastIndexOf(chars, fromIndex);
  }
  const cpIndex = utf16ToCp(value, fromIndex);
  const r = og(value, chars, cpIndex);
  return r === -1 ? -1 : cpToUtf16(value, r);
}
