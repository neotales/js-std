import { deepEqual, ok, strictEqual } from "@neotales/assert";
import { test } from "@neotales/test";
import * as procMod from "./mod.ts";
import * as procVael from "./vael.ts";
import * as procBun from "./bun.ts";
import * as procDeno from "./deno.ts";
import * as procNode from "./node.ts";
import * as procTxiki from "./txiki.ts";

const EXPECTED_KEYS: string[] = [
  "ChangeDirectoryError",
  "args",
  "chdir",
  "cwd",
  "encodeChunk",
  "execPath",
  "exit",
  "pid",
  "popd",
  "ppid",
  "pushd",
  "stderr",
  "stdin",
  "stdout",
];

test("process::runtime subpaths export parity with the universal entrypoint", () => {
  deepEqual(Object.keys(procMod).sort(), EXPECTED_KEYS);
  deepEqual(Object.keys(procVael).sort(), EXPECTED_KEYS);
  deepEqual(Object.keys(procBun).sort(), EXPECTED_KEYS);
  deepEqual(Object.keys(procDeno).sort(), EXPECTED_KEYS);
  deepEqual(Object.keys(procNode).sort(), EXPECTED_KEYS);
  deepEqual(Object.keys(procTxiki).sort(), EXPECTED_KEYS);
  for (const rt of [procVael, procBun, procDeno, procNode, procTxiki]) {
    ok(typeof rt.stdin.read === "function");
    ok(typeof rt.stdout.writeSync === "function");
    ok(typeof rt.stderr.writeSync === "function");
    ok(Array.isArray(rt.args));
    ok(Number.isInteger(rt.pid));
    ok(Number.isInteger(rt.ppid));
  }
});

function activeRuntime(): typeof procMod {
  const host = globalThis as {
    Vael?: unknown;
    Deno?: unknown;
    Bun?: unknown;
    process?: unknown;
    tjs?: unknown;
  };
  if (host.Vael) return procVael;
  if (host.Deno) return procDeno;
  if (host.Bun) return procBun;
  if (host.process) return procNode;
  if (host.tjs) return procTxiki;
  return procMod;
}

test("process::active runtime subpath binds the host backend directly", () => {
  const rt = activeRuntime();
  ok(Array.isArray(rt.args));
  ok(Number.isInteger(rt.pid) && rt.pid >= 0);
  ok(Number.isInteger(rt.ppid) && rt.ppid >= 0);
  ok(typeof rt.execPath() === "string");
  let cwdValue = "";
  try {
    cwdValue = rt.cwd();
    ok(typeof cwdValue === "string" && cwdValue.length > 0);
  } catch (error) {
    ok(error instanceof Error, "cwd may be unsupported only via an explicit error");
  }
  strictEqual(rt.stdout.writeSync(new Uint8Array(0)), 0);
  strictEqual(rt.stderr.writeSync(new Uint8Array(0)), 0);
  const cause = new Error("host failure");
  const wrapped = new rt.ChangeDirectoryError("directory change failed", { cause });
  strictEqual(wrapped.name, "ChangeDirectoryError");
  strictEqual(wrapped.cause, cause);
});
