"""Бекенд сайту «Reddit Royale» — дані звіту 4_9 через JSON API.

Запуск:
    pip install -r requirements.txt
    python backend/app.py            # http://127.0.0.1:5000
"""
from __future__ import annotations

import json
import random
from functools import lru_cache
from pathlib import Path

from flask import Flask, abort, jsonify, send_from_directory

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "data" / "report_data.json"
FRONTEND = ROOT.parent / "frontend"

app = Flask(__name__, static_folder=None)
app.json.ensure_ascii = False  # кирилиця в JSON без \u-екранування


@lru_cache(maxsize=1)
def load_data() -> dict:
    """Читає дані один раз і додає обчислені поля."""
    with DATA_FILE.open(encoding="utf-8") as f:
        data = json.load(f)

    # Частка видалених дописів за сабреддитом і за типом спільноти
    by_type: dict[str, dict[str, int]] = {}
    for s in data["subreddits"]:
        removed = s["posts"] - s["not_removed"]
        s["removed"] = removed
        s["removed_share"] = round(100 * removed / s["posts"], 1)
        t = by_type.setdefault(s["type"], {"posts": 0, "removed": 0})
        t["posts"] += s["posts"]
        t["removed"] += removed
    for c in data["communities"]:
        t = by_type.get(c["key"])
        if t:
            c["removed_share"] = round(100 * t["removed"] / t["posts"], 1)
        c["share_of_records"] = round(
            100 * (c["posts"] + c["comments"]) / data["totals"]["records"], 1
        )
    return data


def ok(payload):
    resp = jsonify(payload)
    resp.headers["Cache-Control"] = "public, max-age=300"
    return resp


# ---------- API ----------

@app.get("/api/all")
def api_all():
    """Усе одразу — фронтенд робить один запит."""
    return ok(load_data())


@app.get("/api/overview")
def api_overview():
    d = load_data()
    return ok({"meta": d["meta"], "totals": d["totals"]})


@app.get("/api/communities")
def api_communities():
    d = load_data()
    return ok({"communities": d["communities"], "subreddits": d["subreddits"]})


@app.get("/api/insights")
def api_insights():
    return ok(load_data()["insights"])


@app.get("/api/insights/<int:insight_id>")
def api_insight(insight_id: int):
    for ins in load_data()["insights"]:
        if ins["id"] == insight_id:
            return ok(ins)
    abort(404, description="Такого інсайту немає")


@app.get("/api/spin")
def api_spin():
    """Ігровий автомат: випадковий інсайт + символи для трьох барабанів.

    Результат визначає сервер, як у справжньому автоматі,
    але виграш тут один — знання.
    """
    d = load_data()
    ins = random.choice(d["insights"])
    return jsonify({"reels": [ins["symbol"]] * 3, "insight": ins})


@app.get("/api/sunday")
def api_sunday():
    return ok(load_data()["sunday_ratio"])


@app.get("/api/night")
def api_night():
    d = load_data()
    return ok({"night_share": d["night_share"], "hourly": d["hourly"]})


@app.get("/api/replies")
def api_replies():
    return ok(load_data()["replies"])


@app.get("/api/overlap")
def api_overlap():
    d = load_data()
    return ok({"overlap": d["overlap"], "concentration": d["concentration"]})


@app.get("/api/harm")
def api_harm():
    return ok(load_data()["harm"])


@app.get("/api/health")
def api_health():
    return jsonify({"status": "ok"})


@app.errorhandler(404)
def not_found(err):
    return jsonify({"error": getattr(err, "description", "Не знайдено")}), 404


# ---------- Фронтенд ----------

@app.get("/")
def index():
    return send_from_directory(FRONTEND, "index.html")


@app.get("/<path:filename>")
def static_files(filename: str):
    return send_from_directory(FRONTEND, filename)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
