import { type CommandsOptions } from "./_expand.js";
type SpawnSyncFn = (exe: string, args: string[], options: Record<string, unknown>) => {
    error?: Error & {
        code?: string;
    };
    status: number | null;
    signal: string | null;
    stdout: Uint8Array | string | null;
};
type SpawnFn = (exe: string, args: string[], options: Record<string, unknown>) => {
    stdout: {
        on(event: string, cb: (chunk: Uint8Array) => void): void;
    } | null;
    kill(signal?: string): void;
    on(event: string, cb: (...args: unknown[]) => void): void;
};
/** Shared synchronous Node child_process runner for bound adapters. */
export declare function runNodeSync(spawnSync: SpawnSyncFn, exe: string, args: string[], options: CommandsOptions): string;
/** Shared asynchronous Node child_process runner for bound adapters. */
export declare function runNodeAsync(spawn: SpawnFn, exe: string, args: string[], options: CommandsOptions): Promise<string>;
export {};
