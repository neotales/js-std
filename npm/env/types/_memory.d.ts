import type { EnvBackend } from "./_core.js";
/** Universal fallback backend (browser, workerd, QuickJS-ng without commands). */
export declare function createMemoryBackend(): EnvBackend;
export declare function hasQuickJsStd(): boolean;
