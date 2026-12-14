/**
 * @neotales/process for txiki.js: binds the txiki.js host backend once at module
 * initialization with no per-call runtime branching and no sibling-runtime imports.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { type StdReader, type StdWriter } from "./_core.js";
/** Command-line arguments, excluding the executable and script path. */
export declare const args: ReadonlyArray<string>;
/** Process ID of the current process (0 in the browser fallback). */
export declare const pid: number;
/** Process ID of the parent process (0 in the browser fallback). */
export declare const ppid: number;
/**
 * Gets the current working directory.
 *
 * @returns The absolute current directory path.
 *
 * @example
 * ```ts
 * import { cwd } from "@neotales/process/txiki";
 *
 * console.log(cwd()); // "/home/user/project"
 * ```
 */
export declare const cwd: () => string;
/**
 * Changes the current working directory.
 *
 * @param directory - The directory to change to.
 * @throws {ChangeDirectoryError} When the directory cannot be entered.
 *
 * @example
 * ```ts
 * import { chdir, cwd } from "@neotales/process/txiki";
 *
 * chdir("/tmp");
 * console.log(cwd()); // "/tmp"
 * ```
 */
export declare const chdir: (directory: string) => void;
/**
 * Pushes the current directory and changes to `directory`.
 *
 * @param directory - The directory to change to.
 * @throws {ChangeDirectoryError} When the directory cannot be entered.
 *
 * @example
 * ```ts
 * import { pushd, popd, cwd } from "@neotales/process/txiki";
 *
 * pushd("/tmp");
 * console.log(cwd()); // "/tmp"
 * console.log(popd()); // previous directory
 * ```
 */
export declare const pushd: (directory: string) => void;
/**
 * Pops the directory stack and changes back to the popped directory.
 *
 * @returns The directory returned to, or `undefined` if the stack is empty.
 * @throws {ChangeDirectoryError} When the popped directory cannot be entered.
 *
 * @example
 * ```ts
 * import { pushd, popd } from "@neotales/process/txiki";
 *
 * pushd("/tmp");
 * console.log(popd()); // previous directory
 * ```
 */
export declare const popd: () => string | undefined;
/**
 * Gets the path to the current executable.
 *
 * @returns The executable path, or an empty string if unavailable.
 *
 * @example
 * ```ts
 * import { execPath } from "@neotales/process/txiki";
 *
 * console.log(execPath()); // "/usr/bin/deno"
 * ```
 */
export declare const execPath: () => string;
/**
 * Exits the process with an optional code.
 *
 * @param code - Optional exit code (default 0).
 * @throws {Error} On hosts that cannot exit (for example, the browser fallback).
 *
 * @example
 * ```ts
 * import { exit } from "@neotales/process/txiki";
 *
 * exit(0);
 * ```
 */
export declare const exit: (code?: number) => void;
/** Standard input reader. */
export declare const stdin: StdReader;
/** Standard output writer. */
export declare const stdout: StdWriter;
/** Standard error writer. */
export declare const stderr: StdWriter;
/**
 * Error thrown when changing directory fails.
 *
 * @example
 * ```ts
 * import { chdir, ChangeDirectoryError } from "@neotales/process/txiki";
 *
 * try {
 *   chdir("/nonexistent/path");
 * } catch (error) {
 *   if (error instanceof ChangeDirectoryError) console.error(error.message);
 * }
 * ```
 */
export { ChangeDirectoryError } from "./_core.js";
/**
 * Encodes a string as UTF-8 bytes.
 *
 * @param value - The string to encode.
 * @returns The UTF-8 bytes.
 *
 * @example
 * ```ts
 * import { encodeChunk } from "@neotales/process/txiki";
 *
 * console.log(encodeChunk("hi")); // Uint8Array [104, 105]
 * ```
 */
export declare const encodeChunk: (value: string) => Uint8Array;
export type { StdReader, StdWriter } from "./_core.js";
