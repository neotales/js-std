/**
 * Load dotenv values into the runtime environment.
 * @module
 */
import "./_dnt.polyfills.js";
import type { DotEnvDocument } from "./document.js";
import type { SubstitutionOptions } from "@neotales/env/expand";
/**
 * Options for loading environment variables.
 */
export interface LoadOptions {
    /**
     * If `true`, existing variables are overwritten. Defaults to `false`:
     * loading never clobbers a variable that is already set unless asked.
     * @default false
     */
    override?: boolean;
    /**
     * Expand variable references before setting. `true` (default), `false` to
     * skip, or an options object forwarded to expansion.
     * @default true
     */
    expand?: boolean | SubstitutionOptions;
    /** @deprecated Use `override: false` (the new default) or `override: true`. */
    skipExisting?: boolean;
    /** @deprecated Use `expand: false`. */
    skipExpansion?: boolean;
}
export type LoadSource = string | Record<string, string> | DotEnvDocument;
/**
 * Loads variables into the environment and returns the record actually applied.
 * Existing variables are preserved unless `override: true` (or legacy
 * `skipExisting: false` is passed explicitly).
 */
export declare function load(source: LoadSource, options?: LoadOptions): Record<string, string>;
