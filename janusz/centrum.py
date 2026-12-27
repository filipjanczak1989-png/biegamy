"""Loopback-only bridge. The checkout and expected SHA are fixed by the operator."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import secrets, threading, mimetypes
from runner import *


def serve(root, sha, port=0, base=HERE / "runs"):
    verify(root, sha)
    token = secrets.token_urlsafe(24)
    lock = threading.Lock()
    base = base.resolve()
    base.mkdir(exist_ok=True, parents=True)

    def start(mode):
        try:
            batch(root, base, sha, mode)
        finally:
            lock.release()

    class HTTP(BaseHTTPRequestHandler):
        def answer(self, mime, data, code=200):
            self.send_response(code)
            self.send_header("Content-Type", mime)
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.headers.get("Host") != host:
                return self.send_error(403)
            if self.path == "/":
                return self.answer(
                    "text/html; charset=utf-8",
                    (HERE / "panel.html")
                    .read_bytes()
                    .replace(b"__TOKEN__", token.encode()),
                )
            if self.path == "/state":
                data = []
                for path in sorted(
                    base.glob("*/run.json"),
                    key=lambda p: p.stat().st_mtime,
                    reverse=True,
                )[:30]:
                    d = read(path)
                    if not d:
                        continue
                    d["id"] = path.parent.name
                    age = time.time() - d.get("pulse", 0)
                    d["age"] = int(age)
                    if d["status"] == "RUNNING" and age > 15:
                        d["status"] = "INCOMPLETE"
                    elif age > 86400:
                        d["status"] = "STALE"
                    elif d["status"] in ["PASS", "APPROVE WITH CONDITIONS"]:
                        d["status"] = gate(path.parent, d["sha"])
                    data.append(d)
                return self.answer(
                    "application/json",
                    json.dumps(dict(sha=sha, busy=lock.locked(), runs=data)).encode(),
                )
            if self.path.startswith("/proof/"):
                from urllib.parse import unquote

                p = (base / unquote(self.path[7:])).resolve()
                if (
                    p.is_relative_to(base)
                    and p.is_file()
                    and p.suffix in (".json", ".png", ".webm", ".log", ".jsonl")
                ):
                    return self.answer(
                        mimetypes.guess_type(p.name)[0] or "text/plain", p.read_bytes()
                    )
            self.send_error(404)

        def do_POST(self):
            mode = self.path.removeprefix("/start/")
            if (
                self.headers.get("Host") != host
                or self.headers.get("Origin") != "http://" + host
                or self.headers.get("X-Janusz") != token
                or mode not in MODES
            ):
                return self.send_error(403)
            if not lock.acquire(False):
                return self.send_error(409)
            threading.Thread(target=start, args=(mode,)).start()
            self.answer("text/plain", b"OK", 202)

    server = ThreadingHTTPServer(("127.0.0.1", port), HTTP)
    host = "127.0.0.1:" + str(server.server_port)
    print("http://" + host, flush=True)
    try:
        server.serve_forever()
    finally:
        server.server_close()


if __name__ == "__main__":
    serve(
        Path(sys.argv[1]).resolve(),
        sys.argv[2],
        int(sys.argv[3]) if len(sys.argv) > 3 else 0,
    )
