import { runNodeAsync, runNodeSync } from "./_node_runner.ts";
import type { CommandsOptions } from "./_expand.ts";
import { guardedGetBuiltinModule, type EnvBackend } from "./_core.ts";

type ProcessLike = {
  env: Record<string, string | undefined>;
  platform: string;
  argv: string[];
  getBuiltinModule?(specifier: string): unknown;
};
type NodeChildProcess = {
  spawnSync: Parameters<typeof runNodeSync>[0];
  spawn: Parameters<typeof runNodeAsync>[0];
};

/** Node backend: binds process.env and node:child_process once at init. */
export function createNodeBackend(): EnvBackend {
  const proc: ProcessLike | undefined = (globalThis as { process?: ProcessLike }).process;
  const childProcess: NodeChildProcess | undefined = guardedGetBuiltinModule("node:child_process", proc) as NodeChildProcess | undefined;
  const memory: Record<string, string> = Object.create(null) as Record<string, string>;

  function procGet(name: string): string | undefined {
    const env = proc?.env;
    return env && Object.hasOwn(env, name) ? env[name] : (Object.hasOwn(memory, name) ? memory[name] : undefined);
  }

  return {
    get: procGet,
    set(name: string, value: string): void {
      if (proc) proc.env[name] = value;
      else memory[name] = value;
    },
    remove(name: string): void {
      if (proc) delete proc.env[name];
      else delete memory[name];
    },
    toObject(): Record<string, string> {
      const out: Record<string, string> = {};
      if (proc) {
        for (const [k, v] of Object.entries(proc.env)) if (v !== undefined) out[k] = v;
      }
      return { ...out, ...memory };
    },
    isWindows: proc?.platform === "win32",
    runSync(exe: string, args: string[], options: CommandsOptions): string {
      if (!childProcess?.spawnSync) return "";
      return runNodeSync(childProcess.spawnSync, exe, args, options);
    },
    runAsync: childProcess?.spawn
      ? (exe: string, args: string[], options: CommandsOptions): Promise<string> =>
        runNodeAsync(childProcess.spawn, exe, args, options)
      : undefined,
    getArgs(): string[] {
      return proc ? proc.argv.slice(2) : [];
    },
  };
}
