import { test } from "@neotales/test";
import { ok } from "@neotales/assert";
import { isChar } from "./is_char.ts";
import charsDefault from "./mod.ts";

test("chars::isChar", () => {
  ok(isChar(0x1f600));
  ok(!isChar(0x110000));
  ok(isChar(0x10ffff));
  ok(!isChar(0.32));
  ok(isChar(0.0));
  ok(isChar(-0.0));
  ok(!isChar(0.0000000000001));
  ok(isChar(1.0));
});

test("chars::isChar rejects UTF-16 surrogates", () => {
  ok(!isChar(0xd800));
  ok(!isChar(0xdbff));
  ok(!isChar(0xdc00));
  ok(!isChar(0xdfff));
  ok(isChar(0xd7ff));
  ok(isChar(0xe000));
});

test("chars::isChar is total for non-number inputs", () => {
  ok(!isChar("a" as unknown));
  ok(!isChar(null as unknown));
  ok(!isChar(undefined as unknown));
  ok(!isChar(Number.NaN));
});

test("chars::default export includes isUpper", () => {
  ok(typeof charsDefault.isUpper === "function");
  ok(charsDefault.isUpper(65));
  ok(!charsDefault.isUpper(97));
});
