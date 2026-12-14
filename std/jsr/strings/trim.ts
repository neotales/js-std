/**
 * The trim module provides functions to trim characters from strings and
 * includes functions to trim leading, trailing, and both leading and
 * trailing characters.  JavaScript trim functions can only trim whitespace
 * and these functions are designed to trim any character.
 *
 * @module
 */

import { codePointsToString } from "@neotales/slices/utils";
import {
  trimChar as ogChar,
  trimEndChar as ogEndChar,
  trimEndSlice as ogEndSlice,
  trimSlice as ogSlice,
  trimStartChar as ogStartChar,
  trimStartSlice as ogStartSlice,
} from "@neotales/slices/trim";
import { type CharBuffer } from "@neotales/slices/utils";
import { vaelStrings, validateTrimInput } from "./_vael.ts";

/**
 * Trims the trailing character from the string.
 * @param value The string to trim.
 * @param suffix The character suffix to trim.
 * @returns The trimmed string.
  * @throws {RangeError} When `suffix` is not a valid Unicode code point.
 * @example
 * ```ts
 * import { trimEndChar } from "@neotales/strings/trim";
 * console.log(trimEndChar("hello!!!", 33)); // "hello"
 * ```
 */
export function trimEndChar(value: string, suffix: number): string {
  const r = ogEndChar(value, suffix);
  return codePointsToString(r);
}

/**
 * Trims the trailing characters from the string.
 * @param value The string to trim.
 * @param suffix The characters suffix to trim.
 * @returns The trimmed string.
  * @example
 * ```ts
 * import { trimEndSlice } from "@neotales/strings/trim";
 * console.log(trimEndSlice("hello!?!", "!?")); // "hello"
 * ```
 */
export function trimEndSlice(value: string, suffix: CharBuffer): string {
  const r = ogEndSlice(value, suffix);
  return codePointsToString(r);
}

/**
 * Trims the trailing characters from the string.
 * @param value The string to trim.
 * @param suffix The cutset of characters to strip from the end. If not
 * provided, all trailing whitespace characters are removed.
 * @returns The trimmed string.
 * @throws {TypeError} when `value` is not a string, or `suffix` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trimEnd } from "@neotales/strings";
 *
 * trimEnd("hello!!!", "!"); // "hello"
 * ```
 */
export function trimEnd(value: string, suffix?: string): string {
  validateTrimInput(value, suffix);
  if (vaelStrings !== undefined) return vaelStrings.trimEnd(value, suffix);
  if (suffix === undefined) {
    return value.trimEnd();
  }

  return trimEndSlice(value, suffix);
}

/**
 * Trims the leading character from the string.
 * @param value The string to trim.
 * @param prefix The character prefix to trim.
 * @returns The trimmed string.
  * @throws {RangeError} When `prefix` is not a valid Unicode code point.
 * @example
 * ```ts
 * import { trimStartChar } from "@neotales/strings/trim";
 * console.log(trimStartChar("...hello", 46)); // "hello"
 * ```
 */
export function trimStartChar(value: string, prefix: number): string {
  const r = ogStartChar(value, prefix);
  return codePointsToString(r);
}

/**
 * Trims the leading characters from the string.
 * @param value The string to trim.
 * @param prefix The characters prefix to trim.
 * @returns The trimmed string.
  * @example
 * ```ts
 * import { trimStartSlice } from "@neotales/strings/trim";
 * console.log(trimStartSlice("...hello", "...")); // "hello"
 * ```
 */
export function trimStartSlice(value: string, prefix: CharBuffer): string {
  const r = ogStartSlice(value, prefix);
  return codePointsToString(r);
}

/**
 * Trims the leading characters from the string.
 * @param value The string to trim.
 * @param prefix The cutset of characters to strip from the start. If not
 * provided, all leading whitespace characters are removed.
 * @returns The trimmed string.
 * @throws {TypeError} when `value` is not a string, or `prefix` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trimStart } from "@neotales/strings";
 *
 * trimStart("///usr/bin", "/"); // "usr/bin"
 * ```
 */
export function trimStart(value: string, prefix?: string): string {
  validateTrimInput(value, prefix);
  if (vaelStrings !== undefined) return vaelStrings.trimStart(value, prefix);
  if (prefix === undefined) {
    return value.trimStart();
  }

  return trimStartSlice(value, prefix);
}

/**
 * Trims the leading and trailing character from the string.
 * @param value The string to trim.
 * @param char The character to trim.
 * @returns The trimmed string.
  * @throws {RangeError} When `char` is not a valid Unicode code point.
 * @example
 * ```ts
 * import { trimChar } from "@neotales/strings/trim";
 * console.log(trimChar("...hello...", 46)); // "hello..."
 * ```
 */
export function trimChar(value: string, char: number): string {
  const r = ogChar(value, char);
  return codePointsToString(r);
}

/**
 * Trims the leading and trailing characters from the string.
 * @param value The string to trim.
 * @param chars The characters to trim.
 * @returns The trimmed string.
  * @example
 * ```ts
 * import { trimSlice } from "@neotales/strings/trim";
 * console.log(trimSlice("!?hello!?", "!?")); // "hello"
 * ```
 */
export function trimSlice(value: string, chars: CharBuffer): string {
  const r = ogSlice(value, chars);
  return codePointsToString(r);
}

/**
 * Trims the leading and trailing characters from the string.
 * @param value The string to trim.
 * @param chars The cutset of characters to strip from both ends. If not
 * provided, all leading and trailing whitespace characters are removed.
 * @returns The trimmed string.
 * @throws {TypeError} when `value` is not a string, or `chars` is defined and not a string.
 *
 * @example
 * ```ts
 * import { trim } from "@neotales/strings";
 *
 * trim("--hello--", "-"); // "hello"
 * ```
 */
export function trim(value: string, chars?: string): string {
  validateTrimInput(value, chars);
  if (vaelStrings !== undefined) return vaelStrings.trim(value, chars);
  if (chars === undefined) {
    return value.trim();
  }

  return trimSlice(value, chars);
}
