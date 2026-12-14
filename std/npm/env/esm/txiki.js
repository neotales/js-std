/**
 * @neotales/env for txiki.js: binds the txiki.js host backend once at module
 * initialization with no per-call runtime branching and no sibling-runtime imports.
 *
 * @module
 */
import "./_dnt.polyfills.js";
import { createEnvApi } from "./_core.js";
import { createTxikiBackend } from "./_txiki.js";
const api = createEnvApi(createTxikiBackend());
export const get = api.get;
export const set = api.set;
export const remove = api.remove;
export const has = api.has;
export const toObject = api.toObject;
export const merge = api.merge;
export const union = api.union;
export const proxy = api.proxy;
export const expand = api.expand;
export const expandAsync = api.expandAsync;
export const UnpermittedCommandError = api.UnpermittedCommandError;
export const getPath = api.getPath;
export const path = api.path;
export const setPath = api.setPath;
export const hasPath = api.hasPath;
export const joinPath = api.joinPath;
export const splitPath = api.splitPath;
export const appendPath = api.appendPath;
export const prependPath = api.prependPath;
export const removePath = api.removePath;
export const replacePath = api.replacePath;
export const home = api.home;
export const user = api.user;
export const shell = api.shell;
export const hostname = api.hostname;
export const os = api.os;
