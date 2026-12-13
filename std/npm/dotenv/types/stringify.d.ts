/**
 * The `stringify` module provides functionality to convert an object of environment variables
 * into a dotenv-formatted string representation.
 *
 * @module
 */
import "./_dnt.polyfills.js";
export interface StringifyOptions {
    onlyLineFeed?: boolean;
}
export declare function stringify(env: Record<string, string | undefined>, options?: StringifyOptions): string;
