"""Збирає статичну версію сайту без бекенду.

    python build_static.py

Створює:
  frontend/data.js      — дані для фронтенду, якщо API недоступний
  docs/index.html       — один файл з усім усередині (для GitHub Pages)
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "backend"))
from app import load_data  # noqa: E402  (ті самі обчислення, що й в API)

FRONT = ROOT / "frontend"
DOCS = ROOT / "docs"


def main() -> None:
    data = load_data()
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    data_js = f"window.REPORT_DATA = {payload};\n"
    (FRONT / "data.js").write_text(data_js, encoding="utf-8")

    html = (FRONT / "index.html").read_text(encoding="utf-8")
    css = (FRONT / "style.css").read_text(encoding="utf-8")
    js = (FRONT / "app.js").read_text(encoding="utf-8")
    safe = lambda s: s.replace("</script", "<\\/script")  # noqa: E731

    html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>\n{css}\n</style>")
    html = re.sub(r'<script src="data.js"></script>', f"<script>\n{safe(data_js)}</script>", html)
    html = re.sub(r'<script src="app.js"></script>', f"<script>\n{safe(js)}\n</script>", html)

    DOCS.mkdir(exist_ok=True)
    (DOCS / "index.html").write_text(html, encoding="utf-8")
    print("OK: frontend/data.js, docs/index.html")


if __name__ == "__main__":
    main()
