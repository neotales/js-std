/** txiki.js backend: binds tjs env primitives when present, else in-memory. */
export function createTxikiBackend() {
    const tjs = globalThis.tjs;
    const memory = Object.create(null);
    const hasTxikiEnv = typeof tjs?.getenv === "function" && typeof tjs?.setenv === "function" &&
        typeof tjs?.unsetenv === "function";
    return {
        get(name) {
            if (hasTxikiEnv) {
                const v = tjs.getenv(name);
                if (v !== undefined)
                    return v;
            }
            return Object.hasOwn(memory, name) ? memory[name] : undefined;
        },
        set(name, value) {
            if (hasTxikiEnv)
                tjs.setenv(name, value);
            else
                memory[name] = value;
        },
        remove(name) {
            if (hasTxikiEnv)
                tjs.unsetenv(name);
            else
                delete memory[name];
        },
        toObject() {
            if (hasTxikiEnv && typeof tjs?.environ === "function")
                return { ...tjs.environ() };
            return { ...memory };
        },
        isWindows: globalThis.navigator?.platform?.toLowerCase().includes("win") === true ||
            globalThis.process?.platform === "win32",
        runSync(_exe, _args, _options) {
            return "";
        },
        runAsync: undefined,
        getArgs() {
            return tjs && Array.isArray(tjs.args) ? tjs.args.slice(3) : [];
        },
    };
}
