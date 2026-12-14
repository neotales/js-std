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
 */
export declare function split(str: string | Uint8Array | Uint32Array, separator: string | RegExp, trim?: boolean, limit?: number): string[];
