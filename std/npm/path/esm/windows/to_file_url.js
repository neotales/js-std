// Copyright 2018-2025 the Deno authors. MIT license.
// This module is browser compatible.
import { encodeWhitespace, makeFileUrl } from "../_common/to_file_url.js";
import { isAbsolute } from "./is_absolute.js";
/**
 * Converts a path string to a file URL.
 *
 * @example Usage
 * ```ts
 * import { toFileUrl } from "@neotales/path/windows/to-file-url";
 * import { equal } from "node:assert/strict";
 *
 * equal(toFileUrl("\\home\\foo"), new URL("file:///home/foo"));
 * equal(toFileUrl("C:\\Users\\foo"), new URL("file:///C:/Users/foo"));
 * equal(toFileUrl("\\\\127.0.0.1\\home\\foo"), new URL("file://127.0.0.1/home/foo"));
 * ```
 * @param path The path to convert.
 * @throws TypeError if the path is not absolute.
 * @throws TypeError if the hostname is invalid.
 * @returns The file URL.
 */
export function toFileUrl(path) {
    if (!isAbsolute(path)) {
        throw new TypeError(`Path must be absolute: received "${path}"`);
    }
    const [, hostname, pathname] = path.match(/^(?:[/\\]{2}([^/\\]+)(?=[/\\](?:[^/\\]|$)))?(.*)/);
    const encoded = encodeWhitespace(pathname.replace(/%/g, "%25"));
    if (typeof URL === "undefined") {
        const host = hostname !== undefined && hostname !== "localhost" ? hostname : "";
        if (hostname !== undefined && hostname !== "localhost" && !host) {
            throw new TypeError(`Invalid hostname: "${host}"`);
        }
        const winPath = (encoded.replace(/\\/g, "/").startsWith("/") ? encoded.replace(/\\/g, "/") : "/" + encoded.replace(/\\/g, "/"));
        return makeFileUrl(`file://${host ? host : ""}${winPath}`, winPath, host);
    }
    const url = new URL("file:///");
    url.pathname = encoded;
    if (hostname !== undefined && hostname !== "localhost") {
        url.hostname = hostname;
        if (!url.hostname) {
            throw new TypeError(`Invalid hostname: "${url.hostname}"`);
        }
    }
    return url;
}
