type DenoCommandOutput = {
    code: number;
    stdout: Uint8Array;
    stderr: Uint8Array;
};
type DenoCommandStatus = {
    code: number;
    signal: string | null;
    success: boolean;
};
type DenoChildProcess = {
    stdout: ReadableStream<Uint8Array>;
    stderr: ReadableStream<Uint8Array>;
    status: Promise<DenoCommandStatus>;
    kill(signal?: string): void;
};
type DenoCommandInstance = {
    outputSync(): DenoCommandOutput;
    spawn(): DenoChildProcess;
};
type DenoRuntime = {
    args: string[];
    build: {
        os: string;
    };
    Command: new (command: string, options?: {
        args?: string[];
        stdout?: "piped" | "null";
        stderr?: "piped" | "null";
        signal?: AbortSignal;
    }) => DenoCommandInstance;
    env: {
        get(name: string): string | undefined;
        set(name: string, value: string): void;
        delete(name: string): void;
        toObject(): Record<string, string>;
    };
};
type RuntimeProcess = NodeJS.Process & {
    getBuiltinModule?(module: string): unknown;
};
type QuickJsStd = {
    getenv(name: string): string | undefined;
    getenviron(): Record<string, string>;
    setenv(name: string, value: string): void;
    unsetenv(name: string): void;
};
type BunRuntime = {
    spawnSync(command: string[], options: {
        stderr: "pipe";
        stdout: "pipe";
        timeout?: number;
        maxBuffer?: number;
    }): {
        error?: Error;
        exitCode?: number;
        signalCode?: string | number | null;
        stderr?: Uint8Array | string;
        stdout?: Uint8Array | string;
    };
    spawn?(command: string[], options: {
        stderr: "pipe";
        stdout: "pipe";
    }): {
        stdout: ReadableStream<Uint8Array> | null;
        stderr: ReadableStream<Uint8Array> | null;
        exited: Promise<number>;
        exitCode: number | null;
        signalCode?: string | number | null;
        kill(signal?: number | string): void;
    };
};
type RuntimeGlobals = {
    Vael?: {
        getBuiltInModule?(specifier: string): unknown;
    };
    Bun?: BunRuntime;
    Deno?: DenoRuntime;
    navigator?: {
        platform?: string;
    };
    process?: RuntimeProcess;
    std?: QuickJsStd;
};
export declare const globals: typeof globalThis & RuntimeGlobals;
type VaelEnvironment = {
    get(name: string): string | undefined;
    set(name: string, value: string): void;
    remove(name: string): void;
    toObject(): Record<string, string>;
};
export declare const vaelEnvironment: VaelEnvironment | undefined;
export declare const vaelProcess: any;
export declare const QUICKJS: boolean;
export declare const BROWSER: boolean;
export declare const WINDOWS: boolean;
export declare function getRuntimeArgs(): string[];
export declare function loadChildProcess(): typeof import("node:child_process") | undefined;
/** Loads Vael's native synchronous executor without importing a runtime specifier. */
export declare function loadVaelExec(): {
    execSync?: (program: string, args: readonly string[], options?: {
        stdout?: "piped";
        stderr?: "piped";
        timeout?: number;
        maxOutputBytes?: number;
    }) => {
        code: number;
        signal: string | null;
        success: boolean;
        timedOut: boolean;
        truncated: boolean;
        stdout: Uint8Array;
        stderr: Uint8Array;
        text(): string;
    };
} | undefined;
export {};
