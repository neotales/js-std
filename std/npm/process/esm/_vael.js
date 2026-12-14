import { createUnavailableStreams, nodeRuntimeArgs, toBytes } from "./_core.js";
/** Vael backend: binds vael:fs, vael:os/proc and vael:stdio once at init. */
export function createVaelProcessBackend() {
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
    const vaelFs = accessor?.("vael:fs");
    const vaelProcModule = accessor?.("vael:os/proc");
    const vaelStdio = accessor?.("vael:stdio");
    const nativeProcessRaw = accessor?.("node:process");
    const nativeProcess = Array.isArray(nativeProcessRaw?.argv) && Array.isArray(nativeProcessRaw?.execArgv) &&
        typeof nativeProcessRaw?.cwd === "function"
        ? nativeProcessRaw
        : undefined;
    const boundProcess = nativeProcess ?? host.process;
    let procInfo;
    try {
        procInfo = typeof vaelProcModule?.current === "function" ? vaelProcModule.current() : undefined;
    }
    catch {
        procInfo = undefined;
    }
    function vaelRuntimeArgs() {
        const cmdline = procInfo?.cmdline;
        if (Array.isArray(cmdline) && cmdline.every((item) => typeof item === "string") &&
            typeof cmdline[1] === "string" && !cmdline[1].startsWith("-")) {
            return cmdline.slice(2);
        }
        if (Array.isArray(cmdline) && typeof cmdline[1] === "string" && cmdline[1].startsWith("-"))
            return [];
        return boundProcess ? nodeRuntimeArgs(boundProcess) : [];
    }
    function createStreams() {
        const hasStdio = vaelStdio !== undefined &&
            vaelStdio.stdout !== undefined && typeof vaelStdio.stdout.writeSync === "function" &&
            vaelStdio.stderr !== undefined && typeof vaelStdio.stderr.writeSync === "function";
        const procStreams = boundProcess;
        const hasNodeProcess = procStreams !== undefined &&
            typeof procStreams.stdin?.fd === "number" &&
            typeof procStreams.stdout?.write === "function" &&
            typeof procStreams.stdout?.fd === "number" &&
            typeof procStreams.stderr?.write === "function" &&
            typeof procStreams.stderr?.fd === "number";
        let stdout;
        let stderr;
        let stdin;
        if (hasStdio) {
            const makeWriter = (stream) => ({
                write: async (data) => stream.writeSync(toBytes(data)),
                writeSync: (data) => stream.writeSync(toBytes(data)),
                isTerm: () => false,
                close() { },
            });
            stdout = makeWriter(vaelStdio.stdout);
            stderr = makeWriter(vaelStdio.stderr);
            const unsupportedInput = () => {
                throw new Error("stdin reads are unavailable in VaelJS");
            };
            stdin = {
                read: async () => unsupportedInput(),
                readSync: () => unsupportedInput(),
                isTerm: () => false,
                close() { },
            };
        }
        else if (hasNodeProcess && boundProcess) {
            const proc = boundProcess;
            const write = (stream) => (chunk) => new Promise((resolve, reject) => {
                const bytes = toBytes(chunk);
                stream.write(bytes, (error) => error ? reject(error) : resolve(bytes.length));
            });
            const unsupportedSyncWrite = () => {
                throw new Error("synchronous writes are unavailable in this VaelJS profile");
            };
            stdout = { write: write(proc.stdout), writeSync: unsupportedSyncWrite, isTerm: () => proc.stdout.isTTY === true, close() { } };
            stderr = { write: write(proc.stderr), writeSync: unsupportedSyncWrite, isTerm: () => proc.stderr.isTTY === true, close() { } };
            const unsupportedInput = () => {
                throw new Error("stdin reads are unavailable in this VaelJS profile");
            };
            stdin = {
                read: async () => unsupportedInput(),
                readSync: unsupportedInput,
                isTerm: () => proc.stdin.isTTY === true,
                close() { },
            };
        }
        else {
            return createUnavailableStreams("process streams are unavailable in this VaelJS profile");
        }
        if (typeof vaelStdio?.stdin?.readSync === "function") {
            const input = vaelStdio.stdin;
            const maxBytes = vaelStdio.MAX_BYTES;
            const read = (data) => {
                if (data.length === 0)
                    return 0;
                const target = typeof maxBytes === "number" && maxBytes > 0 ? data.subarray(0, maxBytes) : data;
                const count = input.readSync(target);
                return count === 0 ? null : count;
            };
            stdin = {
                read: async (data) => read(data),
                readSync: read,
                isTerm: () => false,
                close() { },
            };
        }
        return { stdin, stdout, stderr };
    }
    const streams = createStreams();
    return {
        cwd() {
            if (typeof vaelFs?.cwd === "function")
                return vaelFs.cwd();
            if (boundProcess)
                return boundProcess.cwd();
            throw new Error("cwd is not implemented");
        },
        chdirRaw(directory) {
            if (typeof vaelFs?.chdir === "function") {
                vaelFs.chdir(directory);
                return;
            }
            if (boundProcess) {
                boundProcess.chdir(directory);
                return;
            }
            throw new Error("chdir is not implemented");
        },
        exit(code) {
            if (boundProcess) {
                boundProcess.exit(code);
                return;
            }
            throw new Error("exit is not implemented by this host");
        },
        execPathValue() {
            const exe = procInfo?.exe;
            if (typeof exe === "string" && exe.length > 0)
                return exe;
            return boundProcess?.execPath ?? "";
        },
        pid: typeof procInfo?.pid === "number" && procInfo.pid > 0 ? procInfo.pid : boundProcess?.pid ?? 0,
        ppid: typeof procInfo?.ppid === "number" ? procInfo.ppid : boundProcess?.ppid ?? 0,
        args: vaelRuntimeArgs(),
        stdin: streams.stdin,
        stdout: streams.stdout,
        stderr: streams.stderr,
        isBrowser: false,
    };
}
