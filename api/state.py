import json
from http.server import BaseHTTPRequestHandler
from api._bridge import kv_get_state, kv_set_state, verify_pin, write_json


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        pin = self.headers.get("X-Atelier-Pin", "")
        if not verify_pin(pin):
            return write_json(self, {"exists": False, "locked": True}, status=401)
        try:
            res = kv_get_state()
            if res is None:
                return write_json(self, {"exists": False, "cloudSync": False})
            write_json(self, res)
        except Exception as exc:
            write_json(self, {"exists": False, "error": str(exc)}, status=500)

    def do_POST(self):
        pin = self.headers.get("X-Atelier-Pin", "")
        if not verify_pin(pin):
            return write_json(self, {"ok": False, "locked": True}, status=401)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 14_000_000:
                return write_json(self, {"ok": False, "error": "Invalid payload size"}, status=400)
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            res = kv_set_state(data)
            write_json(self, res, status=200)
        except Exception as exc:
            write_json(self, {"ok": False, "error": str(exc)}, status=500)
