import { createNodeStdinReader } from "./internal/node_stdin.ts";
import type { StdReader, StdWriter } from "./_core.ts";

type NodeProcessLike = {
  stdin: { fd: number };
  stdout: { fd: number; write(chunk: Uint8Array, cb: (error: Error | null) => void): boolean };
  stderr: { fd: number; write(chunk: Uint8Array, cb: (error: Error | null) => void): boolean };
};
type NodeFsLike = {
  writeSync(fd: number, chunk: Uint8Array): number;
  read?: (...args: unknown[]) => void;
  readSync?: (...args: unknown[]) => number;
};
type NodeTtyLike = {
  isatty(fd: number): boolean;
};

/** Creates fd-backed stdio for a bound Node-compatible process object. */
export function createNodeStreams(
  proc: NodeProcessLike,
  fs: NodeFsLike,
  tty: NodeTtyLike,
): { stdin: StdReader; stdout: StdWriter; stderr: StdWriter } {
  const makeWriter = (
    stream: NodeProcessLike["stdout"] | NodeProcessLike["stderr"],
    fd: number,
  ): StdWriter => ({
    write(chunk: Uint8Array): Promise<number> {
      const bytes = chunk as Uint8Array;
      return new Promise<number>((resolve, reject) => {
        stream.write(bytes, (err: Error | null) => {
          if (err) reject(err);
          else resolve(bytes.length);
        });
      });
    },
    writeSync(chunk: Uint8Array): number {
      return fs.writeSync(fd, chunk as Uint8Array);
    },
    isTerm(): boolean {
      return tty.isatty(fd);
    },
    close(): void {},
  });

  const stdout: StdWriter = makeWriter(proc.stdout, proc.stdout.fd);
  const stderr: StdWriter = makeWriter(proc.stderr, proc.stderr.fd);
  let stdin: StdReader;
  if (typeof fs.read === "function" && typeof fs.readSync === "function") {
    stdin = createNodeStdinReader(
      proc.stdin.fd,
      fs.read.bind(fs) as Parameters<typeof createNodeStdinReader>[1],
      fs.readSync.bind(fs) as Parameters<typeof createNodeStdinReader>[2],
      tty.isatty.bind(tty),
    );
  } else {
    const unsupported = (): never => {
      throw new Error("synchronous and asynchronous stdin reads are unavailable in this host");
    };
    stdin = {
      read: async () => unsupported(),
      readSync: () => unsupported(),
      isTerm: () => false,
      close(): void {},
    };
  }
  return { stdin, stdout, stderr };
}
