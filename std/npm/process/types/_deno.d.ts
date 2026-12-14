import { type ProcessBackend } from "./_core.js";
/** Deno backend: binds Deno.cwd/chdir/exit/execPath/pid/ppid/args/stdio once at init. */
export declare function createDenoProcessBackend(): ProcessBackend;
