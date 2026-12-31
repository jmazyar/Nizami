"""python3 speak.py LANG [ID…]   records the stories with a synthetic voice, on this computer (README.md in this folder).
Without an ID: every story that has no recording yet, or whose words have changed.
python3 speak.py part N OF         records part N of OF (1 … OF) of all stories in both languages anew, on all processors
python3 speak.py join FOLDER       puts such parts, one in each folder there, together (both for the workflow "Record the voices")

Writes web/voice/LANG/ID.mp3, its length in seconds in web/voice/LANG.json, and in recorded.json here which words were recorded."""
import fcntl
import hashlib
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

from pieces import pieces_of  # numpy, lameenc and sherpa-onnx are imported where they are used: "join" does without them

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[2] / "web"
MODELS = Path(os.environ.get("VOICES", HERE / "voices"))
MARKS = HERE / "recorded.json"
RATE = 24000
BEFORE, GAP, REST, AFTER = .4, .45, 1.1, .8  # silence before the first words, after a piece, after a paragraph, and at the end, in seconds
VOICES = {  # model, number of the speaker, speed
    "en": ("kokoro-multi-lang-v1_0", 16, .92),
    "fa": ("matcha-tts-fa_en-khadijah", 0, 1),
}
WORK = {"en": 6, "fa": 1}  # how long a voice needs for the same text, compared with the other


def load(name):
    import sherpa_onnx as sherpa
    at = MODELS / name
    files = lambda *names: ",".join(str(at / n) for n in names)
    if name.startswith("kokoro"):
        model = dict(kokoro=sherpa.OfflineTtsKokoroModelConfig(model=files("model.onnx"), voices=files("voices.bin"), tokens=files("tokens.txt"), data_dir=files("espeak-ng-data"),
                                                               lexicon=files("lexicon-gb-en.txt")))
    else:
        model = dict(matcha=sherpa.OfflineTtsMatchaModelConfig(acoustic_model=files("model.onnx"), vocoder=files("vocos-22khz-univ.onnx"), tokens=files("tokens.txt"), data_dir=files("espeak-ng-data")))
    return sherpa.OfflineTts(sherpa.OfflineTtsConfig(model=sherpa.OfflineTtsModelConfig(num_threads=int(os.environ.get("THREADS", 2)), **model)))


def say(voice, text, speaker, speed):
    """The spoken text at RATE, without the silence around it and equally loud each time."""
    import numpy as np
    sound = voice.generate(text, sid=speaker, speed=speed)
    x, rate = np.array(sound.samples), sound.sample_rate
    loud = np.flatnonzero(np.abs(x) > .01)
    if not len(loud):
        raise SystemExit(f"no sound for: {text}")
    x = x[max(0, loud[0] - rate // 50):loud[-1] + rate // 12]
    x = np.interp(np.arange(int(len(x) * RATE / rate)) * rate / RATE, np.arange(len(x)), x)
    return np.clip(x * .1 / np.sqrt((x ** 2).mean()), -.98, .98)


def record(paragraphs, aloud, speak):
    import numpy as np
    parts, aloud = [np.zeros(int(BEFORE * RATE))], iter(aloud)
    for p, said in enumerate(paragraphs):
        for i in range(len(said)):
            rest = GAP if i < len(said) - 1 else REST if p < len(paragraphs) - 1 else AFTER
            parts += [speak(next(aloud)), np.zeros(int(rest * RATE))]
    return np.concatenate(parts)


def mp3(x):
    import lameenc
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(40)
    encoder.set_in_sample_rate(RATE)
    encoder.set_channels(1)
    encoder.set_quality(2)
    return bytes(encoder.encode((x * 32767).astype("<i2").tobytes()) + encoder.flush())


def reading_copy():
    copy = {}
    for scene in (HERE / "read-fa.txt").read_text().split("# ")[1:]:
        id, *lines = [line.strip() for line in scene.strip().split("\n")]
        copy[id] = [line for line in lines if line]
    return copy


def mark(paragraphs):
    """A short sum of the words of a story: a recording with another sum is of an older text."""
    return hashlib.sha1("\n".join(" ".join(p) for p in paragraphs).encode()).hexdigest()[:12]


def note(path, change):
    """Changes a JSON file. Another run may be adding recordings as well."""
    with open(HERE / ".lock", "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        data = json.loads(path.read_text()) if path.exists() else {}
        change(data)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True) + "\n")


def record_part(number, count):
    """The longest stories are dealt out first, each to the processor that has the least to do; every computer makes the same shares and takes its own."""
    cores = os.cpu_count()
    heaps = [[0, {}] for _ in range(count * cores)]
    for work, lang, id in sorted(((WORK[lang] * len(str(said)), lang, id) for lang in VOICES for id, said in pieces_of(lang).items()), reverse=True):
        heap = min(heaps, key=lambda h: h[0])
        heap[0] += work
        heap[1].setdefault(lang, []).append(id)
    MARKS.unlink(missing_ok=True)
    shutil.rmtree(WEB / "voice")
    calls = [" && ".join(f"'{sys.executable}' speak.py {lang} {' '.join(ids)}" for lang, ids in heap.items()) for _, heap in heaps[number - 1::count]]
    running = [subprocess.Popen(["bash", "-c", call], cwd=HERE, env={**os.environ, "THREADS": "1", "OMP_NUM_THREADS": "1"}) for call in calls if call]
    return max(process.wait() for process in running)


def join(folder):
    """Each part has a folder voice/ and its recorded.json. All stories must be there; only then the old recordings go."""
    parts, marks = sorted(p for p in folder.iterdir() if p.is_dir()), {}
    seconds = {lang: {} for lang in VOICES}
    for part in parts:
        for lang, those in json.loads((part / "recorded.json").read_text()).items():
            marks.setdefault(lang, {}).update(those)
            seconds[lang].update(json.loads((part / f"voice/{lang}.json").read_text()))
    for lang in VOICES:
        wanted = {id: mark(said) for id, said in pieces_of(lang).items()}
        wrong = [id for id in wanted if marks.get(lang, {}).get(id) != wanted[id] or not any((part / f"voice/{lang}/{id}.mp3").exists() for part in parts)]
        if wrong or set(seconds[lang]) != set(wanted):
            sys.exit(f"{lang}: not recorded, or the words have changed meanwhile: {wrong or set(seconds[lang]) ^ set(wanted)}")
    shutil.rmtree(WEB / "voice", ignore_errors=True)
    for part in parts:
        shutil.copytree(part / "voice", WEB / "voice", dirs_exist_ok=True)
    for path, data in [(MARKS, marks), *((WEB / f"voice/{lang}.json", those) for lang, those in seconds.items())]:
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True) + "\n")
        print(path.name, {k: len(v) for k, v in data.items()} if path == MARKS else len(data))


if __name__ == "__main__":
    lang, *ids = sys.argv[1:]
    if lang == "part":
        sys.exit(record_part(int(ids[0]), int(ids[1])))
    if lang == "join":
        sys.exit(join(Path(ids[0])))
    stories, (name, speaker, speed) = pieces_of(lang), VOICES[lang]
    aloud = reading_copy() if lang == "fa" else {}
    marks = json.loads(MARKS.read_text()) if MARKS.exists() else {}
    ids = ids or [id for id in stories if marks.get(lang, {}).get(id) != mark(stories[id])]
    (WEB / "voice" / lang).mkdir(parents=True, exist_ok=True)
    voice = load(name) if ids else None
    for id in ids:
        words = aloud.get(id) if lang == "fa" else sum(stories[id], [])
        if not words or len(words) != sum(map(len, stories[id])):
            sys.exit(f"{id}: read-fa.txt needs a line for each of the pieces that pieces.py prints")
        sound = record(stories[id], words, lambda text: say(voice, text, speaker, speed))
        (WEB / f"voice/{lang}/{id}.mp3").write_bytes(mp3(sound))
        note(WEB / f"voice/{lang}.json", lambda all: all.update({id: round(len(sound) / RATE)}))
        note(MARKS, lambda all: all.setdefault(lang, {}).update({id: mark(stories[id])}))
        print(id, f"{len(sound) / RATE:.0f} s", flush=True)
