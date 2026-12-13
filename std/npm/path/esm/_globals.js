export const globals = globalThis;
function vaelModule(specifier) {
    const vael = globals.Vael;
    if (!vael || typeof vael.getBuiltInModule !== "function")
        return undefined;
    return vael.getBuiltInModule.call(vael, specifier);
}
export const isWindows = globals.process?.platform?.startsWith("win") ||
    globals.Deno?.build?.os === "windows" ||
    globals.navigator?.platform?.startsWith("Win") ||
    vaelModule("vael:os")?.WINDOWS === true ||
    false;
export function cwd(errorMessage) {
    const vaelFs = vaelModule("vael:fs");
    if (typeof vaelFs?.cwd === "function")
        return vaelFs.cwd();
    const getCwd = globals.process?.cwd ?? globals.Deno?.cwd;
    if (typeof getCwd === "function")
        return getCwd();
    if (typeof globals.tjs?.cwd === "string")
        return globals.tjs.cwd;
    if (typeof globals.os?.getcwd === "function") {
        const [dir, err] = globals.os.getcwd();
        if (err === 0 && typeof dir === "string")
            return dir;
    }
    throw new TypeError(errorMessage);
}
