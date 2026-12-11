import { readFile, realpath } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const publicFolders = new Set(["assets", "css", "js", "vendor"]);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function isPublic(path) {
  return path === "index.html" || publicFolders.has(path.split(sep)[0]);
}

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  try {
    const path = resolve(root, pathname === "/" ? "index.html" : "." + pathname);
    if (!isPublic(relative(root, path))) {
      response.writeHead(404).end();
      return;
    }
    const file = await realpath(path);
    if (!isPublic(relative(root, file))) {
      response.writeHead(404).end();
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, {
      "Content-Type": types[extname(file)] ?? "application/octet-stream",
      "Content-Length": body.length,
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    const missing = ["ENOENT", "ENOTDIR", "EISDIR", "ERR_INVALID_ARG_VALUE"].includes(error.code);
    response.writeHead(missing ? 404 : 500).end();
  }
});

const port = Number(process.env.PORT || 3000);
server.listen(port, "127.0.0.1", () => {
  console.log(`잔광  http://127.0.0.1:${server.address().port}/`);
});
