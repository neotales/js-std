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
import "./_dnt.polyfills.js";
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
export type DotenvNode = {
    readonly kind: "blank";
    readonly span: DotenvSpan;
} | {
    readonly kind: "comment";
    readonly text: string;
    readonly span: DotenvSpan;
} | {
    readonly kind: "assignment";
    readonly exported: boolean;
    readonly key: string;
    readonly value: string;
    readonly quote: DotenvQuoteStyle;
    readonly inlineComment?: string | null;
    readonly span: DotenvSpan;
} | {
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
/** @deprecated Use {@linkcode DotenvNode} instead. */
export interface CommentToken extends Token {
    /** Legacy comment token kind. */
    kind: "comment";
    /** Comment text without the leading `#`. */
    value: string;
}
/** @deprecated Use {@linkcode DotenvNode} instead. */
export interface NewlineToken extends Token {
    /** Legacy newline token kind. */
    kind: "newline";
}
/** @deprecated Use {@linkcode DotenvNode} instead. */
export interface ItemToken extends Token {
    /** Legacy item token kind. */
    kind: "item";
    /** Variable name. */
    key: string;
    /** Variable value. */
    value: string;
}
/** @deprecated Use {@linkcode DotenvNode} instead. */
export type DocumentToken = CommentToken | ItemToken | NewlineToken;
/** @internal */
export declare const EMPTY_SPAN: DotenvSpan;
/** @internal */
export declare function isAssignment(node: DotenvNode): node is Extract<DotenvNode, {
    kind: "assignment";
}>;
/** @internal */
export declare function autoQuote(value: string): DotenvQuoteStyle;
/** @internal */
export declare function escapeDouble(value: string): string;
/** @internal */
export declare function escapeSingle(value: string): string;
/** @internal */
export declare function escapeRaw(value: string): string;
/** @internal */
export declare function renderValue(value: string, quote: DotenvQuoteStyle): string;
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
export declare class DotenvDocument implements Iterable<DotenvNode> {
    #private;
    /**
     * Create an empty `DotenvDocument`.
     *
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
    constructor(...args: unknown[]);
    /** Number of nodes in this `DotenvDocument`. */
    get length(): number;
    /** Original source string this `DotenvDocument` was parsed from. */
    get source(): string;
    /** @internal Attach parse source (called by `parseDocument`). */
    setSource(source: string): this;
    /** @internal Append a parsed node (called by `parseDocument`). */
    pushNode(node: DotenvNode): this;
    /**
     * Return the node at zero-based `index`, or `undefined` when out of bounds.
     *
     * @param index Zero-based node index.
     * @returns Node at `index` or `undefined`.
     * @throws {TypeError} when `index` is not a non-negative integer.
     *
     * @example
     * ```ts
     * import { parseDocument } from "@neotales/dotenv";
     *
     * console.log(parseDocument("# comment\nKEY=val\n").at(0)?.kind); // "comment"
     * ```
     */
    at(index: number): DotenvNode | undefined;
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
    nodes(): DotenvNode[];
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
    toArray(): DotenvNode[];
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
    get(key: string): string | undefined;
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
    has(key: string): boolean;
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
    set(key: string, value: string): this;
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
    remove(key: string): boolean;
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
    keys(): string[];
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
    comments(): string[];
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
    addBlank(): this;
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
    addComment(text: string): this;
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
    addInlineComment(text: string): this;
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
    addVariable(key: string, value: string): this;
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
    addExportedVariable(key: string, value: string): this;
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
    merge(other: DotenvDocument): this;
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
    firstInvalid(): DotenvInvalid | undefined;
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
    toObject(): Record<string, string>;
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
    toString(): string;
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
    toExports(): string;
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
    [Symbol.iterator](): IterableIterator<DotenvNode>;
    /**
     * @deprecated Use {@linkcode addBlank} instead.
     * @returns `this` for chaining.
     */
    addNewline(): this;
    /**
     * @deprecated Use {@linkcode addComment} instead.
     * @param value Comment text.
     * @returns `this` for chaining.
     */
    comment(value: string): this;
    /**
     * @deprecated Use {@linkcode addBlank} instead.
     * @returns `this` for chaining.
     */
    newline(): this;
    /**
     * @deprecated Use {@linkcode addVariable} instead.
     * @param key Variable name.
     * @param value Variable value.
     * @returns `this` for chaining.
     */
    item(key: string, value: string): this;
    /**
     * @deprecated Use `addComment`/`addBlank`/`addVariable` instead.
     * @param token Legacy token to append.
     * @returns `this` for chaining.
     */
    token(token: Token): this;
}
/** @internal */
export declare function assignmentNode(key: string, value: string, exported: boolean, inlineComment: string | null, quote?: DotenvQuoteStyle, span?: DotenvSpan): Extract<DotenvNode, {
    kind: "assignment";
}>;
/** @internal */
export declare function renderNode(node: DotenvNode): string;
/**
 * @deprecated Use {@linkcode DotenvDocument} instead.
 */
export { DotenvDocument as DotEnvDocument };
