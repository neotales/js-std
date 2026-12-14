type RuntimeGlobals = typeof globalThis & {
  Deno?: { build?: { os?: string }; cwd?: () => string };
  navigator?: { platform?: string };
  process?: { cwd?: () => string; platform?: string };
  Vael?: { getBuiltInModule?(specifier: string): unknown };
  tjs?: { cwd?: string };
  os?: { getcwd?: () => [string, number] };
};

export const globals: RuntimeGlobals = globalThis;

// Bind-once: resolve the vael:fs cwd backend and isWindows once at module
// initialization instead of probing globals / Vael on every call.
const vaelFsBound: { cwd?: () => string } | undefined = (() => {
  const vael = globals.Vael;
  if (!vael || typeof vael.getBuiltInModule !== "function") return undefined;
  try {
    return vael.getBuiltInModule.call(vael, "vael:fs") as { cwd?: () => string } | undefined;
  } catch {
    return undefined;
  }
})();
const vaelOsBound: { WINDOWS?: boolean } | undefined = (() => {
  const vael = globals.Vael;
  if (!vael || typeof vael.getBuiltInModule !== "function") return undefined;
  try {
    return vael.getBuiltInModule.call(vael, "vael:os") as { WINDOWS?: boolean } | undefined;
  } catch {
    return undefined;
  }
})();

export const isWindows: boolean = globals.process?.platform?.startsWith("win") ||
  globals.Deno?.build?.os === "windows" ||
  globals.navigator?.platform?.startsWith("Win") ||
  vaelOsBound?.WINDOWS === true ||
  false;

const cwdBackend: (() => string) | undefined = typeof vaelFsBound?.cwd === "function"
  ? (): string => vaelFsBound.cwd!()
  : typeof globals.process?.cwd === "function"
    ? (): string => globals.process!.cwd!()
    : typeof globals.Deno?.cwd === "function"
      ? (): string => globals.Deno!.cwd!()
      : typeof globals.tjs?.cwd === "string"
        ? (): string => (globals.tjs!.cwd as string)
        : typeof globals.os?.getcwd === "function"
          ? (): string => {
            const [dir, err] = globals.os!.getcwd!();
            if (err === 0 && typeof dir === "string") return dir;
            throw new TypeError("cwd unavailable");
          }
          : undefined;

export function cwd(errorMessage: string): string {
  if (cwdBackend) return cwdBackend();
  throw new TypeError(errorMessage);
}
