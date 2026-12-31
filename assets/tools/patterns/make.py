"""Draws the page pattern of each book, as an SVG tile that repeats: web/img/pattern/BOOK.svg.

    python3 make.py

makhzan   a garden at night: golden flowers, irises and nightingales
khosrow   roses on winding stems, and pairs of birds
layli     palms and small birds beside a river in the desert
haft      tulips in the colours of the seven domes, with birds between them
dome      the same garden in golden lines, for the section of each dome in its own colour
eskandar  a river with fish and water lilies, and cypresses beside it
line      an ornament between the parts of a page
"""
import math
from pathlib import Path

OUT = Path(__file__).resolve().parents[3] / "web/img/pattern"


def f(x):
    return f"{x:.1f}".rstrip("0").rstrip(".")


def put(x, y, body, size=1, turn=0, flip=False):
    """A drawing at a place, larger or smaller, turned, or looking the other way."""
    return f'<g transform="translate({f(x)} {f(y)}) rotate({f(turn)}) scale({f(-size) if flip else f(size)} {f(size)})">{body}</g>'


def tile(name, width, height, things, below=""):
    """Saves a tile without a ground: the frames show it on the paper, and other places give it a colour (--cloth in style.css). `things`: [(x, y, reach, drawing), …]; one that reaches over an edge is drawn again on the other side."""
    body = below
    for x, y, reach, draw in things:
        for dx in (-width, 0, width):
            for dy in (-height, 0, height):
                if -reach < x + dx < width + reach and -reach < y + dy < height + reach:
                    body += draw(x + dx, y + dy)
    (OUT / f"{name}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">{body}</svg>\n')


# ---- small drawings, each around the point 0 0 ----
def bird(body, wing, breast, line="#2a1a12"):
    return (f'<g stroke="{line}" stroke-width=".7" stroke-linejoin="round"><path fill="{wing}" d="M-8 2L-22 8-20 11-6 6Z"/>'
            f'<path fill="{body}" d="M-9 3C-8-5 0-7 4-9 5-14 14-15 15-8 15-3 12 7 2 8-4 8-8 7-9 3Z"/><path fill="{breast}" stroke="none" d="M14-5C14 1 9 7 3 7.3 7 4 9 0 9.500-4.500Z"/>'
            f'<path fill="{wing}" d="M4-3C-1-6-7-3-14 6-7 6 2 6 4-3Z"/><path fill="#e9a23a" d="M14.500-10L20-8 14.700-7Z"/></g><circle cx="11" cy="-9.300" r="1.200" fill="{line}"/><path stroke="{line}" d="M1 8v4M4 7.500v4"/>')


def blossom(petal, edge, heart, r=9, n=5):
    petals = "".join(f'<circle cx="{f(r * .6 * math.sin(2 * math.pi * i / n))}" cy="{f(-r * .6 * math.cos(2 * math.pi * i / n))}" r="{f(r * (.5 if n < 6 else .36))}"/>' for i in range(n))
    return f'<g fill="{petal}" stroke="{edge}" stroke-width=".8">{petals}</g><circle r="{f(r * .34)}" fill="{heart}"/>'


def rose(dark, middle, light):
    outer = "".join(f'<ellipse cy="-7" rx="6.500" ry="6" transform="rotate({a})"/>' for a in range(0, 360, 60))
    return (f'<g fill="{middle}" stroke="{dark}" stroke-width=".8">{outer}</g><circle r="7" fill="{light}" stroke="{dark}" stroke-width=".8"/>'
            f'<path fill="none" stroke="{dark}" stroke-width="1" stroke-linecap="round" d="M-4 1C-4-4 3-5 4-1 4 3-2 4-2 0-1-2 2-2 1.500.5"/>')


def leaf(colour, vein="none"):
    return f'<path fill="{colour}" d="M0 0C3-7 12-8 19-1 13 5 4 5 0 0Z"/><path fill="none" stroke="{vein}" stroke-width=".7" d="M1 0C7-2 12-2 17-1"/>'


def sprig(colour, vein="none", pairs=3):
    """A twig with leaves on both sides, upwards."""
    leaves = "".join(put(0, -6 - 8 * i, leaf(colour, vein), .62 - .07 * i, turn) for i in range(pairs) for turn in (-25, 205)) + put(0, -4 - 8 * pairs, leaf(colour, vein), .5, -90)
    return f'<path fill="none" stroke="{colour}" stroke-width="1.400" stroke-linecap="round" d="M0 0V{-6 - 8 * pairs}"/>{leaves}'


def bud(petal, green):
    return f'<path fill="{petal}" d="M0 0C-6-4-4-10 0-14 4-10 6-4 0 0Z"/><path fill="{green}" d="M0 2C-5 0-5-4-4-6-3-3-1-2 0-2 1-2 3-3 4-6 5-4 5 0 0 2Z"/>'


def iris(petal, light, green):
    return (f'<path fill="none" stroke="{green}" stroke-width="1.800" d="M0 6V32"/><path fill="{green}" d="M0 32C-3 22-9 18-11 10-5 14 0 20 0 32ZM0 32C2 24 7 20 10 14 6 16 0 22 0 32Z"/>'
            f'<path fill="{petal}" d="M0 5C-6 6-13 4-13 11-9 13-3 10 0 5 3 10 9 13 13 11 13 4 6 6 0 5Z"/><path fill="{light}" d="M0 5C-9 1-7-8 0-14 7-8 9 1 0 5Z"/><path fill="{petal}" d="M0 4C-3 0-3-5 0-9 3-5 3 0 0 4Z"/>')


def tulip(petal, light, green, line="#fff3d6"):
    return (f'<path fill="none" stroke="{green}" stroke-width="2" d="M0 4C1 14 0 22 0 34"/><path fill="{green}" d="M0 34C-3 24-10 20-12 8-4 14 0 22 0 34ZM0 34C3 26 9 23 12 13 5 17 0 24 0 34Z"/>'
            f'<g stroke="{line}" stroke-width=".7" stroke-linejoin="round"><path fill="{petal}" d="M0 5C-10 4-10-6-8-14-4-11-2-9 0-5 2-9 4-11 8-14 10-6 10 4 0 5Z"/><path fill="{light}" d="M0 5C-5 1-5-8 0-16 5-8 5 1 0 5Z"/></g>')


def palm():
    fronds = "".join(f'<path d="M0 0C{f(8 * s)}-9 {f(17 * s)}-7 {f(23 * s)} {y} {f(15 * s)} {f(y - 6)} {f(8 * s)}-3 0 0Z"/>' for s in (1, -1) for y in (3, 11))
    return (f'<path fill="#b9773b" d="M-2 0C-1 14-2 28-5 40H4C2 28 1 14 2 0Z"/><path stroke="#7d4a20" d="M-1.500 8h3M-2 14h4M-2 20h4M-2.500 26h5M-3 32h6"/>'
            f'<g fill="#6f9a55">{fronds}<path d="M0 0C-5-8-4-15 0-20 4-15 5-8 0 0Z"/></g><g fill="#c8502f"><circle cx="-3" cy="3" r="2.200"/><circle cx="3" cy="3" r="2.200"/><circle cy="5.500" r="2.200"/></g>')


def reeds():
    return '<g fill="none" stroke="#7fa760" stroke-width="1.600" stroke-linecap="round"><path d="M0 0C0-8-3-14-7-18M0 0C0-10 1-16 1-23M0 0C1-7 5-11 9-14"/></g><path fill="#c98a4b" d="M-.7-28h3.400v9h-3.400z"/>'


def cypress():
    return ('<path fill="#7a4b26" d="M-1.500 20h3v8h-3z"/><path fill="#2f8a57" stroke="#cfe3b4" stroke-width=".8" d="M0-30C9-14 11 4 8 16 5 22-5 22-8 16-11 4-9-14 0-30Z"/>'
            '<path fill="none" stroke="#cfe3b4" stroke-width=".8" d="M0-20V18M0-8L5-14M0-8L-5-14M0 2L7-5M0 2L-7-5M0 12L7 5M0 12L-7 5"/>')


def fish(body):
    return f'<path fill="{body}" stroke="#0b3a44" stroke-width=".7" d="M-9 0L-15-5C-14-1-14 1-15 5ZM-10 0C-5-7 6-6 11 0 6 6-5 7-10 0Z"/><circle cx="6" cy="-1" r="1.100" fill="#0b3a44"/><path fill="none" stroke="#0b3a44" stroke-width=".7" d="M2-4C0-1 0 1 2 4M-3-4C-5-1-5 1-3 4"/>'


def lily():
    return ('<path fill="#5fae7c" d="M-14 4C-10 0 10 0 14 4 9 9-9 9-14 4Z"/><g fill="#f7dfe6" stroke="#c9738f" stroke-width=".7"><path d="M0 4C-7 4-12 0-13-5-7-5-2-1 0 4ZM0 4C7 4 12 0 13-5 7-5 2-1 0 4Z"/>'
            '<path d="M0 4C-6 0-8-6-6-11-2-8 0-3 0 4ZM0 4C6 0 8-6 6-11 2-8 0-3 0 4Z"/><path d="M0 4C-4-2-4-9 0-14 4-9 4-2 0 4Z"/></g>')


def river(width, y, wave, broad, deep, middle, light):
    """A river across the tile; it goes on in the next one."""
    way = lambda d: f"M{-width / 2:g} {f(y + d)}Q{-width / 4:g} {f(y + d + wave)} 0 {f(y + d)}T{width / 2:g} {f(y + d)}T{width} {f(y + d)}T{width * 1.5:g} {f(y + d)}"
    return (f'<g fill="none"><path stroke="{light}" stroke-width="{broad + 3}" d="{way(0)}"/><path stroke="{deep}" stroke-width="{broad}" d="{way(0)}"/>'
            f'<path stroke="{middle}" stroke-width="1.500" d="{way(-broad * .28)}{way(broad * .28)}"/><path stroke="{light}" stroke-opacity=".55" stroke-width="1.100" d="{way(-2)}"/><path stroke="{middle}" stroke-opacity=".6" stroke-width="1" d="{way(3)}"/></g>')


# ---- the patterns ----
def makhzan():
    gold, green = "#e3b64c", "#5f9a86"
    stems = f'<g fill="none" stroke="{gold}" stroke-width="1.500" stroke-linecap="round"><path d="M0 34C24 14 48 52 74 34S120 14 148 34"/><path d="M0 108C24 128 48 90 74 108S120 128 148 108"/><path d="M36 33C40 46 32 52 26 48M112 33C108 46 118 52 122 46M36 109C40 96 32 90 26 94M112 109C108 96 116 90 122 95"/></g>'
    nightingale = bird("#c9a06a", "#8a5a34", "#f1d9ab")
    small = blossom("#f3d98b", "#a9741f", "#b5412f", 8, 6)
    white = blossom("#f4efe2", "#9fb0d8", "#e3b64c", 9)
    flower = iris("#7f8fe0", "#b9c2f5", green)
    tile("makhzan", 148, 148, [
        (74, 34, 14, lambda x, y: put(x, y, white, 1.1)), (0, 34, 12, lambda x, y: put(x, y, small, 1.1)), (0, 108, 14, lambda x, y: put(x, y, white, 1.1)), (74, 108, 12, lambda x, y: put(x, y, small, 1.1)),
        (38, 20, 26, lambda x, y: put(x, y, nightingale)), (112, 14, 26, lambda x, y: put(x, y, nightingale, 1, 0, True)),
        (37, 66, 40, lambda x, y: put(x, y, flower, .85)), (111, 66, 40, lambda x, y: put(x, y, flower, .85)),
        (54, 40, 20, lambda x, y: put(x, y, leaf(green), .8, 40)), (94, 40, 20, lambda x, y: put(x, y, leaf(green), .8, 140)), (20, 112, 20, lambda x, y: put(x, y, leaf(green), .8, 40)), (128, 112, 20, lambda x, y: put(x, y, leaf(green), .8, 140)),
        (54, 102, 20, lambda x, y: put(x, y, leaf(green), .8, -40)), (94, 102, 20, lambda x, y: put(x, y, leaf(green), .8, 220)),
        (26, 128, 16, lambda x, y: put(x, y, bud("#f3d98b", green), .9, 10)), (122, 130, 16, lambda x, y: put(x, y, bud("#f3d98b", green), .9, -10)),
        (74, 90, 40, lambda x, y: put(x, y, sprig(green, "#2f5f58"), 1.05)), (0, 90, 40, lambda x, y: put(x, y, sprig(green, "#2f5f58"), 1.05)), (37, 146, 36, lambda x, y: put(x, y, sprig("#c9a24a", "none", 2), .75, 20)), (111, 148, 36, lambda x, y: put(x, y, sprig("#c9a24a", "none", 2), .75, -20)),
        (74, 22, 20, lambda x, y: put(x, y, leaf(green), .7, -130)), (0, 22, 20, lambda x, y: put(x, y, leaf(green), .7, -50))], stems)


def khosrow():
    green = "#7fae7e"
    stems = '<g fill="none" stroke="#d9b566" stroke-width="1.700" stroke-linecap="round"><path d="M0 36C28 0 48 72 75 36S122 0 150 36"/><path d="M0 111C28 147 48 75 75 111S122 147 150 111"/><path d="M26 25C30 12 20 6 14 12M124 25C120 12 130 6 136 12M26 122C30 134 20 142 14 136M124 122C120 134 130 142 136 136"/></g>'
    pink, pale = rose("#7a1736", "#e2708a", "#f3a9b4"), rose("#a3455c", "#f6d3cb", "#fdeee2")
    one, two = bird("#5fa7b5", "#2f6d86", "#f2d9a5"), bird("#e3b64c", "#a9682a", "#f8ecc9")
    tile("khosrow", 150, 150, [
        (75, 36, 18, lambda x, y: put(x, y, pink, 1.15)), (0, 111, 18, lambda x, y: put(x, y, pink, 1.15)), (0, 36, 16, lambda x, y: put(x, y, pale)), (75, 111, 16, lambda x, y: put(x, y, pale)),
        (32, 74, 26, lambda x, y: put(x, y, one, 1.05)), (118, 74, 26, lambda x, y: put(x, y, two, 1.05, 0, True)),
        (40, 40, 20, lambda x, y: put(x, y, leaf(green, "#3f6b45"), .95, 55)), (110, 40, 20, lambda x, y: put(x, y, leaf(green, "#3f6b45"), .95, 125)), (40, 107, 20, lambda x, y: put(x, y, leaf(green, "#3f6b45"), .95, -55)), (110, 107, 20, lambda x, y: put(x, y, leaf(green, "#3f6b45"), .95, 235)),
        (52, 47, 20, lambda x, y: put(x, y, leaf(green, "#3f6b45"), .75, 150)), (98, 47, 20, lambda x, y: put(x, y, leaf(green, "#3f6b45"), .75, 30)),
        (50, 12, 18, lambda x, y: put(x, y, bud("#f3a9b4", green), 1, 20)), (100, 12, 18, lambda x, y: put(x, y, bud("#f3a9b4", green), 1, -20)), (75, 94, 40, lambda x, y: put(x, y, sprig(green, "#3f6b45"), 1)), (0, 92, 40, lambda x, y: put(x, y, sprig(green, "#3f6b45"), 1.05)), (0, 20, 40, lambda x, y: put(x, y, sprig(green, "#3f6b45", 2), .9)), (75, 20, 40, lambda x, y: put(x, y, sprig(green, "#3f6b45", 2), .9)), (50, 142, 8, lambda x, y: put(x, y, blossom("#f8ecc9", "#d9b566", "#b5412f", 5))), (100, 142, 8, lambda x, y: put(x, y, blossom("#f8ecc9", "#d9b566", "#b5412f", 5)))], stems)


def layli():
    dunes = '<g fill="none" stroke="#c9914f" stroke-width="1.200" stroke-linecap="round"><path d="M12 20c10-7 20-7 30 0M96 14c9-6 18-6 27 0M60 92c8-5 16-5 24 0"/></g>'
    dove = bird("#f3e6cb", "#b7a5c9", "#fff8e8")
    flower = blossom("#c8502f", "#6e2413", "#efd9ae", 6)
    tile("layli", 160, 150, [
        (34, 38, 46, lambda x, y: put(x, y, palm())), (128, 46, 46, lambda x, y: put(x, y, palm(), .8)),
        (80, 26, 26, lambda x, y: put(x, y, dove)), (30, 140, 26, lambda x, y: put(x, y, dove, .9, 0, True)),
        (62, 90, 30, lambda x, y: put(x, y, reeds())), (150, 94, 30, lambda x, y: put(x, y, reeds(), .85, 0, True)),
        (92, 72, 10, lambda x, y: put(x, y, flower)), (64, 68, 10, lambda x, y: put(x, y, flower, .8)), (100, 142, 10, lambda x, y: put(x, y, flower)), (122, 146, 10, lambda x, y: put(x, y, flower, .8)), (70, 144, 10, lambda x, y: put(x, y, flower, .7)),
        (116, 117, 16, lambda x, y: put(x, y, fish("#efa65a"), .8)), (8, 74, 30, lambda x, y: put(x, y, sprig("#7d9a4f", "#4f6a2e", 2), .9, 8)), (102, 42, 30, lambda x, y: put(x, y, sprig("#7d9a4f", "#4f6a2e", 2), .75, -8)), (56, 150, 30, lambda x, y: put(x, y, sprig("#7d9a4f", "#4f6a2e", 2), .9, -10)), (140, 150, 30, lambda x, y: put(x, y, sprig("#7d9a4f", "#4f6a2e", 2), .8, 10))], dunes + river(160, 106, 26, 24, "#2f5f9a", "#7fa9d6", "#d8e6ef"))


def haft():
    colours = [("#26232b", "#5b5566"), ("#d8a632", "#f4d878"), ("#3f8a4d", "#8cc58c"), ("#b8343a", "#ec8074"), ("#1f97a0", "#8ad8d6"), ("#a87a48", "#dcb98a"), ("#efe6cf", "#ffffff")]
    robin, blue = bird("#c9713d", "#7d4324", "#f6e2b4"), bird("#3f8fa8", "#1f5870", "#f6e2b4")
    things = []
    w, h = 7 * 40, 2 * 74
    for row in range(2):
        for i in range(7):
            petal, light = colours[(i + 3 * row) % 7]
            things.append((i * 40 + 20 * row + 10, row * 74 + 24, 40, lambda x, y, p=petal, l=light: put(x, y, tulip(p, l, "#5d7f3f", "#7a5a26"), 1.05)))
    for x, y, b, flip in ((30, 58, robin, False), (150, 58, blue, True), (230, 58, robin, True), (70, 132, blue, False), (190, 132, robin, False)):
        things.append((x, y, 26, lambda x, y, b=b, flip=flip: put(x, y, b, .9, 0, flip)))
    for x, y in ((90, 64), (124, 68), (203, 70), (30, 140), (116, 138), (266, 138)):
        things.append((x, y, 8, lambda x, y: put(x, y, blossom("#fbf3df", "#a87a48", "#b8343a", 5))))
    for x, y in ((190, 66), (270, 64), (110, 64), (10, 142), (130, 142), (250, 142)):
        things.append((x, y, 30, lambda x, y: put(x, y, sprig("#6f9150", "#4a6b31", 2), .85)))
    tile("haft", w, h, things)


def dome():
    """Only lines, so that the ground may have any colour."""
    lines = lambda body: f'<g fill="none" stroke="#c08f2e" stroke-width="1.400" stroke-linejoin="round" stroke-linecap="round">{body}</g>'
    outline = "M-9 3C-8-5 0-7 4-9 5-14 14-15 15-8 15-3 12 7 2 8-4 8-8 7-9 3ZM4-3C-1-6-7-3-14 6-7 6 2 6 4-3ZM-8 4L-22 8M14.500-10L20-8 14.700-7M1 8v4M4 7.500v4"
    flower = "M0 5C-10 4-10-6-8-14-4-11-2-9 0-5 2-9 4-11 8-14 10-6 10 4 0 5ZM0 5C-5 1-5-8 0-16 5-8 5 1 0 5M0 5V34M0 34C-3 24-10 20-12 8-4 14 0 22 0 34M0 34C3 26 9 23 12 13 5 17 0 24 0 34"
    petals = "".join(f'<circle cx="{f(4 * math.sin(a * math.pi * .4))}" cy="{f(-4 * math.cos(a * math.pi * .4))}" r="3"/>' for a in range(5))
    twig = lambda x, y: put(x, y, lines('<path d="M0 0V-22M0-4C5-10 9-9 12-7 9-3 5-2 0-4-5-10-9-9-12-7-9-3-5-2 0-4M0-12C4-17 7-16 10-14 7-11 4-10 0-12-4-17-7-16-10-14-7-11-4-10 0-12M0-20C-3-24-3-27 0-30 3-27 3-24 0-20"/>'), .85)
    tile("dome", 80, 148, [(20, 24, 40, lambda x, y: put(x, y, lines(f'<path d="{flower}"/>'))), (60, 98, 40, lambda x, y: put(x, y, lines(f'<path d="{flower}"/>'))),
                               (58, 34, 26, lambda x, y: put(x, y, lines(f'<path d="{outline}"/>'))), (20, 106, 26, lambda x, y: put(x, y, lines(f'<path d="{outline}"/>'), 1, 0, True)),
                               (58, 60, 8, lambda x, y: put(x, y, lines(petals))), (22, 134, 8, lambda x, y: put(x, y, lines(petals))), (40, 66, 26, twig), (40, 140, 26, twig)])


def eskandar():
    white = bird("#f1ede0", "#8fb3a4", "#ffffff")
    flower = blossom("#f3c95f", "#8a5a1a", "#b8343a", 6)
    tuft = '<path fill="none" stroke="#79b27f" stroke-width="1.500" stroke-linecap="round" d="M0 0C-1-5-4-8-6-9M0 0V-11M0 0C1-5 4-8 6-9"/>'
    tile("eskandar", 160, 150, [
        (24, 32, 34, lambda x, y: put(x, y, cypress())), (56, 40, 30, lambda x, y: put(x, y, cypress(), .72)), (134, 34, 34, lambda x, y: put(x, y, cypress(), .9)),
        (94, 30, 26, lambda x, y: put(x, y, white)), (76, 60, 10, lambda x, y: put(x, y, flower)), (108, 58, 10, lambda x, y: put(x, y, flower, .85)), (4, 62, 10, lambda x, y: put(x, y, flower, .85)),
        (92, 62, 12, lambda x, y: put(x, y, tuft)), (40, 74, 12, lambda x, y: put(x, y, tuft)), (150, 70, 12, lambda x, y: put(x, y, tuft)), (30, 144, 10, lambda x, y: put(x, y, flower, .85)), (100, 142, 12, lambda x, y: put(x, y, tuft)), (118, 144, 10, lambda x, y: put(x, y, flower)),
        (34, 92, 16, lambda x, y: put(x, y, fish("#f0a45a"), .95, 4)), (124, 119, 16, lambda x, y: put(x, y, fish("#e9d9a0"), .85, -8, True)), (80, 104, 18, lambda x, y: put(x, y, lily(), .85)), (56, 146, 34, lambda x, y: put(x, y, sprig("#7fb56b", "#2c6a3f"), .85, 12)), (78, 40, 34, lambda x, y: put(x, y, sprig("#7fb56b", "#2c6a3f", 2), .8, -8)), (112, 46, 34, lambda x, y: put(x, y, sprig("#7fb56b", "#2c6a3f", 2), .8, 8)), (0, 46, 34, lambda x, y: put(x, y, sprig("#7fb56b", "#2c6a3f", 2), .8)), (80, 148, 34, lambda x, y: put(x, y, sprig("#7fb56b", "#2c6a3f", 1), .85, -10))], river(160, 105, 30, 34, "#1c6f86", "#5fb0bd", "#cfe9e4"))


def line():
    green, gold = "#7a8f4a", "#b8862b"
    body = f'<g fill="none" stroke="{gold}" stroke-width="1.300" stroke-linecap="round"><path d="M10 18C40 6 70 28 106 17M230 18C200 6 170 28 134 17"/></g>'
    body += put(120, 16, rose("#7a1736", "#d9788c", "#f3b9bf"), .85) + put(82, 19, leaf(green), .7, -35) + put(158, 19, leaf(green), .7, 215) + put(60, 17, leaf(green), .6, 30) + put(180, 17, leaf(green), .6, 150)
    body += put(34, 12, blossom("#f3d98b", gold, "#b5412f", 5)) + put(206, 12, blossom("#f3d98b", gold, "#b5412f", 5))
    (OUT / "line.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="32" viewBox="0 0 240 32">{body}</svg>\n')


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for draw in (makhzan, khosrow, layli, haft, dome, eskandar, line):
        draw()
