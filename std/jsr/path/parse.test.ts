// Copyright 2018-2025 the Deno authors. MIT license.

import { test } from "@neotales/test";
import { deepStrictEqual as equal } from "@neotales/assert";
import * as windows from "./windows/mod.ts";

test("path::windows.parse() parses UNC root only path", () => {
  const parsed = windows.parse("\\\\server\\share");
  equal<unknown>(parsed, {
    base: "\\",
    dir: "\\\\server\\share",
    ext: "",
    name: "",
    root: "\\\\server\\share",
  });
});

test("path::windows.parse() extended UNC root includes server and share", () => {
  const parsed = windows.parse("\\\\?\\UNC\\server\\share");
  equal(parsed.root, "\\\\?\\UNC\\server\\share");
  equal(parsed.dir, "\\\\?\\UNC\\server\\share");
  const nested = windows.parse("\\\\?\\UNC\\server\\share\\a\\b.txt");
  equal(nested.root, "\\\\?\\UNC\\server\\share\\");
  equal(nested.dir, "\\\\?\\UNC\\server\\share\\a");
  equal(nested.base, "b.txt");
});
