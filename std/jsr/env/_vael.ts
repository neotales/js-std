import {
  commandFailure,
  CommandOutputLimitError,
  commandTimeout,
  limitOutput,
  outputLimit,
  type CommandsOptions,
} from "./_expand.ts";
import { runNodeAsync } from "./_node_runner.ts";
import type { EnvBackend } from "./_core.ts";

type VaelExec = {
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
};
type VaelEnvironment = {
  get(name: string): string | undefined;
  set(name: string, value: string): void;
  remove(name: string): void;
  toObject(): Record<string, string>;
};
type NodeChildProcess = {
  spawnSync: unknown;
  spawn: Parameters<typeof runNodeAsync>[0];
};

/** Vael backend: binds vael:env/vael:exec/vael:os/vael:os/proc once at init. */
export function createVaelBackend(): EnvBackend {
  const host: { Vael?: { getBuiltInModule?(specifier: string): unknown } } =
    globalThis as { Vael?: { getBuiltInModule?(specifier: string): unknown } };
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
  const vaelEnv: VaelEnvironment | undefined = accessor?.("vael:env") as VaelEnvironment | undefined;
  const vaelExec: VaelExec | undefined = accessor?.("vael:exec") as VaelExec | undefined;
  const vaelOs: { platform?: string } | undefined = accessor?.("vael:os") as { platform?: string } | undefined;
  const vaelProc: { current?: () => { cmdline?: unknown } } | undefined = accessor?.("vael:os/proc") as
    | { current?: () => { cmdline?: unknown } }
    | undefined;
  const nodeChildProcess: NodeChildProcess | undefined = accessor?.("node:child_process") as NodeChildProcess | undefined;
  const nodeProcess: { argv?: string[]; execArgv?: string[]; env?: Record<string, string | undefined> } | undefined =
    accessor?.("node:process") as { argv?: string[]; execArgv?: string[]; env?: Record<string, string | undefined> } | undefined;

  const fallbackEnv: Record<string, string> = Object.create(null) as Record<string, string>;

  function getArgsVael(): string[] {
    const cmdline: unknown = typeof vaelProc?.current === "function" ? vaelProc.current().cmdline : undefined;
    if (Array.isArray(cmdline) && cmdline.every((item: unknown) => typeof item === "string") &&
      typeof cmdline[1] === "string" && !(cmdline[1] as string).startsWith("-")) {
      return (cmdline as string[]).slice(2);
    }
    if (Array.isArray(cmdline) && typeof cmdline[1] === "string" && (cmdline[1] as string).startsWith("-")) return [];
    const runtime = nodeProcess ?? (globalThis as { process?: { argv?: string[] } }).process;
    if (runtime && Array.isArray(runtime.argv)) return runtime.argv.slice(2);
    return [];
  }

  return {
    get(name: string): string | undefined {
      if (vaelEnv) return vaelEnv.get(name);
      const procEnv = nodeProcess?.env ?? (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
      if (procEnv && Object.hasOwn(procEnv, name)) return procEnv[name];
      return Object.hasOwn(fallbackEnv, name) ? fallbackEnv[name] : undefined;
    },
    set(name: string, value: string): void {
      if (vaelEnv) vaelEnv.set(name, value);
      else fallbackEnv[name] = value;
    },
    remove(name: string): void {
      if (vaelEnv) vaelEnv.remove(name);
      else delete fallbackEnv[name];
    },
    toObject(): Record<string, string> {
      if (vaelEnv) return vaelEnv.toObject();
      const procEnv = nodeProcess?.env ?? (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
      const base: Record<string, string> = {};
      if (procEnv) {
        for (const [k, v] of Object.entries(procEnv)) if (v !== undefined) base[k] = v;
      }
      return { ...base, ...fallbackEnv };
    },
    isWindows: vaelOs?.platform === "windows" || vaelOs?.platform === "win32",
    runSync(exe: string, args: string[], options: CommandsOptions): string {
      const execSync = vaelExec?.execSync;
      if (!execSync) {
        throw new Error("synchronous command execution is unavailable in this runtime");
      }
      const maxBytes = outputLimit(options);
      const timeout = commandTimeout(options);
      const child = execSync(exe, args, {
        stdout: "piped",
        stderr: "piped",
        maxOutputBytes: maxBytes,
        ...(timeout !== undefined ? { timeout } : {}),
      });
      if (child.timedOut) throw commandFailure(null, "timeout");
      if (child.truncated || child.stdout.byteLength > maxBytes) {
        throw new CommandOutputLimitError(maxBytes);
      }
      if (child.signal) throw commandFailure(null, child.signal);
      if (child.code !== 0) throw commandFailure(child.code);
      return limitOutput(child.text(), options);
    },
    runAsync: nodeChildProcess
      ? (exe: string, args: string[], options: CommandsOptions): Promise<string> =>
        runNodeAsync(nodeChildProcess.spawn, exe, args, options)
      : undefined,
    getArgs: getArgsVael,
  };
}
