/**
 * Bind-once resolution of the VaelJS `vael:dotenv` built-in module.
 *
 * Resolved exactly once at initialization. Every entrypoint uses
 * {@linkcode vaelDotenv} when the module is available and the identical pure-JS
 * implementation otherwise.
 *
 * @module
 */

/**
 * The subset of `vael:dotenv` used by this package.
 *
 * @internal
 */
export interface VaelDotenvModule {
  parse(content: string): Record<string, string>;
  parseDocument(content: string): unknown;
  stringify(data: unknown): string;
  stringifyDocument(doc: unknown): string;
  expand(data: Record<string, string>, options?: unknown): Record<string, string>;
  load(source: unknown, options?: unknown): Record<string, string>;
  readonly DotenvDocument: unknown;
}

type VaelHost = {
  Vael?: { getBuiltInModule?: (specifier: string) => unknown };
};

function resolveVaelDotenv(): VaelDotenvModule | undefined {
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
  const module: unknown = accessor("vael:dotenv");
  return typeof module === "object" && module !== null ? (module as VaelDotenvModule) : undefined;
}

/**
 * The `vael:dotenv` module bound once at initialization, or `undefined` when
 * the runtime does not expose it.
 *
 * @internal
 */
export const vaelDotenv: VaelDotenvModule | undefined = resolveVaelDotenv();
