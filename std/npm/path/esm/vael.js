/**
 * `@neotales/path/vael` — the same public API as `@neotales/path`, with plain
 * string operations dispatched to the native Rust `vael:path` built-in.
 *
 * The built-in is resolved once at module initialization (see `./_vael.ts`) and
 * there are no static `vael:*` imports. `URL` inputs and the glob helpers keep
 * the pure-JS implementations, so behavior is identical on every runtime.
 *
 * @example
 * ```ts
 * import { basename, join } from "@neotales/path/vael";
 *
 * const full = join("src", "app", "main.ts");
 * console.log(basename(full)); // "main.ts"
 * ```
 *
 * @module
 */
export * from "./basename.js";
export * from "./constants.js";
export * from "./dirname.js";
export * from "./extname.js";
export * from "./format.js";
export * from "./from_file_url.js";
export * from "./is_absolute.js";
export * from "./join.js";
export * from "./normalize.js";
export * from "./parse.js";
export * from "./relative.js";
export * from "./resolve.js";
export * from "./to_file_url.js";
export * from "./to_namespaced_path.js";
export * from "./common.js";
export * from "./types.js";
export * from "./glob_to_regexp.js";
export * from "./is_glob.js";
export * from "./join_globs.js";
export * from "./match.js";
export * from "./matches_glob.js";
export * from "./normalize_glob.js";
