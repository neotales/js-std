/**
 * `@neotales/slices/vael` — the same public API as `@neotales/slices`, with the
 * generic `Slice` / `ReadOnlySlice` views backed by the native Rust
 * `vael:slices` classes when the runtime exposes them.
 *
 * The built-in is resolved once at module initialization (see `./_vael.ts`)
 * and there are no static `vael:*` imports. On every other runtime the
 * pure-JS implementation is used, so behavior is identical.
 *
 * @example
 * ```ts
 * import { CharSlice, slice } from "@neotales/slices/vael";
 *
 * const nums = [10, 20, 30, 40];
 * slice(nums, 1, 3).set(0, 99);
 * console.log(nums); // [10, 99, 30, 40]
 *
 * const chars = CharSlice.fromString("hello");
 * chars.slice(0, 1).toUpper();
 * console.log(chars.toString()); // "Hello"
 * ```
 *
 * @module
 */
export * from "./camelize.ts";
export * from "./capitalize.ts";
export * from "./char_array_builder.ts";
export * from "./char_slice.ts";
export * from "./dasherize.ts";
export * from "./ends_with.ts";
export * from "./equal.ts";
export * from "./index_of.ts";
export * from "./last_index_of.ts";
export * from "./ordinalize.ts";
export * from "./pascalize.ts";
export * from "./slice.ts";
export * from "./starts_with.ts";
export * from "./titleize.ts";
export * from "./tokens.ts";
export * from "./trim.ts";
export * from "./underscore.ts";
export * from "./utils.ts";
