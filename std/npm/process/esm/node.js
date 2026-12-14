/**
 * @neotales/process for Node.js: binds the Node.js host backend once at module
 * initialization with no per-call runtime branching and no sibling-runtime imports.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { createProcessApi } from "./_core.js";
import { createNodeProcessBackend } from "./_node.js";
const api = createProcessApi(createNodeProcessBackend());
export const args = api.args;
export const pid = api.pid;
export const ppid = api.ppid;
export const cwd = api.cwd;
export const chdir = api.chdir;
export const pushd = api.pushd;
export const popd = api.popd;
export const execPath = api.execPath;
export const exit = api.exit;
export const stdin = api.stdin;
export const stdout = api.stdout;
export const stderr = api.stderr;
export const ChangeDirectoryError = api.ChangeDirectoryError;
export const encodeChunk = api.encodeChunk;
