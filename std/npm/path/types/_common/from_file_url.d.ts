/** Minimal URL-like result used when the global URL constructor is absent. */
export interface FileUrlLike {
    protocol: string;
    pathname: string;
    hostname: string;
}
export declare function parseFileUrlString(value: string): FileUrlLike;
export declare function assertArg(url: URL | string): URL;
