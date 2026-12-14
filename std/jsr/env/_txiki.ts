import type { CommandsOptions } from "./_expand.ts";
import type { EnvBackend } from "./_core.ts";

type TxikiRuntime = {
  args?: string[];
  getenv?(name: string): string | undefined;
  setenv?(name: string, value: string): void;
  unsetenv?(name: string): void;
  environ?(): Record<string, string>;
};

/** txiki.js backend: binds tjs env primitives when present, else in-memory. */
export function createTxikiBackend(): EnvBackend {
  const tjs: TxikiRuntime | undefined = (globalThis as { tjs?: TxikiRuntime }).tjs;
  const memory: Record<string, string> = Object.create(null) as Record<string, string>;
  const hasTxikiEnv: boolean = typeof tjs?.getenv === "function" && typeof tjs?.setenv === "function" &&
    typeof tjs?.unsetenv === "function";

  return {
    get(name: string): string | undefined {
      if (hasTxikiEnv) {
        const v = tjs!.getenv!(name);
        if (v !== undefined) return v;
      }
      return Object.hasOwn(memory, name) ? memory[name] : undefined;
    },
    set(name: string, value: string): void {
      if (hasTxikiEnv) tjs!.setenv!(name, value);
      else memory[name] = value;
    },
    remove(name: string): void {
      if (hasTxikiEnv) tjs!.unsetenv!(name);
      else delete memory[name];
    },
    toObject(): Record<string, string> {
      if (hasTxikiEnv && typeof tjs?.environ === "function") return { ...tjs.environ() };
      return { ...memory };
    },
    isWindows: (globalThis as { navigator?: { platform?: string } }).navigator?.platform?.toLowerCase().includes("win") === true ||
      (globalThis as { process?: { platform?: string } }).process?.platform === "win32",
    runSync(_exe: string, _args: string[], _options: CommandsOptions): string {
      return "";
    },
    runAsync: undefined,
    getArgs(): string[] {
      return tjs && Array.isArray(tjs.args) ? tjs.args.slice(3) : [];
    },
  };
}
