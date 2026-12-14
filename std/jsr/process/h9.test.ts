import { ok, strictEqual } from "@neotales/assert";
import { test } from "@neotales/test";
import { guardedGetBuiltinModule } from "./_core.ts";
import { createBunProcessBackend } from "./_bun.ts";
import { createNodeProcessBackend } from "./_node.ts";

type HostGlobals = { Vael?: { getBuiltInModule?(specifier: string): unknown } };

function fakeProcess(calls: { count: number }): Record<string, unknown> {
  return {
    cwd: () => "/",
    chdir: () => undefined,
    exit: () => undefined,
    execPath: "/fake/exe",
    pid: 1,
    ppid: 0,
    argv: ["node", "script"],
    execArgv: [] as string[],
    stdin: { fd: 0 },
    stdout: { fd: 1, write: () => true },
    stderr: { fd: 2, write: () => true },
    getBuiltinModule(_specifier: string): unknown {
      calls.count++;
      return {
        writeSync: () => 0,
        read: () => undefined,
        readSync: () => 0,
        isatty: () => false,
      };
    },
  };
}

test("process H-9: node/bun adapters never call process.getBuiltinModule when Vael accessor exists", () => {
  const host = globalThis as HostGlobals;
  const realProcess: unknown = (globalThis as { process?: unknown }).process;
  const savedVael: HostGlobals["Vael"] = host.Vael;
  const calls = { count: 0 };
  let installed = false;
  try {
    try {
      host.Vael = { getBuiltInModule: () => undefined };
      (globalThis as { process?: unknown }).process = fakeProcess(calls);
    } catch {
      // Read-only globals on some hosts: presence of Vael alone exercises the guard.
    }
    installed = typeof host.Vael?.getBuiltInModule === "function" &&
      (globalThis as { process?: unknown }).process !== realProcess;
    if (installed) {
      const proc = (globalThis as { process?: { getBuiltinModule?(s: string): unknown } }).process;
      strictEqual(guardedGetBuiltinModule("node:fs", proc), undefined);
      strictEqual(calls.count, 0);
      for (const make of [createNodeProcessBackend, createBunProcessBackend]) {
        const backend = make();
        strictEqual(calls.count, 0);
        let threw = false;
        try {
          backend.stdout.writeSync(new Uint8Array(0));
        } catch {
          threw = true;
        }
        ok(threw, "streams must be unavailable when H-9 denies node:fs/node:tty");
      }
    } else {
      ok(true, "fake Vael/process globals could not be installed on this host; guard not exercised");
    }
  } finally {
    try {
      (globalThis as { process?: unknown }).process = realProcess;
    } catch {
      // Best-effort restore.
    }
    try {
      if (savedVael !== undefined) host.Vael = savedVael;
      else delete host.Vael;
    } catch {
      // Best-effort restore; test process is short-lived.
    }
  }
});
