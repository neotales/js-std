/**
 * Bind-once resolution of the VaelJS `vael:slices` built-in module.
 *
 * Resolved exactly once at initialization. `./slice.ts` binds the native
 * `Slice` / `ReadOnlySlice` classes when the module is available and augments
 * them with the additive JS helpers, so every entrypoint exposes the same
 * public API.
 *
 * @module
 */
/**
 * The subset of `vael:slices` used by this package.
 *
 * @internal
 */
export interface VaelSlicesModule {
    readonly Slice: unknown;
    readonly ReadOnlySlice: unknown;
    readonly CharSlice: unknown;
    readonly ReadOnlyCharSlice: unknown;
    readonly slice: (...args: never[]) => unknown;
    readonly readonlySlice: (...args: never[]) => unknown;
    readonly charSlice: (...args: never[]) => unknown;
    readonly readonlyCharSlice: (...args: never[]) => unknown;
}
/**
 * The `vael:slices` module bound once at initialization, or `undefined` when
 * the runtime does not expose it.
 *
 * @internal
 */
export declare const vaelSlices: VaelSlicesModule | undefined;
