/**
 * @neotales/env for txiki.js: binds the txiki.js host backend once at module
 * initialization with no per-call runtime branching and no sibling-runtime imports.
 *
 * @module
 */
import { createEnvApi, type EnvApi } from "./_core.ts";
import { createTxikiBackend } from "./_txiki.ts";

const api: EnvApi = createEnvApi(createTxikiBackend());

export const get: EnvApi["get"] = api.get;
export const set: EnvApi["set"] = api.set;
export const remove: EnvApi["remove"] = api.remove;
export const has: EnvApi["has"] = api.has;
export const toObject: EnvApi["toObject"] = api.toObject;
export const merge: EnvApi["merge"] = api.merge;
export const union: EnvApi["union"] = api.union;
export const proxy: EnvApi["proxy"] = api.proxy;
export const expand: EnvApi["expand"] = api.expand;
export const expandAsync: EnvApi["expandAsync"] = api.expandAsync;
export const UnpermittedCommandError: EnvApi["UnpermittedCommandError"] = api.UnpermittedCommandError;
export const getPath: EnvApi["getPath"] = api.getPath;
export const path: EnvApi["path"] = api.path;
export const setPath: EnvApi["setPath"] = api.setPath;
export const hasPath: EnvApi["hasPath"] = api.hasPath;
export const joinPath: EnvApi["joinPath"] = api.joinPath;
export const splitPath: EnvApi["splitPath"] = api.splitPath;
export const appendPath: EnvApi["appendPath"] = api.appendPath;
export const prependPath: EnvApi["prependPath"] = api.prependPath;
export const removePath: EnvApi["removePath"] = api.removePath;
export const replacePath: EnvApi["replacePath"] = api.replacePath;
export const home: EnvApi["home"] = api.home;
export const user: EnvApi["user"] = api.user;
export const shell: EnvApi["shell"] = api.shell;
export const hostname: EnvApi["hostname"] = api.hostname;
export const os: EnvApi["os"] = api.os;
export type { EnvProxy, AsyncSubstitutionOptions, CommandsOptions, ProtocolHandler, SubstitutionOptions } from "./_core.ts";
