export const globals = globalThis;
// Bind-once: resolve the vael:fs cwd backend and isWindows once at module
// initialization instead of probing globals / Vael on every call.
const vaelFsBound = (() => {
    const vael = globals.Vael;
    if (!vael || typeof vael.getBuiltInModule !== "function")
        return undefined;
    try {
        return vael.getBuiltInModule.call(vael, "vael:fs");
    }
    catch {
        return undefined;
    }
})();
const vaelOsBound = (() => {
    const vael = globals.Vael;
    if (!vael || typeof vael.getBuiltInModule !== "function")
        return undefined;
    try {
        return vael.getBuiltInModule.call(vael, "vael:os");
    }
    catch {
        return undefined;
    }
})();
export const isWindows = globals.process?.platform?.startsWith("win") ||
    globals.Deno?.build?.os === "windows" ||
    globals.navigator?.platform?.startsWith("Win") ||
    vaelOsBound?.WINDOWS === true ||
    false;
const cwdBackend = typeof vaelFsBound?.cwd === "function"
    ? () => vaelFsBound.cwd()
    : typeof globals.process?.cwd === "function"
        ? () => globals.process.cwd()
        : typeof globals.Deno?.cwd === "function"
            ? () => globals.Deno.cwd()
            : typeof globals.tjs?.cwd === "string"
                ? () => globals.tjs.cwd
                : typeof globals.os?.getcwd === "function"
                    ? () => {
                        const [dir, err] = globals.os.getcwd();
                        if (err === 0 && typeof dir === "string")
                            return dir;
                        throw new TypeError("cwd unavailable");
                    }
                    : undefined;
export function cwd(errorMessage) {
    if (cwdBackend)
        return cwdBackend();
    throw new TypeError(errorMessage);
}
