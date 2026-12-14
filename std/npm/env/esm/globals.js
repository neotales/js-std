export const globals = globalThis;
function getNodeBuiltin(specifier) {
    const vael = globals.Vael;
    if (vael) {
        const nativeLookup = vael.getBuiltInModule;
        // H-9 guard: when Vael's accessor exists its result is final, including
        // `undefined` for a withheld `node:*` module in native/Lite mode (Node
        // compat disabled). Never resurrect denied modules via
        // `process.getBuiltinModule`; that fallback is for non-Vael hosts only.
        if (typeof nativeLookup === "function") {
            return nativeLookup.call(vael, specifier);
        }
    }
    const process = globals.process;
    const processLookup = process?.getBuiltinModule;
    return typeof processLookup === "function"
        ? processLookup.call(process, specifier)
        : undefined;
}
const nativeEnvironment = globals.Vael?.getBuiltInModule?.call(globals.Vael, "vael:env");
export const vaelEnvironment = typeof nativeEnvironment?.get === "function" &&
    typeof nativeEnvironment.set === "function" &&
    typeof nativeEnvironment.remove === "function" &&
    typeof nativeEnvironment.toObject === "function"
    ? nativeEnvironment
    : undefined;
const nativeProcess = getNodeBuiltin("node:process");
export const vaelProcess = Array.isArray(nativeProcess?.argv) &&
    Array.isArray(nativeProcess.execArgv) &&
    nativeProcess.env !== null &&
    typeof nativeProcess.env === "object"
    ? nativeProcess
    : undefined;
const vaelOs = globals.Vael?.getBuiltInModule?.call(globals.Vael, "vael:os");
export const QUICKJS = typeof globals.std?.getenv === "function" &&
    typeof globals.std?.setenv === "function" &&
    typeof globals.std?.unsetenv === "function" &&
    typeof globals.std?.getenviron === "function";
export const BROWSER = globals.Vael
    ? false
    : globals.process === undefined && globals.Deno === undefined && !QUICKJS;
export const WINDOWS = globals.Vael
    ? vaelOs?.platform === "windows" || vaelOs?.platform === "win32"
    : globals.Deno?.build.os === "windows" ||
        globals.process?.platform === "win32" ||
        globals.navigator?.platform?.toLowerCase().includes("win") === true;
export function getRuntimeArgs() {
    if (globals.Vael) {
        const proc = globals.Vael.getBuiltInModule?.call(globals.Vael, "vael:os/proc");
        const cmdline = typeof proc?.current === "function" ? proc.current().cmdline : undefined;
        if (Array.isArray(cmdline) && cmdline.every((item) => typeof item === "string") &&
            typeof cmdline[1] === "string" && !cmdline[1].startsWith("-")) {
            return cmdline.slice(2);
        }
        if (Array.isArray(cmdline) && typeof cmdline[1] === "string" && cmdline[1].startsWith("-"))
            return [];
        const runtime = vaelProcess ?? globals.process;
        if (runtime)
            return runtime.argv.slice(2);
        return [];
    }
    if (globals.Deno)
        return globals.Deno.args;
    return globals.process?.argv.slice(2) ?? [];
}
export function loadChildProcess() {
    if (globals.Vael) {
        return getNodeBuiltin("node:child_process");
    }
    return globals.process?.getBuiltinModule?.("node:child_process");
}
/** Loads Vael's native synchronous executor without importing a runtime specifier. */
export function loadVaelExec() {
    return globals.Vael?.getBuiltInModule?.call(globals.Vael, "vael:exec");
}
