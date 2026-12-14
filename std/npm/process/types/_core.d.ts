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
export declare class ChangeDirectoryError extends Error {
    /** The underlying cause, when available. */
    readonly cause?: unknown;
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
    constructor(message: string, options?: {
        cause?: unknown;
    });
}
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
export declare function encodeChunk(value: string): Uint8Array;
/** Normalizes a string-or-bytes chunk to bytes. */
export declare function toBytes(chunk: Uint8Array | string): Uint8Array;
/** Decodes UTF-8 bytes (with a pure-JS fallback). */
export declare function decodeChunk(chunk: Uint8Array): string;
/**
 * A standard output writer, which represents the standard
 * output or error stream of the process.
 */
export interface StdWriter extends Record<string, unknown> {
    /**
     * Asynchronously writes a chunk.
     *
     * @param chunk - Bytes or text to write.
     * @returns A promise for the number of bytes written.
     *
     * @example
     * ```ts
     * import { stdout } from "@neotales/process";
     *
     * console.log(await stdout.write("hi\n")); // bytes written
     * ```
     */
    write(chunk: Uint8Array | string): Promise<number>;
    /**
     * Synchronously writes a chunk.
     *
     * @param chunk - Bytes or text to write.
     * @returns The number of bytes written.
     *
     * @example
     * ```ts
     * import { stdout } from "@neotales/process";
     *
     * console.log(stdout.writeSync("hi\n")); // 3
     * ```
     */
    writeSync(chunk: Uint8Array | string): number;
    /**
     * Whether this stream is attached to a terminal.
     *
     * @returns `true` if it is a terminal.
     *
     * @example
     * ```ts
     * import { stdout } from "@neotales/process";
     *
     * console.log(stdout.isTerm());
     * ```
     */
    isTerm(): boolean;
    /**
     * Closes the stream.
     *
     * @example
     * ```ts
     * import { stdout } from "@neotales/process";
     *
     * stdout.close();
     * ```
     */
    close(): void;
}
/**
 * A standard input reader, which represents the standard input
 * stream of the process.
 */
export interface StdReader extends Record<string, unknown> {
    /**
     * Asynchronously reads into `data`.
     *
     * @param data - Buffer to fill.
     * @returns A promise for bytes read, or `null` at end of input.
     *
     * @example
     * ```ts
     * import { stdin } from "@neotales/process";
     *
     * console.log(await stdin.read(new Uint8Array(1024)));
     * ```
     */
    read(data: Uint8Array): Promise<number | null>;
    /**
     * Synchronously reads into `data`.
     *
     * @param data - Buffer to fill.
     * @returns Bytes read, or `null` at end of input.
     *
     * @example
     * ```ts
     * import { stdin } from "@neotales/process";
     *
     * console.log(stdin.readSync(new Uint8Array(1024)));
     * ```
     */
    readSync(data: Uint8Array): number | null;
    /**
     * Whether this stream is attached to a terminal.
     *
     * @returns `true` if it is a terminal.
     *
     * @example
     * ```ts
     * import { stdin } from "@neotales/process";
     *
     * console.log(stdin.isTerm());
     * ```
     */
    isTerm(): boolean;
    /**
     * Closes the stream.
     *
     * @example
     * ```ts
     * import { stdin } from "@neotales/process";
     *
     * stdin.close();
     * ```
     */
    close(): void;
}
/** Console/print fallback writer used by hosts without fd streams. */
export declare function createFallbackWriter(error: boolean): StdWriter;
/** Null stdin reader used by hosts without input streams. */
export declare function createNullReader(): StdReader;
/** Reader/writer that throws on use (host advertises a capability it lacks). */
export declare function createUnavailableStreams(message: string): {
    stdin: StdReader;
    stdout: StdWriter;
    stderr: StdWriter;
};
/** Normalizes a writer to accept string chunks. */
export declare function normalizeWriter(writer: StdWriter): StdWriter;
/**
 * H-9 guard: when `Vael.getBuiltInModule` exists its result is final
 * (including denial), so `process.getBuiltinModule` must never be called —
 * it would resurrect a denied `node:*`/`vael:*` specifier. Returns
 * `undefined` in that case; otherwise delegates (in try/catch) to the
 * supplied process-like object.
 */
export declare function guardedGetBuiltinModule(specifier: string, proc: {
    getBuiltinModule?(specifier: string): unknown;
} | undefined): unknown;
/** Preserves Node's argv/eval slicing rules for a supplied process descriptor. */
export declare function nodeRuntimeArgs(runtime: Pick<NodeJS.Process, "argv" | "execArgv"> | undefined): string[];
/** Host process backend bound once by a runtime adapter. */
export interface ProcessBackend {
    cwd(): string;
    chdirRaw(directory: string): void;
    exit(code?: number): void;
    execPathValue(): string;
    pid: number;
    ppid: number;
    args: ReadonlyArray<string>;
    stdin: StdReader;
    stdout: StdWriter;
    stderr: StdWriter;
    isBrowser: boolean;
}
export interface ProcessApi {
    args: ReadonlyArray<string>;
    pid: number;
    ppid: number;
    cwd(): string;
    chdir(directory: string): void;
    pushd(directory: string): void;
    popd(): string | undefined;
    execPath(): string;
    exit(code?: number): void;
    stdin: StdReader;
    stdout: StdWriter;
    stderr: StdWriter;
    ChangeDirectoryError: typeof ChangeDirectoryError;
    encodeChunk(value: string): Uint8Array;
}
/** Creates the full process API for a backend bound once at module initialization. */
export declare function createProcessApi(backend: ProcessBackend): ProcessApi;
