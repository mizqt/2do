import urllib.parse
from http.server import BaseHTTPRequestHandler
from api._bridge import extract_readable_article, is_safe_public_url, write_json


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        target = (params.get("url", [""])[0] or "").strip()
        if not is_safe_public_url(target):
            return write_json(self, {"error": "Invalid or private URL", "blocks": []}, status=400)
        try:
            write_json(self, extract_readable_article(target))
        except Exception as exc:
            write_json(self, {"error": str(exc), "blocks": []}, status=502)
