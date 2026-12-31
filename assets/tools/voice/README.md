# The recordings

`speak.py` (Python 3) reads the stories aloud with a synthetic voice.

| File | What it is |
| --- | --- |
| `speak.py` | records the stories: `web/voice/LANG/ID.mp3`, and their lengths in `web/voice/LANG.json` |
| `pieces.py` | cuts the text of a story into the pieces that are spoken one after the other |
| `read-fa.txt` | the Persian pieces once more, with their vowels, for the voice only |
| `recorded.json` | which words were recorded, for finding recordings of an older text |

The workflow **Record the voices** (Actions tab, started by hand) records everything anew: four computers share the stories, and the recordings are committed to the branch in the name of whoever started it. Then run **Publish**. After a change of the voices at the top of `speak.py`, use this.

For a few stories, your own computer is enough:

```sh
python3 speak.py fa                # records in Persian what is missing or whose words have changed
python3 speak.py en horse tomb     # records these stories in English
```

When the text of a story changes, `npm test` says which recordings no longer fit. For Persian, change `read-fa.txt` too: it needs a line for each line that `python3 pieces.py fa` prints. When only the pronunciation there changes, name the story: `python3 speak.py fa ID`.
Persian writing leaves out the short vowels and the linking *-e*, and the voice guesses them wrong; so they are all written there. A few words are spelled for the ear, such as می‌گو یَد (*miguyad*), which it would read *migyad*.

It needs `pip install numpy lameenc sherpa-onnx==1.13.8`, and these archives of [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models), unpacked in `voices/` in this folder or in the folder that the variable `VOICES` names:

| Language | Archive | Voice | Licence |
| --- | --- | --- | --- |
| English | `kokoro-multi-lang-v1_0` | Michael, number 16 | [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0 |
| Persian | `matcha-tts-fa_en-khadijah` | Khadijah | [Matcha](https://huggingface.co/mah92/Khadijah-FA_EN-Matcha-TTS-Model), CC0 |

The Persian voice also needs `vocos-22khz-univ.onnx` from the release [vocoder-models](https://github.com/k2-fsa/sherpa-onnx/releases/tag/vocoder-models), put into its folder.
