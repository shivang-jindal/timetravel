import { createServer, type Server } from "node:http";

export interface ServeOptions {
  port?: number;
  host?: string;
}

export interface ServeHandle {
  url: string;
  port: number;
  close: () => Promise<void>;
}

/** Serve one already-generated HTML page. No framework, no files, no dependencies. */
export async function serveHtml(html: string, options: ServeOptions = {}): Promise<ServeHandle> {
  const host = options.host ?? "127.0.0.1";
  const port = options.port ?? 4317;
  const body = Buffer.from(html, "utf8");

  const server: Server = createServer((request, response) => {
    const url = request.url ?? "/";
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { "content-type": "text/plain; charset=utf-8", allow: "GET, HEAD" });
      response.end("method not allowed\n");
      return;
    }
    if (url === "/" || url.startsWith("/?")) {
      response.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "content-length": body.length,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : body);
      return;
    }
    if (url === "/favicon.ico") {
      response.writeHead(204);
      response.end();
      return;
    }
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("not found\n");
  });

  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => reject(error);
    server.once("error", onError);
    server.listen(port, host, () => {
      server.removeListener("error", onError);
      resolve();
    });
  });

  const address = server.address();
  const actualPort = typeof address === "object" && address ? address.port : port;

  return {
    url: `http://${host}:${actualPort}/`,
    port: actualPort,
    close: () => new Promise<void>((resolve, reject) => {
      if (!server.listening) {
        resolve();
        return;
      }
      server.close((error) => (error ? reject(error) : resolve()));
    }),
  };
}
