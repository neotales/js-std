/**
 * @neotales/process for txiki.js: binds the txiki.js host backend once at module
 * initialization with no per-call runtime branching and no sibling-runtime imports.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { type ProcessApi } from "./_core.js";
export declare const args: ProcessApi["args"];
export declare const pid: ProcessApi["pid"];
export declare const ppid: ProcessApi["ppid"];
export declare const cwd: ProcessApi["cwd"];
export declare const chdir: ProcessApi["chdir"];
export declare const pushd: ProcessApi["pushd"];
export declare const popd: ProcessApi["popd"];
export declare const execPath: ProcessApi["execPath"];
export declare const exit: ProcessApi["exit"];
export declare const stdin: ProcessApi["stdin"];
export declare const stdout: ProcessApi["stdout"];
export declare const stderr: ProcessApi["stderr"];
export declare const ChangeDirectoryError: ProcessApi["ChangeDirectoryError"];
export declare const encodeChunk: ProcessApi["encodeChunk"];
export type { StdReader, StdWriter } from "./_core.js";
