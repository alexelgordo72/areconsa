const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 8082;
const PUBLIC_DIR = __dirname;

http.createServer((req, res) => {
  let filePath = path.join(PUBLIC_DIR, req.url === "/" ? "gestion_operativa.html" : req.url);
  
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, "gestion_operativa.html");
  }

  const extname = path.extname(filePath);
  const MIME_TYPES = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".json": "application/json"
  };
  const contentType = MIME_TYPES[extname] || "application/octet-stream";

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end("Error interno");
    } else {
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content, "utf-8");
    }
  });
}).listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Frontend DEV corriendo en http://0.0.0.0:${PORT}/gestion_operativa.html`);
});
