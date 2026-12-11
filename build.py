"""Build index.html: src/page.html with data.json embedded, so the page works offline.
Run: python3 -I build.py
"""
import json
import os

here = os.path.dirname(os.path.abspath(__file__))
page = open(os.path.join(here, "src", "page.html"), encoding="utf-8").read()
data = json.load(open(os.path.join(here, "data.json"), encoding="utf-8"))
blob = json.dumps(data, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
assert page.count("/*__DATA__*/null") == 1
open(os.path.join(here, "index.html"), "w", encoding="utf-8").write(page.replace("/*__DATA__*/null", blob))
print("index.html", os.path.getsize(os.path.join(here, "index.html")), "bytes")
