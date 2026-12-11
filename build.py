"""Build the standalone offline copy with python3 -I build.py."""
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
def read(name):
    return (ROOT / name).read_text(encoding="utf-8")

def encoded(name):
    return base64.b64encode((ROOT / name).read_bytes()).decode("ascii")

def payload(name):
    return json.dumps(json.loads(read(name)), separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")

page = read("src/page.html")
parts = {
    "LOGO": read("icon.svg"),
    "ICON": encoded("icon.svg"),
    "STYLE": read("src/style.css"),
    "SCRIPT": "\n".join(read(f"src/{name}.js") for name in ("core", "fees", "market", "compare", "patient", "research", "app")),
    "BODYFONT": encoded("assets/public-sans.woff2"),
    "DISPLAYFONT": encoded("assets/plus-jakarta-sans.woff2"),
    "LICENSE": "\n".join(p.read_text() for p in sorted((ROOT / "assets").glob("*-LICENSE.txt"))),
    "DATA": payload("data.json"),
    "FEES": payload("fees.json"),
    **{key.upper(): payload(f"assets/{key}.json") for key in ("icons", "postcodes", "states")},
}
for key, value in parts.items():
    token = "%%" + key + "%%"
    assert token in page, key
    page = page.replace(token, value)
assert '<meta name="robots" content="noindex">' in page
(ROOT / "index.html").write_text(page, encoding="utf-8")
print(f"Built index.html ({len(page.encode()):,} bytes)")
