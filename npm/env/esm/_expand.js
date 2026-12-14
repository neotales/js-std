/**
 * The `expand` module provides functionality for expanding variables in strings
 *
 * @module
 */
import { StringBuilder } from "@neotales/strings/string-builder";
import { CHAR_BACKWARD_SLASH, CHAR_PERCENT, CHAR_UNDERSCORE, } from "@neotales/chars/constants";
import { split } from "@neotales/args/split";
let cachedEncoder;
let cachedDecoder;
export function encodeUtf8(value) {
    if (typeof TextEncoder !== "undefined") {
        cachedEncoder ??= new TextEncoder();
        return cachedEncoder.encode(value);
    }
    const bytes = [];
    for (const ch of value) {
        const cp = ch.codePointAt(0);
        if (cp < 0x80)
            bytes.push(cp);
        else if (cp < 0x800)
            bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
        else if (cp < 0x10000)
            bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
        else
            bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    }
    return new Uint8Array(bytes);
}
export function decodeUtf8(bytes) {
    if (typeof TextDecoder !== "undefined") {
        cachedDecoder ??= new TextDecoder();
        return cachedDecoder.decode(bytes);
    }
    let out = "";
    let i = 0;
    while (i < bytes.length) {
        const b0 = bytes[i++];
        if (b0 < 0x80) {
            out += String.fromCharCode(b0);
            continue;
        }
        let cp = 0, cont = 0, min = 0;
        if (b0 >= 0xc2 && b0 <= 0xdf) {
            cp = b0 & 0x1f;
            cont = 1;
            min = 0x80;
        }
        else if (b0 >= 0xe0 && b0 <= 0xef) {
            cp = b0 & 0x0f;
            cont = 2;
            min = 0x800;
        }
        else if (b0 >= 0xf0 && b0 <= 0xf4) {
            cp = b0 & 0x07;
            cont = 3;
            min = 0x10000;
        }
        else {
            out += "\ufffd";
            continue;
        }
        let ok = true;
        for (let k = 0; k < cont; k++) {
            const b = bytes[i];
            if (b === undefined || (b & 0xc0) !== 0x80) {
                ok = false;
                break;
            }
            i++;
            cp = (cp << 6) | (b & 0x3f);
        }
        if (!ok || cp < min || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
            out += "\ufffd";
            continue;
        }
        out += String.fromCodePoint(cp);
    }
    return out;
}
export function utf8ByteLength(value, limit) {
    let len = 0;
    for (const ch of value) {
        const cp = ch.codePointAt(0);
        len += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
        if (limit !== undefined && len > limit)
            return len;
    }
    return len;
}
/** Thrown when a command substitution does not match `allowedCommands`.
 *
 * @example
 * ```ts
 * import { UnpermittedCommandError } from "@neotales/env";
 *
 * const err = new UnpermittedCommandError("rm -rf /");
 * console.log(err.name); // "UnpermittedCommandError"
 * ```
 */
export class UnpermittedCommandError extends Error {
    /**
     * Creates an `UnpermittedCommandError` for a rejected command.
     *
     * @param command - The command that was rejected.
     *
     * @example
     * ```ts
     * import { UnpermittedCommandError } from "@neotales/env";
     *
     * const err = new UnpermittedCommandError("rm -rf /");
     * console.log(err.command); // "rm -rf /"
     * ```
     */
    constructor(command) {
        // The command text can contain a secret, so it is not repeated in the
        // message and is non-enumerable (JSON.stringify / console dumps must not leak it).
        super("Unpermitted command");
        /** The command that was rejected. */
        Object.defineProperty(this, "command", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        this.name = "UnpermittedCommandError";
        Object.defineProperty(this, "command", {
            value: command,
            enumerable: false,
            writable: true,
            configurable: true,
        });
    }
}
var TokenKind;
(function (TokenKind) {
    TokenKind[TokenKind["None"] = 0] = "None";
    TokenKind[TokenKind["Windows"] = 1] = "Windows";
    TokenKind[TokenKind["BashVariable"] = 2] = "BashVariable";
    TokenKind[TokenKind["BashInterpolation"] = 3] = "BashInterpolation";
    TokenKind[TokenKind["CommandSubstitution"] = 4] = "CommandSubstitution";
})(TokenKind || (TokenKind = {}));
const dollar = 36;
const openBrace = 123;
const closeBrace = 125;
const openParen = 40;
const closeParen = 41;
const percent = CHAR_PERCENT;
const min = 0;
const backslash = CHAR_BACKWARD_SLASH;
function isLetterOrDigit(c) {
    return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57);
}
function isValidBashVariable(value) {
    for (let i = 0; i < value.length; i++) {
        const c = value.charCodeAt(i);
        if (i == 0 && !((c >= 65 && c <= 90) || (c >= 97 && c <= 122))) {
            return false;
        }
        if (!isLetterOrDigit(c) && c != 95) {
            return false;
        }
    }
    return true;
}
function commandOptions(value) {
    if (typeof value === "boolean")
        return { enabled: value, shell: false };
    if (Array.isArray(value)) {
        return { allowed: value, enabled: true, shell: false };
    }
    return {
        enabled: value?.enabled ?? false,
        shell: value?.shell ?? false,
        ...value,
    };
}
function assertPermittedCommand(command, options) {
    if (options.allowed === undefined)
        return;
    const tokens = split(command);
    const permitted = options.allowed.some((allowed) => {
        if (typeof allowed === "string")
            return tokens[0] === allowed;
        return allowed.length > 0 &&
            allowed.every((token, index) => tokens[index] === token);
    });
    if (!permitted)
        throw new UnpermittedCommandError(command);
}
export function commandFailure(code, signal) {
    if (signal) {
        return new Error(`Command substitution terminated by signal ${signal}.`);
    }
    return new Error(`Command substitution failed with exit code ${code ?? "unknown"}.`);
}
/**
 * Default command-output cap (1 MiB). Kept uniform across runtimes so a
 * template that is safe on Vael is not unbounded on Node/Deno/Bun.
 */
const DEFAULT_MAX_OUTPUT_BYTES = 1_048_576;
export class CommandOutputLimitError extends Error {
    constructor(limit) {
        super(`Command output exceeds the maximum size of ${limit} bytes.`);
        Object.defineProperty(this, "limit", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: limit
        });
        this.name = "CommandOutputLimitError";
    }
}
export function outputLimit(options) {
    return options.maxSize !== undefined && options.maxSize > 0
        ? options.maxSize
        : DEFAULT_MAX_OUTPUT_BYTES;
}
export function commandTimeout(options) {
    return options.timeout !== undefined && options.timeout > 0
        ? options.timeout
        : undefined;
}
export function prepareCommand(command, options, isWindows) {
    if (command.length === 0)
        return undefined;
    if (options.allowed !== undefined && options.shell) {
        throw new TypeError("commands.allowed cannot be combined with commands.shell: a shell string is not an argument vector.");
    }
    assertPermittedCommand(command, options);
    const commandArgs = options.shell
        ? [...(isWindows ? ["powershell.exe", "-Command"] : ["bash", "-c"]), command]
        : split(command);
    const exe = commandArgs.shift() ?? "";
    return exe ? { exe, args: commandArgs } : undefined;
}
export function limitOutput(output, options) {
    const limit = outputLimit(options);
    if (utf8ByteLength(output, limit) > limit) {
        throw new CommandOutputLimitError(limit);
    }
    return output;
}
export function isBufferLimitError(error) {
    const value = error;
    return value?.code === "ENOBUFS" ||
        /maxBuffer|ENOBUFS/i.test(String(value?.message ?? ""));
}
/** Normalizes a captured stdout value to bytes for cap checks. */
export function stdoutBytes(stdout) {
    if (typeof stdout === "string")
        return encodeUtf8(stdout);
    return stdout ?? new Uint8Array(0);
}
export function concatBytes(chunks, total) {
    if (chunks.length === 1 && chunks[0].length === total)
        return chunks[0];
    const output = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        output.set(chunk, offset);
        offset += chunk.length;
    }
    return output;
}
/** Drains a stream so a child writing to stderr cannot block on backpressure. */
export async function drainStream(stream) {
    if (!stream)
        return;
    try {
        const reader = stream.getReader();
        while (!(await reader.read()).done) {
            // discard: only stdout is part of the substitution result
        }
    }
    catch {
        // The stream rejects when the child is killed; nothing to report.
    }
}
/** Reads stdout incrementally and throws as soon as the cap is exceeded. */
export async function readCapped(stream, limit) {
    if (!stream)
        return new Uint8Array(0);
    const chunks = [];
    let total = 0;
    const reader = stream.getReader();
    while (true) {
        const { done, value } = await reader.read();
        if (done)
            break;
        total += value.length;
        if (total > limit) {
            await reader.cancel().catch(() => { });
            throw new CommandOutputLimitError(limit);
        }
        chunks.push(value);
    }
    return concatBytes(chunks, total);
}
/** Creates the pure expand/expandAsync pair for a bound host runner set. */
export function createExpand(runners) {
    function runCommandSyncBound(exe, args, options) {
        return runners.runSync(exe, args, options);
    }
    async function runCommandAsyncBound(exe, args, options) {
        if (runners.runAsync)
            return await runners.runAsync(exe, args, options);
        return runners.runSync(exe, args, options);
    }
    function runCommandBound(command, options) {
        const prepared = prepareCommand(command, options, runners.isWindows);
        return prepared ? runCommandSyncBound(prepared.exe, prepared.args, options) : "";
    }
    async function runCommandAsync(command, options) {
        const prepared = prepareCommand(command, options, runners.isWindows);
        if (!prepared)
            return "";
        return await runCommandAsyncBound(prepared.exe, prepared.args, options);
    }
    const runCommand = runCommandBound;
    function expand(template, getOrOptions, set, options) {
        if (typeof template !== "string" || template.length === 0) {
            return "";
        }
        const o = typeof getOrOptions === "function"
            ? {
                ...options,
                get: options?.get ?? getOrOptions,
                set: options?.set ?? set,
            }
            : { ...(getOrOptions ?? {}) };
        o.variableExpansion ??= true;
        o.customErrorMessage ??= true;
        o.variableAssignment ??= true;
        const commands = commandOptions(o.commands);
        const getValue = o.get ?? (() => undefined);
        const setValue = o.set ?? (() => undefined);
        const tokenBuilder = new StringBuilder();
        const output = new StringBuilder();
        let kind = TokenKind.None;
        let remaining = template.length;
        for (let i = 0; i < template.length; i++) {
            remaining--;
            const c = template.charCodeAt(i);
            if (kind === TokenKind.None) {
                if (o.windowsExpansion && c === percent) {
                    kind = TokenKind.Windows;
                    continue;
                }
                if (o.variableExpansion) {
                    const z = i + 1;
                    let next = min;
                    if (z < template.length) {
                        next = template.charCodeAt(z);
                    }
                    // escape the $ character.
                    if (c === backslash && next === dollar) {
                        output.appendChar(dollar);
                        i++;
                        continue;
                    }
                    if (c === dollar) {
                        // can't be a variable if there is no next character.
                        if (commands.enabled && next === openParen && remaining > 2) {
                            kind = TokenKind.CommandSubstitution;
                            i++;
                            remaining--;
                            continue;
                        }
                        if (next === openBrace && remaining > 3) {
                            kind = TokenKind.BashInterpolation;
                            i++;
                            remaining--;
                            continue;
                        }
                        // only a variable if the next character is a letter.
                        if (remaining > 0 && isLetterOrDigit(next)) {
                            kind = TokenKind.BashVariable;
                            continue;
                        }
                    }
                }
                output.appendChar(c);
                continue;
            }
            if (kind === TokenKind.Windows && c === percent) {
                if (tokenBuilder.length === 0) {
                    // consecutive %, so just append both characters to match windows.
                    output.appendChar(percent).appendChar(percent);
                    continue;
                }
                const key = tokenBuilder.toString();
                const value = getValue(key);
                if (value !== undefined && value.length > 0) {
                    output.appendString(value);
                }
                tokenBuilder.clear();
                kind = TokenKind.None;
                continue;
            }
            if (kind === TokenKind.CommandSubstitution && c === closeParen) {
                if (tokenBuilder.length === 0) {
                    throw new Error("Bad substitution, missing command.");
                }
                const command = tokenBuilder.toString();
                tokenBuilder.clear();
                const outputString = runCommand(command, commands);
                if (outputString.length > 0) {
                    output.appendString(outputString.trim());
                }
                kind = TokenKind.None;
                continue;
            }
            if (kind === TokenKind.BashInterpolation && c === closeBrace) {
                if (tokenBuilder.length === 0) {
                    // with bash '${}' is a bad substitution.
                    throw new Error("${} is a bad substitution. Variable name not provided.");
                }
                const substitution = tokenBuilder.toString();
                tokenBuilder.clear();
                // Parse first operator: :- := :? :+ - = ? + : (colon alone behaves like :-)
                let key = substitution;
                let word = "";
                let op = "";
                for (let oi = 0; oi < substitution.length; oi++) {
                    const oc = substitution[oi];
                    if (oc === ":") {
                        const nc = substitution[oi + 1];
                        if (nc === "-" || nc === "=" || nc === "?" || nc === "+") {
                            op = ":" + nc;
                            key = substitution.slice(0, oi);
                            word = substitution.slice(oi + 2);
                        }
                        else {
                            op = ":";
                            key = substitution.slice(0, oi);
                            word = substitution.slice(oi + 1);
                        }
                        break;
                    }
                    if (oc === "-" || oc === "=" || oc === "?" || oc === "+") {
                        op = oc;
                        key = substitution.slice(0, oi);
                        word = substitution.slice(oi + 1);
                        break;
                    }
                }
                if (key.length === 0) {
                    throw new Error("Bad substitution, empty variable name.");
                }
                if (!isValidBashVariable(key)) {
                    throw new Error(`Bad substitution, invalid variable name ${key}.`);
                }
                const value = getValue(key);
                const isSet = value !== undefined;
                const isNonEmpty = isSet && value.length > 0;
                switch (op) {
                    case "":
                        if (!isSet)
                            throw new Error(`Bad substitution, variable ${key} is not set.`);
                        output.appendString(value);
                        break;
                    case ":-":
                    case ":":
                        output.appendString(isNonEmpty ? value : word);
                        break;
                    case "-":
                        output.appendString(isSet ? value : word);
                        break;
                    case ":=":
                        if (!isNonEmpty) {
                            if (o.variableAssignment)
                                setValue(key, word);
                            output.appendString(word);
                        }
                        else
                            output.appendString(value);
                        break;
                    case "=":
                        if (!isSet) {
                            if (o.variableAssignment)
                                setValue(key, word);
                            output.appendString(word);
                        }
                        else
                            output.appendString(value);
                        break;
                    case ":?":
                        if (!isNonEmpty)
                            throw new Error(o.customErrorMessage && word ? word : `Bad substitution, variable ${key} is not set.`);
                        output.appendString(value);
                        break;
                    case "?":
                        if (!isSet)
                            throw new Error(o.customErrorMessage && word ? word : `Bad substitution, variable ${key} is not set.`);
                        output.appendString(value);
                        break;
                    case ":+":
                        if (isNonEmpty)
                            output.appendString(word);
                        break;
                    case "+":
                        if (isSet)
                            output.appendString(word);
                        break;
                    default:
                        output.appendString(isNonEmpty ? value : word);
                        break;
                }
                kind = TokenKind.None;
                continue;
            }
            if (kind === TokenKind.BashVariable &&
                (!(isLetterOrDigit(c) || c === CHAR_UNDERSCORE) || remaining === 0)) {
                // '\' is used to escape the next character, so don't append it.
                // its used to escape a name like $HOME\\_TEST where _TEST is not
                // part of the variable name.
                let append = c !== backslash;
                if (remaining === 0 && isLetterOrDigit(c)) {
                    append = false;
                    tokenBuilder.appendChar(c);
                }
                // rewind one character. Let the previous block handle $ for the next variable
                if (c === dollar) {
                    append = false;
                    i--;
                }
                const key = tokenBuilder.toString();
                tokenBuilder.clear();
                if (key.length === 0) {
                    throw new Error("Bad substitution, empty variable name.");
                }
                const index = /^\d+$/.test(key) ? parseInt(key, 10) : NaN;
                if (o.argsExpansion && !isNaN(index)) {
                    const args = runners.getArgs();
                    if (index >= 0 && index < args.length) {
                        output.appendString(args[index] ?? "");
                    }
                    if (append) {
                        output.appendChar(c);
                    }
                    kind = TokenKind.None;
                    continue;
                }
                if (!isValidBashVariable(key)) {
                    throw new Error(`Bad substitution, invalid variable name ${key}.`);
                }
                const value = getValue(key);
                if (value !== undefined && value.length > 0) {
                    output.appendString(value);
                }
                if (value === undefined) {
                    throw new Error(`Bad substitution, variable ${key} is not set.`);
                }
                if (append) {
                    output.appendChar(c);
                }
                kind = TokenKind.None;
                continue;
            }
            tokenBuilder.appendChar(c);
            if (remaining === 0) {
                if (kind === TokenKind.Windows) {
                    throw new Error("Bad substitution, missing closing token '%'.");
                }
                if (kind === TokenKind.BashInterpolation) {
                    throw new Error("Bad substitution, missing closing token '}'.");
                }
            }
        }
        const r = output.toString();
        output.clear().trimExcess();
        return r;
    }
    /**
     * Expands variables asynchronously and resolves URL-like output with an optional protocol handler.
     *
     * When command substitution is enabled, commands run through the streaming
     * async runner (real timeout abort and incremental output cap) instead of the
     * synchronous executor used by {@linkcode expand}.
     */
    async function expandAsync(template, options) {
        if (typeof template !== "string" || template.length === 0)
            return "";
        const commands = commandOptions(options?.commands);
        let output;
        if (commands.enabled && options?.variableExpansion !== false) {
            const { template: substituted, outputs } = await substituteCommandsAsync(template, options ?? {}, commands);
            const expanded = expand(substituted, { ...options, commands: false });
            output = outputs.length === 0 ? expanded : expanded.replace(
            // Function replacer: command output is inserted literally, so `$&`,
            // `$1`, etc. in a substituted secret are never treated as patterns.
            /\uE000NEOTALES_CMD_(\d+)\uE001/g, (_, index) => outputs[Number(index)] ?? "");
        }
        else {
            output = expand(template, options);
        }
        if (!options?.protocolHandler)
            return output;
        const handler = options.protocolHandler;
        const pattern = /[A-Za-z][A-Za-z\d+.-]*:\/\/[^\s]+/g;
        let result = "";
        let lastIndex = 0;
        let match;
        while ((match = pattern.exec(output)) !== null) {
            result += output.slice(lastIndex, match.index);
            // Function-replacer semantics: handler result is inserted literally,
            // so $&, $$, $1 etc. in secrets are never interpreted as patterns.
            result += await handler(match[0]);
            lastIndex = match.index + match[0].length;
        }
        result += output.slice(lastIndex);
        return result;
    }
    /**
     * Resolves command substitutions asynchronously and replaces each with an
     * inert placeholder that the synchronous variable-expansion pass leaves
     * untouched. Mirrors the sync parser's grammar: `\$` is not a command,
     * `$(` inside `%NAME%` or `${...}` is literal, and the first `)` closes.
     */
    async function substituteCommandsAsync(template, options, commands) {
        const variableExpansion = options.variableExpansion ?? true;
        const windowsExpansion = options.windowsExpansion ?? false;
        const outputs = [];
        let substituted = "";
        let i = 0;
        while (i < template.length) {
            // Preserve `\$` so the synchronous pass still treats it as an escape.
            if (variableExpansion && template.charCodeAt(i) === backslash &&
                template.charCodeAt(i + 1) === dollar) {
                substituted += template.slice(i, i + 2);
                i += 2;
                continue;
            }
            if (windowsExpansion && template.charCodeAt(i) === percent) {
                // Copy the whole `%NAME%` region verbatim without looking for `$(`
                // inside it: the sync parser accumulates everything up to the closing
                // `%` as a variable name. `%%` emits a literal pair and stays in
                // Windows mode, so an empty run keeps consuming.
                const start = i;
                i++;
                let tokenLength = 0;
                while (i < template.length) {
                    if (template.charCodeAt(i) === percent) {
                        if (tokenLength === 0) {
                            i++;
                            continue;
                        }
                        i++;
                        break;
                    }
                    tokenLength++;
                    i++;
                }
                substituted += template.slice(start, i);
                continue;
            }
            if (variableExpansion && template.charCodeAt(i) === dollar) {
                const next = template.charCodeAt(i + 1);
                const remaining = template.length - i - 1;
                if (commands.enabled && next === openParen && remaining > 2) {
                    const close = template.indexOf(")", i + 2);
                    // The sync parser drops an unterminated substitution without running it.
                    if (close === -1)
                        break;
                    const command = template.slice(i + 2, close);
                    if (command.length === 0) {
                        throw new Error("Bad substitution, missing command.");
                    }
                    outputs.push((await runCommandAsync(command, commands)).trim());
                    substituted += `\uE000NEOTALES_CMD_${outputs.length - 1}\uE001`;
                    i = close + 1;
                    continue;
                }
                if (next === openBrace && remaining > 3) {
                    // `${...}` words are emitted literally; `$(` inside them is not run.
                    const close = template.indexOf("}", i + 2);
                    const stop = close === -1 ? template.length : close + 1;
                    substituted += template.slice(i, stop);
                    i = stop;
                    continue;
                }
            }
            substituted += template[i];
            i++;
        }
        return { template: substituted, outputs };
    }
    return { expand, expandAsync };
}
