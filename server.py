"""
My Atelier — Local Static Server + Web Search, RSS & Ad-Free Reader Bridge
Pure Python 3 standard library (zero pip installs required).
Run: python server.py (or double-click Start My Atelier.bat)
"""

import hmac
import html
import ipaddress
import json
import os
import re
import socket
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8765"))
HOST = "0.0.0.0"
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(ROOT_DIR, "atelier-data.json")
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36 MyAtelier/3.0"
RSS_USER_AGENT = "Mozilla/5.0 MyAtelier/3.0"


def get_configured_pin() -> str:
    return (os.environ.get("ATELIER_PIN") or "").strip()


def verify_pin(candidate: str) -> bool:
    expected = get_configured_pin()
    if not expected:
        return True
    return hmac.compare_digest(str(candidate or "").strip(), expected)


def get_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
        finally:
            s.close()
    except Exception:
        return "127.0.0.1"


def is_safe_public_url(target_url: str) -> bool:
    try:
        u = urllib.parse.urlparse(target_url)
        if u.scheme not in ("http", "https") or not u.hostname:
            return False
        host = u.hostname.lower()
        if host in ("localhost", "127.0.0.1", "::1") or host.endswith(".local"):
            return False
        # Resolve IP and reject private/loopback/link-local addresses
        for info in socket.getaddrinfo(host, None):
            ip_str = info[4][0]
            ip_obj = ipaddress.ip_address(ip_str)
            if ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_reserved:
                return False
        return True
    except Exception:
        return False


def strip_html(text: str) -> str:
    if not text:
        return ""
    cleaned = re.sub(r"<[^>]+>", " ", text)
    cleaned = html.unescape(cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


class ArticleExtractor(HTMLParser):
    """Lightweight stdlib HTML-to-readable-paragraphs extractor."""
    SKIP_TAGS = {"script", "style", "noscript", "svg", "nav", "footer", "header", "aside", "form", "button", "iframe"}
    BLOCK_TAGS = {"p", "h1", "h2", "h3", "li", "blockquote"}

    def __init__(self):
        super().__init__()
        self.skip_depth = 0
        self.in_title = False
        self.title_chunks = []
        self.current_tag = None
        self.buf = []
        self.blocks = []

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        if t in self.SKIP_TAGS:
            self.skip_depth += 1
            return
        if self.skip_depth > 0:
            return
        if t == "title":
            self.in_title = True
        elif t in self.BLOCK_TAGS:
            self.flush()
            self.current_tag = t

    def handle_endtag(self, tag):
        t = tag.lower()
        if t in self.SKIP_TAGS:
            self.skip_depth = max(0, self.skip_depth - 1)
            return
        if self.skip_depth > 0:
            return
        if t == "title":
            self.in_title = False
        elif t == self.current_tag:
            self.flush()
            self.current_tag = None

    def handle_data(self, data):
        if self.skip_depth > 0:
            return
        if self.in_title:
            self.title_chunks.append(data)
        elif self.current_tag:
            self.buf.append(data)

    def flush(self):
        if not self.buf:
            return
        txt = re.sub(r"\s+", " ", html.unescape("".join(self.buf))).strip()
        self.buf = []
        if not txt:
            return
        tag = self.current_tag
        if tag in ("h1", "h2", "h3") and 4 <= len(txt) <= 140:
            self.blocks.append({"type": "heading", "text": txt})
        elif tag == "blockquote" and len(txt) >= 30:
            self.blocks.append({"type": "quote", "text": txt})
        elif tag == "li" and 35 <= len(txt) <= 450:
            self.blocks.append({"type": "bullet", "text": txt})
        elif tag == "p" and len(txt) >= 40:
            # Skip common cookie/subscribe boilerplate lines
            low = txt.lower()
            if any(k in low for k in ("cookie", "subscribe to continue", "sign in to", "all rights reserved", "accept all")):
                return
            self.blocks.append({"type": "p", "text": txt})


def extract_readable_article(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml"})
    with urllib.request.urlopen(req, timeout=10) as resp:
        final_url = resp.geturl()
        raw = resp.read(1_500_000)
    text = raw.decode("utf-8", errors="ignore")
    parser = ArticleExtractor()
    parser.feed(text)
    parser.flush()
    title = re.sub(r"\s+", " ", html.unescape("".join(parser.title_chunks))).strip()
    # Deduplicate consecutive identical blocks and limit length cleanly
    clean_blocks = []
    seen = set()
    for b in parser.blocks:
        key = b["text"][:80].lower()
        if key in seen:
            continue
        seen.add(key)
        clean_blocks.append(b)
        if len(clean_blocks) >= 28:
            break
    host = urllib.parse.urlparse(final_url).netloc.lower().removeprefix("www.")
    return {"title": title or host, "url": final_url, "host": host, "blocks": clean_blocks}


def fetch_xml_items(url: str, limit: int = 10, skip_reddit: bool = False):
    req = urllib.request.Request(url, headers={"User-Agent": RSS_USER_AGENT})
    with urllib.request.urlopen(req, timeout=8) as resp:
        raw = resp.read()
    root = ET.fromstring(raw)
    items = []

    entries = root.findall(".//item")
    if not entries:
        entries = root.findall(".//{http://www.w3.org/2005/Atom}entry")

    for node in entries:
        title = (
            node.findtext("title")
            or node.findtext("{http://www.w3.org/2005/Atom}title")
            or ""
        )
        link = node.findtext("link") or ""
        if not link:
            link_el = node.find("{http://www.w3.org/2005/Atom}link")
            if link_el is not None:
                link = link_el.attrib.get("href", "")
        desc = (
            node.findtext("description")
            or node.findtext("{http://www.w3.org/2005/Atom}summary")
            or node.findtext("{http://purl.org/rss/1.0/modules/content/}encoded")
            or ""
        )
        pub = (
            node.findtext("pubDate")
            or node.findtext("{http://www.w3.org/2005/Atom}updated")
            or ""
        )
        source_el = node.find("source")
        source_name = strip_html(source_el.text) if source_el is not None and source_el.text else ""

        title = strip_html(title)
        link = link.strip()
        if not title or not link:
            continue
        host = source_name or urllib.parse.urlparse(link).netloc.lower().removeprefix("www.")
        if skip_reddit and ("reddit.com" in link.lower() or host.lower() == "reddit"):
            continue

        snippet = strip_html(desc)
        if snippet.lower().startswith(title.lower()[:35]):
            snippet = ""
        if len(snippet) > 220:
            snippet = snippet[:217].rstrip() + "…"

        items.append({
            "title": title,
            "url": link,
            "host": host,
            "snippet": snippet,
            "pubDate": pub.strip(),
        })
        if len(items) >= limit:
            break
    return items


class AtelierHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)

        if parsed.path == "/api/health":
            lan_ip = get_lan_ip()
            return self.send_json({
                "ok": True,
                "bridge": "atelier-python-3.0",
                "diskSave": True,
                "lanMode": True,
                "pinRequired": bool(get_configured_pin()),
                "lanIp": lan_ip,
                "lanUrl": f"http://{lan_ip}:{PORT}"
            })

        if parsed.path == "/api/auth":
            return self.send_json({"pinRequired": bool(get_configured_pin())})

        if parsed.path == "/api/network":
            lan_ip = get_lan_ip()
            hostname = socket.gethostname()
            return self.send_json({
                "ok": True,
                "port": PORT,
                "lanIp": lan_ip,
                "lanUrl": f"http://{lan_ip}:{PORT}",
                "localUrl": f"http://localhost:{PORT}",
                "hostname": hostname
            })

        if parsed.path == "/api/state":
            if not verify_pin(self.headers.get("X-Atelier-Pin", "")):
                return self.send_json({"exists": False, "locked": True}, status=401)
            if not os.path.exists(DATA_FILE):
                return self.send_json({"exists": False})
            try:
                with open(DATA_FILE, "r", encoding="utf-8") as f:
                    saved = json.load(f)
                return self.send_json({"exists": True, "state": saved})
            except Exception as exc:
                return self.send_json({"exists": False, "error": str(exc)}, status=500)

        if parsed.path == "/api/websearch":
            q = (params.get("q", [""])[0] or "").strip()
            lang = (params.get("lang", ["en"])[0] or "en").lower()
            if not q:
                return self.send_json({"results": []})
            try:
                loc = "hl=id&gl=ID&ceid=ID:id" if lang == "id" else "hl=en-US&gl=US&ceid=US:en"
                rss_url = "https://news.google.com/rss/search?q=" + urllib.parse.quote(q) + "&" + loc
                results = fetch_xml_items(rss_url, limit=8, skip_reddit=True)
                return self.send_json({"query": q, "lang": lang, "results": results})
            except Exception as exc:
                return self.send_json({"query": q, "results": [], "error": str(exc)}, status=502)

        if parsed.path == "/api/rss":
            target = (params.get("url", [""])[0] or "").strip()
            if not is_safe_public_url(target):
                return self.send_json({"items": [], "error": "URL must be a public http(s) RSS feed"}, status=400)
            try:
                limit = min(12, max(1, int(params.get("limit", ["6"])[0])))
                items = fetch_xml_items(target, limit=limit, skip_reddit=True)
                return self.send_json({"url": target, "items": items})
            except Exception as exc:
                return self.send_json({"items": [], "error": str(exc)}, status=502)

        if parsed.path == "/api/read":
            target = (params.get("url", [""])[0] or "").strip()
            if not is_safe_public_url(target):
                return self.send_json({"error": "Invalid or private URL"}, status=400)
            try:
                article = extract_readable_article(target)
                return self.send_json(article)
            except Exception as exc:
                return self.send_json({"error": str(exc), "blocks": []}, status=502)

        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/auth":
            try:
                length = int(self.headers.get("Content-Length", "0"))
                raw = self.rfile.read(min(length, 4096)) if length > 0 else b"{}"
                body = json.loads(raw.decode("utf-8") or "{}")
                ok = verify_pin(body.get("pin", ""))
                return self.send_json({"ok": ok, "pinRequired": bool(get_configured_pin())}, status=200 if ok else 401)
            except Exception as exc:
                return self.send_json({"ok": False, "error": str(exc)}, status=400)
        if parsed.path == "/api/state":
            if not verify_pin(self.headers.get("X-Atelier-Pin", "")):
                return self.send_json({"ok": False, "locked": True}, status=401)
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length <= 0 or length > 14_000_000:
                    return self.send_json({"ok": False, "error": "Invalid payload size"}, status=400)
                raw = self.rfile.read(length)
                data = json.loads(raw.decode("utf-8"))
                tmp_path = DATA_FILE + ".tmp"
                with open(tmp_path, "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False, indent=2)
                os.replace(tmp_path, DATA_FILE)
                return self.send_json({"ok": True})
            except Exception as exc:
                return self.send_json({"ok": False, "error": str(exc)}, status=500)
        return self.send_json({"error": "Not found"}, status=404)

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    lan_ip = get_lan_ip()
    server = ThreadingHTTPServer((HOST, PORT), AtelierHandler)
    print(f"My Atelier server running on:")
    print(f"  PC:    http://localhost:{PORT}")
    print(f"  Phone: http://{lan_ip}:{PORT} (same Wi-Fi)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
