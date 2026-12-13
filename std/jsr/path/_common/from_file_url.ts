// Copyright 2018-2025 the Deno authors. MIT license.
// This module is browser compatible.

/** Minimal URL-like result used when the global URL constructor is absent. */
export interface FileUrlLike {
  protocol: string;
  pathname: string;
  hostname: string;
}

export function parseFileUrlString(value: string): FileUrlLike {
  const scheme = value.slice(0, 5).toLowerCase();
  if (scheme !== "file:") {
    throw new TypeError(`URL must be a file URL: received "${value.slice(0, value.indexOf(":") + 1 || value.length)}"`);
  }
  let rest = value.slice(5);
  let hostname = "";
  if (rest.startsWith("//")) {
    rest = rest.slice(2);
    const slash = rest.indexOf("/");
    const authority = slash === -1 ? rest : rest.slice(0, slash);
    rest = slash === -1 ? "" : rest.slice(slash);
    // Strip userinfo/port if present; file hosts are plain names/IPs.
    hostname = authority.slice(authority.lastIndexOf("@") + 1).split(":")[0]!.toLowerCase();
  }
  let pathname = rest;
  const q = pathname.search(/[?#]/);
  if (q !== -1) pathname = pathname.slice(0, q);
  if (pathname === "") pathname = "/";
  return { protocol: "file:", pathname, hostname };
}

export function assertArg(url: URL | string): URL {
  if (typeof URL !== "undefined" && url instanceof URL) {
    if (url.protocol !== "file:") {
      throw new TypeError(`URL must be a file URL: received "${url.protocol}"`);
    }
    return url;
  }
  if (typeof url !== "string") {
    // URL-object-like input from a realm without a global URL: trust its shape if file:.
    const like = url as unknown as FileUrlLike;
    if (like && typeof like.pathname === "string" && like.protocol === "file:") return url as unknown as URL;
    throw new TypeError(`URL must be a file URL: received "${String((url as { protocol?: unknown })?.protocol ?? url)}"`);
  }
  // String input: prefer the real URL parser when available for exact semantics.
  if (typeof URL !== "undefined") {
    const parsed = new URL(url);
    if (parsed.protocol !== "file:") {
      throw new TypeError(`URL must be a file URL: received "${parsed.protocol}"`);
    }
    return parsed;
  }
  return parseFileUrlString(url) as unknown as URL;
}
