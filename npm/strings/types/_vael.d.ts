/**
 * Bind-once resolution of the VaelJS `vael:strings` built-in module.
 *
 * The module is resolved exactly once when this file initializes. Callers use
 * {@linkcode vaelStrings} for string inputs and fall back to the pure-JS
 * implementation for character buffers or when the built-in is unavailable.
 *
 * @module
 */
/**
 * The subset of `vael:strings` used by this package.
 *
 * @internal
 */
export interface VaelStringsModule {
    equalFold(text: string, other: string): boolean;
    startsWithFold(text: string, prefix: string): boolean;
    endsWithFold(text: string, suffix: string): boolean;
    indexOfFold(text: string, search: string, fromIndex?: number): number;
    lastIndexOfFold(text: string, search: string, fromIndex?: number): number;
    trim(text: string, chars?: string): string;
    trimStart(text: string, chars?: string): string;
    trimEnd(text: string, chars?: string): string;
}
/**
 * The `vael:strings` module bound once at initialization, or `undefined` when
 * the runtime does not expose it.
 *
 * @internal
 */
export declare const vaelStrings: VaelStringsModule | undefined;
/**
 * Validates and normalizes a UTF-16 `fromIndex` argument against `text`.
 *
 * @param text Input string used for clamping.
 * @param fromIndex Caller-supplied index (may be `undefined`).
 * @param fallback Index used when `fromIndex` is `undefined`.
 * @returns Integer index clamped to `0..text.length`.
 * @throws {TypeError} when `fromIndex` is defined and not a number.
 * @throws {RangeError} when `fromIndex` is `NaN` or a non-integer finite number.
 * @internal
 */
export declare function normalizeFromIndex(text: string, fromIndex: unknown, fallback: number): number;
/**
 * Validates the input of `trim`, `trimStart`, and `trimEnd`.
 *
 * @param text Input string to trim.
 * @param chars Optional cutset string.
 * @throws {TypeError} when `text` is not a string, or `chars` is defined and not a string.
 * @internal
 */
export declare function validateTrimInput(text: unknown, chars: unknown): void;
