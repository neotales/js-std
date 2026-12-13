/**
 * Load dotenv values into the runtime environment.
 * @module
 */

import { expand } from "./expand.ts";
import { parse } from "./parse.ts";
import type { DotEnvDocument } from "./document.ts";
import { has, set } from "@neotales/env";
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
export function load(source: LoadSource, options?: LoadOptions): Record<string, string> {
  let record: Record<string, string>;
  if (typeof source === "string") {
    record = parse(source);
  } else if (typeof (source as DotEnvDocument).toObject === "function") {
    record = (source as DotEnvDocument).toObject();
  } else {
    record = source as Record<string, string>;
  }

  const expandOpt = options?.skipExpansion ? false : (options?.expand ?? true);
  const expanded = expandOpt === false
    ? { ...record }
    : expand(record, expandOpt === true ? undefined : expandOpt);

  const override = options?.override ?? (options?.skipExisting === false ? true : false);
  const applied: Record<string, string> = {};
  for (const key of Object.keys(expanded)) {
    if (!override && has(key)) continue;
    const value = expanded[key]!;
    set(key, value);
    if (key === "__proto__") {
      Object.defineProperty(applied, key, { value, enumerable: true, writable: true, configurable: true });
    } else {
      applied[key] = value;
    }
  }
  return applied;
}
