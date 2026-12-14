// Copyright 2018-2025 the Deno authors. MIT license.
// This module is browser compatible.
const REG_EXP_ESCAPE_CHARS = [
    "!",
    "$",
    "(",
    ")",
    "*",
    "+",
    ".",
    "=",
    "?",
    "[",
    "\\",
    "^",
    "{",
    "|",
];
const RANGE_ESCAPE_CHARS = ["-", "\\", "]"];
const globCache = new Map();
const GLOB_CACHE_MAX = 128;
function cachedGlob(key, build) {
    const hit = globCache.get(key);
    if (hit)
        return hit;
    const value = build();
    if (globCache.size >= GLOB_CACHE_MAX) {
        const oldest = globCache.keys().next().value;
        if (oldest !== undefined)
            globCache.delete(oldest);
    }
    globCache.set(key, value);
    return value;
}
function findMatchingParen(s, openIndex) {
    let depth = 0;
    let inClass = false;
    for (let i = openIndex; i < s.length; i++) {
        const ch = s[i];
        if (ch === "\\") {
            i++;
            continue;
        }
        if (inClass) {
            if (ch === "]")
                inClass = false;
            continue;
        }
        if (ch === "[") {
            inClass = true;
            continue;
        }
        if (ch === "(")
            depth++;
        else if (ch === ")") {
            depth--;
            if (depth === 0)
                return i;
        }
    }
    return -1;
}
function mergeQuantifiers(outer, inner) {
    // Kleene-algebra merges for (outer (inner X)inner)outer
    if (outer === "@")
        return inner === "?" || inner === "*" ? "*" : "+";
    if (outer === "?")
        return inner === "?" ? "?" : "*";
    if (outer === "+" || outer === "*") {
        if (inner === "+" && outer === "+")
            return "+";
        if (inner === "*" || inner === "?" || outer === "*")
            return "*";
        return "+";
    }
    return outer;
}
function globToRegExpInternalBuild(c, glob, { extended = true, globstar: globstarOption = true, 
// os = osType,
caseInsensitive = false, } = {}) {
    if (glob === "") {
        return /(?!)/;
    }
    // Remove trailing separators.
    let newLength = glob.length;
    for (; newLength > 1 && c.seps.includes(glob[newLength - 1]); newLength--)
        ;
    glob = glob.slice(0, newLength);
    let regExpString = "";
    let prevWasGlobstar = false;
    // Terminates correctly. Trust that `j` is incremented every iteration.
    for (let j = 0; j < glob.length;) {
        let segment = "";
        const groupStack = [];
        const groupStart = () => segment.length;
        let inRange = false;
        let inEscape = false;
        let endsWithSep = false;
        let i = j;
        // Terminates with `i` at the non-inclusive end of the current segment.
        for (; i < glob.length && !(c.seps.includes(glob[i]) && groupStack.length === 0 && !inRange); i++) {
            if (inEscape) {
                inEscape = false;
                const escapeChars = (inRange ? RANGE_ESCAPE_CHARS : REG_EXP_ESCAPE_CHARS);
                segment += escapeChars.includes(glob[i]) ? `\\${glob[i]}` : glob[i];
                continue;
            }
            if (glob[i] === c.escapePrefix) {
                inEscape = true;
                continue;
            }
            if (glob[i] === "[") {
                if (!inRange) {
                    inRange = true;
                    segment += "[";
                    if (glob[i + 1] === "!") {
                        i++;
                        segment += "^";
                    }
                    else if (glob[i + 1] === "^") {
                        i++;
                        segment += "\\^";
                    }
                    continue;
                }
                else if (glob[i + 1] === ":") {
                    let k = i + 1;
                    let value = "";
                    while (glob[k + 1] !== undefined && glob[k + 1] !== ":") {
                        value += glob[k + 1];
                        k++;
                    }
                    if (glob[k + 1] === ":" && glob[k + 2] === "]") {
                        i = k + 2;
                        if (value === "alnum")
                            segment += "\\dA-Za-z";
                        else if (value === "alpha")
                            segment += "A-Za-z";
                        else if (value === "ascii")
                            segment += "\x00-\x7F";
                        else if (value === "blank")
                            segment += "\t ";
                        else if (value === "cntrl")
                            segment += "\x00-\x1F\x7F";
                        else if (value === "digit")
                            segment += "\\d";
                        else if (value === "graph")
                            segment += "\x21-\x7E";
                        else if (value === "lower")
                            segment += "a-z";
                        else if (value === "print")
                            segment += "\x20-\x7E";
                        else if (value === "punct") {
                            segment += "!\"#$%&'()*+,\\-./:;<=>?@[\\\\\\]^_‘{|}~";
                        }
                        else if (value === "space")
                            segment += "\\s\v";
                        else if (value === "upper")
                            segment += "A-Z";
                        else if (value === "word")
                            segment += "\\w";
                        else if (value === "xdigit")
                            segment += "\\dA-Fa-f";
                        continue;
                    }
                }
            }
            if (glob[i] === "]" && inRange) {
                inRange = false;
                segment += "]";
                continue;
            }
            if (inRange) {
                segment += glob[i] === "\\" ? "\\\\" : glob[i];
                continue;
            }
            if (glob[i] === ")" &&
                groupStack.length > 0 &&
                groupStack[groupStack.length - 1]?.type !== "BRACE") {
                const entry = groupStack.pop();
                const type = entry.type;
                let collapsed = false;
                if (type === "+" || type === "*" || type === "?" || type === "@") {
                    const innerContent = segment.slice(entry.start + 3);
                    if (innerContent.startsWith("(?:") && innerContent.length > 4) {
                        const closeIdx = findMatchingParen(innerContent, 0);
                        if (closeIdx !== -1 && closeIdx === innerContent.length - 2) {
                            const qInner = innerContent[innerContent.length - 1];
                            if (qInner === "+" || qInner === "*" || qInner === "?") {
                                const merged = mergeQuantifiers(type, qInner);
                                const groupOnly = innerContent.slice(0, closeIdx + 1);
                                segment = segment.slice(0, entry.start) + groupOnly + merged;
                                collapsed = true;
                            }
                        }
                    }
                }
                if (!collapsed) {
                    segment += ")";
                    if (type === "!") {
                        segment += c.wildcard;
                    }
                    else if (type !== "@") {
                        segment += type;
                    }
                }
                continue;
            }
            if (glob[i] === "|" &&
                groupStack.length > 0 &&
                groupStack[groupStack.length - 1]?.type !== "BRACE") {
                segment += "|";
                continue;
            }
            if (glob[i] === "+" && extended && glob[i + 1] === "(") {
                i++;
                groupStack.push({ type: "+", start: segment.length });
                segment += "(?:";
                continue;
            }
            if (glob[i] === "@" && extended && glob[i + 1] === "(") {
                i++;
                groupStack.push({ type: "@", start: segment.length });
                segment += "(?:";
                continue;
            }
            if (glob[i] === "?") {
                if (extended && glob[i + 1] === "(") {
                    i++;
                    groupStack.push({ type: "?", start: segment.length });
                    segment += "(?:";
                }
                else {
                    segment += ".";
                }
                continue;
            }
            if (glob[i] === "!" && extended && glob[i + 1] === "(") {
                i++;
                groupStack.push({ type: "!", start: segment.length });
                segment += "(?!";
                continue;
            }
            if (glob[i] === "{") {
                groupStack.push({ type: "BRACE", start: segment.length });
                segment += "(?:";
                continue;
            }
            if (glob[i] === "}" && groupStack[groupStack.length - 1]?.type === "BRACE") {
                groupStack.pop();
                segment += ")";
                continue;
            }
            if (glob[i] === "," && groupStack[groupStack.length - 1]?.type === "BRACE") {
                segment += "|";
                continue;
            }
            if (glob[i] === "*") {
                if (extended && glob[i + 1] === "(") {
                    i++;
                    groupStack.push({ type: "*", start: segment.length });
                    segment += "(?:";
                }
                else {
                    const prevChar = glob[i - 1];
                    let numStars = 1;
                    while (glob[i + 1] === "*") {
                        i++;
                        numStars++;
                    }
                    const nextChar = glob[i + 1];
                    if (globstarOption &&
                        numStars === 2 &&
                        [...c.seps, undefined].includes(prevChar) &&
                        [...c.seps, undefined].includes(nextChar)) {
                        if (!prevWasGlobstar)
                            segment += c.globstar;
                        endsWithSep = true;
                        prevWasGlobstar = true;
                    }
                    else {
                        segment += c.wildcard;
                    }
                }
                continue;
            }
            segment += REG_EXP_ESCAPE_CHARS.includes(glob[i])
                ? `\\${glob[i]}`
                : glob[i];
        }
        // Check for unclosed groups or a dangling backslash.
        if (groupStack.length > 0 || inRange || inEscape) {
            // Parse failure. Take all characters from this segment literally.
            segment = "";
            for (const character of glob.slice(j, i)) {
                segment += REG_EXP_ESCAPE_CHARS.includes(character)
                    ? `\\${character}`
                    : character;
                endsWithSep = false;
            }
        }
        regExpString += segment;
        if (!endsWithSep)
            prevWasGlobstar = false;
        if (!endsWithSep) {
            regExpString += i < glob.length ? c.sep : c.sepMaybe;
            endsWithSep = true;
        }
        // Terminates with `i` at the start of the next segment.
        while (c.seps.includes(glob[i]))
            i++;
        j = i;
    }
    regExpString = `^${regExpString}$`;
    return new RegExp(regExpString, caseInsensitive ? "i" : "");
}
export function globToRegExpInternal(c, glob, options = {}) {
    const key = `${c.sep}\u0000${c.globstar}\u0000${glob}\u0000${options.extended ?? true}\u0000${options.globstar ?? true}\u0000${options.caseInsensitive ?? false}`;
    return cachedGlob(key, () => globToRegExpInternalBuild(c, glob, options));
}
