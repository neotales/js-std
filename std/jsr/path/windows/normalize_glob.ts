// Copyright 2018-2025 the Deno authors. MIT license.
// This module is browser compatible.

import type { GlobOptions } from "../_common/glob_to_reg_exp.ts";
import { normalize } from "./normalize.ts";

export type { GlobOptions };

export function normalizeGlob(glob: string, options: Pick<GlobOptions, "globstar"> = {}): string {
  const { globstar = false }: GlobOptions = options;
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
    if (parts[i] === ".." && parts[i - 1] === "**") parts[i] = "\uE000NEOTALESDOTDOT\uE001";
  }
  return normalize(parts.join("\\")).replace(/\uE000NEOTALESDOTDOT\uE001/g, "..");
}
