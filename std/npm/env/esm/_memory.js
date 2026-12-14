/** Universal fallback backend (browser, workerd, QuickJS-ng without commands). */
export function createMemoryBackend() {
    const host = globalThis;
    const quickjs = typeof host.std?.getenv === "function" && typeof host.std?.setenv === "function" &&
        typeof host.std?.unsetenv === "function" && typeof host.std?.getenviron === "function"
        ? host.std
        : undefined;
    const memory = Object.create(null);
    return {
        get(name) {
            if (quickjs) {
                const v = quickjs.getenv(name);
                if (v !== undefined)
                    return v;
            }
            return Object.hasOwn(memory, name) ? memory[name] : undefined;
        },
        set(name, value) {
            if (quickjs)
                quickjs.setenv(name, value);
            else
                memory[name] = value;
        },
        remove(name) {
            if (quickjs)
                quickjs.unsetenv(name);
            else
                delete memory[name];
        },
        toObject() {
            return quickjs ? { ...quickjs.getenviron() } : { ...memory };
        },
        isWindows: host.process?.platform === "win32" ||
            host.navigator?.platform?.toLowerCase().includes("win") === true,
        runSync(_exe, _args, _options) {
            return "";
        },
        runAsync: undefined,
        getArgs() {
            if (Array.isArray(host.scriptArgs))
                return host.scriptArgs.slice(1);
            return host.process?.argv ? host.process.argv.slice(2) : [];
        },
    };
}
export function hasQuickJsStd() {
    const host = globalThis;
    return typeof host.std?.getenv === "function" && typeof host.std?.setenv === "function" &&
        typeof host.std?.unsetenv === "function" && typeof host.std?.getenviron === "function";
}
