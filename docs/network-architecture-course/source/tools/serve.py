"""Open the static course on a stable loopback origin for persistent progress."""
import os
import sys
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

site_root = Path(__file__).resolve().parents[1] / "dist"
if len(sys.argv) > 1:
    site_root = Path(sys.argv[1]).resolve()
if not (site_root / "index.html").is_file():
    raise SystemExit(f"Course index missing: {site_root}")

port = 8765
if '--test' in sys.argv[2:]:
    port = 0
handler = partial(SimpleHTTPRequestHandler, directory=site_root)
try:
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
except OSError as error:
    raise SystemExit(f"Cannot start course server on port {port}: {error}") from error

with server:
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"Course: {url}   Ctrl+C to stop.", flush=True)
    if '--test' not in sys.argv[2:] and not os.getenv('COURSE_NO_BROWSER'):
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
