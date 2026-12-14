import { test } from "@neotales/test";
import { deepStrictEqual as equal, ok } from "@neotales/assert";
import { toLower } from "./to_lower.ts";

test("chars::toLower", () => {
  equal(toLower(0x0041), 0x0061);
  equal(toLower(0x0061), 0x0061);
  equal(toLower(0x00b5), 0x00b5);
  equal(toLower(0x039c), 0x03bc);
  equal(toLower(0x03bc), 0x03bc);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
  equal(toLower(0x1f600), 0x1f600);
});

test("chars::toLower rejects invalid code points", () => {
  let threwType = false;
  try { toLower("A" as unknown as number); } catch (e) { threwType = e instanceof TypeError; }
  ok(threwType);
  for (const bad of [-1, 0x110000, 1.5, 0xd800, Number.NaN]) {
    let range = false;
    try { toLower(bad); } catch (e) { range = e instanceof RangeError; }
    ok(range, `toLower(${bad}) should throw RangeError`);
  }
});
