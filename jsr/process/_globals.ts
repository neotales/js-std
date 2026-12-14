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
  build: { os: string };
  stdin: DenoReader;
  stdout: DenoWriter;
  stderr: DenoWriter;
};

type BrowserWindow = {
  close?(): void;
  location: { pathname: string };
};

type RuntimeGlobals = typeof globalThis & {
  Bun?: unknown;
  Deno?: DenoRuntime;
  /** QuickJS-ng exposes the script filename followed by user arguments here. */
  scriptArgs?: string[];
  /** QuickJS-ng and JerryScript expose host output as `print`. */
  print?: (...values: unknown[]) => void;
  /** QuickJS-ng's argv0 is the runtime executable path. */
  argv0?: string;
  navigator?: unknown;
  process?: NodeJS.Process;
  Vael?: { getBuiltInModule?(specifier: string): unknown };
  /** QuickJS-ng's optional `--std` standard library globals. */
  std?: QuickJSStd;
  os?: QuickJSOs;
  /** txiki.js runtime namespace. */
  tjs?: TxikiRuntime;
  window?: BrowserWindow;
};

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

export const globals: RuntimeGlobals = globalThis;
/** Returns Vael's native module object when running under VaelJS. */
export function vaelModule<T>(specifier: string): T | undefined {
  const vael = globals.Vael;
  const getBuiltInModule = vael?.getBuiltInModule;
  if (typeof getBuiltInModule !== "function") return undefined;
  return getBuiltInModule.call(vael, specifier) as T | undefined;
}

/** Resolves process metadata through Vael's loader before consulting globals. */
export interface VaelProcInfo {
  pid?: number;
  ppid?: number | null;
  exe?: string | null;
  cmdline?: unknown;
}

/** Current process info from vael:os/proc, when running under VaelJS (guarded, no static import). */
export function vaelProcCurrent(): VaelProcInfo | undefined {
  try {
    const proc = vaelModule<{ current?: () => VaelProcInfo }>("vael:os/proc");
    return typeof proc?.current === "function" ? proc.current() : undefined;
  } catch {
    return undefined;
  }
}

export function processModule(): NodeJS.Process | undefined {
  if (globals.Vael) {
    const nativeProcess = getBuiltinModule<Partial<NodeJS.Process>>(
      "node:process",
    );
    if (
      Array.isArray(nativeProcess?.argv) &&
      Array.isArray(nativeProcess.execArgv) &&
      typeof nativeProcess.cwd === "function"
    ) {
      return nativeProcess as NodeJS.Process;
    }
    return globals.process;
  }
  return globals.process;
}

/** Gets runtime arguments without dropping arguments in Node-compatible Vael profiles. */
export function runtimeArgs(): string[] {
  if (globals.Vael) {
    const proc = vaelModule<{ current?: () => { cmdline?: unknown } }>("vael:os/proc");
    const cmdline = typeof proc?.current === "function" ? proc.current().cmdline : undefined;
    // Alpha.15 exposes raw runtime flags; never mistake them for script arguments.
    if (Array.isArray(cmdline) && cmdline.every((item) => typeof item === "string") &&
      typeof cmdline[1] === "string" && !cmdline[1].startsWith("-")) {
      return cmdline.slice(2);
    }
    if (Array.isArray(cmdline) && typeof cmdline[1] === "string" && cmdline[1].startsWith("-")) return [];
    const runtime = processModule();
    if (runtime) return nodeRuntimeArgs(runtime);
    return [];
  }
  if (globals.Deno) return globals.Deno.args;
  if (globals.process) return nodeRuntimeArgs(globals.process);
  if (globals.tjs) return globals.tjs.args.slice(3);
  return Array.isArray(globals.scriptArgs) ? globals.scriptArgs.slice(1) : [];
}

/** Preserves Node's argv/eval slicing rules for a supplied process descriptor. */
export function nodeRuntimeArgs(
  runtime: Pick<NodeJS.Process, "argv" | "execArgv"> | undefined,
): string[] {
  if (!runtime) return [];
  const isEval = runtime.execArgv.some((argument) =>
    argument === "-e" || argument === "-p" || argument === "--eval" ||
    argument === "--print" || argument.startsWith("--eval=") ||
    argument.startsWith("--print=")
  );
  return runtime.argv.slice(isEval ? 1 : 2);
}
export const isBrowser = globals.window !== undefined &&
  globals.Deno === undefined &&
  globals.Bun === undefined &&
  !globals.process?.versions.node;

/**
 * Resolves a Node builtin module synchronously.
 *
 * Resolves Node builtins without dynamic imports. Under Vael, when
 * `Vael.getBuiltInModule` exists its result is authoritative — including
 * `undefined` for a withheld `node:*` module in native/Lite mode (Node compat
 * disabled); denied modules are never resurrected via
 * `process.getBuiltinModule`. The process accessor fallback applies only on
 * non-Vael hosts. Lookup errors propagate without retry; hosts without either
 * accessor return `undefined`.
 *
 * @template T The builtin module type.
 * @param name The builtin module specifier, for example `node:fs`.
 * @returns The builtin module, or `undefined` when the host cannot provide it.
 */
export function getBuiltinModule<T>(name: string): T | undefined {
  return resolveBuiltinModule<T>(
    globals.Vael,
    (specifier) => {
      const hostProcess = globals.process as
        | { getBuiltinModule?: (id: string) => unknown }
        | undefined;
      if (!hostProcess) return undefined;
      const accessor = hostProcess.getBuiltinModule;
      return typeof accessor === "function"
        ? accessor.call(hostProcess, specifier)
        : undefined;
    },
    name,
  );
}

/**
 * Resolves native Vael modules first. When Vael exposes a
 * `getBuiltInModule` accessor its result is final for every specifier —
 * crucially, `undefined` for a `node:*` module means Vael has withheld it
 * (native/Lite mode, Node compat disabled) and the module must stay denied:
 * it is never resurrected through the process accessor (H-9 sandbox guard).
 * The legacy process-accessor fallback runs only for non-Vael hosts (no
 * Vael global, or no accessor on it). Lookup errors propagate unchanged.
 */
export function resolveBuiltinModule<T>(
  vael: { getBuiltInModule?(specifier: string): unknown } | undefined,
  legacyLookup: (specifier: string) => unknown,
  name: string,
): T | undefined {
  if (vael) {
    const accessor = vael.getBuiltInModule;
    if (typeof accessor === "function") {
      return accessor.call(vael, name) as T | undefined;
    }
  }
  return legacyLookup(name) as T | undefined;
}
