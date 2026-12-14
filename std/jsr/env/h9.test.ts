import { ok, strictEqual } from "@neotales/assert";
import { test } from "@neotales/test";
import { guardedGetBuiltinModule } from "./_core.ts";
import { createNodeBackend } from "./_node.ts";

type HostGlobals = { Vael?: { getBuiltInModule?(specifier: string): unknown } };

test("env H-9: node adapter never calls process.getBuiltinModule when Vael accessor exists", () => {
  const host = globalThis as HostGlobals;
  const saved: HostGlobals["Vael"] = host.Vael;
  let calls = 0;
  const fakeProc = {
    env: {} as Record<string, string | undefined>,
    platform: "linux",
    argv: ["node", "script"],
    getBuiltinModule(_specifier: string): unknown {
      calls++;
      return { spawnSync: (): unknown => undefined, spawn: (): unknown => undefined };
    },
  };
  let installed = false;
  try {
    try {
      host.Vael = { getBuiltInModule: () => undefined };
    } catch {
      // Read-only Vael global on a Vael host: presence alone exercises the guard.
    }
    installed = typeof host.Vael?.getBuiltInModule === "function";
    if (installed) {
      strictEqual(guardedGetBuiltinModule("node:child_process", fakeProc), undefined);
      strictEqual(calls, 0);
      const backend = createNodeBackend();
      strictEqual(calls, 0);
      strictEqual(backend.runAsync, undefined);
      strictEqual(backend.runSync("true", [], {}), "");
    } else {
      ok(true, "Vael global could not be installed on this host; guard not exercised");
    }
  } finally {
    try {
      if (saved !== undefined) host.Vael = saved;
      else delete host.Vael;
    } catch {
      // Best-effort restore; test process is short-lived.
    }
  }
  if (typeof host.Vael?.getBuiltInModule !== "function") {
    const got = guardedGetBuiltinModule("node:child_process", fakeProc) as { spawnSync: unknown };
    ok(typeof got.spawnSync === "function");
    ok(calls > 0);
  }
});
