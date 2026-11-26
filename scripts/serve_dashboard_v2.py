#!/usr/bin/env python3
"""
Lightweight local HTTP server for the ListenBrainz v2 Interactive Dashboard.
Serves the repository root at http://localhost:8081 and redirects '/' and
'/index.html' to '/assets/interactive/v2/index.html'.
"""

import http.server
import os
import socketserver
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PORT = int(os.environ.get("PORT", "8081"))


class DashboardV2Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            self.send_response(302)
            self.send_header("Location", "/assets/interactive/v2/index.html")
            self.end_headers()
            return
        return super().do_GET()


def main():
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), DashboardV2Handler) as httpd:
        print(
            f"ListenBrainz v2 Dashboard running at http://localhost:{PORT}/assets/interactive/v2/index.html",
            flush=True,
        )
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            sys.exit(0)


if __name__ == "__main__":
    main()
