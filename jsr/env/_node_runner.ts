import {
  commandFailure,
  CommandOutputLimitError,
  commandTimeout,
  concatBytes,
  decodeUtf8,
  isBufferLimitError,
  limitOutput,
  outputLimit,
  stdoutBytes,
  type CommandsOptions,
} from "./_expand.ts";

type SpawnSyncFn = (
  exe: string,
  args: string[],
  options: Record<string, unknown>,
) => {
  error?: Error & { code?: string };
  status: number | null;
  signal: string | null;
  stdout: Uint8Array | string | null;
};

type SpawnFn = (
  exe: string,
  args: string[],
  options: Record<string, unknown>,
) => {
  stdout: { on(event: string, cb: (chunk: Uint8Array) => void): void } | null;
  kill(signal?: string): void;
  on(event: string, cb: (...args: unknown[]) => void): void;
};

/** Shared synchronous Node child_process runner for bound adapters. */
export function runNodeSync(
  spawnSync: SpawnSyncFn,
  exe: string,
  args: string[],
  options: CommandsOptions,
): string {
  const maxBytes = outputLimit(options);
  const timeout = commandTimeout(options);
  const child = spawnSync(exe, args, {
    maxBuffer: maxBytes + 1,
    stdio: "pipe",
    timeout,
  });
  if (child.error) {
    if (isBufferLimitError(child.error)) {
      throw new CommandOutputLimitError(maxBytes);
    }
    throw child.error;
  }
  const stdout = stdoutBytes(child.stdout as Uint8Array | string | null);
  if (stdout.byteLength > maxBytes) {
    throw new CommandOutputLimitError(maxBytes);
  }
  if (child.signal) throw commandFailure(null, child.signal);
  if (child.status !== null && child.status !== 0) {
    throw commandFailure(child.status);
  }
  return limitOutput(decodeUtf8(stdout), options);
}

/** Shared asynchronous Node child_process runner for bound adapters. */
export function runNodeAsync(
  spawn: SpawnFn,
  exe: string,
  args: string[],
  options: CommandsOptions,
): Promise<string> {
  const limit = outputLimit(options);
  const timeout = commandTimeout(options);
  const child = spawn(exe, args, { stdio: ["ignore", "pipe", "ignore"] });
  const chunks: Uint8Array[] = [];
  let total = 0;
  let timedOut = false;
  let settled = false;
  const timer: ReturnType<typeof setTimeout> | undefined = timeout !== undefined
    ? setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeout)
    : undefined;
  return new Promise<string>((resolve, reject) => {
    const fail = (error: Error): void => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    child.stdout?.on("data", (chunk: Uint8Array) => {
      if (settled) return;
      total += chunk.length;
      if (total > limit) {
        child.kill("SIGKILL");
        fail(new CommandOutputLimitError(limit));
        return;
      }
      chunks.push(chunk);
    });
    child.on("error", (error: unknown) => fail(error as Error));
    child.on("close", (...rest: unknown[]) => {
      if (timer !== undefined) clearTimeout(timer);
      if (settled) return;
      settled = true;
      const code = rest[0] as number | null;
      const signal = rest[1] as string | null;
      if (timedOut) return reject(commandFailure(null, "timeout"));
      if (signal) return reject(commandFailure(null, signal));
      if (code !== 0) return reject(commandFailure(code));
      resolve(limitOutput(decodeUtf8(concatBytes(chunks, total)), options));
    });
  });
}
