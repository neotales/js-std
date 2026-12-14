import type { StdReader, StdWriter } from "./_core.js";
type NodeProcessLike = {
    stdin: {
        fd: number;
    };
    stdout: {
        fd: number;
        write(chunk: Uint8Array, cb: (error: Error | null) => void): boolean;
    };
    stderr: {
        fd: number;
        write(chunk: Uint8Array, cb: (error: Error | null) => void): boolean;
    };
};
type NodeFsLike = {
    writeSync(fd: number, chunk: Uint8Array): number;
    read?: (...args: unknown[]) => void;
    readSync?: (...args: unknown[]) => number;
};
type NodeTtyLike = {
    isatty(fd: number): boolean;
};
/** Creates fd-backed stdio for a bound Node-compatible process object. */
export declare function createNodeStreams(proc: NodeProcessLike, fs: NodeFsLike, tty: NodeTtyLike): {
    stdin: StdReader;
    stdout: StdWriter;
    stderr: StdWriter;
};
export {};
