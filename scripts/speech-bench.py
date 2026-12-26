#!/usr/bin/env python3
"""Compares Whisper models on Polish speech at voice-message quality (GitHub Actions only).

Samples: google/fleurs pl_pl test split (CC BY 4.0). Nothing from WhatsApp is used."""
import csv, math, re, subprocess, sys, tarfile, unicodedata, urllib.request, wave
from pathlib import Path

COUNT, ROOT = 40, Path("speech-bench")
HUB = "https://huggingface.co/"
MODELS = ["base-q5_1", "small-q5_1", "large-v3-turbo-q5_0"]
ROOT.mkdir(exist_ok=True)


def words(text):
    text = unicodedata.normalize("NFC", text).lower()
    return re.sub(r"[^\w\s]", " ", text).split()


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        old, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            old, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, old + (x != y))
    return row[-1]


def samples(limit):
    base = HUB + "datasets/google/fleurs/resolve/main/data/pl_pl/"
    table = {}
    with urllib.request.urlopen(base + "test.tsv") as r:
        for line in csv.reader(r.read().decode().splitlines(), delimiter="\t", quoting=csv.QUOTE_NONE):
            table[line[1]] = line[2]
    done = []
    with urllib.request.urlopen(base + "audio/test.tar.gz") as r, tarfile.open(fileobj=r, mode="r|gz") as tar:
        for item in tar:
            name = Path(item.name).name
            if not item.isfile() or name not in table:
                continue
            wav, ogg, out = ROOT / name, ROOT / (name + ".ogg"), ROOT / ("v_" + name)
            wav.write_bytes(tar.extractfile(item).read())
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "libopus", "-b:a", "16k", "-ac", "1", "-application", "voip", ogg], check=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ogg, "-ar", "16000", "-ac", "1", out], check=True)
            with wave.open(str(out)) as w:
                done.append((out, table[name], w.getnframes() / w.getframerate()))
            if len(done) == limit:
                break
    return done


def main(cli):
    data = samples(COUNT)
    total = sum(d for *_, d in data)
    print(f"{len(data)} samples, {total:.0f} s of speech")
    for model in MODELS:
        path = ROOT / f"ggml-{model}.bin"
        urllib.request.urlretrieve(f"{HUB}ggerganov/whisper.cpp/resolve/main/{path.name}", path)
        print(subprocess.run(["sha256sum", path], capture_output=True, text=True).stdout.strip(), path.stat().st_size)
        for short in (False, True):
            wrong = count = 0
            ms, shown = 0.0, []
            for wav, text, seconds in data:
                args = [cli, "-m", path, "-f", wav, "-l", "pl", "-nt", "-t", "4", "-sns"]
                if short:  # less padding after a short message
                    args += ["-ac", str(min(1500, math.ceil(seconds * 50) + 128))]
                run = subprocess.run(args, capture_output=True, text=True, errors="replace")
                heard = run.stdout.strip().replace("\n", " ")
                spent = {k: float(v) for k, v in re.findall(r"(\w+) time =\s+([\d.]+) ms", run.stderr)}
                ms += spent.get("total", 0) - spent.get("load", 0)
                a, b = words(text), words(heard)
                wrong += distance(a, b)
                count += len(a)
                shown.append((text, heard))
            print(f"RESULT {model:22} {'short window' if short else 'full window ':12} wrong words {100 * wrong / count:5.1f}%  time {ms / 1000 / total:5.2f}x of the recording")
            for text, heard in shown[:3]:
                print("   said :", text, "\n   heard:", heard)


def assets(folder):
    """Three samples for the emulator test: Ogg/Opus like a voice message, and what is said in it."""
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    for i, (wav, text, _) in enumerate(samples(3)):
        (folder / f"voice{i}.ogg").write_bytes((ROOT / (wav.name[2:] + ".ogg")).read_bytes())
        (folder / f"voice{i}.txt").write_text(text)


if __name__ == "__main__":
    assets(sys.argv[2]) if sys.argv[1] == "--assets" else main(sys.argv[1])
