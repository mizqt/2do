import json
from http.server import BaseHTTPRequestHandler
from api._bridge import get_configured_pin, verify_pin, write_json


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        write_json(self, {"pinRequired": bool(get_configured_pin())})

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(min(length, 4096)) if length > 0 else b"{}"
            body = json.loads(raw.decode("utf-8") or "{}")
            ok = verify_pin(body.get("pin", ""))
            write_json(self, {"ok": ok, "pinRequired": bool(get_configured_pin())}, status=200 if ok else 401)
        except Exception as exc:
            write_json(self, {"ok": False, "error": str(exc)}, status=400)
