"""仅在本机运行。密钥保留在 Python 进程，浏览器只发送问答请求。"""
import os
import json
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import requests

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1:8790"
URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"


class Handler(BaseHTTPRequestHandler):
    def respond(self, code, kind, content):
        self.send_response(code)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        name = self.path.split("?")[0].lstrip("/") or "index.html"
        if name not in {"index.html","app.js","graph.js","data.js","subgraph.js","model.js","markdown.js","markdown.css"}:
            return self.send_error(404)
        kind = "text/html" if name.endswith(".html") else "text/css" if name.endswith(".css") else "text/javascript"
        self.respond(200, kind, (ROOT / name).read_bytes())

    def do_POST(self):
        if self.path != "/api/ask" or self.headers.get("Host") != HOST or self.headers.get("Origin") != "http://" + HOST:
            return self.send_error(403)
        length = int(self.headers.get("Content-Length", 0))
        if not 0 < length < 2000000:
            return self.send_error(413)
        key = os.getenv("DASHSCOPE_API_KEY")
        if not key:
            return self.send_error(503)
        try:
            body = json.loads(self.rfile.read(length))
            r = requests.post(URL, json={"model":"qwen4-35b-a3b","enable_thinking":False,"messages":body["messages"]},
                              headers={"Authorization":"Bearer "+key}, timeout=120, allow_redirects=False)
            if r.status_code != 200:
                return self.send_error(r.status_code)
            self.respond(200, "application/json", r.content)
        except (ValueError, KeyError, requests.RequestException):
            self.send_error(502)


if __name__ == "__main__":
    print("http://" + HOST)
    ThreadingHTTPServer(("127.0.0.1", 8790), Handler).serve_forever()
