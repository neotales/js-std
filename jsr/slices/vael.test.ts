import { deepStrictEqual as equal, ok } from "@neotales/assert";
import { test } from "@neotales/test";
import * as root from "./mod.ts";
import * as vael from "./vael.ts";

test("slices::vael exports the same public API as the root entrypoint", () => {
  equal(Object.keys(vael).sort(), Object.keys(root).sort());
});

test("slices::vael views use half-open bounds", () => {
  const view = vael.slice([10, 20, 30, 40], 1, 3);
  equal(view.length, 2);
  equal([...view], [20, 30]);
  equal(view.slice(1).copy(), [30]);
  const buf = new Uint8Array([1, 2, 3, 4]);
  vael.slice(buf, 1, 3).set(0, 9);
  ok(buf[1] === 9);
});

test("slices::vael keeps additive helpers", () => {
  ok(vael.equalFold("HELLO", "hello"));
  ok(String.fromCodePoint(...vael.camelize("hello_world")) === "helloWorld");
  const trimmed = vael.trimChar("  hi  ", 0x20);
  equal(trimmed.length, 2);
  equal(String.fromCodePoint(...trimmed), "hi");
  ok(new vael.CharArrayBuilder().append("a").toString() === "a");
});
