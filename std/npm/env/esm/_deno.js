import { commandFailure, CommandOutputLimitError, commandTimeout, decodeUtf8, drainStream, limitOutput, outputLimit, readCapped, } from "./_expand.js";
/** Deno backend: binds Deno.env and Deno.Command once at init. */
export function createDenoBackend() {
    const deno = globalThis.Deno;
    const memory = Object.create(null);
    return {
        get(name) {
            return deno ? deno.env.get(name) : (Object.hasOwn(memory, name) ? memory[name] : undefined);
        },
        set(name, value) {
            if (deno)
                deno.env.set(name, value);
            else
                memory[name] = value;
        },
        remove(name) {
            if (deno)
                deno.env.delete(name);
            else
                delete memory[name];
        },
        toObject() {
            return deno ? deno.env.toObject() : { ...memory };
        },
        isWindows: deno?.build.os === "windows",
        runSync(exe, args, options) {
            if (!deno)
                throw new Error("Deno runtime unavailable");
            const maxBytes = outputLimit(options);
            const cmd = new deno.Command(exe, { args, stdout: "piped", stderr: "piped" });
            const output = cmd.outputSync();
            if (output.stdout.byteLength > maxBytes) {
                throw new CommandOutputLimitError(maxBytes);
            }
            if (output.code !== 0)
                throw commandFailure(output.code);
            return limitOutput(decodeUtf8(output.stdout), options);
        },
        async runAsync(exe, args, options) {
            if (!deno)
                throw new Error("Deno runtime unavailable");
            const limit = outputLimit(options);
            const timeout = commandTimeout(options);
            const controller = new AbortController();
            const timer = timeout !== undefined
                ? setTimeout(() => controller.abort(), timeout)
                : undefined;
            const child = new deno.Command(exe, {
                args,
                stdout: "piped",
                stderr: "piped",
                signal: controller.signal,
            }).spawn();
            const stderrDrained = drainStream(child.stderr);
            try {
                const stdout = await readCapped(child.stdout, limit);
                const status = await child.status;
                if (controller.signal.aborted)
                    throw commandFailure(null, "timeout");
                if (status.signal)
                    throw commandFailure(null, status.signal);
                if (status.code !== 0)
                    throw commandFailure(status.code);
                return limitOutput(decodeUtf8(stdout), options);
            }
            catch (error) {
                if (error instanceof CommandOutputLimitError) {
                    try {
                        child.kill("SIGKILL");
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
            return deno ? deno.args : [];
        },
    };
}
