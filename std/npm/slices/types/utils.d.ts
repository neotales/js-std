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
/** Convert code points (array-like / iterable) to string in chunks. */
export declare function codePointsToString(codePoints: ArrayLike<number>, start?: number, end?: number): string;
/** Decode UTF-8 bytes, using TextDecoder when available, else pure JS. */
export declare function decodeUtf8(bytes: Uint8Array): string;
/** Encode to UTF-8, using TextEncoder when available, else pure JS. */
export declare function encodeUtf8(value: string): Uint8Array;
/** Safe case conversion for internal buffers that may hold lone surrogates. */
export declare function toLowerSafe(cp: number): number;
/**
 * Safe upper-case conversion for internal buffers that may hold lone
 * surrogates.
 *
 * @param cp Unicode code point.
 * @returns Upper-case code point, or `cp` unchanged when not a scalar value.
 */
export declare function toUpperSafe(cp: number): number;
/** Minimal indexed character-sequence contract. */
export interface CharSliceLike {
    /**
     * Read the code point at `index`.
     *
     * @param index Zero-based index.
     * @returns Code point or `undefined`.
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
 */
export declare function toCharArray(s: string): Uint32Array;
/**
 * Converts a CharBuffer to a string.
 * @param buffer The character buffer to convert.
 * @returns The string.
 */
export declare function toString(buffer: CharBuffer): string;
/**
 * Converts a CharBuffer to a CharSliceLike interface.
 * @param buffer The character buffer to convert.
 * @returns The slice.
 */
export declare function toCharSliceLike(buffer: CharBuffer): CharSliceLike;
