/**
 * Index-of for strings: returns UTF-16 code-unit indices (like String.prototype.indexOf).
 * @module
 */
import { indexOf as og, indexOfFold as ogFold } from "@neotales/slices/index-of";
function cpToUtf16(value, cpIndex) {
    let utf16 = 0;
    let cp = 0;
    for (const ch of value) {
        if (cp >= cpIndex)
            break;
        utf16 += ch.length;
        cp++;
    }
    return utf16;
}
function utf16ToCp(value, utf16Index) {
    let utf16 = 0;
    let cp = 0;
    for (const ch of value) {
        if (utf16 >= utf16Index)
            break;
        utf16 += ch.length;
        cp++;
    }
    return cp;
}
export function indexOfFold(value, chars, index = 0) {
    const cpIndex = utf16ToCp(value, index < 0 ? 0 : index);
    const r = ogFold(value, chars, cpIndex);
    return r === -1 ? -1 : cpToUtf16(value, r);
}
export function indexOf(value, chars, index = 0) {
    const cpIndex = utf16ToCp(value, index < 0 ? 0 : index);
    const r = og(value, chars, cpIndex);
    return r === -1 ? -1 : cpToUtf16(value, r);
}
