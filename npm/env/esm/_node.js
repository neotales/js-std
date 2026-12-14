import { runNodeAsync, runNodeSync } from "./_node_runner.js";
import { guardedGetBuiltinModule } from "./_core.js";
/** Node backend: binds process.env and node:child_process once at init. */
export function createNodeBackend() {
    const proc = globalThis.process;
    const childProcess = guardedGetBuiltinModule("node:child_process", proc);
    const memory = Object.create(null);
    function procGet(name) {
        const env = proc?.env;
        return env && Object.hasOwn(env, name) ? env[name] : (Object.hasOwn(memory, name) ? memory[name] : undefined);
    }
    return {
        get: procGet,
        set(name, value) {
            if (proc)
                proc.env[name] = value;
            else
                memory[name] = value;
        },
        remove(name) {
            if (proc)
                delete proc.env[name];
            else
                delete memory[name];
        },
        toObject() {
            const out = {};
            if (proc) {
                for (const [k, v] of Object.entries(proc.env))
                    if (v !== undefined)
                        out[k] = v;
            }
            return { ...out, ...memory };
        },
        isWindows: proc?.platform === "win32",
        runSync(exe, args, options) {
            if (!childProcess?.spawnSync)
                return "";
            return runNodeSync(childProcess.spawnSync, exe, args, options);
        },
        runAsync: childProcess?.spawn
            ? (exe, args, options) => runNodeAsync(childProcess.spawn, exe, args, options)
            : undefined,
        getArgs() {
            return proc ? proc.argv.slice(2) : [];
        },
    };
}
