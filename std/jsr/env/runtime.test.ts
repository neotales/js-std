import { deepStrictEqual as equal, ok, strictEqual } from "@neotales/assert";
import { test } from "@neotales/test";
import * as envMod from "./mod.ts";
import * as envVael from "./vael.ts";
import * as envBun from "./bun.ts";
import * as envDeno from "./deno.ts";
import * as envNode from "./node.ts";
import * as envTxiki from "./txiki.ts";

const EXPECTED_KEYS: string[] = [
  "UnpermittedCommandError",
  "appendPath",
  "expand",
  "expandAsync",
  "get",
  "getPath",
  "has",
  "hasPath",
  "home",
  "hostname",
  "joinPath",
  "merge",
  "os",
  "path",
  "prependPath",
  "proxy",
  "remove",
  "removePath",
  "replacePath",
  "set",
  "setPath",
  "shell",
  "splitPath",
  "toObject",
  "union",
  "user",
];

test("env::runtime subpaths export parity with the universal entrypoint", () => {
  equal(Object.keys(envMod).sort(), EXPECTED_KEYS);
  equal(Object.keys(envVael).sort(), EXPECTED_KEYS);
  equal(Object.keys(envBun).sort(), EXPECTED_KEYS);
  equal(Object.keys(envDeno).sort(), EXPECTED_KEYS);
  equal(Object.keys(envNode).sort(), EXPECTED_KEYS);
  equal(Object.keys(envTxiki).sort(), EXPECTED_KEYS);
});

function activeRuntime(): typeof envMod {
  const host = globalThis as {
    Vael?: unknown;
    Deno?: unknown;
    Bun?: unknown;
    process?: unknown;
    tjs?: unknown;
  };
  if (host.Vael) return envVael;
  if (host.Deno) return envDeno;
  if (host.Bun) return envBun;
  if (host.process) return envNode;
  if (host.tjs) return envTxiki;
  return envMod;
}

test("env::active runtime subpath binds the host backend directly", () => {
  const rt = activeRuntime();
  const key = "NEOTALES_ENV_RUNTIME_SUBPATH_TEST";
  try {
    rt.set(key, "bound-once");
    strictEqual(rt.get(key), "bound-once");
    strictEqual(rt.has(key), true);
    strictEqual(rt.proxy[key], "bound-once");
    strictEqual(rt.toObject()[key], "bound-once");
    strictEqual(rt.expand("${" + key + "}"), "bound-once");
    ok(typeof rt.getPath() === "string");
    ok(Array.isArray(rt.splitPath()));
    ok(rt.expand("${NEOTALES_ENV_RUNTIME_MISSING:-fallback}") === "fallback");
  } finally {
    rt.remove(key);
  }
  strictEqual(rt.get(key), undefined);
  ok(rt.UnpermittedCommandError.prototype instanceof Error);
});
