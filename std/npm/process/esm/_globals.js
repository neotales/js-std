export const globals = globalThis;
/** Returns Vael's native module object when running under VaelJS. */
export function vaelModule(specifier) {
    const vael = globals.Vael;
    const getBuiltInModule = vael?.getBuiltInModule;
    if (typeof getBuiltInModule !== "function")
        return undefined;
    return getBuiltInModule.call(vael, specifier);
}
/** Resolves process metadata through Vael's loader before consulting globals. */
export function processModule() {
    if (globals.Vael) {
        const nativeProcess = vaelModule("node:process");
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
        const runtime = processModule();
        return nodeRuntimeArgs(runtime);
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
 * Node exposes builtins through `process.getBuiltinModule`, which lets this module avoid
 * top-level `await import()` and stay loadable in engines that only support classic
 * scripts. Hosts that do not implement the accessor return `undefined`; callers handle that
 * as an unsupported capability.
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
 * Resolves a builtin from Vael first; the legacy process accessor is only read outside Vael.
 */
export function resolveBuiltinModule(vael, legacyLookup, name) {
    if (vael) {
        const accessor = vael.getBuiltInModule;
        if (typeof accessor !== "function")
            return undefined;
        return accessor.call(vael, name);
    }
    return legacyLookup(name);
}
