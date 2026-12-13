/**
 * The `expand` module provides functionality for expanding variables in strings
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { getRuntimeArgs, globals, loadChildProcess, loadVaelExec, WINDOWS, } from "./globals.js";
import { StringBuilder } from "@neotales/strings/string-builder";
import { CHAR_BACKWARD_SLASH, CHAR_PERCENT, CHAR_UNDERSCORE, } from "@neotales/chars/constants";
import { split } from "@neotales/args/split";
let cachedEncoder;
let cachedDecoder;
function encodeUtf8(value) {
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
function decodeUtf8(bytes) {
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
function utf8ByteLength(value, limit) {
    let len = 0;
    for (const ch of value) {
        const cp = ch.codePointAt(0);
        len += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
        if (limit !== undefined && len > limit)
            return len;
    }
    return len;
}
/** Thrown when a command substitution does not match `allowedCommands`. */
export class UnpermittedCommandError extends Error {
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
function commandFailure(code, signal) {
    if (signal) {
        return new Error(`Command substitution terminated by signal ${signal}.`);
    }
    return new Error(`Command substitution failed with exit code ${code ?? "unknown"}.`);
}
function runCommand(command, options) {
    if (command.length === 0) {
        return "";
    }
    if (options.allowed !== undefined && options.shell) {
        throw new TypeError("commands.allowed cannot be combined with commands.shell: a shell string is not an argument vector.");
    }
    assertPermittedCommand(command, options);
    const commandArgs = options.shell
        ? [...(WINDOWS ? ["powershell.exe", "-Command"] : ["bash", "-c"]), command]
        : split(command);
    const exe = commandArgs.shift() ?? "";
    if (!exe)
        return "";
    if (globals.Deno) {
        const cmd = new globals.Deno.Command(exe, {
            args: commandArgs,
            stdout: "piped",
            stderr: "piped",
            ...(options.timeout !== undefined && options.timeout > 0 && typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
                ? { signal: AbortSignal.timeout(options.timeout) }
                : {}),
        });
        const o1 = cmd.outputSync();
        if (o1.code !== 0)
            throw commandFailure(o1.code);
        if (o1.stdout.length === 0) {
            return "";
        }
        return limitOutput(decodeUtf8(o1.stdout), options);
    }
    if (globals.Bun?.spawnSync) {
        const child = globals.Bun.spawnSync([exe, ...commandArgs], {
            stderr: "pipe",
            stdout: "pipe",
            ...(options.timeout !== undefined && options.timeout > 0 ? { timeout: options.timeout } : {}),
            ...(options.maxSize !== undefined && options.maxSize > 0 ? { maxBuffer: options.maxSize } : {}),
        });
        if (child.error)
            throw child.error;
        if (child.signalCode)
            throw commandFailure(null, String(child.signalCode));
        if (child.exitCode !== undefined && child.exitCode !== 0) {
            throw commandFailure(child.exitCode);
        }
        return limitOutput(typeof child.stdout === "string"
            ? child.stdout
            : decodeUtf8(child.stdout ?? new Uint8Array(0)), options);
    }
    if (globals.Vael) {
        const execSync = loadVaelExec()?.execSync;
        if (!execSync) {
            throw new Error("synchronous command execution is unavailable in this runtime");
        }
        const nativeOptions = {
            stdout: "piped",
            stderr: "piped",
            maxOutputBytes: options.maxSize ?? 1_048_576,
        };
        if (options.timeout !== undefined && options.timeout > 0) {
            nativeOptions.timeout = options.timeout;
        }
        if (options.maxSize !== undefined && options.maxSize > 0) {
            nativeOptions.maxOutputBytes = options.maxSize;
        }
        const child = execSync(exe, commandArgs, nativeOptions);
        if (child.timedOut)
            throw commandFailure(null, "timeout");
        if (child.signal)
            throw commandFailure(null, child.signal);
        if (child.code !== 0)
            throw commandFailure(child.code);
        if (child.truncated) {
            throw new Error(`Command output exceeds the maximum size of ${nativeOptions.maxOutputBytes} bytes.`);
        }
        return limitOutput(child.text(), options);
    }
    const spawnSync = loadChildProcess()?.spawnSync;
    if (!spawnSync) {
        return "";
    }
    const child = spawnSync(exe, commandArgs, {
        maxBuffer: options.maxSize,
        stdio: "pipe",
        timeout: options.timeout,
    });
    if (child.error) {
        throw child.error;
    }
    if (child.signal)
        throw commandFailure(null, child.signal);
    if (child.status !== null && child.status !== 0) {
        throw commandFailure(child.status);
    }
    return limitOutput(child.stdout.toString(), options);
}
function limitOutput(output, options) {
    if (options.maxSize !== undefined &&
        utf8ByteLength(output, options.maxSize) > options.maxSize) {
        throw new Error(`Command output exceeds the maximum size of ${options.maxSize} bytes.`);
    }
    return output;
}
export function expand(template, getOrOptions, set, options) {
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
                const args = getRuntimeArgs();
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
 */
export async function expandAsync(template, options) {
    const output = expand(template, options);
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
