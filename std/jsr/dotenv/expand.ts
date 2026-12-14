/**
 * Expand variable references inside a record, matching `vael:dotenv`.
 *
 * @module
 */
import { expand as substitute, get } from "@neotales/env";
import type { CommandsOptions, SubstitutionOptions } from "@neotales/env/expand";
export type { CommandsOptions } from "@neotales/env/expand";
import { vaelDotenv } from "./_vael.ts";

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

function setOwn(record: Record<string, string>, key: string, value: string): void {
  if (key === "__proto__") {
    Object.defineProperty(record, key, { value, enumerable: true, writable: true, configurable: true });
  } else {
    record[key] = value;
  }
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
export function expand(
  source: Record<string, string>,
  options?: ExpandOptions,
): Record<string, string> {
  if (typeof source !== "object" || source === null || Array.isArray(source)) {
    throw new TypeError("Argument 'source' must be a plain object of string values.");
  }
  if (options !== undefined && (typeof options !== "object" || options === null || Array.isArray(options))) {
    throw new TypeError("Argument 'options' must be a plain object.");
  }
  for (const [key, value] of Object.entries(source)) {
    if (typeof value !== "string") {
      throw new TypeError(`Value for dotenv key ${JSON.stringify(key)} must be a string.`);
    }
  }

  const windows = options?.windowsVariables ?? options?.windowsExpansion ?? false;
  const assignment = options?.unixAssignment ?? options?.variableAssignment ?? true;

  if (vaelDotenv !== undefined) {
    const nativeOptions: Record<string, unknown> = {
      windowsVariables: windows,
      unixAssignment: assignment,
    };
    if (options?.get !== undefined) nativeOptions.get = options.get;
    if (options?.set !== undefined) nativeOptions.set = options.set;
    if (options?.commands !== undefined) nativeOptions.commands = options.commands;
    return vaelDotenv.expand(source, nativeOptions);
  }

  const map: Record<string, string> = {};
  const substitution: SubstitutionOptions = {
    windowsExpansion: windows,
    variableAssignment: assignment,
    ...(options?.commands !== undefined ? { commands: options.commands } : {}),
    get: options?.get ?? ((key: string): string | undefined => {
      if (Object.hasOwn(map, key)) return map[key];
      return get(key);
    }),
    set: options?.set ?? ((key: string, value: string): void => {
      setOwn(map, key, value);
    }),
  };

  for (const key of Object.keys(source)) {
    setOwn(map, key, substitute(source[key]!, substitution));
  }
  return map;
}
