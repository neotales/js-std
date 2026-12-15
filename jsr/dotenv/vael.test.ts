import { deepStrictEqual as equal, ok, throws } from "@neotales/assert";
import { test } from "@neotales/test";
import * as root from "./mod.ts";
import * as vael from "./vael.ts";

test("dotenv::vael exports the same public API as the root entrypoint", () => {
  equal(Object.keys(vael).sort(), Object.keys(root).sort());
});

test("dotenv::vael parses and serializes like the root entrypoint", () => {
  const source = "# c\n\nA='1' # inline\nexport B=x\n";
  equal(vael.parse(source), root.parse(source));
  equal(vael.parseDocument(source).toString(), root.parseDocument(source).toString());
  equal(vael.parseDocument(source).nodes(), root.parseDocument(source).nodes());
  equal(vael.stringify({ A: "x y", B: "it's" }), root.stringify({ A: "x y", B: "it's" }));
  equal(vael.stringify(vael.parseDocument(source)), source);
});

test("dotenv::vael matches the root entrypoint on quoting parity cases", () => {
  // Double/raw quotes unescape; single quotes are strictly raw (POSIX),
  // and 'a\'b' is an invalid node — identically via either entrypoint.
  const cases = [
    'A="hello\\nworld"\nB="col\\t"\nC="a\\\'b"\nD="path\\\\to"\nE="\\u2603"\n',
    "A='hello\\nworld'\nB='path\\to'\n",
    "A=`say \\`hi\\``\n",
    "A='a\\'b'\nB=ok\n",
  ];
  for (const source of cases) {
    equal(vael.parse(source), root.parse(source));
    equal(vael.parseDocument(source).nodes(), root.parseDocument(source).nodes());
    equal(vael.parseDocument(source).toString(), root.parseDocument(source).toString());
    equal(vael.stringify(vael.parseDocument(source)), root.stringify(root.parseDocument(source)));
  }
  equal(root.parse(cases[0]!), {
    A: "hello\nworld",
    B: "col\t",
    C: "a'b",
    D: "path\\to",
    E: "☃",
  });
  equal(root.parse(cases[1]!), { A: "hello\\nworld", B: "path\\to" });
  equal(root.parse(cases[2]!), { A: "say `hi`" });
  equal(root.parse(cases[3]!), { B: "ok" });
  equal(root.parseDocument(cases[3]!).firstInvalid()?.message, "unexpected characters after a quoted dotenv value");
});

test("dotenv::vael validates input", () => {
  throws(() => vael.parse(1 as unknown as string), TypeError);
  throws(() => vael.parseDocument(1 as unknown as string), TypeError);
  throws(() => vael.stringify(null as unknown as Record<string, string>), TypeError);
});

test("dotenv::vael document API works", () => {
  const doc = new vael.DotenvDocument()
    .addComment("t")
    .addBlank()
    .addVariable("K", "v w")
    .addInlineComment("i")
    .addExportedVariable("E", "1");
  equal(doc.toString(), "# t\n\nK=v w # i\nexport E=1");
  ok(doc.get("K") === "v w");
  equal(doc.merge(vael.parseDocument("K=z\nF=2\n")).toObject(), { K: "z", E: "1", F: "2" });
});
