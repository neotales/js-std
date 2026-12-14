/**
 * Utiltity functions for working with character buffers.
 *
 * @module
 */

import { toLower as charToLower, toUpper as charToUpper } from "@neotales/chars";

/**
 * A contract for a type that can be used as a slice of characters.
 */
/** Chunk size for String.fromCodePoint spreads (4096 avoids stack overflow). */
export const CODE_POINT_CHUNK = 4096;

/** Convert code points (array-like / iterable) to string in chunks. */
export function codePointsToString(codePoints: ArrayLike<number>, start = 0, end?: number): string {
  const len = end ?? codePoints.length;
  let out = "";
  for (let i = start; i < len; i += CODE_POINT_CHUNK) {
    const chunk: number[] = [];
    const stop = Math.min(i + CODE_POINT_CHUNK, len);
    for (let j = i; j < stop; j++) chunk.push(codePoints[j]!);
    if (chunk.length) out += String.fromCodePoint(...chunk);
  }
  return out;
}

/** Decode UTF-8 bytes, using TextDecoder when available, else pure JS. */
export function decodeUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== "undefined") {
    return new TextDecoder().decode(bytes);
  }
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++]!;
    if (b0 < 0x80) { out += String.fromCharCode(b0); continue; }
    let cp = 0, cont = 0, min = 0;
    if (b0 >= 0xc2 && b0 <= 0xdf) { cp = b0 & 0x1f; cont = 1; min = 0x80; }
    else if (b0 >= 0xe0 && b0 <= 0xef) { cp = b0 & 0x0f; cont = 2; min = 0x800; }
    else if (b0 >= 0xf0 && b0 <= 0xf4) { cp = b0 & 0x07; cont = 3; min = 0x10000; }
    else { out += "\ufffd"; continue; }
    let ok = true;
    for (let k = 0; k < cont; k++) {
      const b = bytes[i];
      if (b === undefined || (b & 0xc0) !== 0x80) { ok = false; break; }
      i++; cp = (cp << 6) | (b & 0x3f);
    }
    if (!ok || cp < min || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) { out += "\ufffd"; continue; }
    out += String.fromCodePoint(cp);
  }
  return out;
}

/** Encode to UTF-8, using TextEncoder when available, else pure JS. */
export function encodeUtf8(value: string): Uint8Array {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(value);
  const bytes: number[] = [];
  for (const ch of value) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x80) bytes.push(cp);
    else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    else if (cp < 0x10000) bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    else bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  return new Uint8Array(bytes);
}

function isScalar(cp: number): boolean {
  return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff);
}
/** Safe case conversion for internal buffers that may hold lone surrogates. */
export function toLowerSafe(cp: number): number {
  return isScalar(cp) ? charToLower(cp) : cp;
}

/**
 * Safe upper-case conversion for internal buffers that may hold lone
 * surrogates.
 *
 * @param cp Unicode code point.
 * @returns Upper-case code point, or `cp` unchanged when not a scalar value.
 */
export function toUpperSafe(cp: number): number {
  return isScalar(cp) ? charToUpper(cp) : cp;
}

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
export function toCharArray(s: string): Uint32Array {
  const len = s.length;
  // Allocate max possible size (all BMP characters = s.length)
  // Actual size will be <= len since surrogate pairs reduce the count
  const result = new Uint32Array(len);
  let j = 0;

  for (let i = 0; i < len; i++) {
    const code = s.charCodeAt(i);
    // Check for high surrogate (0xD800-0xDBFF)
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < len) {
      const low = s.charCodeAt(i + 1);
      // Check for low surrogate (0xDC00-0xDFFF)
      if (low >= 0xdc00 && low <= 0xdfff) {
        // Combine surrogate pair into code point
        result[j++] = ((code - 0xd800) << 10) + (low - 0xdc00) + 0x10000;
        i++; // Skip the low surrogate
        continue;
      }
    }
    result[j++] = code;
  }

  // Return exact-sized array if we had surrogate pairs, otherwise return as-is
  return j < len ? result.slice(0, j) : result;
}

/**
 * Converts a CharBuffer to a string.
 * @param buffer The character buffer to convert.
 * @returns The string.
 */
export function toString(buffer: CharBuffer): string {
  if (typeof buffer === "string") return buffer;
  if (buffer instanceof Uint32Array) return codePointsToString(buffer);
  if (buffer instanceof Uint16Array) {
    let out = "";
    for (let i = 0; i < buffer.length; i += CODE_POINT_CHUNK) {
      const chunk: number[] = [];
      const stop = Math.min(i + CODE_POINT_CHUNK, buffer.length);
      for (let j = i; j < stop; j++) chunk.push(buffer[j]!);
      out += String.fromCharCode(...chunk);
    }
    return out;
  }
  if (buffer instanceof Uint8Array) return decodeUtf8(buffer);
  const codePoints = new Uint32Array(buffer.length);
  for (let i = 0; i < buffer.length; i++) codePoints[i] = buffer.at(i) ?? 0;
  return codePointsToString(codePoints);
}

/**
 * Converts a CharBuffer to a CharSliceLike interface.
 * @param buffer The character buffer to convert.
 * @returns The slice.
 */
export function toCharSliceLike(buffer: CharBuffer): CharSliceLike {
  if (typeof buffer === "string") {
    const buf = toCharArray(buffer);

    return {
      at(i: number): number | undefined {
        return buf.at(i);
      },
      length: buf.length,
    };
  }

  if (buffer instanceof Uint32Array) {
    return buffer;
  }

  if (buffer instanceof Uint16Array) {
    // Respect byteOffset/byteLength by iterating the view, not its buffer.
    let s = "";
    for (let i = 0; i < buffer.length; i += CODE_POINT_CHUNK) {
      const chunk: number[] = [];
      const stop = Math.min(i + CODE_POINT_CHUNK, buffer.length);
      for (let j = i; j < stop; j++) chunk.push(buffer[j]!);
      s += String.fromCharCode(...chunk);
    }
    return toCharArray(s);
  }

  if (buffer instanceof Uint8Array) {
    return toCharArray(decodeUtf8(buffer));
  }

  return buffer;
}
