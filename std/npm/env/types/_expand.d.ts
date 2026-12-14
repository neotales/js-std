export declare function encodeUtf8(value: string): Uint8Array;
export declare function decodeUtf8(bytes: Uint8Array): string;
export declare function utf8ByteLength(value: string, limit?: number): number;
/**
 * Options for variable substitution.
 */
export interface SubstitutionOptions {
    /**
     * Enables or disables Windows-style variable expansion.
     * @default false
     */
    windowsExpansion?: boolean;
    /**
     * Enables or disables bash-style variable expansion.
     * @default true
     */
    variableExpansion?: boolean;
    /**
     * Enables or disables Unix-style variable assignment.
     * @default true
     */
    variableAssignment?: boolean;
    /**
     * Enables or disables Unix-style custom error messages.
     * @default true
     */
    customErrorMessage?: boolean;
    /**
     * Enables or disables bash-style argument expansion.
     * @default true
     */
    argsExpansion?: boolean;
    /** Command substitution configuration. It executes local commands, so enable it only for trusted templates. */
    commands?: boolean | Array<string | string[]> | CommandsOptions;
    /**
     * A function that retrieves the value of an environment variable.
     * Setting this option overrides the default behavior
     * @param key - The name of the environment variable.
     * @returns The value of the environment variable, or `undefined` if it is not set.
     */
    get?: (key: string) => string | undefined;
    /**
     * A function that sets the value of an environment variable.
     * Setting this option overrides the default behavior.
     * @param key - The name of the environment variable.
     * @param value - The value to set.
     */
    set?: (key: string, value: string) => void;
}
/** Configuration for command substitution. */
export interface CommandsOptions {
    /** Enables command substitution. */
    enabled?: boolean;
    /** Runs substitutions through the platform shell. */
    shell?: boolean;
    /** Permitted executables or command-token prefixes. */
    allowed?: Array<string | string[]>;
    /** Maximum execution time in milliseconds, where supported by the runtime. */
    timeout?: number;
    /** Maximum command output size in bytes. */
    maxSize?: number;
}
/** Resolves URL-like values during async expansion. */
export type ProtocolHandler = (url: string) => string | Promise<string>;
/** Options for async variable substitution. */
export interface AsyncSubstitutionOptions extends SubstitutionOptions {
    /** Resolves URL-like expanded values before they are returned. */
    protocolHandler?: ProtocolHandler;
}
/** Thrown when a command substitution does not match `allowedCommands`.
 *
 * @example
 * ```ts
 * import { UnpermittedCommandError } from "@neotales/env";
 *
 * const err = new UnpermittedCommandError("rm -rf /");
 * console.log(err.name); // "UnpermittedCommandError"
 * ```
 */
export declare class UnpermittedCommandError extends Error {
    /** The command that was rejected. */
    readonly command: string;
    /**
     * Creates an `UnpermittedCommandError` for a rejected command.
     *
     * @param command - The command that was rejected.
     *
     * @example
     * ```ts
     * import { UnpermittedCommandError } from "@neotales/env";
     *
     * const err = new UnpermittedCommandError("rm -rf /");
     * console.log(err.command); // "rm -rf /"
     * ```
     */
    constructor(command: string);
}
export declare function commandFailure(code?: number | null, signal?: string | null): Error;
export declare class CommandOutputLimitError extends Error {
    readonly limit: number;
    constructor(limit: number);
}
export declare function outputLimit(options: CommandsOptions): number;
export declare function commandTimeout(options: CommandsOptions): number | undefined;
export declare function prepareCommand(command: string, options: CommandsOptions, isWindows: boolean): {
    exe: string;
    args: string[];
} | undefined;
export declare function limitOutput(output: string, options: CommandsOptions): string;
export declare function isBufferLimitError(error: unknown): boolean;
/** Normalizes a captured stdout value to bytes for cap checks. */
export declare function stdoutBytes(stdout: string | Uint8Array | null | undefined): Uint8Array;
export declare function concatBytes(chunks: Uint8Array[], total: number): Uint8Array;
/** Drains a stream so a child writing to stderr cannot block on backpressure. */
export declare function drainStream(stream: ReadableStream<Uint8Array> | null | undefined): Promise<void>;
/** Reads stdout incrementally and throws as soon as the cap is exceeded. */
export declare function readCapped(stream: ReadableStream<Uint8Array> | null | undefined, limit: number): Promise<Uint8Array>;
/** Host runners bound once by a runtime adapter; the parser itself is pure. */
export interface ExpandRunners {
    runSync(exe: string, args: string[], options: CommandsOptions): string;
    runAsync: ((exe: string, args: string[], options: CommandsOptions) => Promise<string>) | undefined;
    getArgs(): string[];
    isWindows: boolean;
}
/** The pure expand pair returned by {@linkcode createExpand}. */
export interface ExpandApi {
    expand(template: string, options?: SubstitutionOptions): string;
    expand(template: string, get: (key: string) => string | undefined, set: (key: string, value: string) => void, options?: SubstitutionOptions): string;
    expandAsync(template: string, options?: AsyncSubstitutionOptions): Promise<string>;
}
/** Creates the pure expand/expandAsync pair for a bound host runner set. */
export declare function createExpand(runners: ExpandRunners): ExpandApi;
