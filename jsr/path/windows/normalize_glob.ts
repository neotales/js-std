// Copyright 2018-2025 the Deno authors. MIT license.
// This module is browser compatible.

import type { GlobOptions } from "../_common/glob_to_reg_exp.ts";
import { normalize } from "./normalize.ts";

export type { GlobOptions };

/**
 * Normalizes a glob string.
 *
 * @param glob - The glob to normalize.
 * @param options - Glob options; only `globstar` is used.
 * @returns The normalized glob.
 * @throws {Error} When the glob contains NUL bytes or other invalid characters.
 * @throws {TypeError} When the glob is not a string.
 *
 * @example
 * ```ts
 * import { normalizeGlob } from "@neotales/path/windows/normalize-glob";
 *
 * console.log(normalizeGlob("foo/bar/../baz")); // "foo/baz"
 * ```
 */
export function normalizeGlob(glob: string, options: Pick<GlobOptions, "globstar"> = {}): string {
  const { globstar = false }: GlobOptions = options;
  if (typeof glob !== "string") throw new TypeError("Argument 'glob' must be a string.");
  if (glob.includes("\0") || glob.includes("\uE000NEOTALESDOTDOT\uE001")) {
    throw new Error(`Glob contains invalid characters: "${glob}"`);
  }
  if (!globstar) {
    return normalize(glob);
  }
  const parts: string[] = [];
  let cur = "";
  for (const ch of glob) {
    if (ch === "/" || ch === "\\") { parts.push(cur); cur = ""; } else cur += ch;
  }
  parts.push(cur);
  for (let i = 1; i < parts.length; i++) {
    // Protect a run of `..` segments immediately after `**` (including a
    // chain such as `**/../..`) so normalize() cannot pop a level. Only a
    // `..` whose predecessor is a literal `**` or an already-protected `..`
    // qualifies; a later `..` still collapses an ordinary segment.
    if (
      parts[i] === ".." &&
      (parts[i - 1] === "**" || parts[i - 1] === "\uE000NEOTALESDOTDOT\uE001")
    ) {
      parts[i] = "\uE000NEOTALESDOTDOT\uE001";
    }
  }
  return normalize(parts.join("\\")).replace(/\uE000NEOTALESDOTDOT\uE001/g, "..");
}
