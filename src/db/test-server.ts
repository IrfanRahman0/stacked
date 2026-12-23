import { createServer, type Socket } from "node:net";
import type { AddressInfo } from "node:net";
import { PGlite } from "@electric-sql/pglite";

/**
 * Lets tests reach PGlite over the network, the way the online database is
 * reached. All connections share one session, so use one at a time.
 */
export async function startTestServer() {
  const database = await PGlite.create();
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    sockets.add(socket);
    let waiting = Buffer.alloc(0);
    let started = false;
    let work = Promise.resolve();
    socket.on("error", () => {});
    socket.on("data", (data: Buffer) => {
      waiting = Buffer.concat([waiting, data]);
      for (;;) {
        // After the first message, each one starts with a letter for its kind.
        const at = started ? 1 : 0;
        if (waiting.length < at + 4) return;
        const length = at + waiting.readUInt32BE(at);
        if (waiting.length < length) return;
        const message = Uint8Array.from(waiting.subarray(0, length));
        waiting = waiting.subarray(length);
        started = true;
        if (at && message[0] === "X".charCodeAt(0)) return socket.end();
        work = work.then(async () => {
          const answer = await database.execProtocolRaw(message);
          if (!socket.destroyed) socket.write(answer);
        });
      }
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return {
    database,
    port,
    url: `postgres://postgres:not-a-real-password@127.0.0.1:${port}/postgres`,
    async stop() {
      sockets.forEach((socket) => socket.destroy());
      await new Promise((done) => server.close(done));
      await database.close();
    },
  };
}
