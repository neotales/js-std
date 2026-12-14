/**
 * @neotales/env for txiki.js: binds the txiki.js host backend once at module
 * initialization with no per-call runtime branching and no sibling-runtime imports.
 *
 * @module
 */
import {
  createEnvApi,
  type AsyncSubstitutionOptions,
  type EnvApi,
  type EnvProxy,
  type SubstitutionOptions,
} from "./_core.ts";
import { createTxikiBackend } from "./_txiki.ts";

const api: EnvApi = createEnvApi(createTxikiBackend());

/**
 * Gets an environment variable.
 *
 * @param name - The name of the environment variable.
 * @returns The value, or `undefined` if not set.
 *
 * @example
 * ```ts
 * import { get, set } from "@neotales/env/txiki";
 *
 * set("MY_VAR", "test");
 * console.log(get("MY_VAR")); // "test"
 * ```
 */
export const get: (name: string) => string | undefined = api.get;
/**
 * Sets an environment variable.
 *
 * @param name - The name of the environment variable.
 * @param value - The value to set.
 *
 * @example
 * ```ts
 * import { set, get } from "@neotales/env/txiki";
 *
 * set("MY_VAR", "test");
 * console.log(get("MY_VAR")); // "test"
 * ```
 */
export const set: (name: string, value: string) => void = api.set;
/**
 * Removes an environment variable.
 *
 * @param name - The name of the environment variable to remove.
 *
 * @example
 * ```ts
 * import { remove, set, get } from "@neotales/env/txiki";
 *
 * set("MY_VAR", "test");
 * remove("MY_VAR");
 * console.log(get("MY_VAR")); // undefined
 * ```
 */
export const remove: (name: string) => void = api.remove;
/**
 * Determines whether an environment variable is set.
 *
 * @param name - The name of the environment variable.
 * @returns `true` if set, otherwise `false`.
 *
 * @example
 * ```ts
 * import { has, set } from "@neotales/env/txiki";
 *
 * set("MY_VAR", "test");
 * console.log(has("MY_VAR")); // true
 * console.log(has("NOT_SET")); // false
 * ```
 */
export const has: (name: string) => boolean = api.has;
/**
 * Returns a shallow copy of all environment variables.
 *
 * @returns A new record of key-value pairs.
 *
 * @example
 * ```ts
 * import { toObject, set } from "@neotales/env/txiki";
 *
 * set("MY_VAR", "test");
 * console.log(toObject().MY_VAR); // "test"
 * ```
 */
export const toObject: () => Record<string, string | undefined> = api.toObject;
/**
 * Merges values into the environment, overwriting existing values;
 * `undefined` or `null` values remove the variable.
 *
 * @param values - Variables to merge.
 *
 * @example
 * ```ts
 * import { merge, get } from "@neotales/env/txiki";
 *
 * merge({ MY_VAR: "test" });
 * console.log(get("MY_VAR")); // "test"
 * ```
 */
export const merge: (values: Record<string, string | undefined | null>) => void = api.merge;
/**
 * Adds only variables that are not already set; existing values are preserved
 * and `undefined` values are ignored.
 *
 * @param values - Variables to add where unset.
 *
 * @example
 * ```ts
 * import { union, get } from "@neotales/env/txiki";
 *
 * union({ NEW_VAR: "test" });
 * console.log(get("NEW_VAR")); // "test"
 * ```
 */
export const union: (values: Record<string, string | undefined>) => void = api.union;
/** Proxy object for `get`/`set`/`delete` environment access, like `process.env`. */
export const proxy: EnvProxy = api.proxy;
/**
 * Expands a template with bash-style variable expansion, assignment,
 * custom errors (`${VAR:?message}`), and optional command substitution.
 *
 * @param template - The template string to expand.
 * @param options - Substitution options for the two-argument overload.
 * @param get - Getter for the three-argument overload.
 * @param set - Setter for the three-argument overload.
 * @returns The expanded string.
 * @throws {Error} On bad substitution, a missing required variable, or an invalid variable name.
 * @throws {UnpermittedCommandError} When command substitution is not permitted for a command.
 *
 * @example
 * ```ts
 * import { expand, set } from "@neotales/env/txiki";
 *
 * set("NAME", "Alice");
 * console.log(expand("Hello, ${NAME}!")); // "Hello, Alice!"
 * console.log(expand("${UNSET:-default}")); // "default"
 * ```
 */
export const expand: {
  (template: string, options?: SubstitutionOptions): string;
  (template: string, get: (key: string) => string | undefined, set: (key: string, value: string) => void, options?: SubstitutionOptions): string;
} = api.expand;
/**
 * Asynchronously expands a template, awaiting any async command substitution.
 *
 * @param template - The template string to expand.
 * @param options - Async substitution options.
 * @returns A promise for the expanded string.
 * @throws {Error} On bad substitution, a missing required variable, or an invalid variable name.
 * @throws {UnpermittedCommandError} When command substitution is not permitted for a command.
 *
 * @example
 * ```ts
 * import { expandAsync, set } from "@neotales/env/txiki";
 *
 * set("NAME", "Alice");
 * console.log(await expandAsync("Hello, ${NAME}!")); // "Hello, Alice!"
 * ```
 */
export const expandAsync: (template: string, options?: AsyncSubstitutionOptions) => Promise<string> = api.expandAsync;
/**
 * Error thrown when a command is not permitted during command substitution.
 *
 * @example
 * ```ts
 * import { UnpermittedCommandError } from "@neotales/env/txiki";
 *
 * const err = new UnpermittedCommandError("rm -rf /");
 * console.log(err.name); // "UnpermittedCommandError"
 * ```
 */
export { UnpermittedCommandError } from "./_expand.ts";
/**
 * Gets the `PATH` (or `Path` on Windows) variable.
 *
 * @returns The PATH string, or an empty string if unset.
 *
 * @example
 * ```ts
 * import { getPath } from "@neotales/env/txiki";
 *
 * console.log(getPath()); // "/usr/local/bin:/usr/bin:/bin"
 * ```
 */
export const getPath: () => string = api.getPath;
/**
 * Gets the `PATH` (or `Path` on Windows) variable.
 *
 * @returns The PATH string, or an empty string if unset.
 *
 * @example
 * ```ts
 * import { path } from "@neotales/env/txiki";
 *
 * console.log(path()); // "/usr/local/bin:/usr/bin:/bin"
 * ```
 */
export const path: () => string = api.path;
/**
 * Replaces the entire `PATH` variable.
 *
 * @param value - The new PATH value.
 *
 * @example
 * ```ts
 * import { setPath, getPath } from "@neotales/env/txiki";
 *
 * setPath("/usr/bin:/bin");
 * console.log(getPath()); // "/usr/bin:/bin"
 * ```
 */
export const setPath: (value: string) => void = api.setPath;
/**
 * Checks whether a directory is on `PATH` (case-insensitive on Windows).
 *
 * @param value - The path to check for.
 * @param paths - Optional path list to check against instead of the current PATH.
 * @returns `true` if present, otherwise `false`.
 *
 * @example
 * ```ts
 * import { hasPath, appendPath } from "@neotales/env/txiki";
 *
 * appendPath("/usr/local/bin");
 * console.log(hasPath("/usr/local/bin")); // true
 * ```
 */
export const hasPath: (value: string, paths?: string[]) => boolean = api.hasPath;
/**
 * Joins paths into a single PATH string using the platform separator.
 *
 * @param paths - The paths to join.
 * @returns The joined PATH string.
 *
 * @example
 * ```ts
 * import { joinPath } from "@neotales/env/txiki";
 *
 * console.log(joinPath(["/a", "/b"])); // "/a:/b" on Unix
 * ```
 */
export const joinPath: (paths: string[]) => string = api.joinPath;
/**
 * Splits a PATH string into non-empty entries.
 *
 * @param value - Optional PATH string; defaults to the current PATH.
 * @returns The path entries.
 *
 * @example
 * ```ts
 * import { splitPath } from "@neotales/env/txiki";
 *
 * console.log(splitPath("/a:/b")); // ["/a", "/b"] on Unix
 * ```
 */
export const splitPath: (value?: string) => string[] = api.splitPath;
/**
 * Appends a directory to `PATH` unless already present (or `force` is set).
 *
 * @param value - The path to append.
 * @param force - Append even if already present.
 *
 * @example
 * ```ts
 * import { appendPath, getPath, setPath } from "@neotales/env/txiki";
 *
 * setPath("/usr/bin");
 * appendPath("/opt/bin");
 * console.log(getPath()); // "/usr/bin:/opt/bin" on Unix
 * ```
 */
export const appendPath: (value: string, force?: boolean) => void = api.appendPath;
/**
 * Prepends a directory to `PATH` unless already present (or `force` is set).
 *
 * @param value - The path to prepend.
 * @param force - Prepend even if already present.
 *
 * @example
 * ```ts
 * import { prependPath, getPath, setPath } from "@neotales/env/txiki";
 *
 * setPath("/usr/bin");
 * prependPath("/opt/bin");
 * console.log(getPath()); // "/opt/bin:/usr/bin" on Unix
 * ```
 */
export const prependPath: (value: string, force?: boolean) => void = api.prependPath;
/**
 * Removes a directory from `PATH` (case-insensitive on Windows).
 *
 * @param value - The path to remove.
 *
 * @example
 * ```ts
 * import { removePath, appendPath, hasPath } from "@neotales/env/txiki";
 *
 * appendPath("/opt/bin");
 * removePath("/opt/bin");
 * console.log(hasPath("/opt/bin")); // false
 * ```
 */
export const removePath: (value: string) => void = api.removePath;
/**
 * Replaces a directory in `PATH`; no-op if not found (case-insensitive on Windows).
 *
 * @param oldPath - The path to replace.
 * @param newPath - The replacement path.
 *
 * @example
 * ```ts
 * import { replacePath, appendPath, hasPath } from "@neotales/env/txiki";
 *
 * appendPath("/old/bin");
 * replacePath("/old/bin", "/new/bin");
 * console.log(hasPath("/new/bin")); // true
 * ```
 */
export const replacePath: (oldPath: string, newPath: string) => void = api.replacePath;
/**
 * Gets the home directory (`HOME` or `USERPROFILE`).
 *
 * @returns The home directory, or `undefined` if unset.
 *
 * @example
 * ```ts
 * import { home } from "@neotales/env/txiki";
 *
 * console.log(home()); // "/home/alice"
 * ```
 */
export const home: () => string | undefined = api.home;
/**
 * Gets the current user name (`USER` or `USERNAME`).
 *
 * @returns The user name, or `undefined` if unset.
 *
 * @example
 * ```ts
 * import { user } from "@neotales/env/txiki";
 *
 * console.log(user()); // "alice"
 * ```
 */
export const user: () => string | undefined = api.user;
/**
 * Gets the default shell (`SHELL` or `ComSpec`).
 *
 * @returns The shell path, or `undefined` if unset.
 *
 * @example
 * ```ts
 * import { shell } from "@neotales/env/txiki";
 *
 * console.log(shell()); // "/bin/bash"
 * ```
 */
export const shell: () => string | undefined = api.shell;
/**
 * Gets the hostname (`HOSTNAME` or `COMPUTERNAME`).
 *
 * @returns The hostname, or `undefined` if unset.
 *
 * @example
 * ```ts
 * import { hostname } from "@neotales/env/txiki";
 *
 * console.log(hostname()); // "my-computer"
 * ```
 */
export const hostname: () => string | undefined = api.hostname;
/**
 * Gets the OS type (`OS` or `OSTYPE`).
 *
 * @returns The OS type, or `undefined` if unset.
 *
 * @example
 * ```ts
 * import { os } from "@neotales/env/txiki";
 *
 * console.log(os()); // "linux-gnu"
 * ```
 */
export const os: () => string | undefined = api.os;
export type { EnvProxy, AsyncSubstitutionOptions, CommandsOptions, ProtocolHandler, SubstitutionOptions } from "./_core.ts";
