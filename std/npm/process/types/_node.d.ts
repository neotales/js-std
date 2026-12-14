import { type ProcessBackend } from "./_core.js";
/** Node backend: binds process.* and node:fs/node:tty once at init. */
export declare function createNodeProcessBackend(): ProcessBackend;
