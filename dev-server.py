#!/usr/bin/env python3
"""Serve the brand kit and write Save straight into drafts/ on disk."""

import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
PORT = 8765
MAX_BYTES = 20 * 1024 * 1024
ALLOWED = {
    "drafts/dec-7.html",
    "drafts/dec-7.slides.json",
    "drafts/dec-7-og.html",
    "drafts/dec-7-og.slides.json",
    "drafts/prebreach-intro.html",
    "drafts/prebreach-intro.slides.json",
    "drafts/monthly-check-in.html",
    "drafts/monthly-check-in.slides.json",
}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_POST(self):
        if self.path.split("?", 1)[0] != "/api/save-draft":
            self.send_error(404)
            return

        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > MAX_BYTES:
            self.send_error(413)
            return

        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
            rel = body["file"]
            content = body["content"]
        except (json.JSONDecodeError, KeyError, UnicodeDecodeError):
            self.send_error(400)
            return

        if rel not in ALLOWED or not isinstance(content, str):
            self.send_error(403)
            return

        target = (ROOT / rel).resolve()
        if ROOT not in target.parents:
            self.send_error(403)
            return

        target.write_text(content, encoding="utf-8")
        payload = b'{"ok":true}'
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/screenshots":
            folder = ROOT / "visual assets" / "screenshots"
            images = []
            if folder.is_dir():
                for file in sorted(folder.iterdir(), key=lambda p: p.name.lower()):
                    if not file.is_file():
                        continue
                    if file.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}:
                        continue
                    rel = file.relative_to(ROOT).as_posix()
                    encoded = "/".join(
                        quote(part, safe="") for part in rel.split("/")
                    )
                    stamp = int(file.stat().st_mtime)
                    images.append(
                        {
                            "src": f"/{encoded}?v={stamp}",
                            "path": rel,
                            "label": file.stem,
                        }
                    )
            payload = json.dumps({"images": images}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        super().do_GET()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"http://127.0.0.1:{PORT}/", flush=True)
    server.serve_forever()
