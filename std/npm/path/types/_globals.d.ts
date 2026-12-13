type RuntimeGlobals = typeof globalThis & {
    Deno?: {
        build?: {
            os?: string;
        };
        cwd?: () => string;
    };
    navigator?: {
        platform?: string;
    };
    process?: {
        cwd?: () => string;
        platform?: string;
    };
    Vael?: {
        getBuiltInModule?(specifier: string): unknown;
    };
    tjs?: {
        cwd?: string;
    };
    os?: {
        getcwd?: () => [string, number];
    };
};
export declare const globals: RuntimeGlobals;
export declare const isWindows: boolean;
export declare function cwd(errorMessage: string): string;
export {};
