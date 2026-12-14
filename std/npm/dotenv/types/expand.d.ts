/**
 * Expand variable references inside a record, matching `vael:dotenv`.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import type { CommandsOptions } from "@neotales/env/expand";
export type { CommandsOptions } from "@neotales/env/expand";
/**
 * Options accepted by {@linkcode expand}.
 *
 * Both `vael:env` spellings (`windowsVariables`, `unixAssignment`) and the
 * compatible legacy spellings (`windowsExpansion`, `variableAssignment`) are
 * accepted.
 */
export interface ExpandOptions {
    /** Custom variable lookup replacing host/environment reads. */
    get?: (key: string) => string | undefined;
    /** Custom assignment callback used by `${VAR:=default}` and `${VAR=default}`. */
    set?: (key: string, value: string) => void;
    /** Enable `%VAR%` Windows-style expansion (default: `false`). */
    windowsVariables?: boolean;
    /** Enable `${VAR:=default}` / `${VAR=default}` assignment (default: `true`). */
    unixAssignment?: boolean;
    /**
     * Legacy alias for `windowsVariables`.
     * @deprecated Use `windowsVariables`.
     */
    windowsExpansion?: boolean;
    /**
     * Legacy alias for `unixAssignment`.
     * @deprecated Use `unixAssignment`.
     */
    variableAssignment?: boolean;
    /** Enable `$(command)` substitution (default: `false`). */
    commands?: boolean | CommandsOptions | Array<string | string[]>;
}
/**
 * Expands environment variable references within a source record.
 *
 * Supports bash-style `${VAR}`, `${VAR:-default}`, `${VAR:=default}`,
 * `${VAR:?error}`, optional `%VAR%` Windows expansion, and optional command
 * substitution.
 *
 * @param source Record whose values may contain variable references.
 * @param options Optional expansion options.
 * @returns New record with references expanded in insertion order.
 * @throws {TypeError} when `source` is not a plain object of strings or `options` is invalid.
 *
 * @example
 * ```ts
 * import { expand } from "@neotales/dotenv";
 *
 * const out = expand({ HOST: "localhost", URL: "http://${HOST}:8080" });
 * console.log(out.URL); // "http://localhost:8080"
 * ```
 */
export declare function expand(source: Record<string, string>, options?: ExpandOptions): Record<string, string>;
