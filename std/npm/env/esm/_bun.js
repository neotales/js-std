import { commandFailure, CommandOutputLimitError, commandTimeout, decodeUtf8, drainStream, limitOutput, outputLimit, readCapped, stdoutBytes, isBufferLimitError, } from "./_expand.js";
/** Bun backend: binds process.env and Bun.spawnSync/Bun.spawn once at init. */
export function createBunBackend() {
    const bun = globalThis.Bun;
    const proc = globalThis.process;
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
            if (!bun?.spawnSync)
                throw new Error("synchronous command execution is unavailable in this runtime");
            const maxBytes = outputLimit(options);
            const timeout = commandTimeout(options);
            const child = bun.spawnSync([exe, ...args], {
                stderr: "pipe",
                stdout: "pipe",
                ...(timeout !== undefined ? { timeout } : {}),
                maxBuffer: maxBytes + 1,
            });
            if (child.error) {
                if (isBufferLimitError(child.error))
                    throw new CommandOutputLimitError(maxBytes);
                throw child.error;
            }
            const stdout = stdoutBytes(child.stdout);
            if (stdout.byteLength > maxBytes)
                throw new CommandOutputLimitError(maxBytes);
            if (child.signalCode)
                throw commandFailure(null, String(child.signalCode));
            if (child.exitCode !== undefined && child.exitCode !== 0)
                throw commandFailure(child.exitCode);
            return limitOutput(decodeUtf8(stdout), options);
        },
        async runAsync(exe, args, options) {
            const spawn = bun?.spawn;
            if (!spawn)
                throw new Error("Bun.spawn unavailable");
            const limit = outputLimit(options);
            const timeout = commandTimeout(options);
            const child = spawn([exe, ...args], { stdout: "pipe", stderr: "pipe" });
            const stderrDrained = drainStream(child.stderr);
            let timedOut = false;
            const timer = timeout !== undefined
                ? setTimeout(() => { timedOut = true; child.kill(); }, timeout)
                : undefined;
            try {
                const stdout = await readCapped(child.stdout, limit);
                const code = await child.exited;
                if (timedOut)
                    throw commandFailure(null, "timeout");
                if (child.signalCode)
                    throw commandFailure(null, String(child.signalCode));
                if (code !== 0)
                    throw commandFailure(code);
                return limitOutput(decodeUtf8(stdout), options);
            }
            catch (error) {
                if (error instanceof CommandOutputLimitError) {
                    try {
                        child.kill();
                    }
                    catch { /* already exited */ }
                }
                throw error;
            }
            finally {
                if (timer !== undefined)
                    clearTimeout(timer);
                await stderrDrained;
            }
        },
        getArgs() {
            return proc ? proc.argv.slice(2) : [];
        },
    };
}
