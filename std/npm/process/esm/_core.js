import { history } from "./history.js";
/**
 * Error thrown when there is an error changing the directory.
 *
 * @example
 * ```ts
 * import { chdir, ChangeDirectoryError } from "@neotales/process";
 *
 * try {
 *   chdir("/nonexistent/path");
 * } catch (error) {
 *   if (error instanceof ChangeDirectoryError) console.error(error.message);
 * }
 * ```
 */
export class ChangeDirectoryError extends Error {
    /**
     * Creates a `ChangeDirectoryError`.
     *
     * @param message - The error message.
     * @param options - Optional options carrying the underlying `cause`.
     *
     * @example
     * ```ts
     * import { ChangeDirectoryError } from "@neotales/process";
     *
     * const err = new ChangeDirectoryError("no such directory", { cause: new Error("ENOENT") });
     * console.log(err.name); // "ChangeDirectoryError"
     * ```
     */
    constructor(message, options) {
        super(message);
        /** The underlying cause, when available. */
        Object.defineProperty(this, "cause", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        this.name = "ChangeDirectoryError";
        this.cause = options?.cause;
    }
}
let cachedDecoder;
let cachedEncoder;
/**
 * Encodes a string chunk as UTF-8 bytes (with a pure-JS fallback).
 *
 * @param value - The string to encode.
 * @returns The UTF-8 bytes.
 *
 * @example
 * ```ts
 * import { encodeChunk } from "@neotales/process";
 *
 * console.log(encodeChunk("hi")); // Uint8Array [104, 105]
 * ```
 */
export function encodeChunk(value) {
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
/** Normalizes a string-or-bytes chunk to bytes. */
export function toBytes(chunk) {
    return typeof chunk === "string" ? encodeChunk(chunk) : chunk;
}
/** Decodes UTF-8 bytes (with a pure-JS fallback). */
export function decodeChunk(chunk) {
    if (typeof TextDecoder !== "undefined") {
        cachedDecoder ??= new TextDecoder();
        return cachedDecoder.decode(chunk);
    }
    let result = "";
    for (let index = 0; index < chunk.length;) {
        const first = chunk[index++];
        if (first < 0x80) {
            result += String.fromCharCode(first);
            continue;
        }
        let codePoint;
        let continuationCount;
        let minimum;
        if (first >= 0xc2 && first <= 0xdf) {
            codePoint = first & 0x1f;
            continuationCount = 1;
            minimum = 0x80;
        }
        else if (first >= 0xe0 && first <= 0xef) {
            codePoint = first & 0x0f;
            continuationCount = 2;
            minimum = 0x800;
        }
        else if (first >= 0xf0 && first <= 0xf4) {
            codePoint = first & 0x07;
            continuationCount = 3;
            minimum = 0x10000;
        }
        else {
            result += "\ufffd";
            continue;
        }
        let valid = true;
        for (let count = 0; count < continuationCount; count++) {
            const next = chunk[index];
            if (next === undefined || (next & 0xc0) !== 0x80) {
                valid = false;
                break;
            }
            index++;
            codePoint = (codePoint << 6) | (next & 0x3f);
        }
        if (!valid ||
            codePoint < minimum ||
            codePoint > 0x10ffff ||
            (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
            result += "\ufffd";
            continue;
        }
        result += String.fromCodePoint(codePoint);
    }
    return result;
}
function logFallback(message, error = false) {
    const host = globalThis;
    if (host.print) {
        host.print(message);
    }
    else if (error) {
        console.error(message);
    }
    else {
        console.log(message);
    }
}
/** Console/print fallback writer used by hosts without fd streams. */
export function createFallbackWriter(error) {
    const writer = {
        buffer: "",
        write(chunk) {
            const bytes = toBytes(chunk);
            if (bytes.length === 0)
                return Promise.resolve(0);
            return new Promise((resolve) => {
                let msg = decodeChunk(bytes);
                let buffer = writer.buffer;
                if (msg.includes("\n")) {
                    const messages = msg.split("\n");
                    for (let i = 0; i < messages.length - 1; i++) {
                        if (buffer.length > 0) {
                            logFallback(buffer + messages[i], error);
                            writer.buffer = buffer = "";
                            continue;
                        }
                        logFallback(messages[i], error);
                    }
                    msg = messages[messages.length - 1];
                }
                if (!msg.endsWith("\n")) {
                    writer.buffer = writer.buffer + msg;
                    resolve(bytes.length);
                }
                else {
                    writer.buffer = "";
                    logFallback(buffer + msg, error);
                    resolve(bytes.length);
                }
            });
        },
        writeSync(chunk) {
            const bytes = toBytes(chunk);
            if (bytes.length === 0)
                return 0;
            let msg = decodeChunk(bytes);
            let buffer = writer.buffer;
            if (msg.includes("\n")) {
                const messages = msg.split("\n");
                for (let i = 0; i < messages.length - 1; i++) {
                    if (buffer.length > 0) {
                        logFallback(buffer + messages[i], error);
                        writer.buffer = buffer = "";
                        continue;
                    }
                    logFallback(messages[i], error);
                }
                msg = messages[messages.length - 1];
            }
            if (!msg.endsWith("\n")) {
                writer.buffer = writer.buffer + msg;
            }
            else {
                writer.buffer = "";
                logFallback(buffer + msg, error);
            }
            return bytes.length;
        },
        isTerm() {
            return false;
        },
        close() { },
    };
    return writer;
}
/** Null stdin reader used by hosts without input streams. */
export function createNullReader() {
    return {
        read(_data) {
            return Promise.resolve(null);
        },
        readSync(_data) {
            return null;
        },
        isTerm() {
            return false;
        },
        close() { },
    };
}
/** Reader/writer that throws on use (host advertises a capability it lacks). */
export function createUnavailableStreams(message) {
    const fail = () => {
        throw new Error(message);
    };
    return {
        stdin: {
            read: async () => fail(),
            readSync: () => fail(),
            isTerm: () => fail(),
            close() { },
        },
        stdout: {
            write: async () => fail(),
            writeSync: () => fail(),
            isTerm: () => fail(),
            close() { },
        },
        stderr: {
            write: async () => fail(),
            writeSync: () => fail(),
            isTerm: () => fail(),
            close() { },
        },
    };
}
/** Normalizes a writer to accept string chunks. */
export function normalizeWriter(writer) {
    return {
        write: (chunk) => writer.write(toBytes(chunk)),
        writeSync: (chunk) => writer.writeSync(toBytes(chunk)),
        isTerm: () => writer.isTerm(),
        close: () => writer.close(),
    };
}
/**
 * H-9 guard: when `Vael.getBuiltInModule` exists its result is final
 * (including denial), so `process.getBuiltinModule` must never be called —
 * it would resurrect a denied `node:*`/`vael:*` specifier. Returns
 * `undefined` in that case; otherwise delegates (in try/catch) to the
 * supplied process-like object.
 */
export function guardedGetBuiltinModule(specifier, proc) {
    const vael = globalThis.Vael;
    if (typeof vael?.getBuiltInModule === "function")
        return undefined;
    try {
        return proc?.getBuiltinModule?.(specifier);
    }
    catch {
        return undefined;
    }
}
/** Preserves Node's argv/eval slicing rules for a supplied process descriptor. */
export function nodeRuntimeArgs(runtime) {
    if (!runtime)
        return [];
    const isEval = runtime.execArgv.some((argument) => argument === "-e" || argument === "-p" || argument === "--eval" ||
        argument === "--print" || argument.startsWith("--eval=") ||
        argument.startsWith("--print="));
    return runtime.argv.slice(isEval ? 1 : 2);
}
/** Creates the full process API for a backend bound once at module initialization. */
export function createProcessApi(backend) {
    let cachedExecPath;
    function cwd() {
        return backend.cwd();
    }
    /**
     * Changes directory.
     *
     * @param directory - Directory to enter.
     * @throws {ChangeDirectoryError} When the directory cannot be entered.
     */
    function chdir(directory) {
        if (backend.isBrowser)
            return;
        try {
            backend.chdirRaw(directory);
        }
        catch (e) {
            if (e instanceof ChangeDirectoryError)
                throw e;
            if (!(e instanceof Error)) {
                throw new ChangeDirectoryError(`Unexpected error ${String(e)}`, { cause: e });
            }
            throw new ChangeDirectoryError(e.message, { cause: e });
        }
    }
    /**
     * Pushes the current directory and changes directory.
     *
     * @param directory - Directory to enter.
     * @throws {ChangeDirectoryError} When the directory cannot be entered.
     */
    function pushd(directory) {
        if (backend.isBrowser)
            return;
        const previous = cwd();
        chdir(directory);
        history.push(previous);
    }
    /**
     * Pops the directory stack.
     *
     * @returns The directory returned to, or `undefined` if empty.
     * @throws {ChangeDirectoryError} When the popped directory cannot be entered.
     */
    function popd() {
        if (backend.isBrowser || history.length === 0)
            return undefined;
        const index = history.length - 1;
        const directory = history[index];
        chdir(directory);
        if (index > 0)
            history.pop();
        return directory;
    }
    function execPath() {
        if (typeof cachedExecPath === "string")
            return cachedExecPath;
        try {
            cachedExecPath = backend.execPathValue() ?? "";
        }
        catch {
            cachedExecPath = "";
        }
        return cachedExecPath;
    }
    /**
     * Exits the process.
     *
     * @param code - Optional exit code.
     * @throws {Error} On hosts that cannot exit.
     */
    function exit(code) {
        backend.exit(code);
    }
    return {
        args: backend.args,
        pid: backend.pid,
        ppid: backend.ppid,
        cwd,
        chdir,
        pushd,
        popd,
        execPath,
        exit,
        stdin: backend.stdin,
        stdout: normalizeWriter(backend.stdout),
        stderr: normalizeWriter(backend.stderr),
        ChangeDirectoryError,
        encodeChunk,
    };
}
