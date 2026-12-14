import type { ParsedPath } from "../types.js";
export type { ParsedPath } from "../types.js";
/**
 * Return a `ParsedPath` object of the `path`.
 *
 * @example Usage
 * ```ts
 * import { parse } from "@neotales/path/posix/parse";
 * import { equal } from "node:assert/strict";
 *
 * const path = parse("/home/user/file.txt");
 * equal(path, {
 *   root: "/",
 *   dir: "/home/user",
 *   base: "file.txt",
 *   ext: ".txt",
 *   name: "file"
 * });
 * ```
 *
 * @param path The path to parse.
 * @returns The parsed path object.
 * @throws {TypeError} When a path argument is not a string or contains NUL bytes.
 */
export declare function parse(path: string): ParsedPath;
