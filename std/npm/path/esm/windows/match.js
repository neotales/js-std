import { globToRegExp } from "./glob_to_regexp.js";
/**
 * Tests whether a Windows path matches a glob pattern.
 *
 * @param path The path to test.
 * @param pattern The glob pattern.
 * @returns `true` when the path matches the pattern.
 *
 * @example
 * ```ts
 * import { match } from "@neotales/path/windows/match";
 *
 * console.log(match("src/main.ts", "src/*.ts")); // true
 * ```
 */
export function match(path, pattern) {
    return globToRegExp(pattern).test(path);
}
