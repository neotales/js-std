/** Shared dotenv value quoting / key validation (internal, not a root export). */
const KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
export function assertValidKey(key) {
    if (!KEY_PATTERN.test(key)) {
        throw new TypeError(`Invalid dotenv key: ${JSON.stringify(key)}`);
    }
}
/** Quote a value, escaping backslash/quote/CR when double-quoting is required. */
export function quoteValue(value) {
    if (value.includes("'") || value.includes("\n") || value.includes("\r")) {
        const escaped = value
            .replace(/\\/g, "\\\\")
            .replace(/"/g, '\\"')
            .replace(/\r/g, "\\r");
        return `"${escaped}"`;
    }
    return `'${value}'`;
}
