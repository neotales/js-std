import { deepStrictEqual as equal, ok, throws } from "@neotales/assert";
import { test } from "@neotales/test";
import { DotenvDocument } from "./document.ts";
import { stringifyDocument } from "./stringify_document.ts";

test("dotenv::stringifyDocument renders new nodes", () => {
  const doc = new DotenvDocument();
  doc.addComment("comment=1");
  doc.addBlank();
  doc.addVariable("FOO", "bar");
  doc.addVariable("BAR", "baz\n");
  doc.addBlank();

  equal(stringifyDocument(doc), "# comment=1\n\nFOO=bar\nBAR=\"baz\n\"\n");
});

test("dotenv::stringifyDocument empty document", () => {
  equal(stringifyDocument(new DotenvDocument()), "");
});

test("dotenv::stringifyDocument comments keep their text", () => {
  const doc = new DotenvDocument().addComment("First comment").addComment("Second comment");
  equal(stringifyDocument(doc), "# First comment\n# Second comment");
  equal(stringifyDocument(new DotenvDocument().addComment("")), "#");
});

test("dotenv::stringifyDocument newlines", () => {
  equal(stringifyDocument(new DotenvDocument().addBlank().addBlank().addBlank()), "\n\n");
});

test("dotenv::stringifyDocument quotes only when required", () => {
  const doc = new DotenvDocument()
    .addVariable("URL", "https://example.com:8080/path?query=1")
    .addVariable("SPACED", "it's a test")
    .addVariable("EMPTY", "")
    .addVariable("UNICODE", "こんにちは");
  equal(
    stringifyDocument(doc),
    'URL="https://example.com:8080/path?query=1"\nSPACED="it\'s a test"\nEMPTY=\nUNICODE=こんにちは',
  );
});

test("dotenv::stringifyDocument preserves quote styles and exports", () => {
  const parsed = new DotenvDocument()
    .addVariable("SINGLE", "1")
    .addVariable("DOUBLE", "2");
  equal(stringifyDocument(parsed), "SINGLE=1\nDOUBLE=2");
  equal(stringifyDocument(new DotenvDocument().addExportedVariable("A", "1")), "export A=1");
  equal(
    stringifyDocument(new DotenvDocument().addVariable("A", "1").addInlineComment("side")),
    "A=1 # side",
  );
});

test("dotenv::stringifyDocument validates input", () => {
  throws(() => stringifyDocument(null as unknown as DotenvDocument), TypeError);
  throws(() => stringifyDocument({} as unknown as DotenvDocument), TypeError);
});

test("dotenv::stringifyDocument options are accepted", () => {
  const doc = new DotenvDocument().addVariable("A", "1");
  ok(stringifyDocument(doc, { onlyLineFeed: true }) === "A=1");
});
