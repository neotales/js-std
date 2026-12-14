import type { CommandsOptions } from "./_expand.ts";
import type { EnvBackend } from "./_core.ts";

type QuickJsStd = {
  getenv(name: string): string | undefined;
  getenviron(): Record<string, string>;
  setenv(name: string, value: string): void;
  unsetenv(name: string): void;
};
type Host = {
  std?: QuickJsStd;
  scriptArgs?: string[];
  navigator?: { platform?: string };
  process?: { argv?: string[]; platform?: string };
};

/** Universal fallback backend (browser, workerd, QuickJS-ng without commands). */
export function createMemoryBackend(): EnvBackend {
  const host: Host = globalThis as Host;
  const quickjs: QuickJsStd | undefined =
    typeof host.std?.getenv === "function" && typeof host.std?.setenv === "function" &&
      typeof host.std?.unsetenv === "function" && typeof host.std?.getenviron === "function"
      ? host.std
      : undefined;
  const memory: Record<string, string> = Object.create(null) as Record<string, string>;

  return {
    get(name: string): string | undefined {
      if (quickjs) {
        const v = quickjs.getenv(name);
        if (v !== undefined) return v;
      }
      return Object.hasOwn(memory, name) ? memory[name] : undefined;
    },
    set(name: string, value: string): void {
      if (quickjs) quickjs.setenv(name, value);
      else memory[name] = value;
    },
    remove(name: string): void {
      if (quickjs) quickjs.unsetenv(name);
      else delete memory[name];
    },
    toObject(): Record<string, string> {
      return quickjs ? { ...quickjs.getenviron() } : { ...memory };
    },
    isWindows: host.process?.platform === "win32" ||
      host.navigator?.platform?.toLowerCase().includes("win") === true,
    runSync(_exe: string, _args: string[], _options: CommandsOptions): string {
      return "";
    },
    runAsync: undefined,
    getArgs(): string[] {
      if (Array.isArray(host.scriptArgs)) return host.scriptArgs.slice(1);
      return host.process?.argv ? host.process.argv.slice(2) : [];
    },
  };
}
export function hasQuickJsStd(): boolean {
  const host: Host = globalThis as Host;
  return typeof host.std?.getenv === "function" && typeof host.std?.setenv === "function" &&
    typeof host.std?.unsetenv === "function" && typeof host.std?.getenviron === "function";
}
