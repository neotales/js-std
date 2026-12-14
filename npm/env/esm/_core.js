import { simpleFold } from "@neotales/chars/simple-fold";
import { createExpand, UnpermittedCommandError, } from "./_expand.js";
export { UnpermittedCommandError };
/**
 * H-9 guard: when `Vael.getBuiltInModule` exists its result is final
 * (including denial), so `process.getBuiltinModule` must never be called —
 * it would resurrect a denied `node:*`/`vael:*` specifier. Returns
 * `undefined` in that case; otherwise delegates (in try/catch) to the
 * supplied process-like object.
 */
export function guardedGetBuiltinModule(specifier, proc) {
    const vael = globalThis.Vael;
    if (typeof vael?.getBuiltInModule === "function")
        return undefined;
    try {
        return proc?.getBuiltinModule?.(specifier);
    }
    catch {
        return undefined;
    }
}
function setOwnRecord(record, key, value) {
    if (key === "__proto__") {
        Object.defineProperty(record, key, { value, enumerable: true, writable: true, configurable: true });
    }
    else {
        record[key] = value;
    }
}
/** Creates the full env API for a backend bound once at module initialization. */
export function createEnvApi(backend) {
    const winDesktop = backend.isWindows;
    const sep = winDesktop ? ";" : ":";
    const pathName = winDesktop ? "Path" : "PATH";
    const runners = {
        runSync: backend.runSync,
        runAsync: backend.runAsync,
        getArgs: backend.getArgs,
        isWindows: backend.isWindows,
    };
    const expanded = createExpand(runners);
    const substitute = expanded.expand;
    const expandAsyncBound = expanded.expandAsync;
    function equalFold(left, right) {
        // Unicode simple case folding (no localeCompare: locale-independent, Turkish-i safe).
        const a = [...left];
        const b = [...right];
        if (a.length !== b.length)
            return false;
        for (let i = 0; i < a.length; i++) {
            const ca = a[i].codePointAt(0);
            const cb = b[i].codePointAt(0);
            if (ca === cb)
                continue;
            // simpleFold orbit walk via chars tables
            let folded = ca;
            let matched = false;
            for (let guard = 0; guard < 8; guard++) {
                folded = simpleFold(folded);
                if (folded === cb) {
                    matched = true;
                    break;
                }
                if (folded === ca)
                    break;
            }
            if (!matched) {
                // symmetric orbit starting from cb
                let f2 = cb;
                for (let guard = 0; guard < 8; guard++) {
                    f2 = simpleFold(f2);
                    if (f2 === ca) {
                        matched = true;
                        break;
                    }
                    if (f2 === cb)
                        break;
                }
            }
            if (!matched)
                return false;
        }
        return true;
    }
    const proxy = new Proxy({}, {
        get: (_target, property) => typeof property === "string" && property ? backend.get(property) : undefined,
        set: (_target, property, value) => {
            if (typeof property !== "string" || !property)
                return false;
            backend.set(property, String(value));
            return true;
        },
        deleteProperty: (_target, property) => {
            if (typeof property !== "string" || !property)
                return false;
            backend.remove(property);
            return true;
        },
        has: (_target, property) => typeof property === "string" && !!property &&
            backend.get(property) !== undefined,
        ownKeys: () => Object.keys(backend.toObject()),
        getOwnPropertyDescriptor: (_target, property) => {
            if (typeof property !== "string" || !property ||
                backend.get(property) === undefined) {
                return undefined;
            }
            return {
                configurable: true,
                enumerable: true,
                value: backend.get(property),
                writable: true,
            };
        },
    });
    /**
     * Retrieves the value of the specified environment variable.
     *
     * @param name - The name of the environment variable.
     * @returns The value of the environment variable, or `undefined` if it is not set.
     *
     * @example Get an environment variable
     * ```ts
     * import { get, set } from "@neotales/env";
     *
     * set("MY_VAR", "test");
     * console.log(get("MY_VAR")); // "test"
     * console.log(get("UNDEFINED_VAR")); // undefined
     * ```
     */
    function get(name) {
        return backend.get(name);
    }
    function expand(template, optionsOrGet, setFn, options) {
        if (typeof optionsOrGet === "function") {
            return substitute(template, optionsOrGet, setFn ?? set, options);
        }
        return substitute(template, get, set, optionsOrGet);
    }
    /**
     * Sets the value of the specified environment variable.
     *
     * @param name - The name of the environment variable.
     * @param value - The value to set.
     *
     * @example Set an environment variable
     * ```ts
     * import { set, get } from "@neotales/env";
     *
     * set("MY_VAR", "test");
     * console.log(get("MY_VAR")); // "test"
     * ```
     */
    function set(name, value) {
        proxy[name] = value;
    }
    /**
     * Removes the specified environment variable from the environment.
     *
     * @param name - The name of the environment variable to remove.
     *
     * @example Remove an environment variable
     * ```ts
     * import { remove, get, set } from "@neotales/env";
     *
     * set("MY_VAR", "test");
     * console.log(get("MY_VAR")); // "test"
     * remove("MY_VAR");
     * console.log(get("MY_VAR")); // undefined
     * ```
     */
    function remove(name) {
        delete proxy[name];
    }
    /**
     * Determines if the specified environment variable is set.
     *
     * @param name - The name of the environment variable.
     * @returns `true` if the environment variable is set, `false` otherwise.
     *
     * @example Check if variable exists
     * ```ts
     * import { has, set } from "@neotales/env";
     *
     * set("MY_VAR", "test");
     * console.log(has("MY_VAR")); // true
     * console.log(has("NOT_SET")); // false
     * ```
     */
    function has(name) {
        return proxy[name] !== undefined;
    }
    /**
     * Clones and returns all environment variables as a record of key-value pairs.
     *
     * @returns A shallow copy of all environment variables as an object.
     *
     * @example Get all environment variables
     * ```ts
     * import { toObject, set } from "@neotales/env";
     *
     * set("MY_VAR", "test");
     * const env = toObject();
     * console.log(env.MY_VAR); // "test"
     * // Note: Will also include other system environment variables
     * ```
     */
    function toObject() {
        const out = {};
        for (const key of Object.keys(proxy)) {
            const value = proxy[key];
            if (key === "__proto__") {
                Object.defineProperty(out, key, { value, enumerable: true, writable: true, configurable: true });
            }
            else {
                out[key] = value;
            }
        }
        return out;
    }
    /**
     * Merges the provided environment variables into the current environment.
     *
     * This function will overwrite existing values in the environment with the provided values.
     * If a value is `undefined` or `null`, the corresponding variable will be removed.
     *
     * @param values - A record of environment variables to merge.
     *
     * @example Merge environment variables
     * ```ts
     * import { merge, set, get } from "@neotales/env";
     *
     * set("MY_VAR", "test");
     * merge({ "MY_VAR": undefined, "MY_VAR2": "test2" });
     * console.log(get("MY_VAR")); // undefined (removed)
     * console.log(get("MY_VAR2")); // "test2"
     * ```
     */
    function merge(values) {
        for (const [key, value] of Object.entries(values)) {
            if (value === undefined || value === null) {
                delete proxy[key];
            }
            else {
                proxy[key] = value;
            }
        }
    }
    /**
     * Unions the provided environment variables into the current environment.
     *
     * This function will only add new values to the environment if they do not already exist.
     * Existing values are preserved and `undefined` values in the input are ignored.
     *
     * @param values - A record of environment variables to add.
     *
     * @example Union environment variables
     * ```ts
     * import { union, set, get } from "@neotales/env";
     *
     * set("MY_VAR", "original");
     * union({ "MY_VAR": "ignored", "MY_VAR2": "new" });
     * console.log(get("MY_VAR")); // "original" (preserved)
     * console.log(get("MY_VAR2")); // "new"
     * ```
     */
    function union(values) {
        for (const [key, value] of Object.entries(values)) {
            if (value === undefined) {
                continue;
            }
            if (proxy[key] === undefined) {
                proxy[key] = value;
            }
        }
    }
    /**
     * Gets the system PATH environment variable.
     *
     * Returns the PATH (Unix) or Path (Windows) environment variable.
     *
     * @returns The PATH as a string, or empty string if not set.
     *
     * @example Get the PATH
     * ```ts
     * import { getPath } from "@neotales/env";
     *
     * console.log(getPath()); // "/usr/local/bin:/usr/bin:/bin"
     * ```
     */
    function getPath() {
        return path();
    }
    /** Gets the system PATH environment variable. */
    function path() {
        return get(pathName) ?? "";
    }
    /**
     * Sets the system PATH environment variable.
     *
     * Replaces the entire PATH (Unix) or Path (Windows) with the specified value.
     *
     * @param value - The new PATH value to set.
     *
     * @example Set the PATH
     * ```ts
     * import { setPath, getPath } from "@neotales/env";
     *
     * setPath("/usr/local/bin:/usr/bin:/bin");
     * console.log(getPath()); // "/usr/local/bin:/usr/bin:/bin"
     * ```
     */
    function setPath(value) {
        set(pathName, value);
    }
    /**
     * Checks if a path exists in the system PATH environment variable.
     *
     * On Windows, comparison is case-insensitive.
     *
     * @param value - The path to check for.
     * @param paths - Optional array of paths to check against. If not provided, uses the current PATH.
     * @returns `true` if the path exists in PATH, `false` otherwise.
     *
     * @example Check if path exists
     * ```ts
     * import { hasPath, appendPath } from "@neotales/env";
     *
     * appendPath("/usr/local/bin");
     * console.log(hasPath("/usr/local/bin")); // true
     * console.log(hasPath("/nonexistent")); // false
     * ```
     */
    function hasPath(value, paths) {
        if (paths === undefined) {
            paths = splitPath();
        }
        return paths.some((entry) => (winDesktop ? equalFold(entry, value) : entry === value));
    }
    /**
     * Joins an array of paths into a single PATH string.
     *
     * Uses the appropriate separator (`:` on Unix, `;` on Windows).
     *
     * @param paths - The array of paths to join.
     * @returns The joined path string.
     *
     * @example Join paths
     * ```ts
     * import { joinPath } from "@neotales/env";
     *
     * // On Unix:
     * console.log(joinPath(["/usr/local/bin", "/usr/bin"])); // "/usr/local/bin:/usr/bin"
     * ```
     */
    function joinPath(paths) {
        return paths.join(sep);
    }
    /**
     * Splits the PATH environment variable into an array of paths.
     *
     * Empty paths are filtered out from the result.
     *
     * @param path - Optional path string to split. If not provided, uses the current PATH.
     * @returns An array of non-empty path strings.
     *
     * @example Split the PATH
     * ```ts
     * import { splitPath } from "@neotales/env";
     *
     * console.log(splitPath()); // ["/usr/local/bin", "/usr/bin", "/bin"]
     * console.log(splitPath("/a:/b")); // ["/a", "/b"]
     * ```
     */
    function splitPath(value) {
        return (value ?? getPath()).split(sep).filter((p) => p.length > 0);
    }
    /**
     * Appends a path to the end of the system PATH environment variable.
     *
     * By default, the path is not added if it already exists.
     *
     * @param path - The path to append.
     * @param force - If `true`, appends even if the path already exists.
     *
     * @example Append to PATH
     * ```ts
     * import { appendPath, getPath, setPath } from "@neotales/env";
     *
     * setPath("/usr/bin:/bin");
     * appendPath("/usr/local/bin");
     * console.log(getPath()); // "/usr/bin:/bin:/usr/local/bin"
     * ```
     */
    function appendPath(value, force = false) {
        const paths = splitPath();
        if (force || !hasPath(value, paths)) {
            paths.push(value);
            setPath(joinPath(paths));
        }
    }
    /**
     * Prepends a path to the beginning of the system PATH environment variable.
     *
     * By default, the path is not added if it already exists.
     *
     * @param path - The path to prepend.
     * @param force - If `true`, prepends even if the path already exists.
     *
     * @example Prepend to PATH
     * ```ts
     * import { prependPath, getPath, setPath } from "@neotales/env";
     *
     * setPath("/usr/bin:/bin");
     * prependPath("/usr/local/bin");
     * console.log(getPath()); // "/usr/local/bin:/usr/bin:/bin"
     * ```
     */
    function prependPath(value, force = false) {
        const paths = splitPath();
        if (force || !hasPath(value, paths)) {
            paths.unshift(value);
            setPath(joinPath(paths));
        }
    }
    /**
     * Removes a path from the system PATH environment variable.
     *
     * On Windows, comparison is case-insensitive.
     *
     * @param path - The path to remove.
     *
     * @example Remove from PATH
     * ```ts
     * import { removePath, appendPath, hasPath } from "@neotales/env";
     *
     * appendPath("/custom/bin");
     * console.log(hasPath("/custom/bin")); // true
     * removePath("/custom/bin");
     * console.log(hasPath("/custom/bin")); // false
     * ```
     */
    function removePath(value) {
        const paths = splitPath();
        const index = paths.findIndex((p) => (winDesktop ? equalFold(p, value) : p === value));
        if (index !== -1) {
            paths.splice(index, 1);
            setPath(joinPath(paths));
        }
    }
    /**
     * Replaces a path in the system PATH environment variable with a new path.
     *
     * If the old path is not found, no changes are made.
     * On Windows, comparison is case-insensitive.
     *
     * @param oldPath - The path to replace.
     * @param newPath - The new path to use.
     *
     * @example Replace a path in PATH
     * ```ts
     * import { replacePath, appendPath, hasPath } from "@neotales/env";
     *
     * appendPath("/old/bin");
     * replacePath("/old/bin", "/new/bin");
     * console.log(hasPath("/old/bin")); // false
     * console.log(hasPath("/new/bin")); // true
     * ```
     */
    function replacePath(oldPath, newPath) {
        const paths = splitPath();
        const index = paths.findIndex((p) => (winDesktop ? equalFold(p, oldPath) : p === oldPath));
        if (index !== -1) {
            paths[index] = newPath;
            setPath(joinPath(paths));
        }
    }
    /**
     * Gets the current user's home directory.
     *
     * Returns the value of `HOME` (Unix) or `USERPROFILE` (Windows) environment variable.
     *
     * @returns The home directory path, or `undefined` if not set.
     *
     * @example Get home directory
     * ```ts
     * import { home } from "@neotales/env";
     *
     * console.log(home()); // "/home/alice" (Unix) or "C:\Users\Alice" (Windows)
     * ```
     */
    function home() {
        return get("HOME") ?? get("USERPROFILE") ?? undefined;
    }
    /**
     * Gets the current user's name.
     *
     * Returns the value of `USER` (Unix) or `USERNAME` (Windows) environment variable.
     *
     * @returns The username, or `undefined` if not set.
     *
     * @example Get current username
     * ```ts
     * import { user } from "@neotales/env";
     *
     * console.log(user()); // "alice"
     * ```
     */
    function user() {
        return get("USER") ?? get("USERNAME") ?? undefined;
    }
    /**
     * Gets the current user's default shell.
     *
     * Returns the value of `SHELL` (Unix) or `ComSpec` (Windows) environment variable.
     *
     * @returns The shell path, or `undefined` if not set.
     *
     * @example Get default shell
     * ```ts
     * import { shell } from "@neotales/env";
     *
     * console.log(shell()); // "/bin/bash" (Unix) or "C:\Windows\System32\cmd.exe" (Windows)
     * ```
     */
    function shell() {
        return get("SHELL") ?? get("ComSpec") ?? undefined;
    }
    /**
     * Gets the machine's hostname.
     *
     * Returns the value of `HOSTNAME` (Unix) or `COMPUTERNAME` (Windows) environment variable.
     *
     * @returns The hostname, or `undefined` if not set.
     *
     * @example Get hostname
     * ```ts
     * import { hostname } from "@neotales/env";
     *
     * console.log(hostname()); // "my-computer"
     * ```
     */
    function hostname() {
        return get("HOSTNAME") ?? get("COMPUTERNAME") ?? undefined;
    }
    /**
     * Gets the operating system type.
     *
     * Returns the value of `OS` or `OSTYPE` environment variable.
     *
     * @returns The OS type string, or `undefined` if not set.
     *
     * @example Get OS type
     * ```ts
     * import { os } from "@neotales/env";
     *
     * console.log(os()); // "linux-gnu" (Unix) or "Windows_NT" (Windows)
     * ```
     */
    function os() {
        return get("OS") ?? get("OSTYPE") ?? undefined;
    }
    /**
     * Asynchronously expands a template, awaiting async command substitution.
     *
     * @param template - The template string to expand.
     * @param options - Async substitution options.
     * @returns A promise for the expanded string.
     * @throws {Error} On bad substitution or a missing required variable.
     * @throws {UnpermittedCommandError} When command substitution is not permitted.
     */
    async function expandAsync(template, options) {
        return await expandAsyncBound(template, options);
    }
    return {
        UnpermittedCommandError,
        proxy, get, expand, expandAsync, set, remove, has, toObject, merge, union,
        getPath, path, setPath, hasPath, joinPath, splitPath, appendPath, prependPath,
        removePath, replacePath, home, user, shell, hostname, os,
    };
}
