"""Build a self-contained index.html, including offline PDF downloads."""
import base64
import json
from pathlib import Path

here = Path(__file__).resolve().parent


def image(name, mime):
    encoded = base64.b64encode((here / name).read_bytes()).decode("ascii")
    return f"data:image/{mime};base64,{encoded}"


page = (here / "src/page.html").read_text(encoding="utf-8")
data = json.loads((here / "data.json").read_text(encoding="utf-8"))
lib = (here / "vendor/pdf-lib.min.js").read_text(encoding="utf-8").split("//# sourceMappingURL=")[0]
license_text = (here / "vendor/pdf-lib-LICENSE.md").read_text(encoding="utf-8")
assert "</script" not in lib.lower()
page = page.replace("__ATLAS_SVG__", image("icon.svg", "svg+xml"))
page = page.replace("/*__PDF_LIB__*/", f"/* pdf-lib 1.17.1\n{license_text}*/\n{lib}")
page = page.replace("/*__REPORTS__*/", (here / "src/pdf.js").read_text(encoding="utf-8"))
page = page.replace("__ATLAS_PNG__", image("apple-touch-icon.png", "png"))
assert page.count("/*__DATA__*/null") == 1
blob = json.dumps(data, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
output = here / "index.html"
output.write_text(page.replace("/*__DATA__*/null", blob), encoding="utf-8")
print("index.html", output.stat().st_size, "bytes")
