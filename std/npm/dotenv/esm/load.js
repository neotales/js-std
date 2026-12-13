/**
 * Load dotenv values into the runtime environment.
 * @module
 */
import "./_dnt.polyfills.js";
import { expand } from "./expand.js";
import { parse } from "./parse.js";
import { has, set } from "@neotales/env";
/**
 * Loads variables into the environment and returns the record actually applied.
 * Existing variables are preserved unless `override: true` (or legacy
 * `skipExisting: false` is passed explicitly).
 */
export function load(source, options) {
    let record;
    if (typeof source === "string") {
        record = parse(source);
    }
    else if (typeof source.toObject === "function") {
        record = source.toObject();
    }
    else {
        record = source;
    }
    const expandOpt = options?.skipExpansion ? false : (options?.expand ?? true);
    const expanded = expandOpt === false
        ? { ...record }
        : expand(record, expandOpt === true ? undefined : expandOpt);
    const override = options?.override ?? (options?.skipExisting === false ? true : false);
    const applied = {};
    for (const key of Object.keys(expanded)) {
        if (!override && has(key))
            continue;
        const value = expanded[key];
        set(key, value);
        if (key === "__proto__") {
            Object.defineProperty(applied, key, { value, enumerable: true, writable: true, configurable: true });
        }
        else {
            applied[key] = value;
        }
    }
    return applied;
}
