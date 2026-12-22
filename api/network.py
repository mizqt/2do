from http.server import BaseHTTPRequestHandler
from api._bridge import write_json


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        host = self.headers.get("Host", "")
        proto = self.headers.get("X-Forwarded-Proto", "https")
        url = f"{proto}://{host}" if host else ""
        write_json(self, {
            "ok": True,
            "cloudMode": True,
            "lanUrl": url,
            "localUrl": url,
            "lanIp": host,
            "hostname": host,
        })
