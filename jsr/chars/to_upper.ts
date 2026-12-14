import type { Char } from "./types.ts";
import { CaseRanges } from "./tables/case.ts";
import { MAX_RUNE } from "./constants.ts";

/**
 * Converts a lowercase letter to uppercase.
 * If the input value is a lowercase letter, it converts it to uppercase;
 * otherwise, returns the character as-is.
 * @param char - The Unicode value of the character to convert.
 * @returns The Unicode value of the uppercase character.
 * @throws {TypeError} When `char` is not a number.
 * @throws {RangeError} When `char` is not an integer code point in `0..0x10FFFF` excluding surrogates.
 *
 * @example
 * ```typescript
 * import { toUpper } from '@neotales/chars';
 *
 * console.log(toUpper(65)); //  65
 * console.log(toUpper(97)); //  65
 * console.log(toUpper(48)); //  48
 * ```
 */
export function toUpper(char: Char): Char {
  if (typeof char !== "number") throw new TypeError("toUpper expects a number code point");
  if (!Number.isInteger(char) || char < 0 || char > 0x10ffff || (char >= 0xd800 && char <= 0xdfff)) {
    throw new RangeError(`toUpper code point out of range: ${char}`);
  }

  if (char < 128) {
    if (char >= 97 && char <= 122) {
      return char - 32;
    }

    return char;
  }

  let lo = 0;
  let hi = CaseRanges.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const range = CaseRanges[mid];
    const l = range[0] as number;
    const h = range[1] as number;
    const d = range[2] as number[];

    if ((l as number) <= char && char <= (h as number)) {
      const delta = (d as number[])[0];

      if (delta > MAX_RUNE) {
        return l + (((char - l) & ~1) | 0);
      }

      return char + delta;
    }

    if (char < l) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }

  return char;
}

/**
 * Converts the given Unicode code point to its uppercase equivalent from the given index.
 * If the character at the index is uppercase, then the lowercase character code point is returned; otherwise,
 * the original character code point is returned.
 *
 * If the index is out of range, the value will default to 0, which is the min character.
 *
 * @param value - The string value.
 * @param index - The index of the character
 * @returns The uppercase equivalent of the given Unicode code point.
 * @throws {TypeError} When `value` is not a string.
 * @throws {RangeError} When the character at `index` is a lone surrogate.
 *
 * @example
 * ```typescript
 * import { toUpperAt } from '@neotales/chars/to-upper';
 *
 * const str = "hello"
 *
 * console.log(str.charCodeAt(0)); // 104
 * console.log(toUpperAt(str, 0)); // 72
 *
 * // doesn't exist
 * console.log(toUpperAt(str, 20)); // 0
 * ```
 */
export function toUpperAt(value: string, index: number): Char {
  const code = value.codePointAt(index) ?? 0;
  return toUpper(code);
}
