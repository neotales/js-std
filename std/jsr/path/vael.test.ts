import { deepStrictEqual as equal, ok, throws } from "@neotales/assert";
import { test } from "@neotales/test";
import * as root from "./mod.ts";
import * as vael from "./vael.ts";

test("path::vael exports the same public API as the root entrypoint", () => {
  equal(Object.keys(vael).sort(), Object.keys(root).sort());
});

test("path::vael matches root behavior for plain strings", () => {
  const full = vael.join("src", "app", "main.ts");
  equal(full, root.join("src", "app", "main.ts"));
  equal(vael.basename(full, ".ts"), root.basename(full, ".ts"));
  equal(vael.dirname(full), root.dirname(full));
  equal(vael.extname("archive.tar.gz"), ".gz");
  equal(vael.normalize("/a//b/../c"), "/a/c");
  equal(vael.parse("/home/user/notes.md"), root.parse("/home/user/notes.md"));
  equal(vael.format({ dir: "/etc/nginx", base: "nginx.conf" }), root.format({ dir: "/etc/nginx", base: "nginx.conf" }));
  equal(vael.common(["/srv/app/a.ts", "/srv/app/b/c.ts"]), root.common(["/srv/app/a.ts", "/srv/app/b/c.ts"]));
  equal(vael.isAbsolute("/etc/hosts"), true);
  equal(vael.resolve("/srv/app", "../config/app.json"), root.resolve("/srv/app", "../config/app.json"));
  equal(vael.relative("/srv/app/src", "/srv/app/dist/main.js"), root.relative("/srv/app/src", "/srv/app/dist/main.js"));
  equal(vael.toNamespacedPath("/a/b"), "/a/b");
  equal(vael.SEPARATOR, root.SEPARATOR);
  equal(vael.DELIMITER, root.DELIMITER);
  ok(vael.SEPARATOR_PATTERN instanceof RegExp);
});

test("path::vael falls back to JS for URL inputs", () => {
  if (typeof URL === "undefined") return;
  const url = new URL("file:///srv/app/main.ts");
  equal(vael.basename(url), root.basename(url));
  equal(vael.dirname(url), root.dirname(url));
  equal(vael.extname(url), root.extname(url));
  equal(vael.normalize(url), root.normalize(url));
  equal(vael.join(url), root.join(url));
});

test("path::vael keeps the glob and file-url helpers", () => {
  equal(vael.isGlob("**/*.ts"), true);
  ok(vael.globToRegExp("*.ts") instanceof RegExp);
  equal(vael.normalizeGlob("**/*.ts"), root.normalizeGlob("**/*.ts"));
  if (typeof URL !== "undefined") {
    equal(vael.fromFileUrl(new URL("file:///a/b")), root.fromFileUrl(new URL("file:///a/b")));
    equal(String(vael.toFileUrl("/a/b")), String(root.toFileUrl("/a/b")));
  }
});

test("path::vael rejects non-string path segments", () => {
  throws(() => vael.join(1 as unknown as string), TypeError);
});
