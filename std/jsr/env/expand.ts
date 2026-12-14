/**
 * The `expand` module provides functionality for expanding variables in strings
 * (universal bind-once entrypoint).
 *
 * @module
 */
export { expand, expandAsync, UnpermittedCommandError } from "./mod.ts";
export type { AsyncSubstitutionOptions, CommandsOptions, ProtocolHandler, SubstitutionOptions } from "./_expand.ts";
