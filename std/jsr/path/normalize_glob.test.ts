import { deepStrictEqual as equal, ok, throws } from "@neotales/assert";
// Copyright 2018-2025 the Deno authors. MIT license.
import { test } from "@neotales/test";
import { normalizeGlob } from "./normalize_glob.ts";
import * as posix from "./posix/mod.ts";
import * as windows from "./windows/mod.ts";
import { SEPARATOR } from "./constants.ts";

test("path::normalizeGlob() checks options.globstar", function (t) {
  equal(normalizeGlob(`**${SEPARATOR}..`, { globstar: true }), `**${SEPARATOR}..`);
});

test("path::normalizeGlob() throws if it contains \\0 character", () => {
  throws(
    () => {
      posix.normalizeGlob("\0");
    },
    Error,
    "Glob contains invalid characters:",
  );
  throws(
    () => {
      windows.normalizeGlob("\0");
    },
    Error,
    "Glob contains invalid characters:",
  );
});

test("normalizeGlob() works as the same way as normalize if globstar option is false", () => {
  equal(posix.normalizeGlob("foo/bar/../baz"), "foo/baz");
  equal(windows.normalizeGlob("foo/bar/../baz"), "foo\\baz");
});

test("path::normalizeGlob globstar placeholder does not leak NUL", () => {
  const out = normalizeGlob("foo/**/..\\bar", { globstar: true });
  ok(!out.includes("\0"));
});

test("path::normalizeGlob preserves runs of .. after **", () => {
  const posixCases: Array<[string, string]> = [
    ["a/**/../..", "a/**/../.."],
    ["**/../..", "**/../.."],
    ["a/**/..", "a/**/.."],
    ["a/**/../b", "a/**/../b"],
    ["**/../x", "**/../x"],
  ];
  for (const [input, expected] of posixCases) {
    equal(posix.normalizeGlob(input, { globstar: true }), expected);
  }
  const windowsCases: Array<[string, string]> = [
    ["a/**/../..", "a\\**\\..\\.."],
    ["**/../..", "**\\..\\.."],
    ["a/**/..", "a\\**\\.."],
    ["a/**/../b", "a\\**\\..\\b"],
    ["**/../x", "**\\..\\x"],
  ];
  for (const [input, expected] of windowsCases) {
    equal(windows.normalizeGlob(input, { globstar: true }), expected);
  }
});
