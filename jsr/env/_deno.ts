import {
  commandFailure,
  CommandOutputLimitError,
  commandTimeout,
  decodeUtf8,
  drainStream,
  limitOutput,
  outputLimit,
  readCapped,
  type CommandsOptions,
} from "./_expand.ts";
import type { EnvBackend } from "./_core.ts";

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
  ) => {
    outputSync(): { code: number; stdout: Uint8Array; stderr: Uint8Array };
    spawn(): {
      stdout: ReadableStream<Uint8Array>;
      stderr: ReadableStream<Uint8Array>;
      status: Promise<{ code: number; signal: string | null; success: boolean }>;
      kill(signal?: string): void;
    };
  };
  env: {
    get(name: string): string | undefined;
    set(name: string, value: string): void;
    delete(name: string): void;
    toObject(): Record<string, string>;
  };
};

/** Deno backend: binds Deno.env and Deno.Command once at init. */
export function createDenoBackend(): EnvBackend {
  const deno: DenoRuntime | undefined = (globalThis as { Deno?: DenoRuntime }).Deno;
  const memory: Record<string, string> = Object.create(null) as Record<string, string>;

  return {
    get(name: string): string | undefined {
      return deno ? deno.env.get(name) : (Object.hasOwn(memory, name) ? memory[name] : undefined);
    },
    set(name: string, value: string): void {
      if (deno) deno.env.set(name, value);
      else memory[name] = value;
    },
    remove(name: string): void {
      if (deno) deno.env.delete(name);
      else delete memory[name];
    },
    toObject(): Record<string, string> {
      return deno ? deno.env.toObject() : { ...memory };
    },
    isWindows: deno?.build.os === "windows",
    runSync(exe: string, args: string[], options: CommandsOptions): string {
      if (!deno) throw new Error("Deno runtime unavailable");
      const maxBytes = outputLimit(options);
      const cmd = new deno.Command(exe, { args, stdout: "piped", stderr: "piped" });
      const output = cmd.outputSync();
      if (output.stdout.byteLength > maxBytes) {
        throw new CommandOutputLimitError(maxBytes);
      }
      if (output.code !== 0) throw commandFailure(output.code);
      return limitOutput(decodeUtf8(output.stdout), options);
    },
    async runAsync(exe: string, args: string[], options: CommandsOptions): Promise<string> {
      if (!deno) throw new Error("Deno runtime unavailable");
      const limit = outputLimit(options);
      const timeout = commandTimeout(options);
      const controller = new AbortController();
      const timer: ReturnType<typeof setTimeout> | undefined = timeout !== undefined
        ? setTimeout(() => controller.abort(), timeout)
        : undefined;
      const child = new deno.Command(exe, {
        args,
        stdout: "piped",
        stderr: "piped",
        signal: controller.signal,
      }).spawn();
      const stderrDrained = drainStream(child.stderr);
      try {
        const stdout = await readCapped(child.stdout, limit);
        const status = await child.status;
        if (controller.signal.aborted) throw commandFailure(null, "timeout");
        if (status.signal) throw commandFailure(null, status.signal);
        if (status.code !== 0) throw commandFailure(status.code);
        return limitOutput(decodeUtf8(stdout), options);
      } catch (error) {
        if (error instanceof CommandOutputLimitError) {
          try { child.kill("SIGKILL"); } catch { /* already exited */ }
        }
        throw error;
      } finally {
        if (timer !== undefined) clearTimeout(timer);
        await stderrDrained;
      }
    },
    getArgs(): string[] {
      return deno ? deno.args : [];
    },
  };
}
