// Copyright 2018-2025 the Deno authors. MIT license.
// This module is browser compatible.
/**
 * Test whether the given string is a glob.
 *
 * @example Usage
 * ```ts
 * import { isGlob } from "@neotales/path/is-glob";
 * import { ok as assert } from "node:assert/strict";
 *
 * assert(!isGlob("foo/bar/../baz"));
 * assert(isGlob("foo/*ar/../baz"));
 * ```
 *
 * @param str String to test.
 * @returns `true` if the given string is a glob, otherwise `false`
 */
export function isGlob(str) {
    const n = str.length;
    if (n === 0) {
        return false;
    }
    const lastCloseBracket = str.lastIndexOf("]");
    const lastCloseBrace = str.lastIndexOf("}");
    const lastCloseParen = str.lastIndexOf(")");
    const hasBracket = lastCloseBracket >= 0;
    const hasBrace = lastCloseBrace >= 0;
    const hasParen = lastCloseParen >= 0;
    // Cached next occurrence of each character that can start a glob match.
    // Occurrences are searched monotonically, so every character is scanned
    // at most once by the native searches across the whole call.
    let pBackslash = -1;
    let pStar = -1;
    let pQuestion = -1;
    let pBracket = hasBracket ? -1 : n;
    let pBrace = hasBrace ? -1 : n;
    let pAt = hasParen ? -1 : n;
    let pOpenParen = hasParen ? -1 : n;
    function nextSpecial(from) {
        if (pBackslash < from) {
            const found = str.indexOf("\\", from);
            pBackslash = found === -1 ? n : found;
        }
        let next = pBackslash;
        if (pStar < from) {
            const found = str.indexOf("*", from);
            pStar = found === -1 ? n : found;
        }
        if (pStar < next)
            next = pStar;
        if (pQuestion < from) {
            const found = str.indexOf("?", from);
            pQuestion = found === -1 ? n : found;
        }
        if (pQuestion < next)
            next = pQuestion;
        if (pBracket < from) {
            const found = str.indexOf("[", from);
            pBracket = found === -1 ? n : found;
        }
        if (pBracket < next)
            next = pBracket;
        if (pBrace < from) {
            const found = str.indexOf("{", from);
            pBrace = found === -1 ? n : found;
        }
        if (pBrace < next)
            next = pBrace;
        if (pAt < from) {
            const found = str.indexOf("@", from);
            pAt = found === -1 ? n : found;
        }
        if (pAt < next)
            next = pAt;
        if (pOpenParen < from) {
            const found = str.indexOf("(", from);
            pOpenParen = found === -1 ? n : found;
        }
        if (pOpenParen < next)
            next = pOpenParen;
        return next;
    }
    // Leads with `!` or an escape that resets the segment start.
    if (str[0] === "!") {
        return true;
    }
    // Cache for the first `\` or `)` at or after a monotonic query index.
    // The `(...|...)` scan issues strictly increasing queries, so every
    // character is scanned at most once across all lookups.
    let delimFrom = n + 1;
    let delimPos = n;
    let i = 0;
    while (i < n) {
        const ch = str[i];
        if (ch === "\\") {
            if (i + 1 < n) {
                const code = str.charCodeAt(i + 1);
                // `.` in the original escape pattern excludes line terminators.
                if (code !== 10 && code !== 13 && code !== 8232 && code !== 8233) {
                    let next = i + 2;
                    if (code === 123) {
                        if (lastCloseBrace >= next) {
                            next = str.indexOf("}", next) + 1;
                        }
                    }
                    else if (code === 40) {
                        if (lastCloseParen >= next) {
                            next = str.indexOf(")", next) + 1;
                        }
                    }
                    else if (code === 91) {
                        if (lastCloseBracket >= next) {
                            next = str.indexOf("]", next) + 1;
                        }
                    }
                    i = next;
                    if (i < n && str[i] === "!") {
                        return true;
                    }
                    continue;
                }
            }
            i = nextSpecial(i + 1);
            continue;
        }
        if (ch === "*" || ch === "?") {
            return true;
        }
        if (ch === "[") {
            if (lastCloseBracket >= i + 2) {
                let j = i + 1;
                while (j < n) {
                    const c = str[j];
                    if (c === "]") {
                        if (j > i + 1) {
                            return true;
                        }
                        break;
                    }
                    if (c === "[" || c === "\\") {
                        break;
                    }
                    j++;
                }
            }
        }
        else if (ch === "{") {
            if (lastCloseBrace >= i + 2) {
                let j = i + 1;
                while (j < n) {
                    const c = str[j];
                    if (c === "}") {
                        if (j > i + 1) {
                            return true;
                        }
                        break;
                    }
                    if (c === "{" || c === "\\") {
                        break;
                    }
                    j++;
                }
            }
        }
        else if (ch === "@" && lastCloseParen > i + 2) {
            if (i + 2 < n && str[i + 1] === "(" && str[i + 2] !== ")") {
                return true;
            }
        }
        else if (ch === "(") {
            let j = i + 1;
            while (j < n && str[j] !== "(" && str[j] !== "|") {
                j++;
            }
            if (j < n && str[j] === "|" && j > i + 1) {
                const rightStart = j + 1;
                if (rightStart < n && lastCloseParen > rightStart) {
                    let stop;
                    if (rightStart >= delimFrom && rightStart <= delimPos) {
                        stop = delimPos;
                    }
                    else {
                        stop = rightStart;
                        while (stop < n && str[stop] !== "\\" && str[stop] !== ")") {
                            stop++;
                        }
                        delimFrom = rightStart;
                        delimPos = stop;
                    }
                    if (stop > rightStart && stop < n && str[stop] === ")") {
                        return true;
                    }
                }
            }
        }
        i = nextSpecial(i + 1);
    }
    return false;
}
