import { createFallbackWriter, createNullReader, toBytes, type ProcessBackend, type StdReader, type StdWriter } from "./_core.ts";

type QuickJSFile = {
  read(buffer: ArrayBuffer, offset?: number, length?: number): number;
  write(buffer: ArrayBuffer, offset?: number, length?: number): number;
  fileno(): number;
  close(): void;
};
type QuickJSStd = {
  in: QuickJSFile;
  out: QuickJSFile;
  err: QuickJSFile;
  exit(code?: number): never;
};
type QuickJSOs = {
  getpid(): number;
  getcwd(): [string, number];
  chdir(path: string): number;
  exePath(): string;
  isatty(fd: number): boolean;
};
type Host = {
  std?: QuickJSStd;
  os?: QuickJSOs;
  argv0?: string;
  scriptArgs?: string[];
  window?: { location: { pathname: string } };
  Deno?: unknown;
  Bun?: unknown;
  process?: { versions?: { node?: string } };
  print?: (...values: unknown[]) => void;
};

/** Universal fallback backend (browser, QuickJS-ng std/os, JerryScript print). */
export function createFallbackProcessBackend(): ProcessBackend {
  const host: Host = globalThis as Host;
  const quickjsStd: QuickJSStd | undefined = host.std;
  const quickjsOs: QuickJSOs | undefined = host.os;
  const isBrowserHost: boolean = host.window !== undefined &&
    host.Deno === undefined &&
    host.Bun === undefined &&
    !host.process?.versions?.node;

  function createStreams(): { stdin: StdReader; stdout: StdWriter; stderr: StdWriter } {
    if (quickjsStd && quickjsOs) {
      const std = quickjsStd;
      const os = quickjsOs;
      const readFile = (file: QuickJSFile, data: Uint8Array): number | null => {
        if (data.length === 0) return 0;
        const bytes = new Uint8Array(data.length);
        const count = file.read(bytes.buffer, 0, bytes.length);
        if (count > 0) data.set(bytes.subarray(0, count));
        return count === 0 ? null : count;
      };
      const writeFile = (file: QuickJSFile, data: Uint8Array): number => {
        if (data.length === 0) return 0;
        return file.write(data.slice().buffer, 0, data.length);
      };
      const fileReader = (file: QuickJSFile): StdReader => ({
        read: (data: Uint8Array) => Promise.resolve(readFile(file, data)),
        readSync: (data: Uint8Array) => readFile(file, data),
        isTerm: () => os.isatty(file.fileno()),
        close(): void {},
      });
      const fileWriter = (file: QuickJSFile): StdWriter => ({
        write: (data: Uint8Array | string) => Promise.resolve(writeFile(file, toBytes(data))),
        writeSync: (data: Uint8Array | string) => writeFile(file, toBytes(data)),
        isTerm: () => os.isatty(file.fileno()),
        close(): void {},
      });
      return { stdin: fileReader(std.in), stdout: fileWriter(std.out), stderr: fileWriter(std.err) };
    }
    return {
      stdin: createNullReader(),
      stdout: createFallbackWriter(false),
      stderr: createFallbackWriter(true),
    };
  }

  const streams: { stdin: StdReader; stdout: StdWriter; stderr: StdWriter } = createStreams();

  return {
    cwd(): string {
      if (quickjsOs) {
        const [directory, error] = quickjsOs.getcwd();
        if (error !== 0) throw new Error(`host getcwd failed (${error})`);
        return directory;
      }
      if (host.window) return host.window.location.pathname;
      throw new Error("cwd is not implemented");
    },
    chdirRaw(directory: string): void {
      if (quickjsOs) {
        const result = quickjsOs.chdir(directory);
        if (result !== 0) throw new Error(`host chdir failed (${result})`);
        return;
      }
      throw new Error("chdir is not implemented");
    },
    exit(code?: number): void {
      if (quickjsStd) {
        quickjsStd.exit(code);
        return;
      }
      throw new Error("exit is not implemented by this host");
    },
    execPathValue(): string {
      if (quickjsOs) return quickjsOs.exePath();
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
