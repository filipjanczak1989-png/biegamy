"""Install real copies of the offline worker at disposable localhost origins."""

from probe import *
import hashlib, threading, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def channel(root, out):
    sha = git(root, "rev-parse", "HEAD")
    verify(root, sha)
    out.mkdir()
    manifest = json.loads(
        (root / "one/alpha/mobile/wydanie.json").read_text(encoding="utf8")
    )
    put(out / "release.json", dict(manifest, sha=sha))
    os.environ["BM_ONE_ALPHA"] = str((out / "release.json").resolve())
    panel = sp.Popen(
        [sys.executable, HERE / "centrum.py", root, sha], stdout=sp.PIPE, text=True
    )
    try:
        with tempfile.TemporaryDirectory() as home, studio(
            root, home
        ) as url, sync_playwright() as pw:

            def get(s):
                return urllib.request.urlopen(s, timeout=15).read()

            state = get(panel.stdout.readline().strip() + "/state")
            source = get(url + "one-sw.js")
            gen = re.search(rb"WYDANIE='([a-f0-9]{16})'", source)[1]
            offline = json.loads(source.split(b"PLIKI=", 1)[1].splitlines()[0])
            m = json.loads(get(url + "alpha/release"))
            if m["sha"] != sha or "/styl.css" not in m["files"] or len(offline) < 4:
                raise ValueError("Brak źródła")
            prefix = "/alpha/v/" + m["build"]
            data = {path: get(url.rstrip("/") + path) for path in offline}
            data.update(
                {
                    "/one-sw.js": source,
                    "/state": state,
                    "/": b"<title>Lab</title>",
                    "/styl.css": get(url.rstrip("/") + prefix + "/styl.css"),
                    "/panel.mjs": get(url.rstrip("/") + prefix + "/panel.mjs"),
                }
            )
            b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
            for name in ["clean", "worker", "centre", "partial"]:
                lab = data.copy()
                if name == "worker":
                    lab["/one-sw.js"] = source.replace(gen, b"0000000000000000", 1)
                if name == "centre":
                    lab["/state"] = json.dumps(
                        dict(json.loads(state), sha="0" * 40)
                    ).encode()
                if name == "partial":
                    lab["/styl.css"] = b"body{display:none}"

                class HTTP(BaseHTTPRequestHandler):
                    def log_message(self, *a):
                        pass

                    def do_GET(self):
                        if self.path not in lab:
                            return self.send_error(404)
                        self.send_response(200)
                        self.send_header(
                            "Content-Type",
                            (
                                "text/javascript"
                                if self.path.endswith(".js")
                                else "text/html"
                            ),
                        )
                        self.end_headers()
                        self.wfile.write(lab[self.path])

                server = ThreadingHTTPServer(("127.0.0.1", 0), HTTP)
                threading.Thread(target=server.serve_forever, daemon=True).start()
                try:
                    p = b.new_page()
                    base = "http://127.0.0.1:" + str(server.server_port)
                    p.goto(base)
                    caches = p.evaluate(
                        """async()=>{await navigator.serviceWorker.register('/one-sw.js');await navigator.serviceWorker.ready;return window.caches.keys()}"""
                    )
                    seen = json.loads(get(base + "/state"))["sha"]
                    matches = {
                        k: hashlib.sha256(get(base + k)).hexdigest() == m["files"][k]
                        for k in ["/styl.css", "/panel.mjs"]
                    }
                    ok = (
                        caches == ["one-bez-internetu-" + gen.decode()]
                        and seen == sha
                        and all(matches.values())
                    )
                    put(
                        out / (name + ".json"),
                        dict(
                            sha=sha,
                            seen=seen,
                            caches=caches,
                            target=gen.decode(),
                            matches=matches,
                            status="PASS" if ok else "FAIL",
                        ),
                    )
                    p.context.close()
                finally:
                    server.shutdown()
                    server.server_close()
            b.close()
    finally:
        panel.terminate()
        panel.wait()


if __name__ == "__main__":
    channel(Path(sys.argv[1]), Path(sys.argv[2]))
