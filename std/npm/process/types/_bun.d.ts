import { type ProcessBackend } from "./_core.js";
/** Bun backend: binds Bun/Node-compatible process.* and node:fs/node:tty once at init. */
export declare function createBunProcessBackend(): ProcessBackend;
