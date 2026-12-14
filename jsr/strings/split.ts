/**
 * Split a string / Uint8Array (UTF-8) / Uint32Array (code points).
 */
import { codePointsToString, decodeUtf8 } from "@neotales/slices/utils";

/**
 * Split a string, UTF-8 byte array, or code-point array on `separator`.
 *
 * @param str Input string or character buffer.
 * @param separator String or regular expression separator.
 * @param trim Trim each part and drop empty parts when `true`.
 * @param limit Optional maximum number of parts.
 * @returns Array of split strings.
 *
 * @example
 * ```ts
 * import { split } from "@neotales/strings";
 *
 * split("a,b,c", ","); // ["a", "b", "c"]
 * ```
  * @throws {RangeError} When a `Uint32Array` contains a code point outside `0..0x10FFFF`.
 * @throws {TypeError} When `str` is not a string, `Uint8Array`, or `Uint32Array`.
 */
export function split(
  str: string | Uint8Array | Uint32Array,
  separator: string | RegExp,
  trim = false,
  limit?: number,
): string[] {
  if (str instanceof Uint8Array) {
    str = decodeUtf8(str);
  }
  if (str instanceof Uint32Array) {
    str = codePointsToString(str);
  }
  const result = str.split(separator, limit);
  if (trim) {
    return result.map((x) => x.trim()).filter((x) => x.length > 0);
  }
  return result;
}
