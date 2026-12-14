import { history } from "./history.ts";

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
  /** The underlying cause, when available. */
  override readonly cause?: unknown;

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
  constructor(message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = "ChangeDirectoryError";
    this.cause = options?.cause;
  }
}

let cachedDecoder: TextDecoder | undefined;
let cachedEncoder: TextEncoder | undefined;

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
export function encodeChunk(value: string): Uint8Array {
  if (typeof TextEncoder !== "undefined") {
    cachedEncoder ??= new TextEncoder();
    return cachedEncoder.encode(value);
  }
  const bytes: number[] = [];
  for (const ch of value) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x80) bytes.push(cp);
    else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    else if (cp < 0x10000) bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    else bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  return new Uint8Array(bytes);
}

/** Normalizes a string-or-bytes chunk to bytes. */
export function toBytes(chunk: Uint8Array | string): Uint8Array {
  return typeof chunk === "string" ? encodeChunk(chunk) : chunk;
}

/** Decodes UTF-8 bytes (with a pure-JS fallback). */
export function decodeChunk(chunk: Uint8Array): string {
  if (typeof TextDecoder !== "undefined") {
    cachedDecoder ??= new TextDecoder();
    return cachedDecoder.decode(chunk);
  }
  let result = "";
  for (let index = 0; index < chunk.length;) {
    const first = chunk[index++]!;
    if (first < 0x80) {
      result += String.fromCharCode(first);
      continue;
    }
    let codePoint: number;
    let continuationCount: number;
    let minimum: number;
    if (first >= 0xc2 && first <= 0xdf) {
      codePoint = first & 0x1f;
      continuationCount = 1;
      minimum = 0x80;
    } else if (first >= 0xe0 && first <= 0xef) {
      codePoint = first & 0x0f;
      continuationCount = 2;
      minimum = 0x800;
    } else if (first >= 0xf0 && first <= 0xf4) {
      codePoint = first & 0x07;
      continuationCount = 3;
      minimum = 0x10000;
    } else {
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
    if (
      !valid ||
      codePoint < minimum ||
      codePoint > 0x10ffff ||
      (codePoint >= 0xd800 && codePoint <= 0xdfff)
    ) {
      result += "\ufffd";
      continue;
    }
    result += String.fromCodePoint(codePoint);
  }
  return result;
}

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

function logFallback(message: string, error = false): void {
  const host = globalThis as { print?: (...values: unknown[]) => void };
  if (host.print) {
    host.print(message);
  } else if (error) {
    console.error(message);
  } else {
    console.log(message);
  }
}

/** Console/print fallback writer used by hosts without fd streams. */
export function createFallbackWriter(error: boolean): StdWriter {
  const writer: StdWriter = {
    buffer: "",
    write(chunk: Uint8Array | string): Promise<number> {
      const bytes = toBytes(chunk);
      if (bytes.length === 0) return Promise.resolve(0);
      return new Promise<number>((resolve) => {
        let msg = decodeChunk(bytes);
        let buffer = writer.buffer as string;
        if (msg.includes("\n")) {
          const messages = msg.split("\n");
          for (let i = 0; i < messages.length - 1; i++) {
            if (buffer.length > 0) {
              logFallback(buffer + messages[i], error);
              writer.buffer = buffer = "";
              continue;
            }
            logFallback(messages[i]!, error);
          }
          msg = messages[messages.length - 1]!;
        }
        if (!msg.endsWith("\n")) {
          writer.buffer = (writer.buffer as string) + msg;
          resolve(bytes.length);
        } else {
          writer.buffer = "";
          logFallback(buffer + msg, error);
          resolve(bytes.length);
        }
      });
    },
    writeSync(chunk: Uint8Array | string): number {
      const bytes = toBytes(chunk);
      if (bytes.length === 0) return 0;
      let msg = decodeChunk(bytes);
      let buffer = writer.buffer as string;
      if (msg.includes("\n")) {
        const messages = msg.split("\n");
        for (let i = 0; i < messages.length - 1; i++) {
          if (buffer.length > 0) {
            logFallback(buffer + messages[i], error);
            writer.buffer = buffer = "";
            continue;
          }
          logFallback(messages[i]!, error);
        }
        msg = messages[messages.length - 1]!;
      }
      if (!msg.endsWith("\n")) {
        writer.buffer = (writer.buffer as string) + msg;
      } else {
        writer.buffer = "";
        logFallback(buffer + msg, error);
      }
      return bytes.length;
    },
    isTerm(): boolean {
      return false;
    },
    close(): void {},
  };
  return writer;
}

/** Null stdin reader used by hosts without input streams. */
export function createNullReader(): StdReader {
  return {
    read(_data: Uint8Array): Promise<number | null> {
      return Promise.resolve(null);
    },
    readSync(_data: Uint8Array): number | null {
      return null;
    },
    isTerm(): boolean {
      return false;
    },
    close(): void {},
  };
}

/** Reader/writer that throws on use (host advertises a capability it lacks). */
export function createUnavailableStreams(message: string): {
  stdin: StdReader;
  stdout: StdWriter;
  stderr: StdWriter;
} {
  const fail = (): never => {
    throw new Error(message);
  };
  return {
    stdin: {
      read: async () => fail(),
      readSync: () => fail(),
      isTerm: () => fail(),
      close(): void {},
    },
    stdout: {
      write: async () => fail(),
      writeSync: () => fail(),
      isTerm: () => fail(),
      close(): void {},
    },
    stderr: {
      write: async () => fail(),
      writeSync: () => fail(),
      isTerm: () => fail(),
      close(): void {},
    },
  };
}

/** Normalizes a writer to accept string chunks. */
export function normalizeWriter(writer: StdWriter): StdWriter {
  return {
    write: (chunk: Uint8Array | string) => writer.write(toBytes(chunk)),
    writeSync: (chunk: Uint8Array | string) => writer.writeSync(toBytes(chunk)),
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
export function guardedGetBuiltinModule(
  specifier: string,
  proc: { getBuiltinModule?(specifier: string): unknown } | undefined,
): unknown {
  const vael = (globalThis as { Vael?: { getBuiltInModule?: unknown } }).Vael;
  if (typeof vael?.getBuiltInModule === "function") return undefined;
  try {
    return proc?.getBuiltinModule?.(specifier);
  } catch {
    return undefined;
  }
}

/** Preserves Node's argv/eval slicing rules for a supplied process descriptor. */
export function nodeRuntimeArgs(
  runtime: Pick<NodeJS.Process, "argv" | "execArgv"> | undefined,
): string[] {
  if (!runtime) return [];
  const isEval = runtime.execArgv.some((argument: string) =>
    argument === "-e" || argument === "-p" || argument === "--eval" ||
    argument === "--print" || argument.startsWith("--eval=") ||
    argument.startsWith("--print=")
  );
  return runtime.argv.slice(isEval ? 1 : 2);
}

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
export function createProcessApi(backend: ProcessBackend): ProcessApi {
  let cachedExecPath: string | undefined;

  function cwd(): string {
    return backend.cwd();
  }

  /**
   * Changes directory.
   *
   * @param directory - Directory to enter.
   * @throws {ChangeDirectoryError} When the directory cannot be entered.
   */
  function chdir(directory: string): void {
    if (backend.isBrowser) return;
    try {
      backend.chdirRaw(directory);
    } catch (e) {
      if (e instanceof ChangeDirectoryError) throw e;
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
  function pushd(directory: string): void {
    if (backend.isBrowser) return;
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
  function popd(): string | undefined {
    if (backend.isBrowser || history.length === 0) return undefined;
    const index = history.length - 1;
    const directory = history[index]!;
    chdir(directory);
    if (index > 0) history.pop();
    return directory;
  }

  function execPath(): string {
    if (typeof cachedExecPath === "string") return cachedExecPath;
    try {
      cachedExecPath = backend.execPathValue() ?? "";
    } catch {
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
  function exit(code?: number): void {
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
