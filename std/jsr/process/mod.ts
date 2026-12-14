/**
 * ## Overview
 *
 * Cross-runtime process utilities providing access to process ID, command-line arguments,
 * executable path, current working directory, directory navigation, and standard I/O streams.
 * Provides full native process support in Deno, Node.js, and Bun, partial support in
 * runtimes that expose only some process facilities, and a limited browser fallback.
 *
 * ![logo](https://raw.githubusercontent.com/neotales/js-std/refs/heads/dev/eng/assets/logo.png)
 *
 * [![JSR](https://jsr.io/badges/@neotales/process)](https://jsr.io/@neotales/process)
 * [![npm version](https://badge.fury.io/js/@neotales%2Fprocess.svg)](https://badge.fury.io/js/@neotales%2Fprocess)
 *
 * ## Documentation
 *
 * Documentation is available on [jsr.io](https://jsr.io/@neotales/process/doc)
 *
 * A list of other modules can be found at [js-std repository](https://github.com/neotales/js-std/tree/dev/std/jsr)
 *
 * ## Installation
 *
 * ```bash
 * # Deno
 * deno add jsr:@neotales/process
 *
 * # npm from jsr
 * npx jsr add @neotales/process
 *
 * # from npmjs.org
 * npm install @neotales/process
 * ```
 *
 * ## Quick Start
 *
 * ```typescript
 * import { args, pid, execPath, cwd, chdir, exit, stdout } from "@neotales/process";
 *
 * // Access process info
 * console.log("PID:", pid);
 * console.log("Args:", args);
 * console.log("Executable:", execPath());
 * console.log("Working directory:", cwd());
 *
 * // Change directory
 * chdir("../other-project");
 * console.log("New directory:", cwd());
 *
 * // Write to stdout
 * const encoder = new TextEncoder();
 * stdout.writeSync(encoder.encode("Hello from stdout\n"));
 *
 * // Exit with code
 * exit(0);
 * ```
 *
 * ## API Reference
 *
 * ### Constants
 *
 * | Constant | Type | Description |
 * |----------|------|-------------|
 * | `pid` | `number` | The process ID of the current process (0 in browser) |
 * | `ppid` | `number` | The parent process ID (0 in browser) |
 * | `args` | `ReadonlyArray<string>` | Command-line arguments (excludes executable and script path) |
 * | `stdin` | `StdReader` | Standard input stream reader |
 * | `stdout` | `StdWriter` | Standard output stream writer |
 * | `stderr` | `StdWriter` | Standard error stream writer |
 *
 * ```typescript
 * import { pid, args } from "@neotales/process";
 *
 * // Process ID
 * console.log(`Running as PID: ${pid}`);
 *
 * // Command-line arguments (e.g., `deno run script.ts --flag value`)
 * // args = ["--flag", "value"]
 * for (const arg of args) {
 *     console.log(`Arg: ${arg}`);
 * }
 * ```
 *
 * ### Directory Functions
 *
 * | Function | Description |
 * |----------|-------------|
 * | `cwd()` | Returns the current working directory |
 * | `chdir(directory)` | Changes the current working directory |
 * | `pushd(directory)` | Push directory to stack and change to it |
 * | `popd()` | Pop directory from stack and change to it |
 * | `execPath()` | Returns the path to the current executable |
 *
 * ```typescript
 * import { cwd, chdir, pushd, popd, execPath } from "@neotales/process";
 *
 * // Get current directory
 * console.log(cwd()); // "/home/user/project"
 *
 * // Change directory
 * chdir("../other");
 * console.log(cwd()); // "/home/user/other"
 *
 * // Use pushd/popd for temporary directory changes
 * pushd("/tmp");
 * console.log(cwd()); // "/tmp"
 * const prevDir = popd();
 * console.log(prevDir); // "/tmp"
 *
 * // Get executable path
 * console.log(execPath()); // "/usr/bin/deno" or similar
 * ```
 *
 * ### Process Control
 *
 * | Function | Description |
 * |----------|-------------|
 * | `exit(code?)` | Exits the process with optional exit code (default: 0) |
 *
 * ```typescript
 * import { exit } from "@neotales/process";
 *
 * // Exit successfully
 * exit(0);
 *
 * // Exit with error
 * exit(1);
 * ```
 *
 * ### Standard Streams
 *
 * | Interface | Methods |
 * |-----------|---------|
 * | `StdWriter` | `write(chunk)`, `writeSync(chunk)`, `isTerm()`, `close()` |
 * | `StdReader` | `read(data)`, `readSync(data)`, `isTerm()`, `close()` |
 *
 * ```typescript
 * import { stdout, stderr, stdin } from "@neotales/process";
 *
 * const encoder = new TextEncoder();
 * const decoder = new TextDecoder();
 *
 * // Write to stdout
 * stdout.writeSync(encoder.encode("Output message\n"));
 * await stdout.write(encoder.encode("Async output\n"));
 *
 * // Write to stderr
 * stderr.writeSync(encoder.encode("Error message\n"));
 *
 * // Check if stream is a terminal
 * if (stdout.isTerm()) {
 *     console.log("Running in interactive terminal");
 * }
 *
 * // Read from stdin
 * const buffer = new Uint8Array(1024);
 * const bytesRead = stdin.readSync(buffer);
 * if (bytesRead !== null && bytesRead > 0) {
 *     console.log("Input:", decoder.decode(buffer.subarray(0, bytesRead)));
 * }
 * ```
 *
 * ### Error Classes
 *
 * | Class | Description |
 * |-------|-------------|
 * | `ChangeDirectoryError` | Thrown when `chdir()` fails (e.g., directory not found) |
 *
 * ```typescript
 * import { chdir, ChangeDirectoryError } from "@neotales/process";
 *
 * try {
 *     chdir("/nonexistent/path");
 * } catch (error) {
 *     if (error instanceof ChangeDirectoryError) {
 *         console.error("Failed to change directory:", error.message);
 *     }
 * }
 * ```
 *
 * ## Browser Support (Experimental)
 *
 * The browser polyfill provides limited functionality:
 *
 * | Feature | Browser Behavior |
 * |---------|------------------|
 * | `pid` | Always returns 0 |
 * | `args` | Returns empty array |
 * | `cwd()` | Returns `location.pathname` |
 * | `chdir()`/`pushd()`/`popd()` | No-op |
 * | `exit()` | Throws because a browser cannot exit the host process |
 * | `stdout/stderr` | Write to console |
 * | `stdin` | Returns null for reads |
 *
 * ## License
 *
 * [MIT License](./LICENSE.md)
 *
 * @module
 */
import {
  createProcessApi,
  type ProcessApi,
  type ProcessBackend,
  type StdReader,
  type StdWriter,
} from "./_core.ts";
import { createVaelProcessBackend } from "./_vael.ts";
import { createDenoProcessBackend } from "./_deno.ts";
import { createBunProcessBackend } from "./_bun.ts";
import { createNodeProcessBackend } from "./_node.ts";
import { createTxikiProcessBackend } from "./_txiki.ts";
import { createFallbackProcessBackend } from "./_fallback.ts";

type HostGlobals = {
  Vael?: { getBuiltInModule?(specifier: string): unknown };
  Deno?: unknown;
  Bun?: unknown;
  process?: unknown;
  tjs?: unknown;
};
const host: HostGlobals = globalThis as HostGlobals;

// Bind-once dispatch: detect the host once and invoke ONLY the matching
// lazy factory; other adapters are never probed or constructed.
const selectedBackend: ProcessBackend = host.Vael
  ? createVaelProcessBackend()
  : host.Deno
    ? createDenoProcessBackend()
    : host.Bun
      ? createBunProcessBackend()
      : host.process
        ? createNodeProcessBackend()
        : host.tjs
          ? createTxikiProcessBackend()
          : createFallbackProcessBackend();
const api: ProcessApi = createProcessApi(selectedBackend);

/** Command-line arguments, excluding the executable and script path. */
export const args: ReadonlyArray<string> = api.args;
/** Process ID of the current process (0 in the browser fallback). */
export const pid: number = api.pid;
/** Process ID of the parent process (0 in the browser fallback). */
export const ppid: number = api.ppid;
/**
 * Gets the current working directory.
 *
 * @returns The absolute current directory path.
 *
 * @example
 * ```ts
 * import { cwd } from "@neotales/process";
 *
 * console.log(cwd()); // "/home/user/project"
 * ```
 */
export const cwd: () => string = api.cwd;
/**
 * Changes the current working directory.
 *
 * @param directory - The directory to change to.
 * @throws {ChangeDirectoryError} When the directory cannot be entered.
 *
 * @example
 * ```ts
 * import { chdir, cwd } from "@neotales/process";
 *
 * chdir("/tmp");
 * console.log(cwd()); // "/tmp"
 * ```
 */
export const chdir: (directory: string) => void = api.chdir;
/**
 * Pushes the current directory and changes to `directory`.
 *
 * @param directory - The directory to change to.
 * @throws {ChangeDirectoryError} When the directory cannot be entered.
 *
 * @example
 * ```ts
 * import { pushd, popd, cwd } from "@neotales/process";
 *
 * pushd("/tmp");
 * console.log(cwd()); // "/tmp"
 * console.log(popd()); // previous directory
 * ```
 */
export const pushd: (directory: string) => void = api.pushd;
/**
 * Pops the directory stack and changes back to the popped directory.
 *
 * @returns The directory returned to, or `undefined` if the stack is empty.
 * @throws {ChangeDirectoryError} When the popped directory cannot be entered.
 *
 * @example
 * ```ts
 * import { pushd, popd } from "@neotales/process";
 *
 * pushd("/tmp");
 * console.log(popd()); // previous directory
 * ```
 */
export const popd: () => string | undefined = api.popd;
/**
 * Gets the path to the current executable.
 *
 * @returns The executable path, or an empty string if unavailable.
 *
 * @example
 * ```ts
 * import { execPath } from "@neotales/process";
 *
 * console.log(execPath()); // "/usr/bin/deno"
 * ```
 */
export const execPath: () => string = api.execPath;
/**
 * Exits the process with an optional code.
 *
 * @param code - Optional exit code (default 0).
 * @throws {Error} On hosts that cannot exit (for example, the browser fallback).
 *
 * @example
 * ```ts
 * import { exit } from "@neotales/process";
 *
 * exit(0);
 * ```
 */
export const exit: (code?: number) => void = api.exit;
/** Standard input reader. */
export const stdin: StdReader = api.stdin;
/** Standard output writer. */
export const stdout: StdWriter = api.stdout;
/** Standard error writer. */
export const stderr: StdWriter = api.stderr;
/**
 * Error thrown when changing directory fails.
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
export { ChangeDirectoryError } from "./_core.ts";
/**
 * Encodes a string as UTF-8 bytes.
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
export const encodeChunk: (value: string) => Uint8Array = api.encodeChunk;
export type { StdReader, StdWriter } from "./_core.ts";
