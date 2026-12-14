/**
 * @neotales/process for txiki.js: binds the txiki.js host backend once at module
 * initialization with no per-call runtime branching and no sibling-runtime imports.
 *
 * @module
 */
import { createProcessApi, type ProcessApi } from "./_core.ts";
import { createTxikiProcessBackend } from "./_txiki.ts";

const api: ProcessApi = createProcessApi(createTxikiProcessBackend());

export const args: ProcessApi["args"] = api.args;
export const pid: ProcessApi["pid"] = api.pid;
export const ppid: ProcessApi["ppid"] = api.ppid;
export const cwd: ProcessApi["cwd"] = api.cwd;
export const chdir: ProcessApi["chdir"] = api.chdir;
export const pushd: ProcessApi["pushd"] = api.pushd;
export const popd: ProcessApi["popd"] = api.popd;
export const execPath: ProcessApi["execPath"] = api.execPath;
export const exit: ProcessApi["exit"] = api.exit;
export const stdin: ProcessApi["stdin"] = api.stdin;
export const stdout: ProcessApi["stdout"] = api.stdout;
export const stderr: ProcessApi["stderr"] = api.stderr;
export const ChangeDirectoryError: ProcessApi["ChangeDirectoryError"] = api.ChangeDirectoryError;
export const encodeChunk: ProcessApi["encodeChunk"] = api.encodeChunk;
export type { StdReader, StdWriter } from "./_core.ts";
