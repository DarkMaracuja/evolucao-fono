"""Servidor local dos arquivos públicos da demonstração."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FILES = {"index.html": "text/html; charset=utf-8", "app.js": "text/javascript",
         "note-editor.js": "text/javascript", "config.js": "text/javascript", "cloud.js": "text/javascript",
         "style.css": "text/css", "retrato.svg": "image/svg+xml"}


class Assets(BaseHTTPRequestHandler):
    def do_GET(self):
        name = self.path.partition("?")[0].removeprefix("/") or "index.html"
        if name not in FILES:
            self.send_error(404)
            return
        data = (ROOT / name).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", FILES[name])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 3000), Assets) as server:
        print("Evolução Fono em http://127.0.0.1:3000")
        server.serve_forever()
