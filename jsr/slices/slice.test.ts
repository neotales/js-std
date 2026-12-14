import { deepStrictEqual as equal, ok, throws } from "@neotales/assert";
import { test } from "@neotales/test";
import {
  ReadOnlySlice,
  readonlySlice,
  type SliceCopy,
  type SliceElement,
  slice,
  type SliceTarget,
  type TypedArray,
} from "./slice.ts";

const arr = [1, 2, 3, 4, 5];

test("slices::Slice constructor uses half-open [start, end) bounds", () => {
  const view = new ReadOnlySlice(arr, 1, 3);
  equal([...view], [2, 3]);
  equal(view.length, 2);
  ok(!view.isEmpty);
  equal([...new ReadOnlySlice(arr)], arr);
  equal(new ReadOnlySlice([], 0, 0).length, 0);
});

test("slices::Slice constructor rejects invalid targets", () => {
  throws(() => new ReadOnlySlice(null as unknown as number[]), TypeError);
  throws(() => new ReadOnlySlice({ length: 2 } as unknown as number[]), TypeError);
  throws(() => new ReadOnlySlice(new DataView(new ArrayBuffer(8)) as unknown as TypedArray), TypeError);
});

test("slices::Slice constructor rejects invalid bounds", () => {
  throws(() => new ReadOnlySlice(arr, -1), RangeError);
  throws(() => new ReadOnlySlice(arr, 0, 6), RangeError);
  throws(() => new ReadOnlySlice(arr, 3, 2), RangeError);
  throws(() => new ReadOnlySlice(arr, 0, 1.5), RangeError);
  throws(() => new ReadOnlySlice(arr, "0" as unknown as number), TypeError);
});

test("slices::Slice accepts genuine typed arrays", () => {
  const view = new ReadOnlySlice(new Uint8Array([1, 2, 3, 4]), 1, 3);
  equal([...view], [2, 3]);
  const big = new ReadOnlySlice(new BigInt64Array([1n, 2n, 3n]), 1);
  equal(big.at(0), 2n);
  const floats = new ReadOnlySlice(new Float32Array([1.5, 2.5]), 0, 1);
  equal(floats.at(0), 1.5);
});

test("slices::Slice.at reads with strict index validation", () => {
  const view = new ReadOnlySlice(arr, 1, 3);
  equal(view.at(0), 2);
  equal(view.at(1), 3);
  throws(() => view.at(-1), RangeError);
  throws(() => view.at(2), RangeError);
  throws(() => view.at(0.5), RangeError);
  throws(() => view.at("0" as unknown as number), TypeError);
});

test("slices::Slice.set writes through the view", () => {
  const target = [1, 2, 3, 4];
  const view = slice(target, 1, 3);
  view.set(0, 20).set(1, 30);
  equal(target, [1, 20, 30, 4]);
  throws(() => view.set(2, 1), RangeError);
  throws(() => view.set(0, 1) && view.at("x" as unknown as number), TypeError);
});

test("slices::Slice.slice nests half-open views", () => {
  const view = slice(arr, 1, 5);
  equal([...view.slice(1, 3)], [3, 4]);
  equal([...view.slice(2)], [4, 5]);
  equal([...view.slice()], [2, 3, 4, 5]);
  throws(() => view.slice(-1), RangeError);
  throws(() => view.slice(0, 5), RangeError);
  throws(() => view.slice(3, 2), RangeError);
});

test("slices::Slice.copy snapshots arrays and typed arrays", () => {
  equal(slice(arr, 1, 3).copy(), [2, 3]);
  const typed = slice(new Uint8Array([1, 2, 3, 4]), 1, 3).copy();
  ok(typed instanceof Uint8Array);
  equal([...typed], [2, 3]);
  const snapshot: SliceCopy<number[]> = slice(arr, 0, 2).copy();
  equal(snapshot, [1, 2]);
});

test("slices::Slice.indexOf uses strict equality", () => {
  equal(slice(arr, 1).indexOf(2), 0);
  equal(slice(arr, 1, 4).indexOf(5), -1);
  equal(slice(["a", "b", "b"], 1).indexOf("b"), 0);
});

test("slices::Slice.includes uses SameValueZero", () => {
  ok(slice([1, Number.NaN, 3], 0, 2).includes(Number.NaN));
  ok(!slice([1, Number.NaN, 3], 2).includes(Number.NaN));
  ok(slice(arr, 1).includes(3));
});

test("slices::Slice iterator follows view order", () => {
  const view = slice(arr, 1, 4);
  const seen: number[] = [];
  for (const value of view) seen.push(value);
  equal(seen, [2, 3, 4]);
  equal([...view], [2, 3, 4]);
});

test("slices::Slice.map returns a detached view", () => {
  const view = slice(arr, 1, 3).map((value) => value * 2);
  equal([...view], [4, 6]);
  equal(arr, [1, 2, 3, 4, 5]);
});

test("slices::Slice.update writes multiple values", () => {
  const target = [1, 2, 3, 4, 5];
  slice(target, 1, 4).update(0, [10, 20]);
  equal(target, [1, 10, 20, 4, 5]);
  throws(() => slice(target, 1, 3).update(1, [1, 2]), RangeError);
});

test("slices::Slice.find and findIndex", () => {
  const view = slice([1, 5, 10, 15], 1);
  equal(view.find((n) => n > 7), 10);
  equal(view.findIndex((n) => n === 15), 2);
  equal(view.find((n) => n > 100), undefined);
  equal(view.findIndex((n) => n > 100), -1);
});

test("slices::Slice.reverse reverses only the view", () => {
  const target = [1, 2, 3, 4, 5];
  slice(target, 1, 4).reverse();
  equal(target, [1, 4, 3, 2, 5]);
});

test("slices::ReadOnlySlice mirrors writes to the target", () => {
  const target = [1, 2, 3];
  const view = readonlySlice(target, 0, 2);
  target[0] = 9;
  equal(view.at(0), 9);
  equal([...view], [9, 2]);
});

test("slices::slice and readonlySlice are factories", () => {
  equal([...slice([1, 2, 3], 1)], [2, 3]);
  equal([...readonlySlice([1, 2, 3], 1)], [2, 3]);
  ok(slice([1, 2, 3]) instanceof slice([1, 2, 3]).constructor);
  ok(readonlySlice([1, 2, 3]) instanceof readonlySlice([1, 2, 3]).constructor);
});

test("slices::SliceElement and SliceTarget types resolve", () => {
  const element: SliceElement<number[]> = 1;
  const bigElement: SliceElement<BigInt64Array> = 1n;
  const target: SliceTarget<number> = [1, 2, 3];
  equal([element, bigElement, target.length], [1, 1n, 3]);
});
