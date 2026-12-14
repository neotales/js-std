/**
 * Bind-once resolution of the VaelJS `vael:dotenv` built-in module.
 *
 * Resolved exactly once at initialization. Every entrypoint uses
 * {@linkcode vaelDotenv} when the module is available and the identical pure-JS
 * implementation otherwise.
 *
 * @module
 */
function resolveVaelDotenv() {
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
    const module = accessor("vael:dotenv");
    return typeof module === "object" && module !== null ? module : undefined;
}
/**
 * The `vael:dotenv` module bound once at initialization, or `undefined` when
 * the runtime does not expose it.
 *
 * @internal
 */
export const vaelDotenv = resolveVaelDotenv();
