"""Makes the text files of the app in web/data. Run after fetch.py, and after every change in src/.

    python3 export.py

index.json        the parts of the five books with their sections, and the scenes with the couplets that they quote
book/PART.json    the couplets of one part
stories/LANG.json the scenes in simple words
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[2] / "web/data"
PARTS = "klhsqm"  # the parts in the order of Ganjoor


def clean(text):
    text = text.translate(str.maketrans("يك", "یک")).replace("\u200f", "").replace("ـ", "")
    text = re.sub("\u200c{2,}", "\u200c", re.sub("(?<=\\s)\u200c|\u200c(?=[\\s.،؟!:»]|$)", "", text))
    text = re.sub(r"\s+([.،؛:!؟»)])", r"\1", re.sub(r"\s+", " ", text))
    text = re.sub("\u200c(?=[\u064b-\u0652])", "", text)  # a vowel sign belongs to its letter
    return re.sub(r"\s*\.{2,}\s*", " … ", text).strip()


def blocks(verses):
    """The couplets of a section as [half, half]; the few headings between them stay strings."""
    out, half = [], None
    for v in verses:
        text = clean(v["text"])
        if v["versePosition"] not in (0, 1):
            out.append(text)
        elif half is None:
            half = text
        else:
            out.append([half, text])
            half = None
    assert half is None
    return out


def titles():
    out = {}
    for line in (HERE / "src/titles.txt").read_text().splitlines():
        if line.startswith("## "):
            part = out.setdefault(line[3:].strip(), [])
        elif line.strip() and not line.startswith("#"):
            en, _, fa = line.partition(" = ")
            part.append((en.strip().replace("'", "’"), fa.strip()))
    return out


def scenes():
    for text in re.split(r"^== ", (HERE / "src/stories.txt").read_text(), flags=re.M)[1:]:
        head, body = text.split("\n", 1)
        name, part, quoted = (x.strip() for x in head.split("|"))
        fa, en, meaning = re.fullmatch(r"fa: (.+?)\nen: (.+?)\nen>: (.+?)\s*", body, re.S).groups()
        yield name, part, quoted.split(), fa.strip().split("\n"), en.strip().replace("'", "’").split("\n"), " ".join(meaning.replace("'", "’").split())


def save(path, data):
    path = DATA / path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    source = json.loads((HERE / "download/ganjoor.json").read_text())
    english = titles()
    index, text = {}, {}
    for part, category in zip(PARTS, source["children"]):
        text[part] = [blocks(p["verses"]) for p in category["poems"]]
        assert len(english[part]) == len(text[part]), part
        index[part] = []
        for poem, body, (en, fa) in zip(category["poems"], text[part], english[part]):
            fa = fa or clean(re.sub(r"^بخش\s*\d+\s*-\s*", "", poem["title"]))
            fa = re.sub(r"^\((.*)\)$", r"\1", fa)
            index[part].append([fa, en, sum(isinstance(b, list) for b in body)])
        save(f"book/{part}.json", text[part])
    couplets = {f"{p}{n + 1}": [b for b in s if isinstance(b, list)] for p in text for n, s in enumerate(text[p])}
    stories, told = [], {"fa": {}, "en": {}}
    for name, place, quoted, fa, en, meaning in scenes():
        verses = [couplets[(q := ref.split(":"))[0]][int(q[1]) - 1] for ref in quoted]
        stories.append([name, place, quoted[0].replace(":", "/p"), verses])
        told["fa"][name] = [fa[0], fa[1:]]
        told["en"][name] = [en[0], en[1:], meaning]
    save("index.json", {"parts": {p: index[p] for p in "mklhsq"}, "stories": stories})
    for lang, texts in told.items():
        save(f"stories/{lang}.json", texts)
    print(sum(map(len, index.values())), "sections,", sum(map(len, couplets.values())), "couplets,", len(stories), "scenes")
