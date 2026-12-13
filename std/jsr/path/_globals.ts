type RuntimeGlobals = typeof globalThis & {
  Deno?: { build?: { os?: string }; cwd?: () => string };
  navigator?: { platform?: string };
  process?: { cwd?: () => string; platform?: string };
  Vael?: { getBuiltInModule?(specifier: string): unknown };
  tjs?: { cwd?: string };
  os?: { getcwd?: () => [string, number] };
};

export const globals: RuntimeGlobals = globalThis;

function vaelModule<T>(specifier: string): T | undefined {
  const vael = globals.Vael;
  if (!vael || typeof vael.getBuiltInModule !== "function") return undefined;
  return vael.getBuiltInModule.call(vael, specifier) as T | undefined;
}

export const isWindows: boolean = globals.process?.platform?.startsWith("win") ||
  globals.Deno?.build?.os === "windows" ||
  globals.navigator?.platform?.startsWith("Win") ||
  vaelModule<{ WINDOWS?: boolean }>("vael:os")?.WINDOWS === true ||
  false;

export function cwd(errorMessage: string): string {
  const vaelFs = vaelModule<{ cwd?: () => string }>("vael:fs");
  if (typeof vaelFs?.cwd === "function") return vaelFs.cwd();
  const getCwd = globals.process?.cwd ?? globals.Deno?.cwd;
  if (typeof getCwd === "function") return getCwd();
  if (typeof globals.tjs?.cwd === "string") return globals.tjs.cwd;
  if (typeof globals.os?.getcwd === "function") {
    const [dir, err] = globals.os.getcwd();
    if (err === 0 && typeof dir === "string") return dir;
  }
  throw new TypeError(errorMessage);
}
