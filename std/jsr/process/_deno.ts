import { createNullReader, createUnavailableStreams, type ProcessBackend } from "./_core.ts";

type DenoReader = {
  read(data: Uint8Array): Promise<number | null>;
  readSync(data: Uint8Array): number | null;
  isTerminal(): boolean;
  close(): void;
};
type DenoWriter = {
  write(data: Uint8Array): Promise<number>;
  writeSync(data: Uint8Array): number;
  isTerminal(): boolean;
  close(): void;
};
type DenoRuntime = {
  args: string[];
  pid: number;
  ppid: number;
  cwd(): string;
  chdir(directory: string): void;
  exit(code?: number): never;
  execPath(): string;
  stdin: DenoReader;
  stdout: DenoWriter;
  stderr: DenoWriter;
};

/** Deno backend: binds Deno.cwd/chdir/exit/execPath/pid/ppid/args/stdio once at init. */
export function createDenoProcessBackend(): ProcessBackend {
  const deno: DenoRuntime | undefined = (globalThis as { Deno?: DenoRuntime }).Deno;

  const streams: { stdin: ProcessBackend["stdin"]; stdout: ProcessBackend["stdout"]; stderr: ProcessBackend["stderr"] } = deno
    ? {
      stdin: {
        read: (data: Uint8Array) => deno.stdin.read(data),
        readSync: (data: Uint8Array) => deno.stdin.readSync(data),
        isTerm: () => deno.stdin.isTerminal(),
        close(): void {},
      },
      stdout: {
        write: (chunk: Uint8Array | string) => deno.stdout.write(chunk as Uint8Array),
        writeSync: (chunk: Uint8Array | string) => deno.stdout.writeSync(chunk as Uint8Array),
        isTerm: () => deno.stdout.isTerminal(),
        close(): void {},
      },
      stderr: {
        write: (chunk: Uint8Array | string) => deno.stderr.write(chunk as Uint8Array),
        writeSync: (chunk: Uint8Array | string) => deno.stderr.writeSync(chunk as Uint8Array),
        isTerm: () => deno.stderr.isTerminal(),
        close(): void {},
      },
    }
    : (() => {
      const unavailable = createUnavailableStreams("Deno runtime unavailable");
      return { stdin: createNullReader(), stdout: unavailable.stdout, stderr: unavailable.stderr };
    })();

  return {
    cwd(): string {
      if (!deno) throw new Error("cwd is not implemented");
      return deno.cwd();
    },
    chdirRaw(directory: string): void {
      if (!deno) throw new Error("chdir is not implemented");
      deno.chdir(directory);
    },
    exit(code?: number): void {
      if (!deno) throw new Error("exit is not implemented by this host");
      deno.exit(code);
    },
    execPathValue(): string {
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
