import { createUnavailableStreams, nodeRuntimeArgs, type ProcessBackend } from "./_core.ts";
import { createNodeStreams } from "./_node_streams.ts";

type ProcessLike = NodeJS.Process & {
  getBuiltinModule?(specifier: string): unknown;
};

const proc: ProcessLike | undefined = (globalThis as { process?: ProcessLike }).process;
const fsBuiltin: { writeSync(fd: number, chunk: Uint8Array): number; read?: unknown; readSync?: unknown } | undefined =
  proc?.getBuiltinModule?.("node:fs") as { writeSync(fd: number, chunk: Uint8Array): number; read?: unknown; readSync?: unknown } | undefined;
const ttyBuiltin: { isatty(fd: number): boolean } | undefined =
  proc?.getBuiltinModule?.("node:tty") as { isatty(fd: number): boolean } | undefined;

const streams: { stdin: ProcessBackend["stdin"]; stdout: ProcessBackend["stdout"]; stderr: ProcessBackend["stderr"] } =
  proc && fsBuiltin && ttyBuiltin
    ? createNodeStreams(proc as never, fsBuiltin as never, ttyBuiltin)
    : createUnavailableStreams(
      "The process streams require a Node-compatible host that implements process.getBuiltinModule.",
    );

/** Bun backend: binds Bun/Node-compatible process.* and node:fs/node:tty once at init. */
export const bunProcessBackend: ProcessBackend = {
  cwd(): string {
    if (!proc) throw new Error("cwd is not implemented");
    return proc.cwd();
  },
  chdirRaw(directory: string): void {
    if (!proc) throw new Error("chdir is not implemented");
    proc.chdir(directory);
  },
  exit(code?: number): void {
    if (!proc) throw new Error("exit is not implemented by this host");
    proc.exit(code);
  },
  execPathValue(): string {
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
