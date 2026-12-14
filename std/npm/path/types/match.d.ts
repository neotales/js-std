/**
 * Tests whether `path` matches the glob `pattern`.
 *
 * @param path The path to test.
 * @param pattern The glob pattern.
 * @returns `true` when the path matches the pattern.
 *
 * @example
 * ```ts
 * import { match } from "@neotales/path/match";
 *
 * console.log(match("src/main.ts", "src/*.ts")); // true
 * ```
 */
export declare function match(path: string, pattern: string): boolean;
