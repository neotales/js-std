/**
 * The `expand` module provides functionality for expanding variables in strings
 * (universal bind-once entrypoint).
 *
 * @module
 */
import "./_dnt.polyfills.js";
export { expand, expandAsync, UnpermittedCommandError } from "./mod.js";
export type { AsyncSubstitutionOptions, CommandsOptions, ProtocolHandler, SubstitutionOptions } from "./_expand.js";
