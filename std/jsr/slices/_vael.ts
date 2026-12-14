/**
 * Bind-once resolution of the VaelJS `vael:slices` built-in module.
 *
 * Resolved exactly once at initialization. `./slice.ts` binds the native
 * `Slice` / `ReadOnlySlice` classes when the module is available and augments
 * them with the additive JS helpers, so every entrypoint exposes the same
 * public API.
 *
 * @module
 */

/**
 * The subset of `vael:slices` used by this package.
 *
 * @internal
 */
export interface VaelSlicesModule {
  readonly Slice: unknown;
  readonly ReadOnlySlice: unknown;
  readonly CharSlice: unknown;
  readonly ReadOnlyCharSlice: unknown;
  readonly slice: (...args: never[]) => unknown;
  readonly readonlySlice: (...args: never[]) => unknown;
  readonly charSlice: (...args: never[]) => unknown;
  readonly readonlyCharSlice: (...args: never[]) => unknown;
}

type VaelHost = {
  Vael?: { getBuiltInModule?: (specifier: string) => unknown };
};

function resolveVaelSlices(): VaelSlicesModule | undefined {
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
  const module: unknown = accessor("vael:slices");
  return typeof module === "object" && module !== null ? (module as VaelSlicesModule) : undefined;
}

/**
 * The `vael:slices` module bound once at initialization, or `undefined` when
 * the runtime does not expose it.
 *
 * @internal
 */
export const vaelSlices: VaelSlicesModule | undefined = resolveVaelSlices();
