import { commandFailure, CommandOutputLimitError, commandTimeout, concatBytes, decodeUtf8, isBufferLimitError, limitOutput, outputLimit, stdoutBytes, } from "./_expand.js";
/** Shared synchronous Node child_process runner for bound adapters. */
export function runNodeSync(spawnSync, exe, args, options) {
    const maxBytes = outputLimit(options);
    const timeout = commandTimeout(options);
    const child = spawnSync(exe, args, {
        maxBuffer: maxBytes + 1,
        stdio: "pipe",
        timeout,
    });
    if (child.error) {
        if (isBufferLimitError(child.error)) {
            throw new CommandOutputLimitError(maxBytes);
        }
        throw child.error;
    }
    const stdout = stdoutBytes(child.stdout);
    if (stdout.byteLength > maxBytes) {
        throw new CommandOutputLimitError(maxBytes);
    }
    if (child.signal)
        throw commandFailure(null, child.signal);
    if (child.status !== null && child.status !== 0) {
        throw commandFailure(child.status);
    }
    return limitOutput(decodeUtf8(stdout), options);
}
/** Shared asynchronous Node child_process runner for bound adapters. */
export function runNodeAsync(spawn, exe, args, options) {
    const limit = outputLimit(options);
    const timeout = commandTimeout(options);
    const child = spawn(exe, args, { stdio: ["ignore", "pipe", "ignore"] });
    const chunks = [];
    let total = 0;
    let timedOut = false;
    let settled = false;
    const timer = timeout !== undefined
        ? setTimeout(() => {
            timedOut = true;
            child.kill("SIGKILL");
        }, timeout)
        : undefined;
    return new Promise((resolve, reject) => {
        const fail = (error) => {
            if (settled)
                return;
            settled = true;
            reject(error);
        };
        child.stdout?.on("data", (chunk) => {
            if (settled)
                return;
            total += chunk.length;
            if (total > limit) {
                child.kill("SIGKILL");
                fail(new CommandOutputLimitError(limit));
                return;
            }
            chunks.push(chunk);
        });
        child.on("error", (error) => fail(error));
        child.on("close", (...rest) => {
            if (timer !== undefined)
                clearTimeout(timer);
            if (settled)
                return;
            settled = true;
            const code = rest[0];
            const signal = rest[1];
            if (timedOut)
                return reject(commandFailure(null, "timeout"));
            if (signal)
                return reject(commandFailure(null, signal));
            if (code !== 0)
                return reject(commandFailure(code));
            resolve(limitOutput(decodeUtf8(concatBytes(chunks, total)), options));
        });
    });
}
