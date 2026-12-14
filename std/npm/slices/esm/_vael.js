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
function resolveVaelSlices() {
    const host = globalThis;
    const accessor = typeof host.Vael?.getBuiltInModule === "function"
        ? (specifier) => {
            try {
                return host.Vael.getBuiltInModule(specifier);
            }
            catch {
                return undefined;
            }
        }
        : undefined;
    if (accessor === undefined)
        return undefined;
    // H-9: once the Vael accessor exists its result is final (including denial).
    const module = accessor("vael:slices");
    return typeof module === "object" && module !== null ? module : undefined;
}
/**
 * The `vael:slices` module bound once at initialization, or `undefined` when
 * the runtime does not expose it.
 *
 * @internal
 */
export const vaelSlices = resolveVaelSlices();
