import { type EnvBackend } from "./_core.js";
/** Node backend: binds process.env and node:child_process once at init. */
export declare function createNodeBackend(): EnvBackend;
