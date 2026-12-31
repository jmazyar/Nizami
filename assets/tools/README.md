# Tools

These make the data, the pictures and the recordings of the app, and the pages for search engines. The app itself does not need them: their results are in `web/`.

## Texts (`text/`)

Python 3, nothing else to install.

```sh
cd assets/tools/text
python3 fetch.py             # downloads the sources to download/ (not kept in the repository)
python3 export.py            # web/data/index.json, book/ and stories/
python3 dictionary.py        # web/data/dictionary.json and moein.json; with --missing it lists the words without a meaning
```

- `src/titles.txt` has the English titles of the sections, and `src/stories.txt` the scenes in both languages. After a change, run `export.py`.
- `src/glossary.txt`, `src/entries.txt` and `src/names.txt` have the words and names that the Moein dictionary lacks, and say which of its entries fit. After a change, run `dictionary.py`.

## Pictures (`pictures/`)

`pages.json` says for every picture which page on Wikimedia Commons or a museum site it is from, which part of it is shown, and its credit. To add one for a scene that has none, add a recipe there and run `python3 make.py NAME` (needs Pillow). Then add the name to `PICTURES` in `web/sw.js`.

## Recordings (`voice/`)

The stories are told aloud by a synthetic voice, in Persian and English. [How they are recorded](voice/README.md).

## Pages for search engines (`site/`)

`node assets/tools/site/make.mjs FOLDER` writes a plain page for every story, book and section, and the sitemap, into a copy of `web/`. The Publish workflow does it with each new version.

## Fonts

The two Persian fonts in `web/fonts/` have only the letters, vowel marks and digits that Persian and Arabic text needs, so that they load faster. They were cut with `pyftsubset` of fonttools and `--layout-features='*'`.

## Page patterns and icons (`patterns/`)

`python3 make.py` draws the pattern of each book as an SVG tile in `web/img/pattern/`. The icons use the same drawings, and are made with the browser of the tests:

```sh
cd assets && npm ci && npx playwright install chromium && node tools/patterns/icons.mjs
```
