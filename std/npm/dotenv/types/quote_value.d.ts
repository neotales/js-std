/** Shared dotenv value quoting / key validation (internal, not a root export). */
export declare function assertValidKey(key: string): void;
/** Quote a value, escaping backslash/quote/CR when double-quoting is required. */
export declare function quoteValue(value: string): string;
