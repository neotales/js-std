import { deepStrictEqual as equal, throws } from "@neotales/assert";
import { test } from "@neotales/test";
import { stringify } from "./stringify.ts";
import { DotenvDocument } from "./document.ts";

function roundTrip(source: string, expected: string): void {
  const result = stringify({ KEY: source } as Record<string, string>);
  equal(result, expected);
}

test("dotenv::stringify basic pairs", () => {
  equal(stringify({ KEY1: "value1", KEY2: "value2" }) as string, "KEY1=value1\nKEY2=value2");
});

test("dotenv::stringify empty record", () => {
  equal(stringify({} as Record<string, string>), "");
});

test("dotenv::stringify skips undefined values", () => {
  equal(stringify({ A: undefined, B: "2" }), "B=2");
});

test("dotenv::stringify leaves safe values unquoted", () => {
  equal(stringify({ KEY: "value" }), "KEY=value");
  equal(stringify({ KEY: "x y" }), "KEY=x y");
  equal(stringify({ KEY: "https://x.dev/path" }), "KEY=https://x.dev/path");
  equal(stringify({ KEY: "https://example.com:8080/path?query=1" }), 'KEY="https://example.com:8080/path?query=1"');
  equal(stringify({ KEY: "日本語" }), "KEY=日本語");
  equal(stringify({ KEY: "🎉🚀" }), "KEY=🎉🚀");
});

test("dotenv::stringify double-quotes unsafe values", () => {
  equal(stringify({ KEY: "" }), "KEY=");
  equal(stringify({ KEY: " " }), 'KEY=" "');
  equal(stringify({ KEY: "it's a test" }), 'KEY="it\'s a test"');
  equal(stringify({ KEY: 'say "hello"' }), 'KEY="say \\"hello\\""');
  equal(stringify({ KEY: "a=b" }), 'KEY="a=b"');
  equal(stringify({ KEY: "a#b" }), 'KEY="a#b"');
  equal(stringify({ KEY: "path\\to\\file" }), 'KEY="path\\\\to\\\\file"');
});

test("dotenv::stringify escapes control characters in double quotes", () => {
  equal(stringify({ KEY: "col1\tcol2" }), 'KEY="col1\\tcol2"');
  equal(stringify({ KEY: "line1\nline2" }), 'KEY="line1\nline2"');
  equal(stringify({ KEY: "line1\rline2" }), 'KEY="line1\\rline2"');
  equal(stringify({ KEY: "a\bb" }), 'KEY="a\\bb"');
});

test("dotenv::stringify round-trips through parse", () => {
  const source = { A: "x y", B: "it's", C: "a=b", D: "🎉" };
  roundTrip(source.A, "KEY=x y");
  equal(stringify(source), 'A=x y\nB="it\'s"\nC="a=b"\nD=🎉');
});

test("dotenv::stringify accepts a DotenvDocument", () => {
  const doc = new DotenvDocument().addComment("h").addVariable("A", "1");
  equal(stringify(doc), "# h\nA=1");
});

test("dotenv::stringify validates input", () => {
  throws(() => stringify(null as unknown as Record<string, string>), TypeError);
  throws(() => stringify(1 as unknown as Record<string, string>), TypeError);
  throws(() => stringify({ A: 1 } as unknown as Record<string, string>), TypeError);
});
