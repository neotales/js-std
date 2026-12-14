import type { EnvBackend } from "./_core.js";
/** Bun backend: binds process.env and Bun.spawnSync/Bun.spawn once at init. */
export declare function createBunBackend(): EnvBackend;
