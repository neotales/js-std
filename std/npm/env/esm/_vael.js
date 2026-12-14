import { commandFailure, CommandOutputLimitError, commandTimeout, limitOutput, outputLimit, } from "./_expand.js";
import { runNodeAsync } from "./_node_runner.js";
/** Vael backend: binds vael:env/vael:exec/vael:os/vael:os/proc once at init. */
export function createVaelBackend() {
    const host = globalThis;
    const vael = host.Vael;
    // H-9: when the Vael accessor exists its result is final (including denial);
    // never fall back to process.getBuiltinModule for vael:* or node:*.
    const accessor = typeof vael?.getBuiltInModule === "function"
        ? (specifier) => {
            try {
                return vael.getBuiltInModule.call(vael, specifier);
            }
            catch {
                return undefined;
            }
        }
        : undefined;
    const vaelEnv = accessor?.("vael:env");
    const vaelExec = accessor?.("vael:exec");
    const vaelOs = accessor?.("vael:os");
    const vaelProc = accessor?.("vael:os/proc");
    const nodeChildProcess = accessor?.("node:child_process");
    const nodeProcess = accessor?.("node:process");
    const fallbackEnv = Object.create(null);
    function getArgsVael() {
        const cmdline = typeof vaelProc?.current === "function" ? vaelProc.current().cmdline : undefined;
        if (Array.isArray(cmdline) && cmdline.every((item) => typeof item === "string") &&
            typeof cmdline[1] === "string" && !cmdline[1].startsWith("-")) {
            return cmdline.slice(2);
        }
        if (Array.isArray(cmdline) && typeof cmdline[1] === "string" && cmdline[1].startsWith("-"))
            return [];
        const runtime = nodeProcess ?? globalThis.process;
        if (runtime && Array.isArray(runtime.argv))
            return runtime.argv.slice(2);
        return [];
    }
    return {
        get(name) {
            if (vaelEnv)
                return vaelEnv.get(name);
            const procEnv = nodeProcess?.env ?? globalThis.process?.env;
            if (procEnv && Object.hasOwn(procEnv, name))
                return procEnv[name];
            return Object.hasOwn(fallbackEnv, name) ? fallbackEnv[name] : undefined;
        },
        set(name, value) {
            if (vaelEnv)
                vaelEnv.set(name, value);
            else
                fallbackEnv[name] = value;
        },
        remove(name) {
            if (vaelEnv)
                vaelEnv.remove(name);
            else
                delete fallbackEnv[name];
        },
        toObject() {
            if (vaelEnv)
                return vaelEnv.toObject();
            const procEnv = nodeProcess?.env ?? globalThis.process?.env;
            const base = {};
            if (procEnv) {
                for (const [k, v] of Object.entries(procEnv))
                    if (v !== undefined)
                        base[k] = v;
            }
            return { ...base, ...fallbackEnv };
        },
        isWindows: vaelOs?.platform === "windows" || vaelOs?.platform === "win32",
        runSync(exe, args, options) {
            const execSync = vaelExec?.execSync;
            if (!execSync) {
                throw new Error("synchronous command execution is unavailable in this runtime");
            }
            const maxBytes = outputLimit(options);
            const timeout = commandTimeout(options);
            const child = execSync(exe, args, {
                stdout: "piped",
                stderr: "piped",
                maxOutputBytes: maxBytes,
                ...(timeout !== undefined ? { timeout } : {}),
            });
            if (child.timedOut)
                throw commandFailure(null, "timeout");
            if (child.truncated || child.stdout.byteLength > maxBytes) {
                throw new CommandOutputLimitError(maxBytes);
            }
            if (child.signal)
                throw commandFailure(null, child.signal);
            if (child.code !== 0)
                throw commandFailure(child.code);
            return limitOutput(child.text(), options);
        },
        runAsync: nodeChildProcess
            ? (exe, args, options) => runNodeAsync(nodeChildProcess.spawn, exe, args, options)
            : undefined,
        getArgs: getArgsVael,
    };
}
