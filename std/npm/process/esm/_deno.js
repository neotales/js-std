import { createNullReader, createUnavailableStreams } from "./_core.js";
/** Deno backend: binds Deno.cwd/chdir/exit/execPath/pid/ppid/args/stdio once at init. */
export function createDenoProcessBackend() {
    const deno = globalThis.Deno;
    const streams = deno
        ? {
            stdin: {
                read: (data) => deno.stdin.read(data),
                readSync: (data) => deno.stdin.readSync(data),
                isTerm: () => deno.stdin.isTerminal(),
                close() { },
            },
            stdout: {
                write: (chunk) => deno.stdout.write(chunk),
                writeSync: (chunk) => deno.stdout.writeSync(chunk),
                isTerm: () => deno.stdout.isTerminal(),
                close() { },
            },
            stderr: {
                write: (chunk) => deno.stderr.write(chunk),
                writeSync: (chunk) => deno.stderr.writeSync(chunk),
                isTerm: () => deno.stderr.isTerminal(),
                close() { },
            },
        }
        : (() => {
            const unavailable = createUnavailableStreams("Deno runtime unavailable");
            return { stdin: createNullReader(), stdout: unavailable.stdout, stderr: unavailable.stderr };
        })();
    return {
        cwd() {
            if (!deno)
                throw new Error("cwd is not implemented");
            return deno.cwd();
        },
        chdirRaw(directory) {
            if (!deno)
                throw new Error("chdir is not implemented");
            deno.chdir(directory);
        },
        exit(code) {
            if (!deno)
                throw new Error("exit is not implemented by this host");
            deno.exit(code);
        },
        execPathValue() {
            return deno ? deno.execPath() : "";
        },
        pid: deno?.pid ?? 0,
        ppid: deno?.ppid ?? 0,
        args: deno ? deno.args : [],
        stdin: streams.stdin,
        stdout: streams.stdout,
        stderr: streams.stderr,
        isBrowser: false,
    };
}
