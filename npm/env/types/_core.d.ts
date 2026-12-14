import { type AsyncSubstitutionOptions, type CommandsOptions, type ExpandRunners, type ProtocolHandler, type SubstitutionOptions, UnpermittedCommandError } from "./_expand.js";
export type { AsyncSubstitutionOptions, CommandsOptions, ProtocolHandler, SubstitutionOptions };
export { UnpermittedCommandError };
/**
 * H-9 guard: when `Vael.getBuiltInModule` exists its result is final
 * (including denial), so `process.getBuiltinModule` must never be called —
 * it would resurrect a denied `node:*`/`vael:*` specifier. Returns
 * `undefined` in that case; otherwise delegates (in try/catch) to the
 * supplied process-like object.
 */
export declare function guardedGetBuiltinModule(specifier: string, proc: {
    getBuiltinModule?(specifier: string): unknown;
} | undefined): unknown;
/** Host environment backend bound once by a runtime adapter. */
export interface EnvBackend {
    get(name: string): string | undefined;
    set(name: string, value: string): void;
    remove(name: string): void;
    toObject(): Record<string, string>;
    isWindows: boolean;
    runSync: ExpandRunners["runSync"];
    runAsync: ExpandRunners["runAsync"];
    getArgs(): string[];
}
/** Environment proxy mapping variable names to values (`undefined` when unset). */
export type EnvProxy = Record<string, string | undefined>;
export interface EnvApi {
    UnpermittedCommandError: typeof UnpermittedCommandError;
    proxy: EnvProxy;
    get(name: string): string | undefined;
    expand(template: string, options?: SubstitutionOptions): string;
    expand(template: string, get: (key: string) => string | undefined, set: (key: string, value: string) => void, options?: SubstitutionOptions): string;
    set(name: string, value: string): void;
    remove(name: string): void;
    has(name: string): boolean;
    toObject(): Record<string, string | undefined>;
    merge(values: Record<string, string | undefined | null>): void;
    union(values: Record<string, string | undefined>): void;
    getPath(): string;
    path(): string;
    setPath(value: string): void;
    hasPath(value: string, paths?: string[]): boolean;
    joinPath(paths: string[]): string;
    splitPath(value?: string): string[];
    appendPath(value: string, force?: boolean): void;
    prependPath(value: string, force?: boolean): void;
    removePath(value: string): void;
    replacePath(oldPath: string, newPath: string): void;
    home(): string | undefined;
    user(): string | undefined;
    shell(): string | undefined;
    hostname(): string | undefined;
    os(): string | undefined;
    expandAsync(template: string, options?: AsyncSubstitutionOptions): Promise<string>;
}
/** Creates the full env API for a backend bound once at module initialization. */
export declare function createEnvApi(backend: EnvBackend): EnvApi;
