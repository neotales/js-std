import { test } from "@neotales/test";
import { deepStrictEqual as equal, ok } from "@neotales/assert";
import { toUpper } from "./to_upper.ts";

test("chars::toUpper", () => {
  equal(toUpper(0x0041), 0x0041);
  equal(toUpper(0x0061), 0x0041);
  equal(toUpper(0x00b5), 0x039c);
  equal(toUpper(0x039c), 0x039c);
  equal(toUpper(0x03bc), 0x039c);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
  equal(toUpper(0x1f600), 0x1f600);
});

test("chars::toUpper rejects invalid code points", () => {
  let threwType = false;
  try { toUpper("a" as unknown as number); } catch (e) { threwType = e instanceof TypeError; }
  ok(threwType);
  for (const bad of [-1, 0, 0x110000, 2.5, 0xdc00]) {
    // 0 is a valid scalar (NUL) and maps to itself; others must throw RangeError.
    if (bad === 0) { equal(toUpper(0), 0); continue; }
    let range = false;
    try { toUpper(bad); } catch (e) { range = e instanceof RangeError; }
    ok(range, `toUpper(${bad}) should throw RangeError`);
  }
});
