import { globals, vaelProcCurrent } from "./_globals.ts";

const vaelPpid = vaelProcCurrent()?.ppid;

/**
 * The parent process ID of the current process. Hosts without a parent process
 * identifier, including browsers and QuickJS-ng, report 0.
 */
export const ppid: number = typeof vaelPpid === "number"
  ? vaelPpid
  : globals.Deno?.ppid ?? globals.process?.ppid ?? globals.tjs?.ppid ?? 0;
