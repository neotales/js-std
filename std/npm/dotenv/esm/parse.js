import "./_dnt.polyfills.js";
import { parseDocument } from "./parse_document.js";
import { vaelDotenv } from "./_vael.js";
/**
 * Parses a dotenv-formatted string and returns a record of key-value pairs.
 *
 * This is a convenience wrapper around {@linkcode parseDocument} that returns
 * only the key-value pairs, discarding comments and formatting.
 *
 * @param source - The dotenv-formatted string to parse.
 * @returns A record where keys are variable names and values are their string values.
 * @throws {TypeError} when `source` is not a string.
 *
 * @example Parse a dotenv string
 * ```ts
 * import { parse } from "@neotales/dotenv";
 *
 * const env = parse(`
 * # Configuration
 * API_KEY="secret123"
 * DEBUG=true
 * `);
 * console.log(env.API_KEY); // "secret123"
 * console.log(env.DEBUG); // "true"
 * ```
 */
export function parse(source) {
    if (typeof source !== "string")
        throw new TypeError("Argument 'source' must be a string.");
    if (vaelDotenv !== undefined)
        return vaelDotenv.parse(source);
    const document = parseDocument(source);
    return document.toObject();
}
