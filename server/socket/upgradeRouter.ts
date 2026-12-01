import type { Server as HttpServer, IncomingMessage } from "http";
import type { Duplex } from "stream";
import type { WebSocketServer } from "ws";

/**
 * Routes HTTP Upgrade requests matching `targetPath` to `wss` without
 * aborting handshakes for other WebSocket paths (such as Vite HMR or
 * sibling socket gateways sharing the same HTTP server).
 */
export function registerSocketUpgrade(
  httpServer: HttpServer,
  targetPath: string,
  wss: WebSocketServer,
): void {
  httpServer.on("upgrade", (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const pathname = new URL(req.url ?? "", "http://localhost").pathname;
    if (pathname !== targetPath) {
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });
}
