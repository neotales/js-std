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
/**
 * Default command-output cap (1 MiB). Kept uniform across runtimes so a
 * template that is safe on Vael is not unbounded on Node/Deno/Bun.
 */
const DEFAULT_MAX_OUTPUT_BYTES = 1_048_576;
class CommandOutputLimitError extends Error {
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
function outputLimit(options) {
    return options.maxSize !== undefined && options.maxSize > 0
        ? options.maxSize
        : DEFAULT_MAX_OUTPUT_BYTES;
}
function commandTimeout(options) {
    return options.timeout !== undefined && options.timeout > 0
        ? options.timeout
        : undefined;
}
function prepareCommand(command, options) {
    if (command.length === 0)
        return undefined;
    if (options.allowed !== undefined && options.shell) {
        throw new TypeError("commands.allowed cannot be combined with commands.shell: a shell string is not an argument vector.");
    }
    assertPermittedCommand(command, options);
    const commandArgs = options.shell
        ? [...(WINDOWS ? ["powershell.exe", "-Command"] : ["bash", "-c"]), command]
        : split(command);
    const exe = commandArgs.shift() ?? "";
    return exe ? { exe, args: commandArgs } : undefined;
}
function limitOutput(output, options) {
    const limit = outputLimit(options);
    if (utf8ByteLength(output, limit) > limit) {
        throw new CommandOutputLimitError(limit);
    }
    return output;
}
function isBufferLimitError(error) {
    const value = error;
    return value?.code === "ENOBUFS" ||
        /maxBuffer|ENOBUFS/i.test(String(value?.message ?? ""));
}
/** Normalizes a captured stdout value to bytes for cap checks. */
function stdoutBytes(stdout) {
    if (typeof stdout === "string")
        return encodeUtf8(stdout);
    return stdout ?? new Uint8Array(0);
}
/**
 * Synchronous command execution.
 *
 * Sync limitations are real and documented here rather than hidden:
 * - Deno only exposes `outputSync()`, which buffers all output before
 *   returning, so the timeout cannot interrupt a hung child and the cap can
 *   only be checked after buffering. Use `expandAsync()` for a real
 *   timeout/streaming cap on Deno.
 * - Bun/Node `spawnSync` accept `timeout`/`maxBuffer`; Vael's native
 *   `execSync` accepts both and aborts at the cap. All paths also run
 *   `limitOutput` with the same 1 MiB default so the contract is uniform.
 * - Bun reports a `maxBuffer` kill as `signalCode: "SIGTERM"` with no `error`,
 *   so the cap is requested as `maxSize + 1` and a captured stdout larger
 *   than `maxSize` is what identifies the overflow. The size check runs
 *   before the signal/exit checks on every runtime so an oversized buffer is
 *   never misreported as `terminated by signal SIGTERM`; a real external
 *   signal with output under the cap still surfaces as a signal failure.
 */
function runCommandSync(exe, args, options) {
    const maxBytes = outputLimit(options);
    const timeout = commandTimeout(options);
    if (globals.Deno) {
        // No signal: `outputSync()` is synchronous, so an AbortSignal could never
        // fire mid-run and is deliberately not passed here.
        const cmd = new globals.Deno.Command(exe, {
            args,
            stdout: "piped",
            stderr: "piped",
        });
        const output = cmd.outputSync();
        if (output.stdout.byteLength > maxBytes) {
            throw new CommandOutputLimitError(maxBytes);
        }
        if (output.code !== 0)
            throw commandFailure(output.code);
        return limitOutput(decodeUtf8(output.stdout), options);
    }
    if (globals.Bun?.spawnSync) {
        const child = globals.Bun.spawnSync([exe, ...args], {
            stderr: "pipe",
            stdout: "pipe",
            ...(timeout !== undefined ? { timeout } : {}),
            // One byte over the cap keeps an exactly-at-cap result successful while
            // still making an over-cap kill distinguishable from an external signal.
            maxBuffer: maxBytes + 1,
        });
        if (child.error) {
            if (isBufferLimitError(child.error)) {
                throw new CommandOutputLimitError(maxBytes);
            }
            throw child.error;
        }
        const stdout = stdoutBytes(child.stdout);
        // Before signal/exit: Bun turns a maxBuffer kill into SIGTERM.
        if (stdout.byteLength > maxBytes) {
            throw new CommandOutputLimitError(maxBytes);
        }
        if (child.signalCode)
            throw commandFailure(null, String(child.signalCode));
        if (child.exitCode !== undefined && child.exitCode !== 0) {
            throw commandFailure(child.exitCode);
        }
        return limitOutput(decodeUtf8(stdout), options);
    }
    if (globals.Vael) {
        const execSync = loadVaelExec()?.execSync;
        if (!execSync) {
            throw new Error("synchronous command execution is unavailable in this runtime");
        }
        const child = execSync(exe, args, {
            stdout: "piped",
            stderr: "piped",
            maxOutputBytes: maxBytes,
            ...(timeout !== undefined ? { timeout } : {}),
        });
        if (child.timedOut)
            throw commandFailure(null, "timeout");
        if (child.truncated || child.stdout.byteLength > maxBytes) {
            throw new CommandOutputLimitError(maxBytes);
        }
        if (child.signal)
            throw commandFailure(null, child.signal);
        if (child.code !== 0)
            throw commandFailure(child.code);
        return limitOutput(child.text(), options);
    }
    const spawnSync = loadChildProcess()?.spawnSync;
    if (!spawnSync)
        return "";
    const child = spawnSync(exe, args, {
        // Same one-byte margin as Bun so a result exactly at the cap is not an
        // ENOBUFS error.
        maxBuffer: maxBytes + 1,
        stdio: "pipe",
        timeout,
    });
    if (child.error) {
        if (isBufferLimitError(child.error)) {
            throw new CommandOutputLimitError(maxBytes);
        }
        throw child.error;
    }
    const stdout = stdoutBytes(child.stdout);
    if (stdout.byteLength > maxBytes) {
        throw new CommandOutputLimitError(maxBytes);
    }
    if (child.signal)
        throw commandFailure(null, child.signal);
    if (child.status !== null && child.status !== 0) {
        throw commandFailure(child.status);
    }
    return limitOutput(decodeUtf8(stdout), options);
}
function runCommand(command, options) {
    const prepared = prepareCommand(command, options);
    return prepared ? runCommandSync(prepared.exe, prepared.args, options) : "";
}
function concatBytes(chunks, total) {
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
async function drainStream(stream) {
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
async function readCapped(stream, limit) {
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
async function runDenoAsync(exe, args, options) {
    const deno = globals.Deno;
    if (!deno)
        throw new Error("Deno runtime unavailable");
    const limit = outputLimit(options);
    const timeout = commandTimeout(options);
    const controller = new AbortController();
    const timer = timeout !== undefined
        ? setTimeout(() => controller.abort(), timeout)
        : undefined;
    const child = new deno.Command(exe, {
        args,
        stdout: "piped",
        stderr: "piped",
        signal: controller.signal,
    }).spawn();
    const stderrDrained = drainStream(child.stderr);
    try {
        const stdout = await readCapped(child.stdout, limit);
        const status = await child.status;
        if (controller.signal.aborted)
            throw commandFailure(null, "timeout");
        if (status.signal)
            throw commandFailure(null, status.signal);
        if (status.code !== 0)
            throw commandFailure(status.code);
        return limitOutput(decodeUtf8(stdout), options);
    }
    catch (error) {
        if (error instanceof CommandOutputLimitError) {
            try {
                child.kill("SIGKILL");
            }
            catch {
                // Already exited between the cap check and the kill.
            }
        }
        throw error;
    }
    finally {
        if (timer !== undefined)
            clearTimeout(timer);
        await stderrDrained;
    }
}
async function runBunAsync(bun, exe, args, options) {
    const spawn = bun.spawn;
    if (!spawn)
        throw new Error("Bun.spawn unavailable");
    const limit = outputLimit(options);
    const timeout = commandTimeout(options);
    const child = spawn([exe, ...args], { stdout: "pipe", stderr: "pipe" });
    const stderrDrained = drainStream(child.stderr);
    let timedOut = false;
    const timer = timeout !== undefined
        ? setTimeout(() => {
            timedOut = true;
            child.kill();
        }, timeout)
        : undefined;
    try {
        const stdout = await readCapped(child.stdout, limit);
        const code = await child.exited;
        if (timedOut)
            throw commandFailure(null, "timeout");
        if (child.signalCode)
            throw commandFailure(null, String(child.signalCode));
        if (code !== 0)
            throw commandFailure(code);
        return limitOutput(decodeUtf8(stdout), options);
    }
    catch (error) {
        if (error instanceof CommandOutputLimitError) {
            try {
                child.kill();
            }
            catch {
                // Already exited.
            }
        }
        throw error;
    }
    finally {
        if (timer !== undefined)
            clearTimeout(timer);
        await stderrDrained;
    }
}
function runNodeAsync(spawn, exe, args, options) {
    const limit = outputLimit(options);
    const timeout = commandTimeout(options);
    const child = spawn(exe, args, { stdio: ["ignore", "pipe", "ignore"] });
    const chunks = [];
    let total = 0;
    let timedOut = false;
    let settled = false;
    const timer = timeout !== undefined
        ? setTimeout(() => {
            timedOut = true;
            child.kill("SIGKILL");
        }, timeout)
        : undefined;
    return new Promise((resolve, reject) => {
        const fail = (error) => {
            if (settled)
                return;
            settled = true;
            reject(error);
        };
        child.stdout?.on("data", (chunk) => {
            if (settled)
                return;
            total += chunk.length;
            if (total > limit) {
                child.kill("SIGKILL");
                fail(new CommandOutputLimitError(limit));
                return;
            }
            chunks.push(chunk);
        });
        child.on("error", (error) => fail(error));
        child.on("close", (code, signal) => {
            if (timer !== undefined)
                clearTimeout(timer);
            if (settled)
                return;
            settled = true;
            if (timedOut)
                return reject(commandFailure(null, "timeout"));
            if (signal)
                return reject(commandFailure(null, signal));
            if (code !== 0)
                return reject(commandFailure(code));
            resolve(limitOutput(decodeUtf8(concatBytes(chunks, total)), options));
        });
    });
}
/**
 * Asynchronous command execution used by `expandAsync()`.
 *
 * Unlike the synchronous path this streams stdout and enforces the cap
 * incrementally, aborting the child as soon as it exceeds `maxSize`
 * (default 1 MiB). Timeouts are real: Deno aborts the `AbortSignal`, Bun/Node
 * kill the child. Native Vael (no async spawn exposed) falls back to the
 * native `execSync` executor, which still enforces both timeout and cap.
 */
async function runCommandAsync(command, options) {
    const prepared = prepareCommand(command, options);
    if (!prepared)
        return "";
    const { exe, args } = prepared;
    if (globals.Deno)
        return await runDenoAsync(exe, args, options);
    const bun = globals.Bun;
    if (bun?.spawn)
        return await runBunAsync(bun, exe, args, options);
    const spawn = loadChildProcess()?.spawn;
    if (spawn)
        return await runNodeAsync(spawn, exe, args, options);
    // No async spawn exposed (e.g. native Vael/Lite): the native sync executor
    // still applies the timeout and output cap before returning.
    return runCommandSync(exe, args, options);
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
 *
 * When command substitution is enabled, commands run through the streaming
 * async runner (real timeout abort and incremental output cap) instead of the
 * synchronous executor used by {@linkcode expand}.
 */
export async function expandAsync(template, options) {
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
