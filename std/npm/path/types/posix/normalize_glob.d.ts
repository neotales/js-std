import type { GlobOptions } from "../_common/glob_to_reg_exp.js";
export type { GlobOptions };
export declare function normalizeGlob(glob: string, options?: Pick<GlobOptions, "globstar">): string;
