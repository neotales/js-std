/** Universal (bind-once) streams re-export for `./streams.ts` importers. */
import "./_dnt.polyfills.js";
export { stdin, stdout, stderr } from "./mod.js";
export { encodeChunk } from "./_core.js";
export type { StdReader, StdWriter } from "./_core.js";
