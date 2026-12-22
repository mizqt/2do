import urllib.parse
from http.server import BaseHTTPRequestHandler
from api._bridge import fetch_xml_items, write_json


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        q = (params.get("q", [""])[0] or "").strip()
        lang = (params.get("lang", ["en"])[0] or "en").lower()
        if not q:
            return write_json(self, {"results": []})
        try:
            loc = "hl=id&gl=ID&ceid=ID:id" if lang == "id" else "hl=en-US&gl=US&ceid=US:en"
            rss_url = "https://news.google.com/rss/search?q=" + urllib.parse.quote(q) + "&" + loc
            results = fetch_xml_items(rss_url, limit=8, skip_reddit=True)
            write_json(self, {"query": q, "lang": lang, "results": results})
        except Exception as exc:
            write_json(self, {"query": q, "results": [], "error": str(exc)}, status=502)
