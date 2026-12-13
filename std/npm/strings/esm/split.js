/**
 * Split a string / Uint8Array (UTF-8) / Uint32Array (code points).
 */
import { codePointsToString, decodeUtf8 } from "@neotales/slices/utils";
export function split(str, separator, trim = false, limit) {
    if (str instanceof Uint8Array) {
        str = decodeUtf8(str);
    }
    if (str instanceof Uint32Array) {
        str = codePointsToString(str);
    }
    const result = str.split(separator, limit);
    if (trim) {
        return result.map((x) => x.trim()).filter((x) => x.length > 0);
    }
    return result;
}
