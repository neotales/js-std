import type { GlobOptions } from "../_common/glob_to_reg_exp.js";
export type { GlobOptions };
/**
 * Normalizes a glob string.
 *
 * @param glob - The glob to normalize.
 * @param options - Glob options; only `globstar` is used.
 * @returns The normalized glob.
 * @throws {Error} When the glob contains invalid characters.
 * @throws {TypeError} When the glob is not a string or contains NUL bytes.
 *
 * @example
 * ```ts
 * import { normalizeGlob } from "@neotales/path/windows/normalize-glob";
 *
 * console.log(normalizeGlob("foo/bar/../baz")); // "foo/baz"
 * ```
 */
export declare function normalizeGlob(glob: string, options?: Pick<GlobOptions, "globstar">): string;
