"""The text of a story, cut into short pieces that are spoken one after the other.

    python3 pieces.py fa          prints the pieces of every story, as in read-fa.txt: # ID, then one line for each
"""
import json
import re
import sys
from pathlib import Path

WEB = Path(__file__).resolve().parents[3] / "web"
LONG, SHORT = 150, 28  # a longer piece is cut at a semicolon or colon when it has one; a shorter one stays with the one before


def cut(text):
    """The sentences of a paragraph. Joined with a space they are the paragraph again."""
    pieces = []
    for sentence in re.split(r"(?<=[.!?؟])\s+|(?<=[.!?؟][»”])\s+", text):
        halves = re.split(r"(?<=[;؛])\s+", sentence) if len(sentence) > LONG else [sentence]
        for piece in halves:
            if pieces and (len(piece) < SHORT or len(pieces[-1]) < SHORT) and len(pieces[-1]) + len(piece) < LONG:
                pieces[-1] += " " + piece
            else:
                pieces.append(piece)
    return pieces


def pieces_of(lang):
    """{ID: a list of pieces for each paragraph}"""
    stories = json.loads((WEB / f"data/stories/{lang}.json").read_text())
    return {id: [cut(p) for p in story[1]] for id, story in stories.items()}


if __name__ == "__main__":
    for id, paragraphs in pieces_of(sys.argv[1]).items():
        print(f"# {id}", *[c for p in paragraphs for c in p], "", sep="\n")
