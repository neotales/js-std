import { createFallbackWriter, createNullReader, toBytes } from "./_core.js";
/** Universal fallback backend (browser, QuickJS-ng std/os, JerryScript print). */
export function createFallbackProcessBackend() {
    const host = globalThis;
    const quickjsStd = host.std;
    const quickjsOs = host.os;
    const isBrowserHost = host.window !== undefined &&
        host.Deno === undefined &&
        host.Bun === undefined &&
        !host.process?.versions?.node;
    function createStreams() {
        if (quickjsStd && quickjsOs) {
            const std = quickjsStd;
            const os = quickjsOs;
            const readFile = (file, data) => {
                if (data.length === 0)
                    return 0;
                const bytes = new Uint8Array(data.length);
                const count = file.read(bytes.buffer, 0, bytes.length);
                if (count > 0)
                    data.set(bytes.subarray(0, count));
                return count === 0 ? null : count;
            };
            const writeFile = (file, data) => {
                if (data.length === 0)
                    return 0;
                return file.write(data.slice().buffer, 0, data.length);
            };
            const fileReader = (file) => ({
                read: (data) => Promise.resolve(readFile(file, data)),
                readSync: (data) => readFile(file, data),
                isTerm: () => os.isatty(file.fileno()),
                close() { },
            });
            const fileWriter = (file) => ({
                write: (data) => Promise.resolve(writeFile(file, toBytes(data))),
                writeSync: (data) => writeFile(file, toBytes(data)),
                isTerm: () => os.isatty(file.fileno()),
                close() { },
            });
            return { stdin: fileReader(std.in), stdout: fileWriter(std.out), stderr: fileWriter(std.err) };
        }
        return {
            stdin: createNullReader(),
            stdout: createFallbackWriter(false),
            stderr: createFallbackWriter(true),
        };
    }
    const streams = createStreams();
    return {
        cwd() {
            if (quickjsOs) {
                const [directory, error] = quickjsOs.getcwd();
                if (error !== 0)
                    throw new Error(`host getcwd failed (${error})`);
                return directory;
            }
            if (host.window)
                return host.window.location.pathname;
            throw new Error("cwd is not implemented");
        },
        chdirRaw(directory) {
            if (quickjsOs) {
                const result = quickjsOs.chdir(directory);
                if (result !== 0)
                    throw new Error(`host chdir failed (${result})`);
                return;
            }
            throw new Error("chdir is not implemented");
        },
        exit(code) {
            if (quickjsStd) {
                quickjsStd.exit(code);
                return;
            }
            throw new Error("exit is not implemented by this host");
        },
        execPathValue() {
            if (quickjsOs)
                return quickjsOs.exePath();
            return typeof host.argv0 === "string" ? host.argv0 : "";
        },
        pid: quickjsOs ? quickjsOs.getpid() : 0,
        ppid: 0,
        args: Array.isArray(host.scriptArgs) ? host.scriptArgs.slice(1) : [],
        stdin: streams.stdin,
        stdout: streams.stdout,
        stderr: streams.stderr,
        isBrowser: isBrowserHost,
    };
}
