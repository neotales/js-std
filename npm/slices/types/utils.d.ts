/**
 * Utiltity functions for working with character buffers.
 *
 * @module
 */
/**
 * A contract for a type that can be used as a slice of characters.
 */
/** Chunk size for String.fromCodePoint spreads (4096 avoids stack overflow). */
export declare const CODE_POINT_CHUNK = 4096;
/**
 * Convert code points (array-like / iterable) to string in chunks.
 *
 * @param codePoints - The code points to convert.
 * @param start - Optional start index.
 * @param end - Optional end index (exclusive).
 * @returns The converted string.
 * @throws {RangeError} When a code point is outside `0..0x10FFFF`.
 *
 * @example
 * ```ts
 * import { codePointsToString } from "@neotales/slices/utils";
 *
 * console.log(codePointsToString([72, 105])); // "Hi"
 * ```
 */
export declare function codePointsToString(codePoints: ArrayLike<number>, start?: number, end?: number): string;
/**
 * Decode UTF-8 bytes, using TextDecoder when available, else pure JS.
 *
 * @param bytes - The bytes to decode.
 * @returns The decoded string.
 *
 * @example
 * ```ts
 * import { decodeUtf8 } from "@neotales/slices/utils";
 *
 * console.log(decodeUtf8(new Uint8Array([72, 105]))); // "Hi"
 * ```
 */
export declare function decodeUtf8(bytes: Uint8Array): string;
/**
 * Encode to UTF-8, using TextEncoder when available, else pure JS.
 *
 * @param value - The string to encode.
 * @returns The UTF-8 bytes.
 *
 * @example
 * ```ts
 * import { encodeUtf8 } from "@neotales/slices/utils";
 *
 * console.log(encodeUtf8("Hi")); // Uint8Array [72, 105]
 * ```
 */
export declare function encodeUtf8(value: string): Uint8Array;
/**
 * Safe case conversion for internal buffers that may hold lone surrogates.
 *
 * @param cp - Unicode code point.
 * @returns Lower-case code point, or `cp` unchanged when not a scalar value.
 * @example
 * ```ts
 * import { toLowerSafe } from "@neotales/slices/utils";
 * console.log(toLowerSafe(65)); // 97
 * ```
 */
export declare function toLowerSafe(cp: number): number;
/**
 * Safe upper-case conversion for internal buffers that may hold lone
 * surrogates.
 *
 * @param cp Unicode code point.
 * @returns Upper-case code point, or `cp` unchanged when not a scalar value.
  * @example
 * ```ts
 * import { toUpperSafe } from "@neotales/slices/utils";
 * console.log(toUpperSafe(97)); // 65
 * ```
 */
export declare function toUpperSafe(cp: number): number;
/** Minimal indexed character-sequence contract. */
export interface CharSliceLike {
    /**
     * Read the code point at `index`.
     *
     * @param index Zero-based index.
     * @returns Code point or `undefined`.
      * @example
   * ```ts
   * import { toCharSliceLike } from "@neotales/slices/utils";
   * console.log(toCharSliceLike("Hi").at(0)); // 72
   * ```
   */
    at(index: number): number | undefined;
    /** Number of code points in the sequence. */
    length: number;
}
/**
 * A contract for a type that can be used as a sequence of characters.
 */
export interface CharSequence extends CharSliceLike {
    /**
     * Return a nested sequence over `[start, end)`.
     *
     * @param start Inclusive start index (default `0`).
     * @param end Exclusive end index (default length).
     * @returns Nested character sequence.
      * @example
   * ```ts
   * import { CharSlice } from "@neotales/slices/char-slice";
   * console.log(CharSlice.fromString("hello").slice(0, 2).toString()); // "he"
   * ```
   */
    slice(start: number, end?: number): CharSequence;
}
/**
 * A contract for a type that can be used as a buffer of characters
 * such as a string, Uint32Array, Uint16Array, Uint8Array, or CharSequence.
 */
export type CharBuffer = string | Uint32Array | Uint16Array | Uint8Array | CharSequence;
/**
 * Converts a string to a Uint32Array of characters.
 * Each element represents a Unicode code point, properly handling
 * characters outside the BMP (like emoji) that use surrogate pairs.
 * @param s The string to convert.
 * @returns The Uint32Array of characters (code points)
  * @example
 * ```ts
 * import { toCharArray } from "@neotales/slices/utils";
 * console.log(toCharArray("Hi")); // Uint32Array [72, 105]
 * ```
 */
export declare function toCharArray(s: string): Uint32Array;
/**
 * Converts a CharBuffer to a string.
 * @param buffer The character buffer to convert.
 * @returns The string.
  * @example
 * ```ts
 * import { toString } from "@neotales/slices/utils";
 * console.log(toString("Hi")); // "Hi"
 * ```
 */
export declare function toString(buffer: CharBuffer): string;
/**
 * Converts a CharBuffer to a CharSliceLike interface.
 * @param buffer The character buffer to convert.
 * @returns The slice.
  * @example
 * ```ts
 * import { toCharSliceLike } from "@neotales/slices/utils";
 * console.log(toCharSliceLike("Hi").at(1)); // 105
 * ```
 */
export declare function toCharSliceLike(buffer: CharBuffer): CharSliceLike;
