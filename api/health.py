from http.server import BaseHTTPRequestHandler
from api._bridge import get_configured_pin, get_kv_config, write_json


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        kv_url, _ = get_kv_config()
        write_json(self, {
            "ok": True,
            "bridge": "atelier-vercel-3.0",
            "cloudMode": True,
            "diskSave": False,
            "cloudSync": bool(kv_url),
            "pinRequired": bool(get_configured_pin()),
        })
