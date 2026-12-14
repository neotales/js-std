/**
 * The `join` module provides functions to join command line arguments
 * into a properly escaped string. Handles platform-specific escaping
 * for Windows and Unix/Linux shells. Note: `windowsJoin` output targets
 * Win32 argv parsing (`CommandLineToArgvW`), not `cmd.exe` (see its docs).
 *
 * @example Basic joining
 * ```ts
 * import { join } from "@neotales/args/join";
 *
 * join(["echo", "hello", "world"]);  // "echo hello world"
 * join(["ls", "-la", "my documents"]);  // 'ls -la "my documents"'
 * ```
 *
 * @example Platform-specific functions
 * ```ts
 * import { unixJoin, windowsJoin } from "@neotales/args/join";
 *
 * unixJoin(["echo", "$HOME"]);  // 'echo "\\$HOME"'
 * windowsJoin(["echo", "hello world"]);  // 'echo "hello world"'
 * ```
 *
 * @module
 */
import "./_dnt.polyfills.js";
const WINDOWS = globalThis.process?.platform === "win32" ||
    globalThis.Deno?.build?.os === "windows";
import { isSpace } from "@neotales/chars/is-space";
import { codePointsToString, toCharArray } from "@neotales/slices/utils";
function containsWindowsSpecialChars(value) {
    if (value.includes("\0"))
        throw new TypeError("Argument must not contain NUL bytes");
    if (value.length === 0)
        return { found: true, codePoints: undefined };
    const chars = toCharArray(value);
    for (let i = 0; i < chars.length; i++) {
        const c = chars[i];
        // space, tab, quote, CR/LF, cmd.exe metacharacters & | < > ^ % ! ( )
        if (c === 32 || c === 34 || c === 9 || c === 13 || c === 10 || c === 38 || c === 124 || c === 60 || c === 62 || c === 94 || c === 37 || c === 33 || c === 40 || c === 41) {
            // double quote, single quote, backslash
            return { found: true, codePoints: undefined };
        }
    }
    return { found: false, codePoints: chars };
}
function containsSpecialChars(value) {
    if (value.includes("\0"))
        throw new TypeError("Argument must not contain NUL bytes");
    if (value.length === 0)
        return { found: true, codePoints: undefined };
    const chars = toCharArray(value);
    for (let i = 0; i < chars.length; i++) {
        const c = chars[i];
        // Shell metacharacters: ; & | > < ( ) { } * ? [ ] ~ # ! $ ` ' " \ and whitespace (space/tab/CR/LF etc.)
        if (c === 59 || c === 38 || c === 124 || c === 62 || c === 60 || c === 40 || c === 41 || c === 123 || c === 125 || c === 42 || c === 63 || c === 91 || c === 93 || c === 126 || c === 35 || c === 33 || c === 36 || c === 96 || c === 34 || c === 92 || c === 39 || isSpace(c)) {
            // dollar sign, backtick, double quote, backslash, single quote
            return { found: true, codePoints: undefined };
        }
    }
    return { found: false, codePoints: chars };
}
/**
 * Joins command arguments into a Windows argv command string.
 *
 * This is Win32 `CommandLineToArgvW` (MSVCRT) argv quoting only — the
 * quoting a `CreateProcess` command line needs — **not** `cmd.exe`
 * safety. Inside double quotes `cmd.exe` still expands `%VAR%` (and
 * `!VAR!` under delayed expansion), so arguments containing `%` or `!`
 * must not be handed to `cmd.exe` unescaped; that expansion is a shell
 * concern, not an argv-quoting concern, and cannot be fixed by quoting.
 *
 * Handles Windows-specific escaping rules:
 * - Arguments with spaces or quotes are wrapped in double quotes
 * - Backslashes before a quote (internal or the closing quote) are doubled
 * - Internal quotes are escaped with backslash
 *
 * @param args - The command arguments to join.
 * @returns A properly escaped Windows command string.
 * @throws {TypeError} When an argument contains a NUL byte.
 *
 * @example Basic usage
 * ```ts
 * windowsJoin(["echo", "hello", "world"]);  // "echo hello world"
 * windowsJoin(["echo", "hello world"]);  // 'echo "hello world"'
 * ```
 *
 * @example With quotes
 * ```ts
 * windowsJoin(["echo", 'say "hi"']);  // 'echo "say \"hi\""'
 * ```
 */
export function windowsJoin(args) {
    const sb = [];
    for (const arg of args) {
        if (sb.length > 0) {
            sb.push(32); // space character
        }
        const { found, codePoints } = containsWindowsSpecialChars(arg);
        if (!found) {
            if (codePoints)
                for (let i = 0; i < codePoints.length; i++)
                    sb.push(codePoints[i]);
            continue;
        }
        let backslashCount = 0;
        sb.push(34); // open double quote
        const argChars = toCharArray(arg);
        for (let i = 0; i < argChars.length; i++) {
            const c = argChars[i];
            switch (c) {
                // backslash
                case 92:
                    backslashCount++;
                    continue;
                // double quote
                case 34: {
                    const times = 2 * backslashCount + 1;
                    backslashCount = 0;
                    for (let n = 0; n < times; n++)
                        sb.push(92);
                    sb.push(34); // close double quote
                    continue;
                }
                default:
                    if (backslashCount > 0) {
                        if (backslashCount === 1) {
                            sb.push(92);
                        }
                        else {
                            for (let n = 0; n < backslashCount; n++)
                                sb.push(92);
                        }
                        backslashCount = 0;
                    }
                    sb.push(c);
                    continue;
            }
        }
        if (backslashCount > 0) {
            // Trailing backslashes precede the closing quote, so per Win32
            // CommandLineToArgvW rules they must be doubled (2*n); an odd count
            // would escape the closing quote and misparse the argument. A loop
            // avoids the `push(...Array(n))` spread RangeError on long runs.
            for (let n = 0; n < 2 * backslashCount; n++)
                sb.push(92);
            backslashCount = 0;
        }
        sb.push(34); // close double quote
    }
    const ret = codePointsToString(sb);
    sb.length = 0; // clear the buffer
    return ret;
}
/**
 * Joins command arguments into a Unix/Linux-compatible command string.
 *
 * Handles Unix-specific escaping rules:
 * - Arguments with special chars are wrapped in double quotes
 * - Dollar signs, backticks, quotes, and backslashes are escaped
 * - Preserves literal meaning of special shell characters
 *
 * @param args - The command arguments to join.
 * @returns A properly escaped Unix command string.
 * @throws {TypeError} When an argument contains a NUL byte.
 *
 * @example Basic usage
 * ```ts
 * unixJoin(["echo", "hello", "world"]);  // "echo hello world"
 * unixJoin(["echo", "hello world"]);  // 'echo "hello world"'
 * ```
 *
 * @example With special characters
 * ```ts
 * unixJoin(["echo", "$HOME"]);  // 'echo "\\$HOME"'
 * unixJoin(["echo", "`date`"]);  // 'echo "\\`date\\`"'
 * ```
 */
export function unixJoin(args) {
    const sb = [];
    for (let i = 0; i < args.length; i++) {
        if (sb.length > 0) {
            sb.push(32); // space character
        }
        const c = args[i];
        const { found, codePoints } = containsSpecialChars(c);
        if (!found) {
            if (codePoints)
                for (let j = 0; j < codePoints.length; j++)
                    sb.push(codePoints[j]);
            continue;
        }
        sb.push(34); // open double quote
        const cChars = toCharArray(c);
        for (let j = 0; j < cChars.length; j++) {
            const k = cChars[j];
            // dollar sign, backtick, double quote, backslash
            if (k === 36 || k === 96 || k === 34 || k === 92) {
                sb.push(92); // add backslash before special character
            }
            sb.push(k);
        }
        sb.push(34); // close double quote
    }
    const ret = codePointsToString(sb);
    sb.length = 0; // clear the buffer
    return ret;
}
/**
 * Joins command arguments into a platform-appropriate command string.
 *
 * Uses `windowsJoin` on Windows and `unixJoin` on Unix/Linux/macOS.
 * Properly escapes special characters for the current platform's shell.
 *
 * @param args - The command arguments to join.
 * @returns A properly escaped command string for the current platform.
 * @throws {TypeError} When an argument contains a NUL byte.
 *
 * @example Basic usage
 * ```ts
 * join(["echo", "hello", "world"]);  // "echo hello world"
 * join(["ls", "-la", "my folder"]);  // 'ls -la "my folder"'
 * ```
 *
 * @example With special characters
 * ```ts
 * join(["echo", "Hello, World!"]);  // 'echo "Hello, World!"'
 * join(["git", "commit", "-m", "Fix bug #123"]);  // 'git commit -m "Fix bug #123"'
 * ```
 */
export function join(args) {
    return WINDOWS ? windowsJoin(args) : unixJoin(args);
}
