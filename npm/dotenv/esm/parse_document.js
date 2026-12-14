/**
 * Source-preserving dotenv parsing into a {@linkcode DotenvDocument}.
 *
 * Mirrors `vael:dotenv` `parseDocument`: blank lines, comments, inline
 * comments, single/double/raw quoting, `export ` prefixes, multiline quoted
 * values, one-based spans, and recoverable invalid lines.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { assignmentNode, DotenvDocument } from "./document.js";
import { vaelDotenv } from "./_vael.js";
function isSpaceOrTab(char) {
    return char === " " || char === "\t";
}
function findLineEnd(content, from) {
    for (let i = from; i < content.length; i++) {
        const char = content[i];
        if (char === "\n" || char === "\r")
            return i;
    }
    return content.length;
}
function advanceNewline(content, index) {
    if (content[index] === "\r" && content[index + 1] === "\n")
        return index + 2;
    return index + 1;
}
function spanFor(content, start, end, line) {
    let lastBreak = content.lastIndexOf("\n", end - 1);
    if (lastBreak < start)
        lastBreak = content.lastIndexOf("\r", end - 1);
    const endLine = lastBreak < start ? line : line + countLines(content, start, end);
    const lastLineStart = lastBreak < start ? start : lastBreak + 1;
    let endColumn = end - lastLineStart + 1;
    if (end > lastLineStart && content[end - 1] === "\r")
        endColumn--;
    return { line, column: 1, endLine, endColumn };
}
function countLines(content, start, end) {
    let lines = 0;
    for (let i = start; i < end; i++) {
        if (content[i] === "\n")
            lines++;
        else if (content[i] === "\r") {
            lines++;
            if (content[i + 1] === "\n")
                i++;
        }
    }
    return lines;
}
function hexValue(char) {
    if (char === undefined)
        return -1;
    const code = char.charCodeAt(0);
    if (code >= 48 && code <= 57)
        return code - 48;
    if (code >= 65 && code <= 70)
        return code - 55;
    if (code >= 97 && code <= 102)
        return code - 87;
    return -1;
}
function readHex(content, index, count) {
    let value = 0;
    for (let i = 0; i < count; i++) {
        const digit = hexValue(content[index + i]);
        if (digit < 0)
            return undefined;
        value = value * 16 + digit;
    }
    return { value, next: index + count };
}
function unescapeDouble(content, raw) {
    let out = "";
    for (let i = 0; i < raw.length; i++) {
        const char = raw[i];
        if (char !== "\\") {
            out += char;
            continue;
        }
        const next = raw[i + 1];
        if (next === undefined) {
            out += "\\";
            continue;
        }
        switch (next) {
            case "n":
                out += "\n";
                i++;
                continue;
            case "r":
                out += "\r";
                i++;
                continue;
            case "t":
                out += "\t";
                i++;
                continue;
            case "b":
                out += "\b";
                i++;
                continue;
            case "\\":
                out += "\\";
                i++;
                continue;
            case '"':
                out += '"';
                i++;
                continue;
            case "`":
                out += "`";
                i++;
                continue;
            case "'":
                out += "'";
                i++;
                continue;
            case "u": {
                const hex = readHex(raw, i + 2, 4);
                if (hex !== undefined) {
                    out += String.fromCodePoint(hex.value);
                    i = hex.next - 1;
                    continue;
                }
                out += "\\u";
                i++;
                continue;
            }
            case "U": {
                const hex = readHex(raw, i + 2, 8);
                if (hex !== undefined && hex.value <= 0x10ffff) {
                    out += String.fromCodePoint(hex.value);
                    i = hex.next - 1;
                    continue;
                }
                out += "\\U";
                i++;
                continue;
            }
            default:
                out += `\\${next}`;
                i++;
                continue;
        }
    }
    return out;
}
function unescapeSingle(raw) {
    let out = "";
    for (let i = 0; i < raw.length; i++) {
        const char = raw[i];
        if (char !== "\\") {
            out += char;
            continue;
        }
        const next = raw[i + 1];
        if (next === "\\" || next === "'") {
            out += next;
            i++;
            continue;
        }
        out += char;
    }
    return out;
}
/**
 * Parses dotenv `content` into a source-preserving `DotenvDocument`.
 *
 * @param content Raw dotenv text.
 * @returns Parsed `DotenvDocument`.
 * @throws {TypeError} when `content` is not a string.
 *
 * @example
 * ```ts
 * import { parseDocument } from "@neotales/dotenv";
 *
 * const doc = parseDocument("# config\nPORT=8080\n");
 * console.log(doc.get("PORT")); // "8080"
 * ```
 */
export function parseDocument(content) {
    if (typeof content !== "string")
        throw new TypeError("Argument 'content' must be a string.");
    if (vaelDotenv !== undefined) {
        const native = vaelDotenv.parseDocument(content);
        if (native && typeof native.nodes === "function") {
            const doc = new DotenvDocument().setSource(typeof native.source === "string" ? native.source : content);
            for (const node of native.nodes())
                doc.pushNode(node);
            return doc;
        }
    }
    return parseDocumentJs(content);
}
function parseDocumentJs(content) {
    const doc = new DotenvDocument().setSource(content);
    const push = (node) => doc.pushNode(node);
    const len = content.length;
    let index = 0;
    let line = 1;
    while (index < len) {
        const lineStart = index;
        let cursor = index;
        while (cursor < len && isSpaceOrTab(content[cursor]))
            cursor++;
        if (cursor >= len) {
            push({ kind: "blank", span: spanFor(content, lineStart, len, line) });
            break;
        }
        const first = content[cursor];
        if (first === "\n" || first === "\r") {
            push({ kind: "blank", span: spanFor(content, lineStart, cursor, line) });
            index = advanceNewline(content, index);
            line++;
            continue;
        }
        if (first === "#") {
            const end = findLineEnd(content, cursor);
            push({
                kind: "comment",
                text: content.slice(cursor + 1, end).trim(),
                span: spanFor(content, lineStart, end, line),
            });
            index = end;
            if (index < len) {
                index = advanceNewline(content, index);
                line++;
            }
            continue;
        }
        let bodyStart = cursor;
        let exported = false;
        if (content.startsWith("export", bodyStart)) {
            const after = content[bodyStart + 6];
            if (after !== undefined && isSpaceOrTab(after)) {
                exported = true;
                bodyStart += 6;
                while (bodyStart < len && isSpaceOrTab(content[bodyStart]))
                    bodyStart++;
            }
        }
        const end = findLineEnd(content, bodyStart);
        const equals = content.indexOf("=", bodyStart);
        if (equals === -1 || equals > end) {
            push({
                kind: "invalid",
                text: content.slice(lineStart, end).trim(),
                message: "expected KEY=VALUE assignment in dotenv file",
                span: spanFor(content, lineStart, end, line),
            });
            index = end;
            if (index < len) {
                index = advanceNewline(content, index);
                line++;
            }
            continue;
        }
        const key = content.slice(bodyStart, equals).trim();
        if (key.length === 0) {
            push({
                kind: "invalid",
                text: content.slice(lineStart, end).trim(),
                message: "expected KEY=VALUE assignment in dotenv file",
                span: spanFor(content, lineStart, end, line),
            });
            index = end;
            if (index < len) {
                index = advanceNewline(content, index);
                line++;
            }
            continue;
        }
        let valueStart = equals + 1;
        while (valueStart < len && isSpaceOrTab(content[valueStart]))
            valueStart++;
        const quoteChar = content[valueStart];
        let nodeEnd = 0;
        let value = "";
        let quote = "unquoted";
        let inlineComment = null;
        if (quoteChar === "'" || quoteChar === '"' || quoteChar === "`") {
            quote = quoteChar === "'" ? "single" : quoteChar === '"' ? "double" : "raw";
            let scan = valueStart + 1;
            let closed = -1;
            while (scan < len) {
                const char = content[scan];
                if (char === "\\" && quote !== "single" && scan + 1 < len) {
                    scan += 2;
                    continue;
                }
                if (char === "\\" && quote === "single" && scan + 1 < len) {
                    scan += 2;
                    continue;
                }
                if (char === quoteChar) {
                    closed = scan;
                    break;
                }
                scan++;
            }
            if (closed === -1) {
                nodeEnd = len;
                push({
                    kind: "invalid",
                    text: content.slice(lineStart, len),
                    message: "unterminated quoted dotenv value",
                    span: spanFor(content, lineStart, len, line),
                });
                index = len;
                break;
            }
            const raw = content.slice(valueStart + 1, closed);
            value = quote === "single" ? unescapeSingle(raw) : unescapeDouble(content, raw);
            nodeEnd = closed + 1;
            let after = nodeEnd;
            while (after < len && isSpaceOrTab(content[after]))
                after++;
            if (after < len && content[after] === "#") {
                const commentEnd = findLineEnd(content, after);
                inlineComment = content.slice(after + 1, commentEnd).trim();
                nodeEnd = commentEnd;
            }
            else if (after < len && content[after] !== "\n" && content[after] !== "\r") {
                const lineEnd = findLineEnd(content, after);
                push({
                    kind: "invalid",
                    text: content.slice(lineStart, lineEnd),
                    message: "unexpected characters after a quoted dotenv value",
                    span: spanFor(content, lineStart, lineEnd, line),
                });
                index = lineEnd;
                if (index < len) {
                    index = advanceNewline(content, index);
                    line++;
                }
                continue;
            }
            else {
                nodeEnd = after;
            }
        }
        else {
            let scan = valueStart;
            while (scan < len && content[scan] !== "#" && content[scan] !== "\n" && content[scan] !== "\r")
                scan++;
            value = content.slice(valueStart, scan).trimEnd();
            nodeEnd = scan;
            if (scan < len && content[scan] === "#") {
                const commentEnd = findLineEnd(content, scan);
                inlineComment = content.slice(scan + 1, commentEnd).trim();
                nodeEnd = commentEnd;
            }
        }
        push(assignmentNode(key, value, exported, inlineComment, quote, spanFor(content, lineStart, nodeEnd, line)));
        index = findLineEnd(content, nodeEnd);
        if (index < len) {
            index = advanceNewline(content, index);
            line++;
        }
    }
    return doc;
}
