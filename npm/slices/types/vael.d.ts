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
export * from "./camelize.js";
export * from "./capitalize.js";
export * from "./char_array_builder.js";
export * from "./char_slice.js";
export * from "./dasherize.js";
export * from "./ends_with.js";
export * from "./equal.js";
export * from "./index_of.js";
export * from "./last_index_of.js";
export * from "./ordinalize.js";
export * from "./pascalize.js";
export * from "./slice.js";
export * from "./starts_with.js";
export * from "./titleize.js";
export * from "./tokens.js";
export * from "./trim.js";
export * from "./underscore.js";
export * from "./utils.js";
