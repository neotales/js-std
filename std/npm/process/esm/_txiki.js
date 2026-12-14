import { createNullReader, createUnavailableStreams, toBytes } from "./_core.js";
/** txiki.js backend: binds tjs.cwd/chdir/exit/exePath/pid/ppid/args/stdio once at init. */
export function createTxikiProcessBackend() {
    const tjs = globalThis.tjs;
    function createStreams() {
        if (!tjs) {
            const unavailable = createUnavailableStreams("txiki.js runtime unavailable");
            return unavailable;
        }
        // Lazy: getReader()/getWriter() lock the underlying txiki streams, so they
        // are acquired only on the first actual read/write, never at import/factory time.
        let reader;
        let remainder = new Uint8Array(0);
        const makeWriter = (stream) => {
            let writer;
            return {
                async write(data) {
                    const bytes = toBytes(data);
                    if (bytes.length === 0)
                        return 0;
                    writer ??= stream.getWriter();
                    await writer.write(bytes);
                    return bytes.length;
                },
                writeSync(data) {
                    if (data.length === 0)
                        return 0;
                    throw new Error("synchronous writes are not provided by txiki.js streams");
                },
                isTerm: () => false,
                close() { },
            };
        };
        const stdin = {
            async read(data) {
                if (data.length === 0)
                    return 0;
                if (remainder.length === 0) {
                    reader ??= tjs.stdin.getReader();
                    const result = await reader.read();
                    if (result.done || !result.value)
                        return null;
                    remainder = result.value;
                }
                const count = Math.min(data.length, remainder.length);
                data.set(remainder.subarray(0, count));
                remainder = remainder.slice(count);
                return count;
            },
            readSync(data) {
                if (data.length === 0)
                    return null;
                throw new Error("synchronous reads are not provided by txiki.js streams");
            },
            isTerm: () => false,
            close() { },
        };
        return { stdin, stdout: makeWriter(tjs.stdout), stderr: makeWriter(tjs.stderr) };
    }
    const streams = tjs
        ? createStreams()
        : { ...createUnavailableStreams("txiki.js runtime unavailable"), stdin: createNullReader() };
    return {
        cwd() {
            if (!tjs)
                throw new Error("cwd is not implemented");
            return tjs.cwd;
        },
        chdirRaw(directory) {
            if (!tjs)
                throw new Error("chdir is not implemented");
            tjs.chdir(directory);
        },
        exit(code) {
            if (!tjs)
                throw new Error("exit is not implemented by this host");
            tjs.exit(code);
        },
        execPathValue() {
            return tjs?.exePath ?? "";
        },
        pid: tjs?.pid ?? 0,
        ppid: tjs?.ppid ?? 0,
        args: tjs ? tjs.args.slice(3) : [],
        stdin: streams.stdin,
        stdout: streams.stdout,
        stderr: streams.stderr,
        isBrowser: false,
    };
}
