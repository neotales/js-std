/**
 * Live, zero-copy `[start, end)` views over arrays and typed arrays.
 *
 * `Slice` is mutable, `ReadOnlySlice` observes the same underlying target
 * without exposing writes, and both support nested views without copying.
 * Bounds are half-open everywhere: `start` is inclusive and `end` is
 * exclusive, matching `Array.prototype.slice`.
 *
 * @example
 * ```ts
 * import { slice } from "@neotales/slices";
 *
 * const nums = [10, 20, 30, 40];
 * const middle = slice(nums, 1, 3);
 * middle.set(0, 99);
 * console.log(nums); // [10, 99, 30, 40]
 * ```
 *
 * @module
 */
var __classPrivateFieldSet = (this && this.__classPrivateFieldSet) || function (receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return (kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value)), value;
};
var __classPrivateFieldGet = (this && this.__classPrivateFieldGet) || function (receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var _SliceImpl_target, _SliceImpl_start, _SliceImpl_end, _ReadOnlySliceImpl_target, _ReadOnlySliceImpl_start, _ReadOnlySliceImpl_end;
import { vaelSlices } from "./_vael.js";
function isTypedArray(value) {
    return ArrayBuffer.isView(value) && !(value instanceof DataView);
}
function assertTarget(target) {
    if (!Array.isArray(target) && !isTypedArray(target)) {
        throw new TypeError("Argument 'target' must be an Array or a genuine typed array.");
    }
    return target;
}
function assertBound(value, name) {
    if (typeof value !== "number") {
        throw new TypeError(`Argument '${name}' must be a number.`);
    }
    if (!Number.isInteger(value)) {
        throw new RangeError(`Argument '${name}' must be an integer.`);
    }
    return value;
}
function normalizeRange(length, start, end) {
    const from = assertBound(start, "start");
    const to = assertBound(end, "end");
    if (from < 0 || to < from || to > length) {
        throw new RangeError(`Invalid slice bounds [${from}, ${to}) for length ${length}.`);
    }
    return [from, to];
}
function assertIndex(index, length) {
    if (typeof index !== "number") {
        throw new TypeError("Argument 'index' must be a number.");
    }
    if (!Number.isInteger(index) || index < 0 || index >= length) {
        throw new RangeError(`Argument 'index' must be an integer in 0..${length}.`);
    }
    return index;
}
/**
 * Mutable live view over a fixed `[start, end)` range of an `Array` or a
 * genuine typed array.
 *
 * Construction, `slice`, `at`, `set`, `indexOf`, `includes`, and iteration do
 * not copy; `copy()` is the explicit snapshot operation.
 *
 * @typeParam T Slice target type.
 *
 * @example
 * ```ts
 * import { Slice } from "@neotales/slices";
 *
 * const items = [10, 20, 30, 40];
 * const view = new Slice(items, 1, 3);
 * console.log(view.at(0), view.length); // 20 2
 * ```
 */
/**
 * Pure-JS mutable slice implementation.
 *
 * @internal
 */
export class SliceImpl {
    /**
     * Construct a mutable live view over `target[start, end)`.
     *
     * @param target Live `Array` or genuine typed array.
     * @param start Inclusive start index (integer `>= 0`, default `0`).
     * @param end Exclusive end index (integer `<= target.length`, default `target.length`).
     * @throws {TypeError} when `target` is invalid or a bound is not a number.
     * @throws {RangeError} when bounds are non-integer, negative, reversed, or out of range.
     *
     * @example
     * ```ts
     * import { Slice } from "@neotales/slices";
     *
     * const view = new Slice([10, 20, 30, 40], 1, 3);
     * console.log([...view]); // [20, 30]
     * ```
     */
    constructor(target, start = 0, end) {
        _SliceImpl_target.set(this, void 0);
        _SliceImpl_start.set(this, void 0);
        _SliceImpl_end.set(this, void 0);
        assertTarget(target);
        const [from, to] = normalizeRange(target.length, start, end ?? target.length);
        __classPrivateFieldSet(this, _SliceImpl_target, target, "f");
        __classPrivateFieldSet(this, _SliceImpl_start, from, "f");
        __classPrivateFieldSet(this, _SliceImpl_end, to, "f");
    }
    /**
     * Fixed number of elements in the view.
     *
     * @returns The number of elements in the view.
     */
    get length() {
        return __classPrivateFieldGet(this, _SliceImpl_end, "f") - __classPrivateFieldGet(this, _SliceImpl_start, "f");
    }
    /**
     * Whether `length === 0`.
     *
     * @returns `true` if the view is empty.
     */
    get isEmpty() {
        return this.length === 0;
    }
    /**
     * Read the element at view index `index`.
     *
     * @param index Zero-based view element index in `0..length`.
     * @returns Element at `index`.
     * @throws {TypeError} when `index` is not a number.
     * @throws {RangeError} when `index` is not an integer in `0..length`.
     *
     * @example
     * ```ts
     * import { slice } from "@neotales/slices";
     *
     * console.log(slice([10, 20, 30], 1).at(0)); // 20
     * ```
     */
    at(index) {
        const i = assertIndex(index, this.length);
        return __classPrivateFieldGet(this, _SliceImpl_target, "f")[__classPrivateFieldGet(this, _SliceImpl_start, "f") + i];
    }
    /**
     * Write `value` through to the underlying target at view index `index`.
     *
     * @param index Zero-based view element index in `0..length`.
     * @param value New element value.
     * @returns `this` for chaining.
     * @throws {TypeError} when `index` is not a number.
     * @throws {RangeError} when `index` is not an integer in `0..length`.
     *
     * @example
     * ```ts
     * import { slice } from "@neotales/slices";
     *
     * const arr = [1, 2, 3];
     * slice(arr, 1, 3).set(0, 99);
     * console.log(arr); // [1, 99, 3]
     * ```
     */
    set(index, value) {
        const i = assertIndex(index, this.length);
        __classPrivateFieldGet(this, _SliceImpl_target, "f")[__classPrivateFieldGet(this, _SliceImpl_start, "f") + i] = value;
        return this;
    }
    /**
     * Return a nested mutable view over `[start, end)` relative to this view.
     *
     * @param start Inclusive start index relative to this view (default `0`).
     * @param end Exclusive end index relative to this view (default `this.length`).
     * @returns Nested mutable `Slice<T>`.
     * @throws {TypeError} when a bound is not a number.
     * @throws {RangeError} when bounds are invalid or out of range.
     *
     * @example
     * ```ts
     * import { slice } from "@neotales/slices";
     *
     * const sub = slice([10, 20, 30, 40], 1, 4).slice(1, 2);
     * console.log(sub.at(0)); // 30
     * ```
     */
    slice(start = 0, end) {
        const [from, to] = normalizeRange(this.length, start, end ?? this.length);
        return new SliceImpl(__classPrivateFieldGet(this, _SliceImpl_target, "f"), __classPrivateFieldGet(this, _SliceImpl_start, "f") + from, __classPrivateFieldGet(this, _SliceImpl_start, "f") + to);
    }
    /**
     * Copy the current view range into a new `Array` or typed array of the same kind.
     *
     * @returns Fresh snapshot of this view's elements.
     *
     * @example
     * ```ts
     * import { slice } from "@neotales/slices";
     *
     * console.log(slice(new Uint8Array([1, 2, 3, 4]), 1, 3).copy()); // Uint8Array(2) [ 2, 3 ]
     * ```
     */
    copy() {
        const view = __classPrivateFieldGet(this, _SliceImpl_target, "f");
        return view.slice(__classPrivateFieldGet(this, _SliceImpl_start, "f"), __classPrivateFieldGet(this, _SliceImpl_end, "f"));
    }
    /**
     * Return the first view index strictly equal (`===`) to `value`, or `-1`.
     *
     * @param value Element value to search for.
     * @returns First matching index in `0..length`, or `-1`.
     *
     * @example
     * ```ts
     * import { slice } from "@neotales/slices";
     *
     * console.log(slice(["a", "b", "c", "b"], 1).indexOf("b")); // 0
     * ```
     */
    indexOf(value) {
        for (let i = 0; i < this.length; i++) {
            if (__classPrivateFieldGet(this, _SliceImpl_target, "f")[__classPrivateFieldGet(this, _SliceImpl_start, "f") + i] === value)
                return i;
        }
        return -1;
    }
    /**
     * Return `true` if any view element matches `value` under SameValueZero.
     *
     * @param value Element value to search for (`NaN` matches `NaN`).
     * @returns `true` if present in this view.
     *
     * @example
     * ```ts
     * import { slice } from "@neotales/slices";
     *
     * console.log(slice([1, Number.NaN, 3], 0, 2).includes(Number.NaN)); // true
     * ```
     */
    includes(value) {
        for (let i = 0; i < this.length; i++) {
            const current = __classPrivateFieldGet(this, _SliceImpl_target, "f")[__classPrivateFieldGet(this, _SliceImpl_start, "f") + i];
            if (current === value || (current !== current && value !== value))
                return true;
        }
        return false;
    }
    /**
     * Apply `callbackfn` to every element, returning a new detached `Slice`.
     *
     * @typeParam U Result element type.
     * @param callbackfn Mapper invoked with `(value, index, target)`.
     * @returns New `Slice` over the mapped values.
     *
     * @example
     * ```ts
     * import { slice } from "@neotales/slices";
     *
     * console.log([...slice([1, 2, 3], 1).map((n) => n * 2)]); // [4, 6]
     * ```
     */
    map(callbackfn) {
        const result = [];
        for (let i = 0; i < this.length; i++) {
            result.push(callbackfn(__classPrivateFieldGet(this, _SliceImpl_target, "f")[__classPrivateFieldGet(this, _SliceImpl_start, "f") + i], i, __classPrivateFieldGet(this, _SliceImpl_target, "f")));
        }
        return new SliceImpl(result);
    }
    /**
     * Overwrite `values.length` elements starting at view index `index`.
     *
     * @param index Zero-based view start index.
     * @param values Values written in order from `index`.
     * @returns `this` for chaining.
     * @throws {TypeError} when `index` is not a number.
     * @throws {RangeError} when the write range leaves this view.
     *
     * @example
     * ```ts
     * import { Slice } from "@neotales/slices";
     *
     * const arr = [1, 2, 3, 4, 5];
     * new Slice(arr, 1, 4).update(0, [10, 20]);
     * console.log(arr); // [1, 10, 20, 4, 5]
     * ```
     */
    update(index, values) {
        const start = assertIndex(index, Math.max(this.length, 1));
        if (start + values.length > this.length) {
            throw new RangeError("Argument 'values' extends beyond the slice.");
        }
        for (let i = 0; i < values.length; i++) {
            __classPrivateFieldGet(this, _SliceImpl_target, "f")[__classPrivateFieldGet(this, _SliceImpl_start, "f") + start + i] = values[i];
        }
        return this;
    }
    /**
     * Return the first element matching `predicate`, or `undefined`.
     *
     * @param predicate Test invoked with `(value, index, target)`.
     * @returns First matching element or `undefined`.
     *
     * @example
     * ```ts
     * import { Slice } from "@neotales/slices";
     *
     * console.log(new Slice([1, 5, 10, 15]).find((n) => n > 7)); // 10
     * ```
     */
    find(predicate) {
        for (let i = 0; i < this.length; i++) {
            const value = __classPrivateFieldGet(this, _SliceImpl_target, "f")[__classPrivateFieldGet(this, _SliceImpl_start, "f") + i];
            if (predicate(value, i, __classPrivateFieldGet(this, _SliceImpl_target, "f")))
                return value;
        }
        return undefined;
    }
    /**
     * Return the index of the first element matching `predicate`, or `-1`.
     *
     * @param predicate Test invoked with `(value, index, target)`.
     * @returns First matching view index, or `-1`.
     *
     * @example
     * ```ts
     * import { Slice } from "@neotales/slices";
     *
     * console.log(new Slice([1, 5, 10, 15]).findIndex((n) => n > 7)); // 2
     * ```
     */
    findIndex(predicate) {
        for (let i = 0; i < this.length; i++) {
            if (predicate(__classPrivateFieldGet(this, _SliceImpl_target, "f")[__classPrivateFieldGet(this, _SliceImpl_start, "f") + i], i, __classPrivateFieldGet(this, _SliceImpl_target, "f")))
                return i;
        }
        return -1;
    }
    /**
     * Reverse the elements of this view in place.
     *
     * @returns `this` for chaining.
     *
     * @example
     * ```ts
     * import { Slice } from "@neotales/slices";
     *
     * const arr = [1, 2, 3, 4, 5];
     * new Slice(arr, 1, 4).reverse();
     * console.log(arr); // [1, 4, 3, 2, 5]
     * ```
     */
    reverse() {
        const items = __classPrivateFieldGet(this, _SliceImpl_target, "f");
        const mid = Math.floor(this.length / 2);
        for (let i = 0; i < mid; i++) {
            const a = __classPrivateFieldGet(this, _SliceImpl_start, "f") + i;
            const b = __classPrivateFieldGet(this, _SliceImpl_end, "f") - 1 - i;
            const temp = items[a];
            items[a] = items[b];
            items[b] = temp;
        }
        return this;
    }
    /**
     * Iterate current elements in view order.
     *
     * @returns Iterator over elements in view order.
     *
     * @example
     * ```ts
     * import { slice } from "@neotales/slices";
     *
     * console.log([...slice([10, 20, 30, 40], 1, 3)]); // [20, 30]
     * ```
     */
    [(_SliceImpl_target = new WeakMap(), _SliceImpl_start = new WeakMap(), _SliceImpl_end = new WeakMap(), Symbol.iterator)]() {
        let index = 0;
        const target = __classPrivateFieldGet(this, _SliceImpl_target, "f");
        const start = __classPrivateFieldGet(this, _SliceImpl_start, "f");
        const length = this.length;
        return {
            [Symbol.iterator]() {
                return this;
            },
            next() {
                if (index < length)
                    return { done: false, value: target[start + index++] };
                return { done: true, value: undefined };
            },
        };
    }
}
/**
 * Read-only live view over a fixed `[start, end)` range of an `Array` or a
 * genuine typed array.
 *
 * Reads observe writes made through the target or another view.
 *
 * @typeParam T Slice target type.
 *
 * @example
 * ```ts
 * import { ReadOnlySlice } from "@neotales/slices";
 *
 * const ro = new ReadOnlySlice([10, 20, 30], 0, 2);
 * console.log(ro.length, ro.at(1)); // 2 20
 * ```
 */
/**
 * Pure-JS read-only slice implementation.
 *
 * @internal
 */
export class ReadOnlySliceImpl {
    /**
     * Construct a read-only live view over `target[start, end)`.
     *
     * @param target Live `Array` or genuine typed array.
     * @param start Inclusive start index (integer `>= 0`, default `0`).
     * @param end Exclusive end index (integer `<= target.length`, default `target.length`).
     * @throws {TypeError} when `target` is invalid or a bound is not a number.
     * @throws {RangeError} when bounds are non-integer, negative, reversed, or out of range.
     *
     * @example
     * ```ts
     * import { ReadOnlySlice } from "@neotales/slices";
     *
     * console.log([...new ReadOnlySlice([10, 20, 30], 0, 2)]); // [10, 20]
     * ```
     */
    constructor(target, start = 0, end) {
        _ReadOnlySliceImpl_target.set(this, void 0);
        _ReadOnlySliceImpl_start.set(this, void 0);
        _ReadOnlySliceImpl_end.set(this, void 0);
        assertTarget(target);
        const [from, to] = normalizeRange(target.length, start, end ?? target.length);
        __classPrivateFieldSet(this, _ReadOnlySliceImpl_target, target, "f");
        __classPrivateFieldSet(this, _ReadOnlySliceImpl_start, from, "f");
        __classPrivateFieldSet(this, _ReadOnlySliceImpl_end, to, "f");
    }
    /**
     * Fixed number of elements in the view.
     *
     * @returns The number of elements in the view.
     */
    get length() {
        return __classPrivateFieldGet(this, _ReadOnlySliceImpl_end, "f") - __classPrivateFieldGet(this, _ReadOnlySliceImpl_start, "f");
    }
    /**
     * Whether `length === 0`.
     *
     * @returns `true` if the view is empty.
     */
    get isEmpty() {
        return this.length === 0;
    }
    /**
     * Read the element at view index `index`.
     *
     * @param index Zero-based view element index in `0..length`.
     * @returns Element at `index`.
     * @throws {TypeError} when `index` is not a number.
     * @throws {RangeError} when `index` is not an integer in `0..length`.
     *
     * @example
     * ```ts
     * import { readonlySlice } from "@neotales/slices";
     *
     * console.log(readonlySlice([5, 6, 7], 1).at(0)); // 6
     * ```
     */
    at(index) {
        const i = assertIndex(index, this.length);
        return __classPrivateFieldGet(this, _ReadOnlySliceImpl_target, "f")[__classPrivateFieldGet(this, _ReadOnlySliceImpl_start, "f") + i];
    }
    /**
     * Return a nested read-only view over `[start, end)` relative to this view.
     *
     * @param start Inclusive start index relative to this view (default `0`).
     * @param end Exclusive end index relative to this view (default `this.length`).
     * @returns Nested `ReadOnlySlice<T>`.
     * @throws {TypeError} when a bound is not a number.
     * @throws {RangeError} when bounds are invalid or out of range.
     *
     * @example
     * ```ts
     * import { readonlySlice } from "@neotales/slices";
     *
     * console.log(readonlySlice([1, 2, 3, 4]).slice(1, 3).copy()); // [2, 3]
     * ```
     */
    slice(start = 0, end) {
        const [from, to] = normalizeRange(this.length, start, end ?? this.length);
        return new ReadOnlySliceImpl(__classPrivateFieldGet(this, _ReadOnlySliceImpl_target, "f"), __classPrivateFieldGet(this, _ReadOnlySliceImpl_start, "f") + from, __classPrivateFieldGet(this, _ReadOnlySliceImpl_start, "f") + to);
    }
    /**
     * Copy the current view range into a new `Array` or typed array of the same kind.
     *
     * @returns Fresh snapshot of this view's elements.
     *
     * @example
     * ```ts
     * import { readonlySlice } from "@neotales/slices";
     *
     * console.log(readonlySlice([10, 20, 30], 0, 2).copy()); // [10, 20]
     * ```
     */
    copy() {
        const view = __classPrivateFieldGet(this, _ReadOnlySliceImpl_target, "f");
        return view.slice(__classPrivateFieldGet(this, _ReadOnlySliceImpl_start, "f"), __classPrivateFieldGet(this, _ReadOnlySliceImpl_end, "f"));
    }
    /**
     * Return the first view index strictly equal (`===`) to `value`, or `-1`.
     *
     * @param value Element value to search for.
     * @returns First matching index in `0..length`, or `-1`.
     *
     * @example
     * ```ts
     * import { readonlySlice } from "@neotales/slices";
     *
     * console.log(readonlySlice([10, 20, 30]).indexOf(20)); // 1
     * ```
     */
    indexOf(value) {
        for (let i = 0; i < this.length; i++) {
            if (__classPrivateFieldGet(this, _ReadOnlySliceImpl_target, "f")[__classPrivateFieldGet(this, _ReadOnlySliceImpl_start, "f") + i] === value)
                return i;
        }
        return -1;
    }
    /**
     * Return `true` if any view element matches `value` under SameValueZero.
     *
     * @param value Element value to search for (`NaN` matches `NaN`).
     * @returns `true` if present in this view.
     *
     * @example
     * ```ts
     * import { readonlySlice } from "@neotales/slices";
     *
     * console.log(readonlySlice(["x", "y", "z"]).includes("y")); // true
     * ```
     */
    includes(value) {
        for (let i = 0; i < this.length; i++) {
            const current = __classPrivateFieldGet(this, _ReadOnlySliceImpl_target, "f")[__classPrivateFieldGet(this, _ReadOnlySliceImpl_start, "f") + i];
            if (current === value || (current !== current && value !== value))
                return true;
        }
        return false;
    }
    /**
     * Iterate current elements in view order.
     *
     * @returns Iterator over elements in view order.
     *
     * @example
     * ```ts
     * import { readonlySlice } from "@neotales/slices";
     *
     * console.log([...readonlySlice([1, 2, 3], 1)]); // [2, 3]
     * ```
     */
    [(_ReadOnlySliceImpl_target = new WeakMap(), _ReadOnlySliceImpl_start = new WeakMap(), _ReadOnlySliceImpl_end = new WeakMap(), Symbol.iterator)]() {
        let index = 0;
        const target = __classPrivateFieldGet(this, _ReadOnlySliceImpl_target, "f");
        const start = __classPrivateFieldGet(this, _ReadOnlySliceImpl_start, "f");
        const length = this.length;
        return {
            [Symbol.iterator]() {
                return this;
            },
            next() {
                if (index < length)
                    return { done: false, value: target[start + index++] };
                return { done: true, value: undefined };
            },
        };
    }
}
function augmentNativeSlice(proto) {
    const p = proto;
    if (typeof p.map !== "function") {
        p.map = function (callbackfn) {
            const result = [];
            for (let i = 0; i < this.length; i++)
                result.push(callbackfn(this.at(i), i, []));
            return new SliceImpl(result);
        };
    }
    if (typeof p.update !== "function") {
        p.update = function (index, values) {
            if (typeof index !== "number")
                throw new TypeError("Argument 'index' must be a number.");
            if (!Number.isInteger(index) || index < 0 || (this.length > 0 && index >= this.length)) {
                throw new RangeError(`Argument 'index' must be an integer in 0..${this.length}.`);
            }
            if (index + values.length > this.length) {
                throw new RangeError("Argument 'values' extends beyond the slice.");
            }
            for (let i = 0; i < values.length; i++)
                this.set(index + i, values[i]);
            return this;
        };
    }
    if (typeof p.find !== "function") {
        p.find = function (predicate) {
            for (let i = 0; i < this.length; i++) {
                const value = this.at(i);
                if (predicate(value, i, []))
                    return value;
            }
            return undefined;
        };
    }
    if (typeof p.findIndex !== "function") {
        p.findIndex = function (predicate) {
            for (let i = 0; i < this.length; i++) {
                if (predicate(this.at(i), i, []))
                    return i;
            }
            return -1;
        };
    }
    if (typeof p.reverse !== "function") {
        p.reverse = function () {
            const mid = Math.floor(this.length / 2);
            for (let i = 0; i < mid; i++) {
                const a = this.at(i);
                const b = this.at(this.length - 1 - i);
                this.set(i, b);
                this.set(this.length - 1 - i, a);
            }
            return this;
        };
    }
}
/**
 * Mutable live `[start, end)` view over an array or typed array, backed by
 * `vael:slices` when the runtime exposes it.
 *
 * @example
 * ```ts
 * import { Slice } from "@neotales/slices";
 *
 * const view = new Slice([10, 20, 30, 40], 1, 3);
 * console.log([...view]); // [20, 30]
 * ```
 */
export const Slice = vaelSlices?.Slice ?? SliceImpl;
if (Slice !== SliceImpl)
    augmentNativeSlice(Slice.prototype);
/**
 * Read-only live `[start, end)` view over an array or typed array, backed by
 * `vael:slices` when the runtime exposes it.
 *
 * @example
 * ```ts
 * import { ReadOnlySlice } from "@neotales/slices";
 *
 * console.log([...new ReadOnlySlice([1, 2, 3], 0, 2)]); // [1, 2]
 * ```
 */
export const ReadOnlySlice = vaelSlices?.ReadOnlySlice ?? ReadOnlySliceImpl;
/**
 * Create a mutable live `Slice` over `target[start, end)`.
 *
 * @typeParam T Slice target type.
 * @param target Live `Array` or genuine typed array.
 * @param start Inclusive start index (default `0`).
 * @param end Exclusive end index (default `target.length`).
 * @returns Mutable `Slice<T>` view.
 * @throws {TypeError} when `target` is invalid or a bound is not a number.
 * @throws {RangeError} when bounds are invalid or out of range.
 *
 * @example
 * ```ts
 * import { slice } from "@neotales/slices";
 *
 * const head = slice(new Uint8Array([1, 2, 3, 4]), 0, 2);
 * head.set(1, 20);
 * console.log(head.copy()); // Uint8Array(2) [ 1, 20 ]
 * ```
 */
export function slice(target, start = 0, end) {
    return new Slice(target, start, end);
}
/**
 * Create a read-only live `ReadOnlySlice` over `target[start, end)`.
 *
 * @typeParam T Slice target type.
 * @param target Live `Array` or genuine typed array.
 * @param start Inclusive start index (default `0`).
 * @param end Exclusive end index (default `target.length`).
 * @returns Read-only `ReadOnlySlice<T>` view.
 * @throws {TypeError} when `target` is invalid or a bound is not a number.
 * @throws {RangeError} when bounds are invalid or out of range.
 *
 * @example
 * ```ts
 * import { readonlySlice } from "@neotales/slices";
 *
 * console.log(readonlySlice([10, 20, 30, 40], 1, 3).at(0)); // 20
 * ```
 */
export function readonlySlice(target, start = 0, end) {
    return new ReadOnlySlice(target, start, end);
}
