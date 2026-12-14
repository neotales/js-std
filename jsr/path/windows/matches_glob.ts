/**
 * Tests whether a path matches a glob pattern (Node.js-compatible alias of `match`).
 *
 * @param path - The path to test.
 * @param pattern - The glob pattern.
 * @returns `true` when the path matches the pattern.
 * @throws {TypeError} When `pattern` is not a string.
 *
 * @example
 * ```ts
 * import { matchesGlob } from "@neotales/path/windows/matches-glob";
 *
 * console.log(matchesGlob("src/main.ts", "src/*.ts")); // true
 * ```
 */
export { match as matchesGlob } from "./match.ts";
