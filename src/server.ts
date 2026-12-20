import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { handleRequest } from "./api.ts";
import { loadConfig } from "./config.ts";

const MAX_BODY_BYTES = 64 * 1024;

export function startServer(port: number = loadConfig().port) {
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      let body: unknown;
      const raw = Buffer.concat(chunks).toString("utf8");
      if (raw.length > 0) {
        try {
          body = JSON.parse(raw);
        } catch (error) {
          console.log("invalid JSON body:", raw.slice(0, 80));
          res.writeHead(400, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: "invalid JSON body" }));
          return;
        }
      }
      const result = handleRequest({ method: req.method ?? "GET", path: req.url ?? "/", body });
      res.writeHead(result.status, { "content-type": "application/json" });
      res.end(JSON.stringify(result.body));
    });
  });

  server.listen(port, () => {
    console.log(`nightshift-target API listening on http://127.0.0.1:${port}`);
  });
  return server;
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  startServer();
}
