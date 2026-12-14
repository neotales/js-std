type DenoCommandOutput = {
  code: number;
  stdout: Uint8Array;
  stderr: Uint8Array;
};
type DenoCommandStatus = {
  code: number;
  signal: string | null;
  success: boolean;
};
type DenoChildProcess = {
  stdout: ReadableStream<Uint8Array>;
  stderr: ReadableStream<Uint8Array>;
  status: Promise<DenoCommandStatus>;
  kill(signal?: string): void;
};
type DenoCommandInstance = {
  outputSync(): DenoCommandOutput;
  spawn(): DenoChildProcess;
};
type DenoRuntime = {
  args: string[];
  build: { os: string };
  Command: new (
    command: string,
    options?: {
      args?: string[];
      stdout?: "piped" | "null";
      stderr?: "piped" | "null";
      signal?: AbortSignal;
    },
  ) => DenoCommandInstance;
  env: {
    get(name: string): string | undefined;
    set(name: string, value: string): void;
    delete(name: string): void;
    toObject(): Record<string, string>;
  };
};

type RuntimeProcess = NodeJS.Process & {
  getBuiltinModule?(module: string): unknown;
};
type VaelProcess = NodeJS.Process;
type QuickJsStd = {
  getenv(name: string): string | undefined;
  getenviron(): Record<string, string>;
  setenv(name: string, value: string): void;
  unsetenv(name: string): void;
};
type BunRuntime = {
  spawnSync(
    command: string[],
    options: {
      stderr: "pipe";
      stdout: "pipe";
      timeout?: number;
      maxBuffer?: number;
    },
  ): {
    error?: Error;
    exitCode?: number;
    signalCode?: string | number | null;
    stderr?: Uint8Array | string;
    stdout?: Uint8Array | string;
  };
  spawn?(
    command: string[],
    options: { stderr: "pipe"; stdout: "pipe" },
  ): {
    stdout: ReadableStream<Uint8Array> | null;
    stderr: ReadableStream<Uint8Array> | null;
    exited: Promise<number>;
    exitCode: number | null;
    signalCode?: string | number | null;
    kill(signal?: number | string): void;
  };
};
type RuntimeGlobals = {
  Vael?: { getBuiltInModule?(specifier: string): unknown };
  Bun?: BunRuntime;
  Deno?: DenoRuntime;
  navigator?: { platform?: string };
  process?: RuntimeProcess;
  std?: QuickJsStd;
};

export const globals = globalThis as typeof globalThis & RuntimeGlobals;
function getNodeBuiltin<T>(specifier: `node:${string}`): T | undefined {
  const vael = globals.Vael;
  if (vael) {
    const nativeLookup = vael.getBuiltInModule;
    // H-9 guard: when Vael's accessor exists its result is final, including
    // `undefined` for a withheld `node:*` module in native/Lite mode (Node
    // compat disabled). Never resurrect denied modules via
    // `process.getBuiltinModule`; that fallback is for non-Vael hosts only.
    if (typeof nativeLookup === "function") {
      return nativeLookup.call(vael, specifier) as T | undefined;
    }
  }
  const process = globals.process;
  const processLookup = process?.getBuiltinModule;
  return typeof processLookup === "function"
    ? processLookup.call(process, specifier) as T | undefined
    : undefined;
}
type VaelEnvironment = {
  get(name: string): string | undefined;
  set(name: string, value: string): void;
  remove(name: string): void;
  toObject(): Record<string, string>;
};
const nativeEnvironment = globals.Vael?.getBuiltInModule?.call(
  globals.Vael,
  "vael:env",
) as
  | Partial<VaelEnvironment>
  | undefined;
export const vaelEnvironment = typeof nativeEnvironment?.get === "function" &&
    typeof nativeEnvironment.set === "function" &&
    typeof nativeEnvironment.remove === "function" &&
    typeof nativeEnvironment.toObject === "function"
  ? nativeEnvironment as VaelEnvironment
  : undefined;
const nativeProcess = getNodeBuiltin<Partial<VaelProcess>>("node:process");
export const vaelProcess = Array.isArray(nativeProcess?.argv) &&
    Array.isArray(nativeProcess.execArgv) &&
    nativeProcess.env !== null &&
    typeof nativeProcess.env === "object"
  ? nativeProcess as VaelProcess
  : undefined;
const vaelOs = globals.Vael?.getBuiltInModule?.call(globals.Vael, "vael:os") as
  | { platform?: string }
  | undefined;
export const QUICKJS = typeof globals.std?.getenv === "function" &&
  typeof globals.std?.setenv === "function" &&
  typeof globals.std?.unsetenv === "function" &&
  typeof globals.std?.getenviron === "function";
export const BROWSER = globals.Vael
  ? false
  : globals.process === undefined && globals.Deno === undefined && !QUICKJS;
export const WINDOWS = globals.Vael
  ? vaelOs?.platform === "windows" || vaelOs?.platform === "win32"
  : globals.Deno?.build.os === "windows" ||
    globals.process?.platform === "win32" ||
    globals.navigator?.platform?.toLowerCase().includes("win") === true;

export function getRuntimeArgs(): string[] {
  if (globals.Vael) {
    const proc = globals.Vael.getBuiltInModule?.call(globals.Vael, "vael:os/proc") as
      | { current?: () => { cmdline?: unknown } }
      | undefined;
    const cmdline = typeof proc?.current === "function" ? proc.current().cmdline : undefined;
    if (Array.isArray(cmdline) && cmdline.every((item) => typeof item === "string") &&
      typeof cmdline[1] === "string" && !cmdline[1].startsWith("-")) {
      return cmdline.slice(2);
    }
    if (Array.isArray(cmdline) && typeof cmdline[1] === "string" && cmdline[1].startsWith("-")) return [];
    const runtime = vaelProcess ?? globals.process;
    if (runtime) return runtime.argv.slice(2);
    return [];
  }
  if (globals.Deno) return globals.Deno.args;
  return globals.process?.argv.slice(2) ?? [];
}

export function loadChildProcess():
  | typeof import("node:child_process")
  | undefined {
  if (globals.Vael) {
    return getNodeBuiltin<typeof import("node:child_process")>(
      "node:child_process",
    );
  }
  return globals.process?.getBuiltinModule?.("node:child_process") as
    | typeof import("node:child_process")
    | undefined;
}

/** Loads Vael's native synchronous executor without importing a runtime specifier. */
export function loadVaelExec(): {
  execSync?: (
    program: string,
    args: readonly string[],
    options?: {
      stdout?: "piped";
      stderr?: "piped";
      timeout?: number;
      maxOutputBytes?: number;
    },
  ) => {
    code: number;
    signal: string | null;
    success: boolean;
    timedOut: boolean;
    truncated: boolean;
    stdout: Uint8Array;
    stderr: Uint8Array;
    text(): string;
  };
} | undefined {
  return globals.Vael?.getBuiltInModule?.call(globals.Vael, "vael:exec") as
    | ReturnType<typeof loadVaelExec>
    | undefined;
}
