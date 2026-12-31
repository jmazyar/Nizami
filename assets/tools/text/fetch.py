"""Downloads the text of the Khamsa and the dictionary into download/. Run once, before export.py and dictionary.py.

    python3 fetch.py

The Khamsa: Ganjoor. Dictionary: the Moein data set on Hugging Face (CC0).
"""
import json
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).parent / "download"
API = "https://api.ganjoor.net/api/ganjoor/"
MOEIN = "https://huggingface.co/datasets/Maani/MoeinPersi-Fa/resolve/main/MoeinDictionaryProcessed.jsonl"
KHAMSA = 111  # its number on Ganjoor


def load(url, tries=5):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read()
        except OSError:
            if i == tries - 1:
                raise
            time.sleep(1 + 2 * i)


def poem(number):
    data = json.loads(load(f"{API}poem/{number}?catInfo=false&rhymes=false&recitations=false&images=false&songs=false&comments=false&verseDetails=true&navigation=false"))
    return {"id": number, "title": data["title"], "url": data["fullUrl"], "verses": [{"text": v["text"], "versePosition": v["versePosition"]} for v in data["verses"]]}


def category(number):
    """A book or a part of one, with the parts inside it."""
    cat = json.loads(load(f"{API}cat/{number}?poems=true"))["cat"]
    return {"id": cat["id"], "title": cat["title"], "url": cat["fullUrl"], "poems": [p["id"] for p in cat["poems"] or []], "children": [category(c["id"]) for c in cat["children"] or []]}


def fill(cat, pool):
    cat["poems"] = list(pool.map(poem, cat["poems"]))
    print(cat["title"], len(cat["poems"]), flush=True)
    for child in cat["children"]:
        fill(child, pool)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    top = category(KHAMSA)
    with ThreadPoolExecutor(6) as pool:
        fill(top, pool)
    (OUT / "ganjoor.json").write_text(json.dumps(top, ensure_ascii=False))
    if not (OUT / "MoeinDictionaryProcessed.jsonl").exists():
        (OUT / "MoeinDictionaryProcessed.jsonl").write_bytes(load(MOEIN))
