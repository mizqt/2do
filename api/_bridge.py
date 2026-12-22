"""
Shared pure-Python 3 stdlib backend utilities for My Atelier.
Used by Vercel Serverless Functions (api/*.py) with zero pip installs.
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

USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36 MyAtelier/3.0"
RSS_USER_AGENT = "Mozilla/5.0 MyAtelier/3.0"


def get_configured_pin() -> str:
    return (os.environ.get("ATELIER_PIN") or "").strip()


def verify_pin(candidate: str) -> bool:
    expected = get_configured_pin()
    if not expected:
        return True
    return hmac.compare_digest(str(candidate or "").strip(), expected)


def get_kv_config():
    url = (os.environ.get("KV_REST_API_URL") or os.environ.get("UPSTASH_REDIS_REST_URL") or "").strip().rstrip("/")
    token = (os.environ.get("KV_REST_API_TOKEN") or os.environ.get("UPSTASH_REDIS_REST_TOKEN") or "").strip()
    if url and token:
        return url, token
    return None, None


def kv_get_state():
    url, token = get_kv_config()
    if not url:
        return None
    req = urllib.request.Request(
        f"{url}/get/my_atelier_state_v1",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urllib.request.urlopen(req, timeout=8) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    raw = data.get("result")
    if not raw:
        return {"exists": False, "cloudSync": True}
    return {"exists": True, "cloudSync": True, "state": json.loads(raw)}


def kv_set_state(state_obj):
    url, token = get_kv_config()
    if not url:
        return {"ok": False, "cloudSync": False, "note": "Local browser save active (add Upstash/KV env vars for cloud sync)."}
    payload = json.dumps(["SET", "my_atelier_state_v1", json.dumps(state_obj, ensure_ascii=False)]).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=8) as resp:
        resp.read()
    return {"ok": True, "cloudSync": True}


def is_safe_public_url(target_url: str) -> bool:
    try:
        u = urllib.parse.urlparse(target_url)
        if u.scheme not in ("http", "https") or not u.hostname:
            return False
        host = u.hostname.lower()
        if host in ("localhost", "127.0.0.1", "::1") or host.endswith(".local"):
            return False
        for info in socket.getaddrinfo(host, None):
            ip_obj = ipaddress.ip_address(info[4][0])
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
    entries = root.findall(".//item") or root.findall(".//{http://www.w3.org/2005/Atom}entry")

    for node in entries:
        title = node.findtext("title") or node.findtext("{http://www.w3.org/2005/Atom}title") or ""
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
        pub = node.findtext("pubDate") or node.findtext("{http://www.w3.org/2005/Atom}updated") or ""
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
        items.append({"title": title, "url": link, "host": host, "snippet": snippet, "pubDate": pub.strip()})
        if len(items) >= limit:
            break
    return items


def write_json(req_handler, payload, status=200):
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req_handler.send_response(status)
    req_handler.send_header("Content-Type", "application/json; charset=utf-8")
    req_handler.send_header("Content-Length", str(len(body)))
    req_handler.send_header("Cache-Control", "no-store")
    req_handler.end_headers()
    req_handler.wfile.write(body)
