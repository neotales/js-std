import { deepStrictEqual as equal, ok, throws } from "@neotales/assert";
import { test } from "@neotales/test";
import * as root from "./mod.ts";
import * as vael from "./vael.ts";

test("strings::vael exports the same public API as the root entrypoint", () => {
  const rootKeys = Object.keys(root).sort();
  const vaelKeys = Object.keys(vael).sort();
  equal(vaelKeys, rootKeys);
});

test("strings::vael fold and trim operations match the root entrypoint", () => {
  equal(vael.equalFold("GoLang", "golang"), root.equalFold("GoLang", "golang"));
  equal(vael.startsWithFold("Bearer token", "bearer "), true);
  equal(vael.endsWithFold("README.MD", ".md"), true);
  equal(vael.indexOfFold("alpha BETA beta", "beta", 7), 11);
  equal(vael.lastIndexOfFold("foo FOO foo", "FOO", 7), 4);
  equal(vael.trim("--hello--", "-"), "hello");
  equal(vael.trimStart("///usr/bin", "/"), "usr/bin");
  equal(vael.trimEnd("hello!!!", "!"), "hello");
  equal(vael.trim("  hello  "), "hello");
});

test("strings::vael validates fromIndex like vael:strings", () => {
  throws(() => vael.indexOfFold("a", "a", Number.NaN), RangeError);
  throws(() => vael.indexOfFold("a", "a", 1.5), RangeError);
  throws(() => vael.indexOfFold("a", "a", "1" as unknown as number), TypeError);
  equal(vael.indexOfFold("abc", "c", Number.POSITIVE_INFINITY), -1);
  equal(vael.indexOfFold("abc", "a", Number.NEGATIVE_INFINITY), 0);
});

test("strings::vael validates trim inputs", () => {
  throws(() => vael.trim(1 as unknown as string), TypeError);
  throws(() => vael.trim("x", 1 as unknown as string), TypeError);
  throws(() => vael.trimStart("x", 1 as unknown as string), TypeError);
  throws(() => vael.trimEnd("x", 1 as unknown as string), TypeError);
});

test("strings::vael keeps the JS-only helpers available", () => {
  ok(vael.camelize("hello_world") === "helloWorld");
  ok(vael.pluralize("person") === "people");
  ok(vael.singularize("people") === "person");
  ok(vael.split("a,b", ",").length === 2);
  ok(new vael.StringBuilder().append("a").toString() === "a");
});
