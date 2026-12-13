/**
 * The `stringify` module provides functionality to convert an object of environment variables
 * into a dotenv-formatted string representation.
 *
 * @module
 */

import { StringBuilder } from "@neotales/strings";
import { EOL } from "./globals.ts";
import { assertValidKey, quoteValue } from "./quote_value.ts";

export interface StringifyOptions {
  onlyLineFeed?: boolean;
}

export function stringify(env: Record<string, string | undefined>, options?: StringifyOptions): string {
  const sb = new StringBuilder();
  let i = 0;
  const o = options ?? {};
  const nl = o.onlyLineFeed ? "\n" : EOL;
  for (const key of Object.keys(env)) {
    const raw = env[key];
    if (raw === undefined) continue;
    assertValidKey(key);
    if (i > 0) sb.append(nl);
    sb.append(key).append("=").append(quoteValue(String(raw)));
    i++;
  }
  return sb.toString();
}
