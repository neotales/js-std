import { createUnavailableStreams, nodeRuntimeArgs } from "./_core.js";
import { createNodeStreams } from "./_node_streams.js";
const proc = globalThis.process;
const fsBuiltin = proc?.getBuiltinModule?.("node:fs");
const ttyBuiltin = proc?.getBuiltinModule?.("node:tty");
const streams = proc && fsBuiltin && ttyBuiltin
    ? createNodeStreams(proc, fsBuiltin, ttyBuiltin)
    : createUnavailableStreams("The process streams require a Node-compatible host that implements process.getBuiltinModule.");
/** Bun backend: binds Bun/Node-compatible process.* and node:fs/node:tty once at init. */
export const bunProcessBackend = {
    cwd() {
        if (!proc)
            throw new Error("cwd is not implemented");
        return proc.cwd();
    },
    chdirRaw(directory) {
        if (!proc)
            throw new Error("chdir is not implemented");
        proc.chdir(directory);
    },
    exit(code) {
        if (!proc)
            throw new Error("exit is not implemented by this host");
        proc.exit(code);
    },
    execPathValue() {
        return proc?.execPath ?? "";
    },
    pid: proc?.pid ?? 0,
    ppid: proc?.ppid ?? 0,
    args: nodeRuntimeArgs(proc),
    stdin: streams.stdin,
    stdout: streams.stdout,
    stderr: streams.stderr,
    isBrowser: false,
};
