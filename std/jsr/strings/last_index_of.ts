/**
 * Last index-of for strings: returns UTF-16 code-unit indices.
 * @module
 */
import { lastIndexOf as og, lastIndexOfFold as ogFold } from "@neotales/slices/last-index-of";
import type { CharBuffer } from "@neotales/slices/utils";

function cpToUtf16(value: string, cpIndex: number): number {
  let utf16 = 0; let cp = 0;
  for (const ch of value) { if (cp >= cpIndex) break; utf16 += ch.length; cp++; }
  return utf16;
}
function utf16ToCp(value: string, utf16Index: number): number {
  if (!Number.isFinite(utf16Index)) return Number.POSITIVE_INFINITY;
  let utf16 = 0; let cp = 0;
  for (const ch of value) { if (utf16 >= utf16Index) break; utf16 += ch.length; cp++; }
  return cp;
}

export function lastIndexOf(value: string, chars: CharBuffer, index = Number.POSITIVE_INFINITY): number {
  const cpIndex = utf16ToCp(value, index);
  const r = og(value, chars, cpIndex);
  return r === -1 ? -1 : cpToUtf16(value, r);
}
export function lastIndexOfFold(value: string, chars: CharBuffer, index = Number.POSITIVE_INFINITY): number {
  const cpIndex = utf16ToCp(value, index);
  const r = ogFold(value, chars, cpIndex);
  return r === -1 ? -1 : cpToUtf16(value, r);
}
