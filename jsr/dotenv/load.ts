/**
 * Load dotenv values into the runtime environment, matching `vael:dotenv`.
 *
 * @module
 */
import { expand, type ExpandOptions } from "./expand.ts";
import { parse } from "./parse.ts";
import type { DotenvDocument } from "./document.ts";
import { has, set } from "@neotales/env";
import { vaelDotenv } from "./_vael.ts";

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

function isDocument(value: unknown): value is DotenvDocument {
  return typeof value === "object" && value !== null &&
    typeof (value as { toObject?: unknown }).toObject === "function" &&
    typeof (value as { keys?: unknown }).keys === "function";
}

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
export function load(source: LoadSource, options?: LoadOptions): Record<string, string> {
  if (typeof source !== "string" && (typeof source !== "object" || source === null)) {
    throw new TypeError("Argument 'source' must be a string, record, or DotenvDocument.");
  }
  if (options !== undefined && (typeof options !== "object" || options === null || Array.isArray(options))) {
    throw new TypeError("Argument 'options' must be a plain object.");
  }

  const override = options?.override ?? (options?.skipExisting === false ? true : false);
  const expandOption = options?.skipExpansion === true
    ? false
    : (options?.expand ?? true);

  if (vaelDotenv !== undefined) {
    const nativeOptions: Record<string, unknown> = { override };
    if (expandOption === false) nativeOptions.expand = false;
    else if (expandOption !== true) nativeOptions.expand = expandOption;
    const nativeSource: unknown = isDocument(source) ? source.toObject() : source;
    return vaelDotenv.load(nativeSource, nativeOptions);
  }

  let record: Record<string, string>;
  if (typeof source === "string") {
    record = parse(source);
  } else if (isDocument(source)) {
    record = source.toObject();
  } else {
    record = source as Record<string, string>;
  }
  for (const [key, value] of Object.entries(record)) {
    if (typeof value !== "string") {
      throw new TypeError(`Value for dotenv key ${JSON.stringify(key)} must be a string.`);
    }
  }

  const expanded = expandOption === false
    ? { ...record }
    : expand(record, expandOption === true ? undefined : expandOption);

  for (const key of Object.keys(expanded)) {
    if (!override && has(key)) continue;
    set(key, expanded[key]!);
  }
  return expanded;
}
