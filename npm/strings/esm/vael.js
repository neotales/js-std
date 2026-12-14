import { equalFold as jsEqualFold } from "./equal.js";
import { startsWithFold as jsStartsWithFold } from "./starts_with.js";
import { endsWithFold as jsEndsWithFold } from "./ends_with.js";
import { indexOfFold as jsIndexOfFold } from "./index_of.js";
import { lastIndexOfFold as jsLastIndexOfFold } from "./last_index_of.js";
import { trim as jsTrim, trimEnd as jsTrimEnd, trimStart as jsTrimStart } from "./trim.js";
import { vaelStrings, validateTrimInput } from "./_vael.js";
/**
 * Compares two strings under Unicode simple case folding.
 *
 * @param text First string to compare.
 * @param other Second string to compare.
 * @returns `true` when both strings match under case folding.
 *
 * @example
 * ```ts
 * import { equalFold } from "@neotales/strings/vael";
 *
 * equalFold("Kelvin", "Kelvin"); // true
 * ```
 */
export function equalFold(text, other) {
    if (typeof other === "string" && vaelStrings !== undefined) {
        return vaelStrings.equalFold(text, other);
    }
    return jsEqualFold(text, other);
}
/**
 * Returns `true` when `text` starts with `prefix` under case folding.
 *
 * @param text Input string.
 * @param prefix Prefix to match.
 * @returns `true` when the folded prefix matches.
 *
 * @example
 * ```ts
 * import { startsWithFold } from "@neotales/strings/vael";
 *
 * startsWithFold("Bearer token", "bearer "); // true
 * ```
 */
export function startsWithFold(text, prefix) {
    if (typeof prefix === "string" && vaelStrings !== undefined) {
        return vaelStrings.startsWithFold(text, prefix);
    }
    return jsStartsWithFold(text, prefix);
}
/**
 * Returns `true` when `text` ends with `suffix` under case folding.
 *
 * @param text Input string.
 * @param suffix Suffix to match.
 * @returns `true` when the folded suffix matches.
 *
 * @example
 * ```ts
 * import { endsWithFold } from "@neotales/strings/vael";
 *
 * endsWithFold("README.MD", ".md"); // true
 * ```
 */
export function endsWithFold(text, suffix) {
    if (typeof suffix === "string" && vaelStrings !== undefined) {
        return vaelStrings.endsWithFold(text, suffix);
    }
    return jsEndsWithFold(text, suffix);
}
/**
 * Returns the UTF-16 code-unit index of the first folded occurrence of
 * `search`, or `-1`.
 *
 * @param text Input string.
 * @param search Substring to locate.
 * @param fromIndex Optional UTF-16 offset (clamped; `NaN`/fractions throw).
 * @returns Index of the first folded match, or `-1`.
 * @throws {TypeError} when `fromIndex` is defined and not a number.
 * @throws {RangeError} when `fromIndex` is `NaN` or a non-integer finite number.
 *
 * @example
 * ```ts
 * import { indexOfFold } from "@neotales/strings/vael";
 *
 * indexOfFold("alpha BETA beta", "beta", 7); // 11
 * ```
 */
export function indexOfFold(text, search, fromIndex) {
    return jsIndexOfFold(text, search, fromIndex);
}
/**
 * Returns the UTF-16 code-unit index of the last folded occurrence of
 * `search`, or `-1`.
 *
 * @param text Input string.
 * @param search Substring to locate.
 * @param fromIndex Optional UTF-16 offset (defaults to `text.length`).
 * @returns Index of the last folded match, or `-1`.
 * @throws {TypeError} when `fromIndex` is defined and not a number.
 * @throws {RangeError} when `fromIndex` is `NaN` or a non-integer finite number.
 *
 * @example
 * ```ts
 * import { lastIndexOfFold } from "@neotales/strings/vael";
 *
 * lastIndexOfFold("foo FOO foo", "FOO", 7); // 4
 * ```
 */
export function lastIndexOfFold(text, search, fromIndex) {
    return jsLastIndexOfFold(text, search, fromIndex);
}
/**
 * Removes leading and trailing code points contained in `chars`.
 *
 * @param text Input string to trim.
 * @param chars Optional cutset of code points to strip from both ends.
 * @returns Trimmed string.
 * @throws {TypeError} when `text` is not a string, or `chars` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trim } from "@neotales/strings/vael";
 *
 * trim("--hello--", "-"); // "hello"
 * ```
 */
export function trim(text, chars) {
    validateTrimInput(text, chars);
    if (chars === undefined && vaelStrings !== undefined)
        return vaelStrings.trim(text);
    if (chars !== undefined && vaelStrings !== undefined)
        return vaelStrings.trim(text, chars);
    return jsTrim(text, chars);
}
/**
 * Removes leading code points contained in `chars`.
 *
 * @param text Input string to trim.
 * @param chars Optional cutset of code points to strip from the start.
 * @returns Trimmed string.
 * @throws {TypeError} when `text` is not a string, or `chars` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trimStart } from "@neotales/strings/vael";
 *
 * trimStart("///usr/bin", "/"); // "usr/bin"
 * ```
 */
export function trimStart(text, chars) {
    validateTrimInput(text, chars);
    if (chars === undefined && vaelStrings !== undefined)
        return vaelStrings.trimStart(text);
    if (chars !== undefined && vaelStrings !== undefined)
        return vaelStrings.trimStart(text, chars);
    return jsTrimStart(text, chars);
}
/**
 * Removes trailing code points contained in `chars`.
 *
 * @param text Input string to trim.
 * @param chars Optional cutset of code points to strip from the end.
 * @returns Trimmed string.
 * @throws {TypeError} when `text` is not a string, or `chars` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trimEnd } from "@neotales/strings/vael";
 *
 * trimEnd("hello!!!", "!"); // "hello"
 * ```
 */
export function trimEnd(text, chars) {
    validateTrimInput(text, chars);
    if (chars === undefined && vaelStrings !== undefined)
        return vaelStrings.trimEnd(text);
    if (chars !== undefined && vaelStrings !== undefined)
        return vaelStrings.trimEnd(text, chars);
    return jsTrimEnd(text, chars);
}
export { camelize } from "./camelize.js";
export { capitalize } from "./capitalize.js";
export { dasherize } from "./dasherize.js";
export { endsWith } from "./ends_with.js";
export { equal } from "./equal.js";
export { indexOf } from "./index_of.js";
export { inflect, pluralize, singularize } from "./inflect.js";
export { isEmpty, isNullOrEmpty } from "./is_empty.js";
export { isNull } from "./is_null.js";
export { isNullOrSpace } from "./is_space.js";
export { isSpace } from "./is_space.js";
export { isUndefined } from "./is_undefined.js";
export { lastIndexOf } from "./last_index_of.js";
export { pascalize } from "./pascalize.js";
export { split } from "./split.js";
export { startsWith } from "./starts_with.js";
export { StringBuilder } from "./string_builder.js";
export { titleize } from "./titleize.js";
export { toCharArray } from "./to_char_array.js";
export { toString } from "./to_char_array.js";
export { trimChar, trimEndChar, trimEndSlice, trimSlice, trimStartChar, trimStartSlice, } from "./trim.js";
export { underscore } from "./underscore.js";
