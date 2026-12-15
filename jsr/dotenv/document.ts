/**
 * Source-preserving `DotenvDocument` matching the `vael:dotenv` data model:
 * nodes in source order with one-based spans, quoting styles, `export`
 * prefixes, inline comments, and recoverable invalid lines.
 *
 * The legacy `DotEnvDocument` name and legacy token helpers are kept as
 * deprecated aliases so existing callers keep compiling.
 *
 * @module
 */

/**
 * One-based source span inside a parsed `DotenvDocument`.
 */
export interface DotenvSpan {
  /** Starting line (1-based; 0 for programmatically added nodes). */
  readonly line: number;
  /** Starting column (1-based; 0 for programmatically added nodes). */
  readonly column: number;
  /** Ending line (1-based; 0 for programmatically added nodes). */
  readonly endLine: number;
  /** Ending column (1-based; 0 for programmatically added nodes). */
  readonly endColumn: number;
}

/**
 * Quoting style used by a dotenv assignment value.
 */
export type DotenvQuoteStyle = "unquoted" | "single" | "double" | "raw";

/**
 * Discriminated union representing one element of a `DotenvDocument` in
 * source order.
 */
export type DotenvNode =
  | { readonly kind: "blank"; readonly span: DotenvSpan }
  | { readonly kind: "comment"; readonly text: string; readonly span: DotenvSpan }
  | {
    readonly kind: "assignment";
    readonly exported: boolean;
    readonly key: string;
    readonly value: string;
    readonly quote: DotenvQuoteStyle;
    readonly inlineComment?: string | null;
    readonly span: DotenvSpan;
  }
  | {
    readonly kind: "invalid";
    readonly text: string;
    readonly message: string;
    readonly span: DotenvSpan;
  };

/**
 * First recoverable parse error reported by `DotenvDocument.firstInvalid()`.
 */
export interface DotenvInvalid {
  /** Description of the syntax problem. */
  readonly message: string;
  /** Source span of the invalid line(s). */
  readonly span: DotenvSpan;
}

/**
 * A legacy dotenv token (`comment`, `newline`, or `item`).
 *
 * @deprecated Use {@linkcode DotenvNode} and the `addComment`, `addBlank`, and
 * `addVariable` methods instead.
 */
export interface Token extends Record<string, string> {
  /** Legacy token kind. */
  kind: "comment" | "newline" | "item";
}

/** Legacy comment token.
 *
 * @deprecated Use {@linkcode DotenvNode} instead.
 */
export interface CommentToken extends Token {
  /** Legacy comment token kind. */
  kind: "comment";
  /** Comment text without the leading `#`. */
  value: string;
}

/** Legacy newline token.
 *
 * @deprecated Use {@linkcode DotenvNode} instead.
 */
export interface NewlineToken extends Token {
  /** Legacy newline token kind. */
  kind: "newline";
}

/** Legacy item token.
 *
 * @deprecated Use {@linkcode DotenvNode} instead.
 */
export interface ItemToken extends Token {
  /** Legacy item token kind. */
  kind: "item";
  /** Variable name. */
  key: string;
  /** Variable value. */
  value: string;
}

/** Legacy dotenv token union.
 *
 * @deprecated Use {@linkcode DotenvNode} instead.
 */
export type DocumentToken = CommentToken | ItemToken | NewlineToken;

/**
 * Zero span used for programmatically added nodes.
 *
 * @example
 * ```ts
 * import { EMPTY_SPAN } from "@neotales/dotenv/document";
 *
 * console.log(EMPTY_SPAN.line); // 0
 * ```
 */
export const EMPTY_SPAN: DotenvSpan = Object.freeze({ line: 0, column: 0, endLine: 0, endColumn: 0 });

/**
 * Whether a node is an assignment node.
 *
 * @param node - The node to test.
 * @returns `true` for assignment nodes.
 *
 * @example
 * ```ts
 * import { isAssignment } from "@neotales/dotenv/document";
 * import { parseDocument } from "@neotales/dotenv";
 *
 * console.log(isAssignment(parseDocument("A=1\n").at(0)!)); // true
 * ```
 */
export function isAssignment(
  node: DotenvNode,
): node is Extract<DotenvNode, { kind: "assignment" }> {
  return node.kind === "assignment";
}

/**
 * Picks a quoting style for a value.
 *
 * @param value - The value to possibly quote.
 * @returns `"unquoted"` when safe, otherwise `"double"`.
 *
 * @example
 * ```ts
 * import { autoQuote } from "@neotales/dotenv/document";
 *
 * console.log(autoQuote("hello")); // "unquoted"
 * console.log(autoQuote("hello world")); // "unquoted"
 * ```
 */
export function autoQuote(value: string): DotenvQuoteStyle {
  if (value === "" || value === value.trim() && !/[#='"\\\b\f\v\n\r\t]/.test(value)) return "unquoted";
  return "double";
}

/**
 * Escapes a value for double quoting.
 *
 * @param value - The raw value.
 * @returns The escaped value.
 *
 * @example
 * ```ts
 * import { escapeDouble } from "@neotales/dotenv/document";
 *
 * console.log(escapeDouble('say "hi"')); // 'say \\"hi\\"'
 * ```
 */
export function escapeDouble(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\t/g, "\\t")
    .replace(/\r/g, "\\r")
    .replace(/\u0008/g, "\\b");
}

/**
 * Escapes a value for single quoting.
 *
 * @param value - The raw value.
 * @returns The escaped value.
 *
 * @example
 * ```ts
 * import { escapeSingle } from "@neotales/dotenv/document";
 *
 * console.log(escapeSingle("it's")); // "it\\'s"
 * ```
 */
export function escapeSingle(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

/**
 * Escapes a value for raw (backtick) quoting.
 *
 * @param value - The raw value.
 * @returns The escaped value.
 *
 * @example
 * ```ts
 * import { escapeRaw } from "@neotales/dotenv/document";
 *
 * console.log(escapeRaw("a`b")); // "a\\`b"
 * ```
 */
export function escapeRaw(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/`/g, "\\`");
}

/**
 * Renders a value in the given quoting style.
 *
 * @param value - The raw value.
 * @returns The rendered, possibly quoted, value.
 *
 * @example
 * ```ts
 * import { renderValue } from "@neotales/dotenv/document";
 *
 * console.log(renderValue("hi", "double")); // '"hi"'
 * ```
 */
export function renderValue(value: string, quote: DotenvQuoteStyle): string {
  switch (quote) {
    case "single":
      return `'${escapeSingle(value)}'`;
    case "double":
      return `"${escapeDouble(value)}"`;
    case "raw":
      return `\`${escapeRaw(value)}\``;
    default:
      return value;
  }
}

function setOwn(record: Record<string, string>, key: string, value: string): void {
  if (key === "__proto__") {
    Object.defineProperty(record, key, { value, enumerable: true, writable: true, configurable: true });
  } else {
    record[key] = value;
  }
}

/**
 * Source-preserving `DotenvDocument` keeping original order, blank lines,
 * comments, inline comments, quoting styles, and `export` prefixes.
 *
 * @example
 * ```ts
 * import { parseDocument, stringifyDocument } from "@neotales/dotenv";
 *
 * const doc = parseDocument("# app config\nNAME='vael'\n");
 * doc.set("NAME", "vaeljs");
 * console.log(stringifyDocument(doc));
 * ```
 */
export class DotenvDocument implements Iterable<DotenvNode> {
  #nodes: DotenvNode[] = [];
  #source = "";

  /**
   * Create an empty `DotenvDocument`.
   *
   * @param args - Any supplied arguments; none are accepted.
   * @throws {TypeError} when any argument is supplied.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * const doc = new DotenvDocument().addVariable("APP", "vael");
   * console.log(doc.toString());
   * ```
   */
  constructor(...args: unknown[]) {
    if (args.length > 0) throw new TypeError("DotenvDocument takes no arguments.");
  }

  /**
   * Number of nodes in this `DotenvDocument`.
   *
   * @returns The node count.
   */
  get length(): number {
    return this.#nodes.length;
  }

  /**
   * Original source string this `DotenvDocument` was parsed from.
   *
   * @returns The original source text.
   */
  get source(): string {
    return this.#source;
  }

  /**
   * Attach parse source (called by `parseDocument`).
   *
   * @param source - The original source text.
   * @returns `this` for chaining.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().setSource("A=1\n").source); // "A=1\n"
   * ```
   */
  setSource(source: string): this {
    this.#source = source;
    return this;
  }

  /**
   * Append a parsed node (called by `parseDocument`).
   *
   * @param node - The node to append.
   * @returns `this` for chaining.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv/document";
   *
   * const doc = new DotenvDocument();
   * doc.pushNode({ kind: "blank", span: { line: 0, column: 0, endLine: 0, endColumn: 0 } });
   * console.log(doc.length); // 1
   * ```
   */
  pushNode(node: DotenvNode): this {
    this.#nodes.push(node);
    return this;
  }

  /**
   * Return the node at zero-based `index`, or `undefined` when out of bounds.
   *
   * @param index Zero-based node index.
   * @returns Node at `index` or `undefined`.
   * @throws {TypeError} when `index` is not a number.
   * @throws {RangeError} when `index` is not a non-negative integer.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("# comment\nKEY=val\n").at(0)?.kind); // "comment"
   * ```
   */
  at(index: number): DotenvNode | undefined {
    if (typeof index !== "number") throw new TypeError("Argument 'index' must be a number.");
    if (!Number.isInteger(index) || index < 0) {
      throw new RangeError("Argument 'index' must be a non-negative integer.");
    }
    return this.#nodes[index];
  }

  /**
   * Return all nodes in source order.
   *
   * @returns Array of `DotenvNode` entries.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("A=1\nB=2\n").nodes().length); // 2
   * ```
   */
  nodes(): DotenvNode[] {
    return this.#nodes.slice();
  }

  /**
   * Alias of `nodes()` returning all nodes in source order.
   *
   * @returns Array of `DotenvNode` entries.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("A=1\n").toArray().length); // 1
   * ```
   */
  toArray(): DotenvNode[] {
    return this.nodes();
  }

  /**
   * Return the value assigned to `key`, or `undefined` if absent.
   *
   * @param key Variable name.
   * @returns Value string or `undefined`.
   * @throws {TypeError} when `key` is not a string.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("HOST=localhost\n").get("HOST")); // "localhost"
   * ```
   */
  get(key: string): string | undefined {
    if (typeof key !== "string") throw new TypeError("Argument 'key' must be a string.");
    for (const node of this.#nodes) if (isAssignment(node) && node.key === key) return node.value;
    return undefined;
  }

  /**
   * Check whether `key` is defined in this `DotenvDocument`.
   *
   * @param key Variable name.
   * @returns `true` if `key` is present.
   * @throws {TypeError} when `key` is not a string.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("HOST=localhost\n").has("HOST")); // true
   * ```
   */
  has(key: string): boolean {
    if (typeof key !== "string") throw new TypeError("Argument 'key' must be a string.");
    return this.#nodes.some((node) => isAssignment(node) && node.key === key);
  }

  /**
   * Update `key` in place (preserving position and quote style where valid) or
   * append a new assignment.
   *
   * @param key Variable name.
   * @param value Variable value.
   * @returns `this` for chaining.
   * @throws {TypeError} when `key` or `value` is not a string.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("PORT=80\n").set("PORT", "443").get("PORT")); // "443"
   * ```
   */
  set(key: string, value: string): this {
    if (typeof key !== "string") throw new TypeError("Argument 'key' must be a string.");
    if (typeof value !== "string") throw new TypeError("Argument 'value' must be a string.");
    let found = false;
    this.#nodes = this.#nodes.map((node) => {
      if (!isAssignment(node) || node.key !== key) return node;
      found = true;
      const quote = compatibleQuote(node.quote, value);
      return { ...node, value, quote };
    });
    if (!found) this.#nodes.push(assignmentNode(key, value, false, null));
    return this;
  }

  /**
   * Remove all assignments matching `key` while preserving surrounding
   * comments and blank lines.
   *
   * @param key Variable name to remove.
   * @returns `true` if `key` was present and removed.
   * @throws {TypeError} when `key` is not a string.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * const doc = parseDocument("A=1\nB=2\n");
   * console.log(doc.remove("A"), doc.has("A")); // true false
   * ```
   */
  remove(key: string): boolean {
    if (typeof key !== "string") throw new TypeError("Argument 'key' must be a string.");
    const before = this.#nodes.length;
    this.#nodes = this.#nodes.filter((node) => !(isAssignment(node) && node.key === key));
    return this.#nodes.length !== before;
  }

  /**
   * Return all unique variable keys in insertion order.
   *
   * @returns Array of variable names.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("A=1\nB=2\n").keys()); // ["A", "B"]
   * ```
   */
  keys(): string[] {
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const node of this.#nodes) {
      if (isAssignment(node) && !seen.has(node.key)) {
        seen.add(node.key);
        keys.push(node.key);
      }
    }
    return keys;
  }

  /**
   * Return all full-line and inline comments in source order (without the
   * leading `#`).
   *
   * @returns Array of comment strings.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("# top\nA=1 # side\n").comments()); // ["top", "side"]
   * ```
   */
  comments(): string[] {
    const comments: string[] = [];
    for (const node of this.#nodes) {
      if (node.kind === "comment") comments.push(node.text);
      else if (isAssignment(node) && typeof node.inlineComment === "string") comments.push(node.inlineComment);
    }
    return comments;
  }

  /**
   * Append a blank line.
   *
   * @returns `this` for chaining.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().addComment("env").addBlank().length); // 2
   * ```
   */
  addBlank(): this {
    this.#nodes.push({ kind: "blank", span: EMPTY_SPAN });
    return this;
  }

  /**
   * Append a full-line `#` comment.
   *
   * @param text Comment text (without leading `#`).
   * @returns `this` for chaining.
   * @throws {TypeError} when `text` is not a string.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().addComment("Database").toString()); // "# Database"
   * ```
   */
  addComment(text: string): this {
    if (typeof text !== "string") throw new TypeError("Argument 'text' must be a string.");
    this.#nodes.push({ kind: "comment", text, span: EMPTY_SPAN });
    return this;
  }

  /**
   * Attach an inline comment to the preceding assignment, or append a full-line
   * comment when the previous node is not an assignment.
   *
   * @param text Inline comment text (without leading `#`).
   * @returns `this` for chaining.
   * @throws {TypeError} when `text` is not a string.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().addVariable("PORT", "8080").addInlineComment("HTTP").toString());
   * ```
   */
  addInlineComment(text: string): this {
    if (typeof text !== "string") throw new TypeError("Argument 'text' must be a string.");
    const last = this.#nodes[this.#nodes.length - 1];
    if (last !== undefined && isAssignment(last)) {
      const existing = typeof last.inlineComment === "string" && last.inlineComment.length > 0
        ? `${last.inlineComment} ${text}`
        : text;
      this.#nodes[this.#nodes.length - 1] = { ...last, inlineComment: existing };
    } else {
      this.addComment(text);
    }
    return this;
  }

  /**
   * Append or update a `KEY=value` assignment, quoting only when required.
   *
   * @param key Variable name.
   * @param value Variable value.
   * @returns `this` for chaining.
   * @throws {TypeError} when `key` or `value` is not a string.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().addVariable("GREETING", "hello world").toString());
   * ```
   */
  addVariable(key: string, value: string): this {
    return this.#upsert(key, value, false);
  }

  /**
   * Append or update an `export KEY=value` assignment.
   *
   * @param key Variable name.
   * @param value Variable value.
   * @returns `this` for chaining.
   * @throws {TypeError} when `key` or `value` is not a string.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().addExportedVariable("MODE", "prod").toString()); // "export MODE=prod"
   * ```
   */
  addExportedVariable(key: string, value: string): this {
    return this.#upsert(key, value, true);
  }

  /**
   * Apply every key from `other` into this document using `set`.
   *
   * @param other Source `DotenvDocument` to merge from.
   * @returns `this` for chaining.
   * @throws {TypeError} when `other` is not a `DotenvDocument`.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * const merged = parseDocument("A=1\n").merge(parseDocument("B=2\n"));
   * console.log(merged.toObject());
   * ```
   */
  merge(other: DotenvDocument): this {
    if (!(other instanceof DotenvDocument)) {
      throw new TypeError("Argument 'other' must be a DotenvDocument.");
    }
    for (const key of other.keys()) this.set(key, other.get(key)!);
    return this;
  }

  /**
   * Return the first recoverable parse error, or `undefined` when valid.
   *
   * @returns First invalid line diagnostic or `undefined`.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("OK=1\nnope\n").firstInvalid()?.span.line); // 2
   * ```
   */
  firstInvalid(): DotenvInvalid | undefined {
    for (const node of this.#nodes) {
      if (node.kind === "invalid") return { message: node.message, span: node.span };
    }
    return undefined;
  }

  /**
   * Return all key-value pairs as a plain object in insertion order.
   *
   * @returns Plain object mapping variable names to string values.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("A=1\nB=2\n").toObject()); // { A: "1", B: "2" }
   * ```
   */
  toObject(): Record<string, string> {
    const object: Record<string, string> = {};
    for (const node of this.#nodes) if (isAssignment(node)) setOwn(object, node.key, node.value);
    return object;
  }

  /**
   * Render this document back into dotenv text, preserving comments and
   * quoting styles.
   *
   * @returns Serialized dotenv string.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("# header\nA=1\n").toString());
   * ```
   */
  toString(): string {
    const lines = this.#nodes.map(renderNode);
    const joined = lines.join("\n");
    const trailing = this.#source.endsWith("\n") || this.#source.endsWith("\r");
    return trailing ? `${joined}\n` : joined;
  }

  /**
   * Render this document with `export ` prefixed on every assignment line.
   *
   * @returns Serialized dotenv string with `export` prefixes.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * console.log(parseDocument("A=1\nB=2\n").toExports());
   * ```
   */
  toExports(): string {
    const lines = this.#nodes.map((node) => {
      if (!isAssignment(node)) return renderNode(node);
      return renderNode({ ...node, exported: true });
    });
    const joined = lines.join("\n");
    const trailing = this.#source.endsWith("\n") || this.#source.endsWith("\r");
    return trailing ? `${joined}\n` : joined;
  }

  /**
   * Iterate nodes in source order.
   *
   * @returns Iterator over `DotenvNode` entries.
   *
   * @example
   * ```ts
   * import { parseDocument } from "@neotales/dotenv";
   *
   * for (const node of parseDocument("A=1\n")) console.log(node.kind);
   * ```
   */
  [Symbol.iterator](): IterableIterator<DotenvNode> {
    return this.#nodes[Symbol.iterator]();
  }

  /**
   * Append a blank line (legacy alias of `addBlank`).
   *
   * @deprecated Use {@linkcode addBlank} instead.
   * @returns `this` for chaining.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().addNewline().length); // 1
   * ```
   */
  addNewline(): this {
    return this.addBlank();
  }

  /**
   * Append a comment (legacy alias of `addComment`).
   *
   * @deprecated Use {@linkcode addComment} instead.
   * @param value Comment text.
   * @returns `this` for chaining.
   * @throws {TypeError} when `value` is not a string.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().comment("note").toString()); // "# note"
   * ```
   */
  comment(value: string): this {
    return this.addComment(value);
  }

  /**
   * Append a blank line (legacy alias of `addBlank`).
   *
   * @deprecated Use {@linkcode addBlank} instead.
   * @returns `this` for chaining.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().newline().length); // 1
   * ```
   */
  newline(): this {
    return this.addBlank();
  }

  /**
   * Append or update a variable (legacy alias of `addVariable`).
   *
   * @deprecated Use {@linkcode addVariable} instead.
   * @param key Variable name.
   * @param value Variable value.
   * @returns `this` for chaining.
   * @throws {TypeError} when `key` or `value` is not a string.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().item("A", "1").toString()); // "A=1"
   * ```
   */
  item(key: string, value: string): this {
    return this.addVariable(key, value);
  }

  /**
   * Append a legacy token (legacy alias dispatching on token kind).
   *
   * @deprecated Use `addComment`/`addBlank`/`addVariable` instead.
   * @param token Legacy token to append.
   * @returns `this` for chaining.
   * @throws {TypeError} when the token's value fields are not strings.
   *
   * @example
   * ```ts
   * import { DotenvDocument } from "@neotales/dotenv";
   *
   * console.log(new DotenvDocument().token({ kind: "comment", value: "note" }).toString()); // "# note"
   * ```
   */
  token(token: Token): this {
    if (token.kind === "newline") return this.addBlank();
    if (token.kind === "comment") return this.addComment(token.value ?? "");
    return this.addVariable(token.key ?? "", token.value ?? "");
  }

  #upsert(key: string, value: string, exported: boolean): this {
    if (typeof key !== "string") throw new TypeError("Argument 'key' must be a string.");
    if (typeof value !== "string") throw new TypeError("Argument 'value' must be a string.");
    const quote = autoQuote(value);
    let found = false;
    this.#nodes = this.#nodes.map((node) => {
      if (!isAssignment(node) || node.key !== key) return node;
      found = true;
      return { ...node, value, quote, exported };
    });
    if (!found) this.#nodes.push(assignmentNode(key, value, exported, null, quote));
    return this;
  }
}

function compatibleQuote(previous: DotenvQuoteStyle, value: string): DotenvQuoteStyle {
  switch (previous) {
    case "single":
      return "single";
    case "double":
      return "double";
    case "raw":
      return "raw";
    default:
      return autoQuote(value);
  }
}

/**
 * Creates an assignment node.
 *
 * @param key - Variable name.
 * @param value - Variable value.
 * @param exported - Whether the assignment uses an `export` prefix.
 * @param inlineComment - Optional inline comment, or `null`.
 * @param quote - Quoting style; defaults from `value`.
 * @param span - Source span; defaults to the zero span.
 * @returns The assignment node.
 *
 * @example
 * ```ts
 * import { assignmentNode } from "@neotales/dotenv/document";
 *
 * console.log(assignmentNode("A", "1", false, null).key); // "A"
 * ```
 */
export function assignmentNode(
  key: string,
  value: string,
  exported: boolean,
  inlineComment: string | null,
  quote: DotenvQuoteStyle = autoQuote(value),
  span: DotenvSpan = EMPTY_SPAN,
): Extract<DotenvNode, { kind: "assignment" }> {
  return { kind: "assignment", exported, key, value, quote, inlineComment, span };
}

/**
 * Renders one node as a dotenv line.
 *
 * @param node - The node to render.
 * @returns The rendered line without a trailing newline.
 *
 * @example
 * ```ts
 * import { assignmentNode, renderNode } from "@neotales/dotenv/document";
 *
 * console.log(renderNode(assignmentNode("A", "1", false, null))); // "A=1"
 * ```
 */
export function renderNode(node: DotenvNode): string {
  switch (node.kind) {
    case "blank":
      return "";
    case "comment":
      return node.text.length > 0 ? `# ${node.text}` : "#";
    case "invalid":
      return node.text;
    default: {
      const prefix = node.exported ? "export " : "";
      const comment = typeof node.inlineComment === "string" && node.inlineComment.length > 0
        ? ` # ${node.inlineComment}`
        : "";
      return `${prefix}${node.key}=${renderValue(node.value, node.quote)}${comment}`;
    }
  }
}

/**
 * Legacy alias of {@linkcode DotenvDocument}.
 *
 * @deprecated Use {@linkcode DotenvDocument} instead.
 *
 * @example
 * ```ts
 * import { DotEnvDocument } from "@neotales/dotenv";
 *
 * console.log(new DotEnvDocument().addVariable("A", "1").toString()); // "A=1"
 * ```
 */
export { DotenvDocument as DotEnvDocument };
