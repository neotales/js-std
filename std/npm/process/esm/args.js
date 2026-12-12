import "./_dnt.polyfills.js";
import { runtimeArgs } from "./_globals.js";
const a = runtimeArgs();
/**
 * The current process arguments. The arguments do not include the
 * executable path or the script path.
 * @example
 * ```typescript
 * import { args } from '@neotales/process/args';
 *
 * console.log(args);
 * ```
 */
export const args = a;
