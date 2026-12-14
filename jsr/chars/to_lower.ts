import type { Char } from "./types.ts";
import { CaseRanges } from "./tables/case.ts";
import { MAX_RUNE } from "./constants.ts";

/**
 * Converts the given Unicode code point to its lowercase equivalent.
 * If is uppercase, the lowercase character code point is returned; otherwise,
 * the original character code point is returned.
 *
 * @param char - The Unicode code point to convert to lowercase.
 * @returns The lowercase equivalent of the given Unicode code point.
 * @throws {TypeError} When `char` is not a number.
 * @throws {RangeError} When `char` is not an integer code point in `0..0x10FFFF` excluding surrogates.
 *
 * @example
 * ```typescript
 * import { toLower } from '@neotales/chars';
 *
 * console.log(toLower(65)); //  97
 * console.log(toLower(97)); //  97
 * console.log(toLower(48)); //  48
 * ```
 */
export function toLower(char: Char): Char {
  if (typeof char !== "number") throw new TypeError("toLower expects a number code point");
  if (!Number.isInteger(char) || char < 0 || char > 0x10ffff || (char >= 0xd800 && char <= 0xdfff)) {
    throw new RangeError(`toLower code point out of range: ${char}`);
  }
  if (char < 128) {
    if (char >= 65 && char <= 90) {
      return char + 32;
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
      const delta = (d as number[])[1];

      if (delta > MAX_RUNE) {
        return l + (((char - l) & ~1) | 1);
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
 * Converts the given Unicode code point to its lowercase equivalent from the given index.
 * If is uppercase, the lowercase character code point is returned; otherwise,
 * the original character code point is returned.
 *
 * If the index is out of range, the value will default to 0, which is the min character.
 *
 * @param value - The string value.
 * @param index - The index of the character
 * @returns The lowercase equivalent of the given Unicode code point.
 * @throws {TypeError} When `value` is not a string.
 * @throws {RangeError} When the character at `index` is a lone surrogate.
 *
 * @example
 * ```typescript
 * import { toLowerAt } from '@neotales/chars/to-lower';
 *
 * const str = "HELLO"
 *
 * console.log(str.charCodeAt(0)); // 72
 * console.log(toLowerAt(str, 0)); // 104
 *
 * // doesn't exist
 * console.log(toLowerAt(str, 20)); // 0
 * ```
 */
export function toLowerAt(value: string, index: number): Char {
  const code = value.codePointAt(index) ?? 0;
  return toLower(code);
}
