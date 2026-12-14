/**
 * Bind-once resolution of the VaelJS `vael:path` built-in module.
 *
 * Resolved exactly once at initialization. Files in this package use
 * {@linkcode vaelPath} for plain string inputs and keep the pure-JS
 * implementation for `URL` inputs or when the built-in is unavailable.
 *
 * @module
 */
/**
 * A parsed path component record returned by `vael:path`.
 *
 * @internal
 */
export interface VaelParsedPath {
    root: string;
    dir: string;
    base: string;
    ext: string;
    name: string;
}
/**
 * The subset of `vael:path` used by this package.
 *
 * @internal
 */
export interface VaelPathModule {
    readonly SEPARATOR: "/" | "\\";
    readonly DELIMITER: ":" | ";";
    readonly SEPARATOR_PATTERN: RegExp;
    basename(path: string, suffix?: string): string;
    common(paths: readonly string[]): string;
    dirname(path: string): string;
    extname(path: string): string;
    format(pathObject: Partial<VaelParsedPath>): string;
    isAbsolute(path: string): boolean;
    join(...paths: string[]): string;
    normalize(path: string): string;
    parse(path: string): VaelParsedPath;
    relative(from: string, to: string): string;
    resolve(...paths: string[]): string;
    toNamespacedPath(path: string): string;
}
/**
 * The `vael:path` module bound once at initialization, or `undefined` when the
 * runtime does not expose it.
 *
 * @internal
 */
export declare const vaelPath: VaelPathModule | undefined;
