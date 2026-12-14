import { createNullReader, createUnavailableStreams, toBytes, type ProcessBackend, type StdReader, type StdWriter } from "./_core.ts";

type TxikiStream = {
  getReader(): { read(): Promise<{ value?: Uint8Array; done: boolean }> };
  getWriter(): { write(data: Uint8Array): Promise<void> };
};
type TxikiRuntime = {
  args: string[];
  pid: number;
  ppid: number;
  cwd: string;
  chdir(path: string): void;
  exePath: string;
  exit(code?: number): never;
  stdin: TxikiStream;
  stdout: TxikiStream;
  stderr: TxikiStream;
};

/** txiki.js backend: binds tjs.cwd/chdir/exit/exePath/pid/ppid/args/stdio once at init. */
export function createTxikiProcessBackend(): ProcessBackend {
  const tjs: TxikiRuntime | undefined = (globalThis as { tjs?: TxikiRuntime }).tjs;

  function createStreams(): { stdin: StdReader; stdout: StdWriter; stderr: StdWriter } {
    if (!tjs) {
      const unavailable = createUnavailableStreams("txiki.js runtime unavailable");
      return unavailable;
    }
    // Lazy: getReader()/getWriter() lock the underlying txiki streams, so they
    // are acquired only on the first actual read/write, never at import/factory time.
    let reader: ReturnType<TxikiStream["getReader"]> | undefined;
    let remainder: Uint8Array = new Uint8Array(0);
    const makeWriter = (stream: TxikiStream): StdWriter => {
      let writer: ReturnType<TxikiStream["getWriter"]> | undefined;
      return {
        async write(data: Uint8Array | string): Promise<number> {
          const bytes = toBytes(data);
          if (bytes.length === 0) return 0;
          writer ??= stream.getWriter();
          await writer.write(bytes);
          return bytes.length;
        },
        writeSync(data: Uint8Array | string): number {
          if ((data as Uint8Array).length === 0) return 0;
          throw new Error("synchronous writes are not provided by txiki.js streams");
        },
        isTerm: () => false,
        close(): void {},
      };
    };
    const stdin: StdReader = {
      async read(data: Uint8Array): Promise<number | null> {
        if (data.length === 0) return 0;
        if (remainder.length === 0) {
          reader ??= tjs.stdin.getReader();
          const result = await reader.read();
          if (result.done || !result.value) return null;
          remainder = result.value;
        }
        const count = Math.min(data.length, remainder.length);
        data.set(remainder.subarray(0, count));
        remainder = remainder.slice(count);
        return count;
      },
      readSync(data: Uint8Array): number | null {
        if (data.length === 0) return null;
        throw new Error("synchronous reads are not provided by txiki.js streams");
      },
      isTerm: () => false,
      close(): void {},
    };
    return { stdin, stdout: makeWriter(tjs.stdout), stderr: makeWriter(tjs.stderr) };
  }

  const streams: { stdin: StdReader; stdout: StdWriter; stderr: StdWriter } = tjs
    ? createStreams()
    : { ...createUnavailableStreams("txiki.js runtime unavailable"), stdin: createNullReader() };

  return {
    cwd(): string {
      if (!tjs) throw new Error("cwd is not implemented");
      return tjs.cwd;
    },
    chdirRaw(directory: string): void {
      if (!tjs) throw new Error("chdir is not implemented");
      tjs.chdir(directory);
    },
    exit(code?: number): void {
      if (!tjs) throw new Error("exit is not implemented by this host");
      tjs.exit(code);
    },
    execPathValue(): string {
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
