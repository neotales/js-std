/**
 * Expand variable references inside a record, matching `vael:dotenv`.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { expand as substitute, get } from "@neotales/env";
import { vaelDotenv } from "./_vael.js";
function setOwn(record, key, value) {
    if (key === "__proto__") {
        Object.defineProperty(record, key, { value, enumerable: true, writable: true, configurable: true });
    }
    else {
        record[key] = value;
    }
}
/**
 * Expands environment variable references within a source record.
 *
 * Supports bash-style `${VAR}`, `${VAR:-default}`, `${VAR:=default}`,
 * `${VAR:?error}`, optional `%VAR%` Windows expansion, and optional command
 * substitution.
 *
 * @param source Record whose values may contain variable references.
 * @param options Optional expansion options.
 * @returns New record with references expanded in insertion order.
 * @throws {TypeError} when `source` is not a plain object of strings or `options` is invalid.
 *
 * @example
 * ```ts
 * import { expand } from "@neotales/dotenv";
 *
 * const out = expand({ HOST: "localhost", URL: "http://${HOST}:8080" });
 * console.log(out.URL); // "http://localhost:8080"
 * ```
 */
export function expand(source, options) {
    if (typeof source !== "object" || source === null || Array.isArray(source)) {
        throw new TypeError("Argument 'source' must be a plain object of string values.");
    }
    if (options !== undefined && (typeof options !== "object" || options === null || Array.isArray(options))) {
        throw new TypeError("Argument 'options' must be a plain object.");
    }
    for (const [key, value] of Object.entries(source)) {
        if (typeof value !== "string") {
            throw new TypeError(`Value for dotenv key ${JSON.stringify(key)} must be a string.`);
        }
    }
    const windows = options?.windowsVariables ?? options?.windowsExpansion ?? false;
    const assignment = options?.unixAssignment ?? options?.variableAssignment ?? true;
    if (vaelDotenv !== undefined) {
        const nativeOptions = {
            windowsVariables: windows,
            unixAssignment: assignment,
        };
        if (options?.get !== undefined)
            nativeOptions.get = options.get;
        if (options?.set !== undefined)
            nativeOptions.set = options.set;
        if (options?.commands !== undefined)
            nativeOptions.commands = options.commands;
        return vaelDotenv.expand(source, nativeOptions);
    }
    const map = {};
    const substitution = {
        windowsExpansion: windows,
        variableAssignment: assignment,
        ...(options?.commands !== undefined ? { commands: options.commands } : {}),
        get: options?.get ?? ((key) => {
            if (Object.hasOwn(map, key))
                return map[key];
            return get(key);
        }),
        set: options?.set ?? ((key, value) => {
            setOwn(map, key, value);
        }),
    };
    for (const key of Object.keys(source)) {
        setOwn(map, key, substitute(source[key], substitution));
    }
    return map;
}
