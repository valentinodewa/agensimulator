"""Server dev tanpa cache: python tools/serve.py [port]  (dipakai supaya HP selalu memuat modul terbaru)."""
import http.server, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()
    def log_message(self, *a): pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
http.server.ThreadingHTTPServer(("0.0.0.0", port), NoCache).serve_forever()
