import { createNodeStdinReader } from "./internal/node_stdin.js";
/** Creates fd-backed stdio for a bound Node-compatible process object. */
export function createNodeStreams(proc, fs, tty) {
    const makeWriter = (stream, fd) => ({
        write(chunk) {
            const bytes = chunk;
            return new Promise((resolve, reject) => {
                stream.write(bytes, (err) => {
                    if (err)
                        reject(err);
                    else
                        resolve(bytes.length);
                });
            });
        },
        writeSync(chunk) {
            return fs.writeSync(fd, chunk);
        },
        isTerm() {
            return tty.isatty(fd);
        },
        close() { },
    });
    const stdout = makeWriter(proc.stdout, proc.stdout.fd);
    const stderr = makeWriter(proc.stderr, proc.stderr.fd);
    let stdin;
    if (typeof fs.read === "function" && typeof fs.readSync === "function") {
        stdin = createNodeStdinReader(proc.stdin.fd, fs.read.bind(fs), fs.readSync.bind(fs), tty.isatty.bind(tty));
    }
    else {
        const unsupported = () => {
            throw new Error("synchronous and asynchronous stdin reads are unavailable in this host");
        };
        stdin = {
            read: async () => unsupported(),
            readSync: () => unsupported(),
            isTerm: () => false,
            close() { },
        };
    }
    return { stdin, stdout, stderr };
}
