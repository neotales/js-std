import { deepStrictEqual as equal, ok } from "@neotales/assert";
import { test } from "@neotales/test";
import { parseDocument } from "./parse_document.ts";
import type { DotenvNode } from "./document.ts";

function kinds(nodes: DotenvNode[]): string[] {
  return nodes.map((node) => node.kind);
}

test("dotenv::parseDocument keeps blank lines and comments", () => {
  const doc = parseDocument("# comment\n\nFOO=bar");
  equal(doc.length, 3);
  equal(kinds(doc.toArray()), ["comment", "blank", "assignment"]);
  const [comment, blank, variable] = doc.toArray();
  equal(comment.kind === "comment" && comment.text, "comment");
  equal(blank.kind, "blank");
  equal(variable.kind === "assignment" && variable.key, "FOO");
  equal(variable.kind === "assignment" && variable.value, "bar");
  equal(variable.kind === "assignment" && variable.quote, "unquoted");
});

test("dotenv::parseDocument records one-based spans", () => {
  const doc = parseDocument("# c\n\nA='1' # inline\nexport B=x\nbad line\n");
  const [comment, blank, assignment, exported, invalid] = doc.toArray();
  equal(comment?.span, { line: 1, column: 1, endLine: 1, endColumn: 4 });
  equal(blank?.span, { line: 2, column: 1, endLine: 2, endColumn: 1 });
  equal(assignment?.span, { line: 3, column: 1, endLine: 3, endColumn: 15 });
  equal(exported?.span, { line: 4, column: 1, endLine: 4, endColumn: 11 });
  equal(invalid?.span, { line: 5, column: 1, endLine: 5, endColumn: 9 });
  equal(doc.firstInvalid()?.message, "expected KEY=VALUE assignment in dotenv file");
});

test("dotenv::parseDocument supports all quoting styles", () => {
  const doc = parseDocument("A='1'\nB=\"2\"\nC=`3`\nD=4\n");
  equal(doc.nodes().map((node) => node.kind === "assignment" && node.quote), [
    "single",
    "double",
    "raw",
    "unquoted",
  ]);
  equal(doc.toObject(), { A: "1", B: "2", C: "3", D: "4" });
});

test("dotenv::parseDocument unescapes double-quoted values", () => {
  const doc = parseDocument(
    'A="line1\\nline2"\nB="col1\\tcol2"\nC="say \\"hello\\""\nD="snowman: \\u2603"\nE="a\\\'b"\nF="path\\\\to"\nG="hello\\nworld"',
  );
  equal(doc.get("A"), "line1\nline2");
  equal(doc.get("B"), "col1\tcol2");
  equal(doc.get("C"), 'say "hello"');
  equal(doc.get("D"), "snowman: ☃");
  equal(doc.get("E"), "a'b");
  equal(doc.get("F"), "path\\to");
  equal(doc.get("G"), "hello\nworld");
});

test("dotenv::parseDocument keeps single-quoted values raw", () => {
  // POSIX single quotes: no backslash escapes inside '...', matching
  // vael:dotenv (neotales-dotenv 0.1.x) exactly.
  const doc = parseDocument("A='hello\\nworld'\nB='path\\to'\nC='a\\\\b'\nD='plain'");
  equal(doc.get("A"), "hello\\nworld");
  equal(doc.get("B"), "path\\to");
  equal(doc.get("C"), "a\\\\b");
  equal(doc.get("D"), "plain");
  equal(doc.nodes().map((node) => node.kind === "assignment" && node.quote), [
    "single",
    "single",
    "single",
    "single",
  ]);
});

test("dotenv::parseDocument unescapes raw (backtick) quoted values", () => {
  const doc = parseDocument('A=`say \\`hi\\``\nB=`a\\nb`');
  equal(doc.get("A"), "say `hi`");
  equal(doc.get("B"), "a\nb");
});

test("dotenv::parseDocument reports escaped single quote as invalid", () => {
  // 'a\'b' closes at the second ', leaving b' as unexpected trailing
  // characters — the same invalid node vael:dotenv produces.
  const doc = parseDocument("A='a\\'b'\nB=ok\n");
  equal(doc.get("A"), undefined);
  equal(doc.get("B"), "ok");
  equal(doc.nodes()[0]?.kind, "invalid");
  const invalid = doc.nodes()[0];
  equal(invalid?.kind === "invalid" && invalid.message, "unexpected characters after a quoted dotenv value");
  equal(invalid?.kind === "invalid" && invalid.text, "A='a\\'b'");
  equal(doc.firstInvalid()?.message, "unexpected characters after a quoted dotenv value");
});

test("dotenv::parseDocument supports multiline quoted values", () => {
  const doc = parseDocument('KEY="line1\nline2\nline3"');
  equal(doc.get("KEY"), "line1\nline2\nline3");
  const node = doc.at(0);
  ok(node?.kind === "assignment");
  equal(node.span.endLine, 3);
});

test("dotenv::parseDocument trims unquoted values and extracts inline comments", () => {
  const doc = parseDocument("KEY=  value  \nOTHER=a#b # c\n");
  equal(doc.get("KEY"), "value");
  equal(doc.get("OTHER"), "a");
  equal(doc.comments(), ["b # c"]);
});

test("dotenv::parseDocument accepts export prefixes and flexible keys", () => {
  const doc = parseDocument("export A=1\nexport  B=2\nKEY123=x\nA.B=y\n");
  equal(doc.toObject(), { A: "1", B: "2", KEY123: "x", "A.B": "y" });
  equal(doc.nodes().map((node) => node.kind === "assignment" && node.exported), [true, true, false, false]);
});

test("dotenv::parseDocument reports recoverable invalid lines", () => {
  const doc = parseDocument("A=1\nnot-an-assignment\n=x\nA='x' junk\n");
  equal(doc.toObject(), { A: "1" });
  equal(doc.nodes().filter((node) => node.kind === "invalid").length, 3);
  equal(doc.firstInvalid()?.span.line, 2);
  equal(parseDocument('A="unterminated\n').firstInvalid()?.message, "unterminated quoted dotenv value");
});

test("dotenv::parseDocument round-trips source formatting", () => {
  const source = "# c\n\nA='1' # inline\nexport B=x\nbad line\n";
  const doc = parseDocument(source);
  equal(doc.toString(), source);
  equal(doc.source, source);
  equal(parseDocument("A=1").toString(), "A=1");
});

test("dotenv::parseDocument serializes export prefixes", () => {
  const doc = parseDocument("A=1\nB=2\n");
  equal(doc.toExports(), "export A=1\nexport B=2\n");
});
