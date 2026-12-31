"""Makes the pictures of the scenes from pages of old manuscripts on Wikimedia Commons, and a few from the site of a museum.

    python3 make.py                 all pictures that are missing (downloads the pages the first time, one by one)
    python3 make.py horse tomb      only these

pages.json is the recipe of every picture: the file on Commons, the part of the page that is shown (left, top, right, bottom,
as parts of its width and height) and its credit. Only pages in the public domain or CC0; they are cropped, nothing is painted over.
ID is the picture that stands for a scene; ID-2, ID-3 … are other paintings of it, by other masters or of other moments.
Saves web/img/story/ID.webp and ID-small.webp (the others in web/img/more/), and the credits in web/data/pictures.json. Needs Pillow.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[2] / "web"
PAGES = HERE / "download"
LARGE, SMALL = (1100, 1400), 420  # the most width and height of a picture, and the width of the small one


SIZES = (960, 1280, 1920)  # widths that Commons keeps ready (https://w.wiki/GHai): it asks tools to use these


def page(recipe):
    """The page from Commons, downloaded once, in the largest of the ready sizes that it has."""
    direct = recipe["file"].startswith("https://")  # a museum's own picture
    file = PAGES / (re.sub(r"[^\w.-]", "_", recipe["file"])[-150:] if direct else recipe["file"].replace("/", "_").replace("?", "_"))
    if not file.exists():
        width = max(w for w in SIZES if w < recipe["width"])
        address = recipe["file"] if direct else "https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(recipe["file"].replace(" ", "_")) + f"?width={width}"
        file.write_bytes(urllib.request.urlopen(urllib.request.Request(address, headers={"User-Agent": "manuscript-pictures/1.0"}), timeout=60).read())
        time.sleep(3)
    return Image.open(file).convert("RGB")


def scene(name):
    return re.sub(r"-\d+$", "", name)


def place(name, small=""):
    return WEB / "img" / ("story" if scene(name) == name else "more") / f"{name}{small}.webp"


def make(name, recipe):
    whole = page(recipe)
    left, top, right, bottom = recipe["crop"]
    picture = whole.crop((round(left * whole.width), round(top * whole.height), round(right * whole.width), round(bottom * whole.height)))
    picture.thumbnail(LARGE, Image.LANCZOS)
    picture.save(place(name), quality=80, method=6)
    small = picture.resize((SMALL, round(SMALL * picture.height / picture.width)), Image.LANCZOS)
    small.save(place(name, "-small"), quality=76, method=6)
    return picture.size


if __name__ == "__main__":
    PAGES.mkdir(exist_ok=True)
    for folder in ("story", "more"):
        (WEB / "img" / folder).mkdir(parents=True, exist_ok=True)
    recipes = json.loads((HERE / "pages.json").read_text())
    for name in sys.argv[1:] or [n for n in recipes if not place(n).exists()]:
        try:
            print(name, *make(name, recipes[name]), flush=True)
        except Exception as error:  # the others are still made
            print(name, "FAILED", error, flush=True)
    credits = {}
    for name, r in recipes.items():
        file = place(name)
        if file.exists():
            credits[name] = {**({} if scene(name) == name else {"of": scene(name)}), "title": r.get("title") or Path(r["file"]).stem, "date": r["date"], "place": r["place"], "licence": r["licence"], "url": r["url"], "size": Image.open(file).size}
    (WEB / "data/pictures.json").write_text(json.dumps(credits, ensure_ascii=False, separators=(",", ":")))
