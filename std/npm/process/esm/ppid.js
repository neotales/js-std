import "./_dnt.polyfills.js";
import { globals, vaelProcCurrent } from "./_globals.js";
const vaelPpid = vaelProcCurrent()?.ppid;
/**
 * The parent process ID of the current process. Hosts without a parent process
 * identifier, including browsers and QuickJS-ng, report 0.
 */
export const ppid = typeof vaelPpid === "number"
    ? vaelPpid
    : globals.Deno?.ppid ?? globals.process?.ppid ?? globals.tjs?.ppid ?? 0;
