/**
 * The is-undefined module provides functions to check if a string is undefined.
 *
 * @module
 */

/**
 * Determines whether the string is undefined.
 * @param s The string to check.
 * @returns `true` if the string is undefined; otherwise, `false`.
  * @example
 * ```ts
 * import { isUndefined } from "@neotales/strings/is-undefined";
 * console.log(isUndefined(undefined)); // true
 * console.log(isUndefined("x")); // false
 * ```
 */
export function isUndefined(s: string | undefined): s is undefined {
  return s === undefined;
}
