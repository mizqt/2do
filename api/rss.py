import urllib.parse
from http.server import BaseHTTPRequestHandler
from api._bridge import fetch_xml_items, is_safe_public_url, write_json


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        target = (params.get("url", [""])[0] or "").strip()
        if not is_safe_public_url(target):
            return write_json(self, {"items": [], "error": "URL must be a public http(s) RSS feed"}, status=400)
        try:
            limit = min(12, max(1, int(params.get("limit", ["6"])[0])))
            items = fetch_xml_items(target, limit=limit, skip_reddit=True)
            write_json(self, {"url": target, "items": items})
        except Exception as exc:
            write_json(self, {"items": [], "error": str(exc)}, status=502)
