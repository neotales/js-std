import type { EnvBackend } from "./_core.js";
/** Deno backend: binds Deno.env and Deno.Command once at init. */
export declare function createDenoBackend(): EnvBackend;
