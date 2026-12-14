/** Universal (bind-once) streams re-export for `./streams.ts` importers. */
export { stdin, stdout, stderr } from "./mod.ts";
export { encodeChunk } from "./_core.ts";
export type { StdReader, StdWriter } from "./_core.ts";
