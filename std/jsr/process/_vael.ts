import { createUnavailableStreams, nodeRuntimeArgs, toBytes, type ProcessBackend, type StdReader, type StdWriter } from "./_core.ts";

type VaelProcInfo = {
  pid?: number;
  ppid?: number | null;
  exe?: string | null;
  cmdline?: unknown;
};
type VaelStdio = {
  MAX_BYTES?: number;
  stdin?: { readSync(data: Uint8Array): number };
  stdout?: { writeSync(data: Uint8Array): number };
  stderr?: { writeSync(data: Uint8Array): number };
};
type NodeProcessLike = NodeJS.Process;

/** Vael backend: binds vael:fs, vael:os/proc and vael:stdio once at init. */
export function createVaelProcessBackend(): ProcessBackend {
  const host: {
    Vael?: { getBuiltInModule?(specifier: string): unknown };
    process?: NodeProcessLike;
  } = globalThis as {
    Vael?: { getBuiltInModule?(specifier: string): unknown };
    process?: NodeProcessLike;
  };
  const vael: { getBuiltInModule?(specifier: string): unknown } | undefined = host.Vael;
  // H-9: when the Vael accessor exists its result is final (including denial);
  // never fall back to process.getBuiltinModule for vael:* or node:*.
  const accessor: ((specifier: string) => unknown) | undefined =
    typeof vael?.getBuiltInModule === "function"
      ? (specifier: string): unknown => {
        try {
          return vael.getBuiltInModule!.call(vael, specifier);
        } catch {
          return undefined;
        }
      }
      : undefined;
  const vaelFs: { cwd?: () => string; chdir?: (directory: string) => void } | undefined =
    accessor?.("vael:fs") as { cwd?: () => string; chdir?: (directory: string) => void } | undefined;
  const vaelProcModule: { current?: () => VaelProcInfo } | undefined =
    accessor?.("vael:os/proc") as { current?: () => VaelProcInfo } | undefined;
  const vaelStdio: VaelStdio | undefined = accessor?.("vael:stdio") as VaelStdio | undefined;
  const nativeProcessRaw: Partial<NodeProcessLike> | undefined = accessor?.("node:process") as Partial<NodeProcessLike> | undefined;
  const nativeProcess: NodeProcessLike | undefined =
    Array.isArray(nativeProcessRaw?.argv) && Array.isArray(nativeProcessRaw?.execArgv) &&
      typeof nativeProcessRaw?.cwd === "function"
      ? (nativeProcessRaw as NodeProcessLike)
      : undefined;
  const boundProcess: NodeProcessLike | undefined = nativeProcess ?? host.process;

  let procInfo: VaelProcInfo | undefined;
  try {
    procInfo = typeof vaelProcModule?.current === "function" ? vaelProcModule.current() : undefined;
  } catch {
    procInfo = undefined;
  }

  function vaelRuntimeArgs(): string[] {
    const cmdline: unknown = procInfo?.cmdline;
    if (Array.isArray(cmdline) && cmdline.every((item: unknown) => typeof item === "string") &&
      typeof cmdline[1] === "string" && !(cmdline[1] as string).startsWith("-")) {
      return (cmdline as string[]).slice(2);
    }
    if (Array.isArray(cmdline) && typeof cmdline[1] === "string" && (cmdline[1] as string).startsWith("-")) return [];
    return boundProcess ? nodeRuntimeArgs(boundProcess) : [];
  }

  function createStreams(): { stdin: StdReader; stdout: StdWriter; stderr: StdWriter } {
    const hasStdio = vaelStdio !== undefined &&
      vaelStdio.stdout !== undefined && typeof vaelStdio.stdout.writeSync === "function" &&
      vaelStdio.stderr !== undefined && typeof vaelStdio.stderr.writeSync === "function";
    const procStreams = boundProcess as {
      stdin?: { fd?: number; isTTY?: boolean };
      stdout?: { fd?: number; isTTY?: boolean; write?: unknown };
      stderr?: { fd?: number; isTTY?: boolean; write?: unknown };
    } | undefined;
    const hasNodeProcess = procStreams !== undefined &&
      typeof procStreams.stdin?.fd === "number" &&
      typeof procStreams.stdout?.write === "function" &&
      typeof procStreams.stdout?.fd === "number" &&
      typeof procStreams.stderr?.write === "function" &&
      typeof procStreams.stderr?.fd === "number";

    let stdout: StdWriter;
    let stderr: StdWriter;
    let stdin: StdReader;

    if (hasStdio) {
      const makeWriter = (stream: { writeSync(data: Uint8Array): number }): StdWriter => ({
        write: async (data: Uint8Array | string) => stream.writeSync(toBytes(data)),
        writeSync: (data: Uint8Array | string) => stream.writeSync(toBytes(data)),
        isTerm: () => false,
        close(): void {},
      });
      stdout = makeWriter(vaelStdio!.stdout!);
      stderr = makeWriter(vaelStdio!.stderr!);
      const unsupportedInput = (): never => {
        throw new Error("stdin reads are unavailable in VaelJS");
      };
      stdin = {
        read: async () => unsupportedInput(),
        readSync: () => unsupportedInput(),
        isTerm: () => false,
        close(): void {},
      };
    } else if (hasNodeProcess && boundProcess) {
      const proc = boundProcess as unknown as {
        stdin: { fd: number; isTTY?: boolean };
        stdout: { fd: number; isTTY?: boolean; write(chunk: Uint8Array, cb: (e: Error | null) => void): boolean };
        stderr: { fd: number; isTTY?: boolean; write(chunk: Uint8Array, cb: (e: Error | null) => void): boolean };
      };
      const write = (
        stream: typeof proc.stdout | typeof proc.stderr,
      ) => (chunk: Uint8Array | string): Promise<number> =>
        new Promise<number>((resolve, reject) => {
          const bytes = toBytes(chunk);
          stream.write(bytes, (error: Error | null) => error ? reject(error) : resolve(bytes.length));
        });
      const unsupportedSyncWrite = (): never => {
        throw new Error("synchronous writes are unavailable in this VaelJS profile");
      };
      stdout = { write: write(proc.stdout), writeSync: unsupportedSyncWrite, isTerm: () => proc.stdout.isTTY === true, close(): void {} };
      stderr = { write: write(proc.stderr), writeSync: unsupportedSyncWrite, isTerm: () => proc.stderr.isTTY === true, close(): void {} };
      const unsupportedInput = (): never => {
        throw new Error("stdin reads are unavailable in this VaelJS profile");
      };
      stdin = {
        read: async () => unsupportedInput(),
        readSync: unsupportedInput,
        isTerm: () => proc.stdin.isTTY === true,
        close(): void {},
      };
    } else {
      return createUnavailableStreams("process streams are unavailable in this VaelJS profile");
    }

    if (typeof vaelStdio?.stdin?.readSync === "function") {
      const input = vaelStdio.stdin;
      const maxBytes = vaelStdio.MAX_BYTES;
      const read = (data: Uint8Array): number | null => {
        if (data.length === 0) return 0;
        const target = typeof maxBytes === "number" && maxBytes > 0 ? data.subarray(0, maxBytes) : data;
        const count = input.readSync(target);
        return count === 0 ? null : count;
      };
      stdin = {
        read: async (data: Uint8Array) => read(data),
        readSync: read,
        isTerm: () => false,
        close(): void {},
      };
    }
    return { stdin, stdout, stderr };
  }

  const streams: { stdin: StdReader; stdout: StdWriter; stderr: StdWriter } = createStreams();

  return {
    cwd(): string {
      if (typeof vaelFs?.cwd === "function") return vaelFs.cwd();
      if (boundProcess) return boundProcess.cwd();
      throw new Error("cwd is not implemented");
    },
    chdirRaw(directory: string): void {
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
    exit(code?: number): void {
      if (boundProcess) {
        boundProcess.exit(code);
        return;
      }
      throw new Error("exit is not implemented by this host");
    },
    execPathValue(): string {
      const exe = procInfo?.exe;
      if (typeof exe === "string" && exe.length > 0) return exe;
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
