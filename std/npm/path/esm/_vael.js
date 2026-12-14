/**
 * Bind-once resolution of the VaelJS `vael:path` built-in module.
 *
 * Resolved exactly once at initialization. Files in this package use
 * {@linkcode vaelPath} for plain string inputs and keep the pure-JS
 * implementation for `URL` inputs or when the built-in is unavailable.
 *
 * @module
 */
function resolveVaelPath() {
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
    const module = accessor("vael:path");
    return typeof module === "object" && module !== null ? module : undefined;
}
/**
 * The `vael:path` module bound once at initialization, or `undefined` when the
 * runtime does not expose it.
 *
 * @internal
 */
export const vaelPath = resolveVaelPath();
