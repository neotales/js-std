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
export * from "./basename.ts";
export * from "./constants.ts";
export * from "./dirname.ts";
export * from "./extname.ts";
export * from "./format.ts";
export * from "./from_file_url.ts";
export * from "./is_absolute.ts";
export * from "./join.ts";
export * from "./normalize.ts";
export * from "./parse.ts";
export * from "./relative.ts";
export * from "./resolve.ts";
export * from "./to_file_url.ts";
export * from "./to_namespaced_path.ts";
export * from "./common.ts";
export * from "./types.ts";
export * from "./glob_to_regexp.ts";
export * from "./is_glob.ts";
export * from "./join_globs.ts";
export * from "./match.ts";
export * from "./matches_glob.ts";
export * from "./normalize_glob.ts";
