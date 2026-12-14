/**
 * Load dotenv values into the runtime environment, matching `vael:dotenv`.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { type ExpandOptions } from "./expand.js";
import type { DotenvDocument } from "./document.js";
/**
 * Options for loading environment variables.
 */
export interface LoadOptions {
    /**
     * Overwrite existing variables when `true` (default: `false`).
     * @default false
     */
    override?: boolean;
    /**
     * Expand interpolated values before loading (default: `true`), or pass
     * explicit expansion options.
     * @default true
     */
    expand?: boolean | ExpandOptions;
    /**
     * Legacy alias for `override: false`.
     * @deprecated Use `override`.
     */
    skipExisting?: boolean;
    /**
     * Legacy alias for `expand: false`.
     * @deprecated Use `expand: false`.
     */
    skipExpansion?: boolean;
}
/**
 * Source accepted by {@linkcode load}: raw dotenv text, a record, or a
 * `DotenvDocument`.
 */
export type LoadSource = string | Record<string, string> | DotenvDocument;
/**
 * Parse (if string), expand (unless disabled), and load variables into the
 * environment, honoring `override` (default `false`).
 *
 * @param source Raw dotenv text, plain record, or `DotenvDocument`.
 * @param options Optional load and expansion options.
 * @returns Loaded (and expanded) key-value record.
 * @throws {TypeError} on invalid `source` or `options`.
 *
 * @example
 * ```ts
 * import { load } from "@neotales/dotenv";
 *
 * const applied = load("APP_NAME=vael\nAPP_URL=https://${APP_NAME}.dev\n");
 * console.log(applied.APP_URL); // "https://vael.dev"
 * ```
 */
export declare function load(source: LoadSource, options?: LoadOptions): Record<string, string>;
