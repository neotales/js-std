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

type VaelHost = {
  Vael?: { getBuiltInModule?: (specifier: string) => unknown };
};

function resolveVaelPath(): VaelPathModule | undefined {
  const host: VaelHost = globalThis as VaelHost;
  const accessor: ((specifier: string) => unknown) | undefined =
    typeof host.Vael?.getBuiltInModule === "function"
      ? (specifier: string): unknown => {
        try {
          return host.Vael!.getBuiltInModule!(specifier);
        } catch {
          return undefined;
        }
      }
      : undefined;
  if (accessor === undefined) return undefined;
  // H-9: once the Vael accessor exists its result is final (including denial).
  const module: unknown = accessor("vael:path");
  return typeof module === "object" && module !== null ? (module as VaelPathModule) : undefined;
}

/**
 * The `vael:path` module bound once at initialization, or `undefined` when the
 * runtime does not expose it.
 *
 * @internal
 */
export const vaelPath: VaelPathModule | undefined = resolveVaelPath();
