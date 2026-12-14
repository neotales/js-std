export const globals = globalThis;
/** Returns Vael's native module object when running under VaelJS. */
export function vaelModule(specifier) {
    const vael = globals.Vael;
    const getBuiltInModule = vael?.getBuiltInModule;
    if (typeof getBuiltInModule !== "function")
        return undefined;
    return getBuiltInModule.call(vael, specifier);
}
/** Current process info from vael:os/proc, when running under VaelJS (guarded, no static import). */
export function vaelProcCurrent() {
    try {
        const proc = vaelModule("vael:os/proc");
        return typeof proc?.current === "function" ? proc.current() : undefined;
    }
    catch {
        return undefined;
    }
}
export function processModule() {
    if (globals.Vael) {
        const nativeProcess = getBuiltinModule("node:process");
        if (Array.isArray(nativeProcess?.argv) &&
            Array.isArray(nativeProcess.execArgv) &&
            typeof nativeProcess.cwd === "function") {
            return nativeProcess;
        }
        return globals.process;
    }
    return globals.process;
}
/** Gets runtime arguments without dropping arguments in Node-compatible Vael profiles. */
export function runtimeArgs() {
    if (globals.Vael) {
        const proc = vaelModule("vael:os/proc");
        const cmdline = typeof proc?.current === "function" ? proc.current().cmdline : undefined;
        // Alpha.15 exposes raw runtime flags; never mistake them for script arguments.
        if (Array.isArray(cmdline) && cmdline.every((item) => typeof item === "string") &&
            typeof cmdline[1] === "string" && !cmdline[1].startsWith("-")) {
            return cmdline.slice(2);
        }
        if (Array.isArray(cmdline) && typeof cmdline[1] === "string" && cmdline[1].startsWith("-"))
            return [];
        const runtime = processModule();
        if (runtime)
            return nodeRuntimeArgs(runtime);
        return [];
    }
    if (globals.Deno)
        return globals.Deno.args;
    if (globals.process)
        return nodeRuntimeArgs(globals.process);
    if (globals.tjs)
        return globals.tjs.args.slice(3);
    return Array.isArray(globals.scriptArgs) ? globals.scriptArgs.slice(1) : [];
}
/** Preserves Node's argv/eval slicing rules for a supplied process descriptor. */
export function nodeRuntimeArgs(runtime) {
    if (!runtime)
        return [];
    const isEval = runtime.execArgv.some((argument) => argument === "-e" || argument === "-p" || argument === "--eval" ||
        argument === "--print" || argument.startsWith("--eval=") ||
        argument.startsWith("--print="));
    return runtime.argv.slice(isEval ? 1 : 2);
}
export const isBrowser = globals.window !== undefined &&
    globals.Deno === undefined &&
    globals.Bun === undefined &&
    !globals.process?.versions.node;
/**
 * Resolves a Node builtin module synchronously.
 *
 * Resolves Node builtins without dynamic imports. Under Vael, when
 * `Vael.getBuiltInModule` exists its result is authoritative — including
 * `undefined` for a withheld `node:*` module in native/Lite mode (Node compat
 * disabled); denied modules are never resurrected via
 * `process.getBuiltinModule`. The process accessor fallback applies only on
 * non-Vael hosts. Lookup errors propagate without retry; hosts without either
 * accessor return `undefined`.
 *
 * @template T The builtin module type.
 * @param name The builtin module specifier, for example `node:fs`.
 * @returns The builtin module, or `undefined` when the host cannot provide it.
 */
export function getBuiltinModule(name) {
    return resolveBuiltinModule(globals.Vael, (specifier) => {
        const hostProcess = globals.process;
        if (!hostProcess)
            return undefined;
        const accessor = hostProcess.getBuiltinModule;
        return typeof accessor === "function"
            ? accessor.call(hostProcess, specifier)
            : undefined;
    }, name);
}
/**
 * Resolves native Vael modules first. When Vael exposes a
 * `getBuiltInModule` accessor its result is final for every specifier —
 * crucially, `undefined` for a `node:*` module means Vael has withheld it
 * (native/Lite mode, Node compat disabled) and the module must stay denied:
 * it is never resurrected through the process accessor (H-9 sandbox guard).
 * The legacy process-accessor fallback runs only for non-Vael hosts (no
 * Vael global, or no accessor on it). Lookup errors propagate unchanged.
 */
export function resolveBuiltinModule(vael, legacyLookup, name) {
    if (vael) {
        const accessor = vael.getBuiltInModule;
        if (typeof accessor === "function") {
            return accessor.call(vael, name);
        }
    }
    return legacyLookup(name);
}
