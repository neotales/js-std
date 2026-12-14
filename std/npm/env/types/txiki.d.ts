/**
 * @neotales/env for txiki.js: binds the txiki.js host backend once at module
 * initialization with no per-call runtime branching and no sibling-runtime imports.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { type EnvApi } from "./_core.js";
export declare const get: EnvApi["get"];
export declare const set: EnvApi["set"];
export declare const remove: EnvApi["remove"];
export declare const has: EnvApi["has"];
export declare const toObject: EnvApi["toObject"];
export declare const merge: EnvApi["merge"];
export declare const union: EnvApi["union"];
export declare const proxy: EnvApi["proxy"];
export declare const expand: EnvApi["expand"];
export declare const expandAsync: EnvApi["expandAsync"];
export declare const UnpermittedCommandError: EnvApi["UnpermittedCommandError"];
export declare const getPath: EnvApi["getPath"];
export declare const path: EnvApi["path"];
export declare const setPath: EnvApi["setPath"];
export declare const hasPath: EnvApi["hasPath"];
export declare const joinPath: EnvApi["joinPath"];
export declare const splitPath: EnvApi["splitPath"];
export declare const appendPath: EnvApi["appendPath"];
export declare const prependPath: EnvApi["prependPath"];
export declare const removePath: EnvApi["removePath"];
export declare const replacePath: EnvApi["replacePath"];
export declare const home: EnvApi["home"];
export declare const user: EnvApi["user"];
export declare const shell: EnvApi["shell"];
export declare const hostname: EnvApi["hostname"];
export declare const os: EnvApi["os"];
export type { EnvProxy, AsyncSubstitutionOptions, CommandsOptions, ProtocolHandler, SubstitutionOptions } from "./_core.js";
