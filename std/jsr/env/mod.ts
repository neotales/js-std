/**
 * ## Overview
 *
 * The env provides a uniform way to work with environment variables and
 * the path variable across different runtimes such as bun, node, deno,
 * QuickJS-ng, cloudflare and the browser and different operating system differences.
 *
 * QuickJS-ng uses its `std` environment primitives when launched with `--std`.
 * Cloudflare and the browser currently use an in-memory store.
 *
 * Bash and Windows style variable expansion and command substitution is supported.
 *
 * Command substitution is only supported in runtimes that support it
 * such as deno, bun, and node.  Command substitution is primarily used
 * for getting secrets using a script or command that returns a value.
 *
 * Command substitution executes local commands and is risky. Enable it only
 * for trusted templates in environments controlled by the user.
 *
 * The browser and cloudflare do not support
 * command substitution. Command substitution is disabled by default
 * and must be enabled by passing the `commands` option to the
 * `expand` method.
 *
 * ![logo](https://raw.githubusercontent.com/neotales/js-std/refs/heads/dev/eng/assets/logo.png)
 *
 * [![JSR](https://jsr.io/badges/@neotales/env)](https://jsr.io/@neotales/env)
 * [![npm version](https://badge.fury.io/js/@neotales%2Fenv.svg)](https://badge.fury.io/js/@neotales%2Fenv)
 *
 * ## Documentation
 *
 * Documentation is available on [jsr.io](https://jsr.io/@neotales/env/doc)
 *
 * A list of other modules can be found at [js-std repository](https://github.com/neotales/js-std/tree/dev/std/jsr)
 *
 * ## Installation
 *
 * ```bash
 * # Deno
 * deno add jsr:@neotales/env
 *
 * # npm from jsr
 * npx jsr add @neotales/env
 *
 * # from npmjs.org
 * npm install @neotales/env
 * ```
 *
 * ## Usage
 *
 * ```typescript
 * import * as  env from "@neotales/env";
 *
 * // get values
 * console.log(env.get("USER") || env.get("USERNAME"));
 *
 * // set variable
 * env.set("MY_VAR", "test")
 * console.log(env.get("MY_VAR"))
 *
 * // expansion
 * console.log(env.expand("${MY_VAR}")); // test
 * console.log(env.expand("${NO_VALUE:-default}")); // default
 * console.log(env.get("NO_VALUE")); // undefined
 *
 * console.log(env.expand("${NO_VALUE:=default}")); // default
 * console.log(env.get("NO_VALUE")); // default
 *
 * try {
 *     env.expand("${REQUIRED_VAR:?Environment variable REQUIRED_VAR is missing}");
 * } catch(e) {
 *     console.log(e.message); // Environment variable REQUIRED_VAR is missing
 * }
 *
 * const o5 = env.expand(`use command substitution: $(echo "test")`, { commands: true })
 * console.log(o5); // use command substitution: test
 *
 * // proxy object to allow get/set/delete similar to process.env
 * console.log(env.proxy.MY_VAR);
 * env.proxy.MY_VAR = "test"
 * console.log(env.proxy.MY_VAR)
 *
 * // undefined will remove a value
 * env.merge({
 *     "VAR2": "VALUE",
 *     "MY_VAR2": undefined
 * });
 *
 * // union only sets values that are not undefined and does not already have a value
 * // in the example below only NEW will be set.
 * env.union({
 *     "VAR2": undefined,
 *     "NEW": "TEST",
 *     "MY_VAR": "A"
 * })
 *
 * env.set("MY_VAR", "test")
 * env.remove("MY_VAR");
 *
 * // append to the end of the environment path variables
 * env.appendPath("/opt/test/bin");
 *
 * // prepends the path
 * env.prependPath("/opt/test2/bin");
 * env.hasPath("/opt/test2/bin");
 *
 * // removes the path. on windows this is case insensitive.
 * env.removePath("/opt/test2/bin");
 *
 * // replaces the path.
 * env.replacePath("/opt/test/bin", "/opt/test2/bin")
 *
 * console.log(env.splitPath());
 * console.log(env.getPath()) // the full path string
 *
 * const path = env.getPath();
 * // overwrites the environment's PATH variable
 * env.setPath(`${path}:/opt/test4/bin`)
 * ```
 *
 * ## Variables
 *
 * - `proxy` - A proxy object that lets you interact with environment
 *   variables the way you would with `process.env`.
 *
 * ## Functions
 *
 * - `appendPath` - Appends a path to the PATH environment variable.
 * - `expand` - Expands string template with environment variables.
 * - `get` - Gets an environment variable.
 * - `getPath` - Gets the environment PATH value.
 * - `has` - Determines if an environment variable is set.
 * - `hasPath` - Determines if the PATH variable contains a path.
 * - `home` - Gets the home environment variable value.
 * - `hostname` - Gets the hostname environment variable value.
 * - `joinPath` - Joins paths into a single string.
 * - `merge` - Merges the values from an object into the environment variables.
 * - `prependPath` - Prepends a path to the PATH variable.
 * - `set` - Sets an environment variable.
 * - `setPath` - Sets the environment's PATH value.
 * - `remove` - Deletes an environment variable.
 * - `removePath` - Removes a path from the environment PATH value.
 * - `replacePath` - Replaces a path from the environment PATH value.
 * - `splitPath` - Splits the PATH variable into a string array.
 * - `shell` - Gets the shell environment variable value.
 * - `os` - Gets the os environment variable value.
 * - `toObject` - Clones and returns a copy of all environment values.
 * - `union` - Unions the vlaues from an object into the environment variables.
 * - `user` - Gets the user environment variable value.
 *
 * ## License
 *
 * [MIT License](./LICENSE.md)
 *
 * @module
 */
import {
  createEnvApi,
  type AsyncSubstitutionOptions,
  type EnvApi,
  type EnvBackend,
  type EnvProxy,
  type SubstitutionOptions,
} from "./_core.ts";
import { createVaelBackend } from "./_vael.ts";
import { createDenoBackend } from "./_deno.ts";
import { createBunBackend } from "./_bun.ts";
import { createNodeBackend } from "./_node.ts";
import { createTxikiBackend } from "./_txiki.ts";
import { createMemoryBackend } from "./_memory.ts";

type HostGlobals = {
  Vael?: { getBuiltInModule?(specifier: string): unknown };
  Deno?: unknown;
  Bun?: unknown;
  process?: unknown;
  tjs?: unknown;
};
const host: HostGlobals = globalThis as HostGlobals;

// Bind-once dispatch: detect the host once and invoke ONLY the matching
// lazy factory; other adapters are never probed or constructed.
const selectedBackend: EnvBackend = host.Vael
  ? createVaelBackend()
  : host.Deno
    ? createDenoBackend()
    : host.Bun
      ? createBunBackend()
      : host.process
        ? createNodeBackend()
        : host.tjs
          ? createTxikiBackend()
          : createMemoryBackend();
const api: EnvApi = createEnvApi(selectedBackend);

/**
 * Gets an environment variable.
 *
 * @param name - The name of the environment variable.
 * @returns The value, or `undefined` if not set.
 *
 * @example
 * ```ts
 * import { get, set } from "@neotales/env";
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
 * import { set, get } from "@neotales/env";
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
 * import { remove, set, get } from "@neotales/env";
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
 * import { has, set } from "@neotales/env";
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
 * import { toObject, set } from "@neotales/env";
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
 * import { merge, get } from "@neotales/env";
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
 * import { union, get } from "@neotales/env";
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
 * import { expand, set } from "@neotales/env";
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
 * import { expandAsync, set } from "@neotales/env";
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
 * import { UnpermittedCommandError } from "@neotales/env";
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
 * import { getPath } from "@neotales/env";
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
 * import { path } from "@neotales/env";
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
 * import { setPath, getPath } from "@neotales/env";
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
 * import { hasPath, appendPath } from "@neotales/env";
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
 * import { joinPath } from "@neotales/env";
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
 * import { splitPath } from "@neotales/env";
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
 * import { appendPath, getPath, setPath } from "@neotales/env";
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
 * import { prependPath, getPath, setPath } from "@neotales/env";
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
 * import { removePath, appendPath, hasPath } from "@neotales/env";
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
 * import { replacePath, appendPath, hasPath } from "@neotales/env";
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
 * import { home } from "@neotales/env";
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
 * import { user } from "@neotales/env";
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
 * import { shell } from "@neotales/env";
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
 * import { hostname } from "@neotales/env";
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
 * import { os } from "@neotales/env";
 *
 * console.log(os()); // "linux-gnu"
 * ```
 */
export const os: () => string | undefined = api.os;
export type { EnvProxy, AsyncSubstitutionOptions, CommandsOptions, ProtocolHandler, SubstitutionOptions } from "./_core.ts";
