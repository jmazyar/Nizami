# How the app is built

The app is plain HTML, CSS and JavaScript modules, without a framework or a build step. To try it on your computer:

```sh
node assets/serve.mjs        # from the top folder, or: cd web && python3 -m http.server
```

| Folder | What is in it |
| --- | --- |
| [`web/`](../web/) | The app, as it is published |
| [`web/data/`](../web/data/) | The five books, the scenes, the picture credits and the dictionary |
| [`web/voice/`](../web/voice/) | The stories told aloud in both languages, and their lengths |
| [`web/js/words/`](../web/js/words/) | The words of the app, one file for each language |
| [`assets/tests/`](tests/) | Tests, and the script that takes the screenshots |
| [`assets/tools/`](tools/) | The code that prepares the texts, the pictures, the recordings and the page patterns ([how to use it](tools/README.md)) |

To run the tests: `cd assets && npm ci && npx playwright install chromium && npm test`.

Search engines see the app as one page, because its addresses differ only after the `#`. So the Publish workflow also makes a plain page for every story, book and section, and a sitemap of them all, with [`make.mjs`](tools/site/make.mjs). They are not kept in the repository; `web/sitemap.xml` names only the first page until then. To see them, make them in a copy of `web/`: `cp -r web /tmp/site && node assets/tools/site/make.mjs /tmp/site`.

To record the voices anew, run the **Record the voices** workflow ([more](tools/voice/README.md)).

To put the app online, run the **Publish** workflow from the Actions tab. It runs the tests and, if they pass, updates the site on GitHub Pages; a push alone starts nothing, and there are no releases or tags. Tick the box to renew the screenshots of the README too. Before the first run, set **Settings → Pages → Source** to **GitHub Actions**.
