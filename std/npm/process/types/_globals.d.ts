type DenoReader = {
    read(data: Uint8Array): Promise<number | null>;
    readSync(data: Uint8Array): number | null;
    isTerminal(): boolean;
    close(): void;
};
type DenoWriter = {
    write(data: Uint8Array): Promise<number>;
    writeSync(data: Uint8Array): number;
    isTerminal(): boolean;
    close(): void;
};
type DenoRuntime = {
    args: string[];
    pid: number;
    ppid: number;
    cwd(): string;
    chdir(directory: string): void;
    exit(code?: number): never;
    execPath(): string;
    build: {
        os: string;
    };
    stdin: DenoReader;
    stdout: DenoWriter;
    stderr: DenoWriter;
};
type BrowserWindow = {
    close?(): void;
    location: {
        pathname: string;
    };
};
type RuntimeGlobals = typeof globalThis & {
    Bun?: unknown;
    Deno?: DenoRuntime;
    /** QuickJS-ng exposes the script filename followed by user arguments here. */
    scriptArgs?: string[];
    /** QuickJS-ng and JerryScript expose host output as `print`. */
    print?: (...values: unknown[]) => void;
    /** QuickJS-ng's argv0 is the runtime executable path. */
    argv0?: string;
    navigator?: unknown;
    process?: NodeJS.Process;
    Vael?: {
        getBuiltInModule?(specifier: string): unknown;
    };
    /** QuickJS-ng's optional `--std` standard library globals. */
    std?: QuickJSStd;
    os?: QuickJSOs;
    /** txiki.js runtime namespace. */
    tjs?: TxikiRuntime;
    window?: BrowserWindow;
};
type QuickJSFile = {
    read(buffer: ArrayBuffer, offset?: number, length?: number): number;
    write(buffer: ArrayBuffer, offset?: number, length?: number): number;
    fileno(): number;
    close(): void;
};
type QuickJSStd = {
    in: QuickJSFile;
    out: QuickJSFile;
    err: QuickJSFile;
    exit(code?: number): never;
};
type QuickJSOs = {
    getpid(): number;
    getcwd(): [string, number];
    chdir(path: string): number;
    exePath(): string;
    isatty(fd: number): boolean;
};
type TxikiStream = {
    getReader(): {
        read(): Promise<{
            value?: Uint8Array;
            done: boolean;
        }>;
    };
    getWriter(): {
        write(data: Uint8Array): Promise<void>;
    };
};
type TxikiRuntime = {
    args: string[];
    pid: number;
    ppid: number;
    cwd: string;
    chdir(path: string): void;
    exePath: string;
    exit(code?: number): never;
    stdin: TxikiStream;
    stdout: TxikiStream;
    stderr: TxikiStream;
};
export declare const globals: RuntimeGlobals;
/** Returns Vael's native module object when running under VaelJS. */
export declare function vaelModule<T>(specifier: string): T | undefined;
/** Resolves process metadata through Vael's loader before consulting globals. */
export interface VaelProcInfo {
    pid?: number;
    ppid?: number | null;
    exe?: string | null;
    cmdline?: unknown;
}
/** Current process info from vael:os/proc, when running under VaelJS (guarded, no static import). */
export declare function vaelProcCurrent(): VaelProcInfo | undefined;
export declare function processModule(): NodeJS.Process | undefined;
/** Gets runtime arguments without dropping arguments in Node-compatible Vael profiles. */
export declare function runtimeArgs(): string[];
/** Preserves Node's argv/eval slicing rules for a supplied process descriptor. */
export declare function nodeRuntimeArgs(runtime: Pick<NodeJS.Process, "argv" | "execArgv"> | undefined): string[];
export declare const isBrowser: boolean;
/**
 * Resolves a Node builtin module synchronously.
 *
 * Resolves Node builtins without dynamic imports. Under Vael, when
 * `Vael.getBuiltInModule` exists its result is authoritative — including
 * `undefined` for a withheld `node:*` module in native/Lite mode (Node compat
 * disabled); denied modules are never resurrected via
 * `process.getBuiltinModule`. The process accessor fallback applies only on
 * non-Vael hosts. Lookup errors propagate without retry; hosts without either
 * accessor return `undefined`.
 *
 * @template T The builtin module type.
 * @param name The builtin module specifier, for example `node:fs`.
 * @returns The builtin module, or `undefined` when the host cannot provide it.
 */
export declare function getBuiltinModule<T>(name: string): T | undefined;
/**
 * Resolves native Vael modules first. When Vael exposes a
 * `getBuiltInModule` accessor its result is final for every specifier —
 * crucially, `undefined` for a `node:*` module means Vael has withheld it
 * (native/Lite mode, Node compat disabled) and the module must stay denied:
 * it is never resurrected through the process accessor (H-9 sandbox guard).
 * The legacy process-accessor fallback runs only for non-Vael hosts (no
 * Vael global, or no accessor on it). Lookup errors propagate unchanged.
 */
export declare function resolveBuiltinModule<T>(vael: {
    getBuiltInModule?(specifier: string): unknown;
} | undefined, legacyLookup: (specifier: string) => unknown, name: string): T | undefined;
export {};
