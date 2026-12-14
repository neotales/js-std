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

import { vaelSlices } from "./_vael.ts";

/**
 * Genuine typed array types accepted by `Slice` and `ReadOnlySlice` (excludes
 * `DataView` and proxies of typed arrays).
 */
export type TypedArray =
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float32Array
  | Float64Array
  | BigInt64Array
  | BigUint64Array;

/**
 * Valid live target for `Slice` and `ReadOnlySlice`.
 *
 * @typeParam E Element type when the target is a plain array.
 */
export type SliceTarget<E = unknown> = E[] | TypedArray;

/**
 * Element type yielded by reading or iterating `Slice<T>` / `ReadOnlySlice<T>`.
 *
 * @typeParam T Slice target type.
 */
export type SliceElement<T extends SliceTarget> = T extends readonly (infer E)[]
  ? E
  : T extends BigInt64Array | BigUint64Array
    ? bigint
    : number;

/**
 * Snapshot type returned by `copy()`: a new plain array for array targets, or
 * a new intrinsic typed array of the same kind.
 *
 * @typeParam T Slice target type.
 */
export type SliceCopy<T extends SliceTarget> = T extends readonly (infer E)[] ? E[] : T;

function isTypedArray(value: unknown): value is TypedArray {
  return ArrayBuffer.isView(value) && !(value instanceof DataView);
}

function assertTarget(target: unknown): SliceTarget {
  if (!Array.isArray(target) && !isTypedArray(target)) {
    throw new TypeError("Argument 'target' must be an Array or a genuine typed array.");
  }
  return target;
}

function assertBound(value: unknown, name: string): number {
  if (typeof value !== "number") {
    throw new TypeError(`Argument '${name}' must be a number.`);
  }
  if (!Number.isInteger(value)) {
    throw new RangeError(`Argument '${name}' must be an integer.`);
  }
  return value;
}

function normalizeRange(length: number, start: number, end: number): [number, number] {
  const from = assertBound(start, "start");
  const to = assertBound(end, "end");
  if (from < 0 || to < from || to > length) {
    throw new RangeError(`Invalid slice bounds [${from}, ${to}) for length ${length}.`);
  }
  return [from, to];
}

function assertIndex(index: number, length: number): number {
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
export class SliceImpl<T extends SliceTarget = SliceTarget> implements Iterable<SliceElement<T>> {
  #target: T;
  #start: number;
  #end: number;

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
  constructor(target: T, start = 0, end?: number) {
    assertTarget(target);
    const [from, to] = normalizeRange(target.length, start, end ?? target.length);
    this.#target = target;
    this.#start = from;
    this.#end = to;
  }

  /**
   * Fixed number of elements in the view.
   *
   * @returns The number of elements in the view.
   */
  get length(): number {
    return this.#end - this.#start;
  }

  /**
   * Whether `length === 0`.
   *
   * @returns `true` if the view is empty.
   */
  get isEmpty(): boolean {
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
  at(index: number): SliceElement<T> {
    const i = assertIndex(index, this.length);
    return (this.#target as SliceTarget<SliceElement<T>>)[this.#start + i] as SliceElement<T>;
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
  set(index: number, value: SliceElement<T>): this {
    const i = assertIndex(index, this.length);
    (this.#target as unknown as SliceElement<T>[])[this.#start + i] = value;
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
  slice(start = 0, end?: number): Slice<T> {
    const [from, to] = normalizeRange(this.length, start, end ?? this.length);
    return new SliceImpl<T>(this.#target, this.#start + from, this.#start + to);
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
  copy(): SliceCopy<T> {
    const view = this.#target as unknown as { slice(start?: number, end?: number): unknown };
    return view.slice(this.#start, this.#end) as SliceCopy<T>;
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
  indexOf(value: SliceElement<T>): number {
    for (let i = 0; i < this.length; i++) {
      if ((this.#target as unknown as SliceElement<T>[])[this.#start + i] === value) return i;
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
  includes(value: SliceElement<T>): boolean {
    for (let i = 0; i < this.length; i++) {
      const current = (this.#target as unknown as SliceElement<T>[])[this.#start + i];
      if (current === value || (current !== current && value !== value)) return true;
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
  map<U>(callbackfn: (value: SliceElement<T>, index: number, target: T) => U): Slice<U[]> {
    const result: U[] = [];
    for (let i = 0; i < this.length; i++) {
      result.push(callbackfn((this.#target as unknown as SliceElement<T>[])[this.#start + i], i, this.#target));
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
  update(index: number, values: SliceElement<T>[]): this {
    const start = assertIndex(index, Math.max(this.length, 1));
    if (start + values.length > this.length) {
      throw new RangeError("Argument 'values' extends beyond the slice.");
    }
    for (let i = 0; i < values.length; i++) {
      (this.#target as unknown as SliceElement<T>[])[this.#start + start + i] = values[i]!;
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
  find(predicate: (value: SliceElement<T>, index: number, target: T) => boolean): SliceElement<T> | undefined {
    for (let i = 0; i < this.length; i++) {
      const value = (this.#target as unknown as SliceElement<T>[])[this.#start + i];
      if (predicate(value, i, this.#target)) return value;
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
  findIndex(predicate: (value: SliceElement<T>, index: number, target: T) => boolean): number {
    for (let i = 0; i < this.length; i++) {
      if (predicate((this.#target as unknown as SliceElement<T>[])[this.#start + i], i, this.#target)) return i;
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
  reverse(): this {
    const items = this.#target as unknown as SliceElement<T>[];
    const mid = Math.floor(this.length / 2);
    for (let i = 0; i < mid; i++) {
      const a = this.#start + i;
      const b = this.#end - 1 - i;
      const temp = items[a]!;
      items[a] = items[b]!;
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
  [Symbol.iterator](): IterableIterator<SliceElement<T>> {
    let index = 0;
    const target = this.#target as unknown as SliceElement<T>[];
    const start = this.#start;
    const length = this.length;
    return {
      [Symbol.iterator](): IterableIterator<SliceElement<T>> {
        return this;
      },
      next(): IteratorResult<SliceElement<T>> {
        if (index < length) return { done: false, value: target[start + index++]! };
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
export class ReadOnlySliceImpl<T extends SliceTarget = SliceTarget> implements Iterable<SliceElement<T>> {
  #target: T;
  #start: number;
  #end: number;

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
  constructor(target: T, start = 0, end?: number) {
    assertTarget(target);
    const [from, to] = normalizeRange(target.length, start, end ?? target.length);
    this.#target = target;
    this.#start = from;
    this.#end = to;
  }

  /**
   * Fixed number of elements in the view.
   *
   * @returns The number of elements in the view.
   */
  get length(): number {
    return this.#end - this.#start;
  }

  /**
   * Whether `length === 0`.
   *
   * @returns `true` if the view is empty.
   */
  get isEmpty(): boolean {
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
  at(index: number): SliceElement<T> {
    const i = assertIndex(index, this.length);
    return (this.#target as unknown as SliceElement<T>[])[this.#start + i]!;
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
  slice(start = 0, end?: number): ReadOnlySlice<T> {
    const [from, to] = normalizeRange(this.length, start, end ?? this.length);
    return new ReadOnlySliceImpl<T>(this.#target, this.#start + from, this.#start + to);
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
  copy(): SliceCopy<T> {
    const view = this.#target as unknown as { slice(start?: number, end?: number): unknown };
    return view.slice(this.#start, this.#end) as SliceCopy<T>;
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
  indexOf(value: SliceElement<T>): number {
    for (let i = 0; i < this.length; i++) {
      if ((this.#target as unknown as SliceElement<T>[])[this.#start + i] === value) return i;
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
  includes(value: SliceElement<T>): boolean {
    for (let i = 0; i < this.length; i++) {
      const current = (this.#target as unknown as SliceElement<T>[])[this.#start + i];
      if (current === value || (current !== current && value !== value)) return true;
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
  [Symbol.iterator](): IterableIterator<SliceElement<T>> {
    let index = 0;
    const target = this.#target as unknown as SliceElement<T>[];
    const start = this.#start;
    const length = this.length;
    return {
      [Symbol.iterator](): IterableIterator<SliceElement<T>> {
        return this;
      },
      next(): IteratorResult<SliceElement<T>> {
        if (index < length) return { done: false, value: target[start + index++]! };
        return { done: true, value: undefined };
      },
    };
  }
}

/**
 * Type of a mutable live view; the runtime constructor is the native
 * `vael:slices` `Slice` when available, otherwise the pure-JS implementation.
 *
 * @typeParam T Slice target type.
 */
export type Slice<T extends SliceTarget = SliceTarget> = SliceImpl<T>;

/**
 * Type of a read-only live view; the runtime constructor is the native
 * `vael:slices` `ReadOnlySlice` when available, otherwise the pure-JS
 * implementation.
 *
 * @typeParam T Slice target type.
 */
export type ReadOnlySlice<T extends SliceTarget = SliceTarget> = ReadOnlySliceImpl<T>;

function augmentNativeSlice(proto: object): void {
  const p = proto as Record<string, unknown>;
  if (typeof p.map !== "function") {
    p.map = function (
      this: SliceImpl<SliceTarget>,
      callbackfn: (value: unknown, index: number, target: SliceTarget) => unknown,
    ): SliceImpl<unknown[]> {
      const result: unknown[] = [];
      for (let i = 0; i < this.length; i++) result.push(callbackfn(this.at(i), i, []));
      return new SliceImpl(result);
    };
  }
  if (typeof p.update !== "function") {
    p.update = function (this: SliceImpl<SliceTarget>, index: number, values: unknown[]): SliceImpl<SliceTarget> {
      if (typeof index !== "number") throw new TypeError("Argument 'index' must be a number.");
      if (!Number.isInteger(index) || index < 0 || (this.length > 0 && index >= this.length)) {
        throw new RangeError(`Argument 'index' must be an integer in 0..${this.length}.`);
      }
      if (index + values.length > this.length) {
        throw new RangeError("Argument 'values' extends beyond the slice.");
      }
      for (let i = 0; i < values.length; i++) this.set(index + i, values[i]);
      return this;
    };
  }
  if (typeof p.find !== "function") {
    p.find = function (
      this: SliceImpl<SliceTarget>,
      predicate: (value: unknown, index: number, target: SliceTarget) => boolean,
    ): unknown {
      for (let i = 0; i < this.length; i++) {
        const value = this.at(i);
        if (predicate(value, i, [])) return value;
      }
      return undefined;
    };
  }
  if (typeof p.findIndex !== "function") {
    p.findIndex = function (
      this: SliceImpl<SliceTarget>,
      predicate: (value: unknown, index: number, target: SliceTarget) => boolean,
    ): number {
      for (let i = 0; i < this.length; i++) {
        if (predicate(this.at(i), i, [])) return i;
      }
      return -1;
    };
  }
  if (typeof p.reverse !== "function") {
    p.reverse = function (this: SliceImpl<SliceTarget>): SliceImpl<SliceTarget> {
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
export const Slice: typeof SliceImpl = (vaelSlices?.Slice as unknown as typeof SliceImpl) ?? SliceImpl;

if (Slice !== SliceImpl) augmentNativeSlice(Slice.prototype);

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
export const ReadOnlySlice: typeof ReadOnlySliceImpl =
  (vaelSlices?.ReadOnlySlice as unknown as typeof ReadOnlySliceImpl) ?? ReadOnlySliceImpl;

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
export function slice<T extends SliceTarget>(target: T, start = 0, end?: number): Slice<T> {
  return new Slice<T>(target, start, end);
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
export function readonlySlice<T extends SliceTarget>(
  target: T,
  start = 0,
  end?: number,
): ReadOnlySlice<T> {
  return new ReadOnlySlice<T>(target, start, end);
}
