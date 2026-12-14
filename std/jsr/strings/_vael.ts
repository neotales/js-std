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

type VaelHost = {
  Vael?: { getBuiltInModule?: (specifier: string) => unknown };
};

function resolveVaelStrings(): VaelStringsModule | undefined {
  const host: VaelHost = globalThis as VaelHost;
  const accessor: ((specifier: string) => unknown) | undefined =
    typeof host.Vael?.getBuiltInModule === "function"
      ? (specifier: string): unknown => {
        try {
          return host.Vael!.getBuiltInModule!(specifier);
        } catch {
          return undefined;
        }
      }
      : undefined;
  if (accessor === undefined) return undefined;
  // H-9: once the Vael accessor exists its result is final (including denial).
  // Never fall back to `process.getBuiltinModule` for a `vael:*` specifier.
  const module: unknown = accessor("vael:strings");
  return typeof module === "object" && module !== null ? (module as VaelStringsModule) : undefined;
}

/**
 * The `vael:strings` module bound once at initialization, or `undefined` when
 * the runtime does not expose it.
 *
 * @internal
 */
export const vaelStrings: VaelStringsModule | undefined = resolveVaelStrings();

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
export function normalizeFromIndex(text: string, fromIndex: unknown, fallback: number): number {
  if (fromIndex === undefined) return Math.min(fallback, text.length);
  if (typeof fromIndex !== "number") {
    throw new TypeError("Argument 'fromIndex' must be a number.");
  }
  if (Number.isNaN(fromIndex)) {
    throw new RangeError("Argument 'fromIndex' must not be NaN.");
  }
  if (Number.isFinite(fromIndex) && !Number.isInteger(fromIndex)) {
    throw new RangeError("Argument 'fromIndex' must be an integer.");
  }
  if (fromIndex === Number.POSITIVE_INFINITY) return text.length;
  if (fromIndex === Number.NEGATIVE_INFINITY) return 0;
  if (fromIndex < 0) return 0;
  if (fromIndex > text.length) return text.length;
  return fromIndex;
}

/**
 * Validates the input of `trim`, `trimStart`, and `trimEnd`.
 *
 * @param text Input string to trim.
 * @param chars Optional cutset string.
 * @throws {TypeError} when `text` is not a string, or `chars` is defined and not a string.
 * @internal
 */
export function validateTrimInput(text: unknown, chars: unknown): void {
  if (typeof text !== "string") {
    throw new TypeError("Argument 'text' must be a string.");
  }
  if (chars !== undefined && typeof chars !== "string") {
    throw new TypeError("Argument 'chars' must be a string.");
  }
}
