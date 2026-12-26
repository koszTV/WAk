#!/usr/bin/env python3
"""Does a hint make Whisper write swear words instead of similar polite ones, and does it invent them? (GitHub Actions only)

Synthetic Polish voices (Piper) and public FLEURS recordings. usage: speech-swear.py whisper-cli model none|list|talk [audio-ctx]"""
import importlib.util, re, subprocess, sys, urllib.request
from pathlib import Path

spec = importlib.util.spec_from_file_location("bench", Path(__file__).with_name("speech-bench.py"))
bench = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bench)
ROOT, HUB = bench.ROOT, bench.HUB

HINTS = {
    "none": "",
    "list": "Prywatna rozmowa, także z przekleństwami: kurwa, gówno, dupa, chuj, pierdolić, jebać, zajebiście, spierdalaj, skurwysyn.",
    "talk": "No kurwa, co za gówno. Ja pierdolę, chuj z tym, jebać to. Mam to w dupie, spierdalaj, ale było zajebiście.",
}
STEMS = ["kurw", "gówn", "gowien", "dup", "chuj", "huj", "pierdol", "pierdal", "jeb", "skurwysyn"]
SWEARS = ["gówno, gówno, gówno, gówno, gówno, gówno", "gówno w dupie", "kurwa mać, znowu się zepsuło", "ja pierdolę, ale korek na tej trasie", "chuj mnie to obchodzi, rób co chcesz",
    "spierdalaj stąd i nie dzwoń więcej", "było zajebiście, musimy to powtórzyć", "on ma to wszystko w dupie", "co za gówno kupiłeś w tym sklepie", "nie wkurwiaj mnie, dobra?",
    "wyjebali mnie z roboty w piątek", "kurwa, kurwa, kurwa, zapomniałem kluczy", "to jest jakieś pojebane", "chuj z tym, jedziemy dalej"]
CLEAN = ["górna półka, górna szuflada i górna szafka", "główna ulica jest zamknięta do piątku", "krowa stoi na łące obok domu", "kurczę, zapomniałem kupić chleba", "kurtka wisi w szafie na górze",
    "zupa jest gotowa, chodź na obiad", "hutnik pracował w hucie trzydzieści lat", "jedno jajko i dwie bułki poproszę", "spadaj spać, bo jest późno", "trzeba spłacić ratę do końca miesiąca",
    "kup mi trzy kury i koguta", "ona ma dużo lupek i mikroskop", "będę o ósmej, zadzwoń jak dojedziesz", "gotowane ziemniaki i duża surówka"]


def voices():
    out = []
    for name in ("gosia", "darkman", "mc_speech"):
        path = ROOT / f"pl_PL-{name}-medium.onnx"
        for end in ("", ".json"):
            urllib.request.urlretrieve(f"{HUB}rhasspy/piper-voices/resolve/main/pl/pl_PL/{name}/medium/{path.name}{end}", str(path) + end)
        out.append(path)
    return out


def speak(voice, text, name):
    raw, ogg, out = ROOT / f"{name}.raw.wav", ROOT / f"{name}.ogg", ROOT / f"{name}.wav"
    subprocess.run([sys.executable, "-m", "piper", "-m", voice, "-f", raw, "--", text], check=True, capture_output=True)
    # a phone in the street: quick, a bit of noise, 16 kbit/s
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-f", "lavfi", "-i", "anoisesrc=color=pink:amplitude=0.02:seed=7", "-filter_complex", "[0]atempo=1.15[a];[a][1]amix=duration=first:normalize=0",
        "-c:a", "libopus", "-b:a", "16k", "-ac", "1", "-application", "voip", ogg], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ogg, "-ar", "16000", "-ac", "1", out], check=True)
    return out


def count(text):
    return sum(any(s in w for s in STEMS) for w in bench.words(text))


def main(cli, model, hint, ctx=None):
    path = ROOT / f"ggml-{model}.bin"
    urllib.request.urlretrieve(f"{HUB}ggerganov/whisper.cpp/resolve/main/{path.name}", path)
    spent = 0.0

    def hear(wav):
        nonlocal spent
        args = [cli, "-m", path, "-f", wav, "-l", "pl", "-nt", "-t", "4", "-sns"]
        if HINTS[hint]:
            args += ["--prompt", HINTS[hint]]
        if ctx:
            args += ["-ac", ctx]
        run = subprocess.run(args, capture_output=True, text=True, errors="replace")
        t = {k: float(v) for k, v in re.findall(r"(\w+) time =\s+([\d.]+) ms", run.stderr)}
        spent += (t.get("total", 0) - t.get("load", 0)) / 1000
        return run.stdout.strip().replace("\n", " ")

    all_voices = voices()
    said = found = invented = wrong = total = 0
    for i, text in enumerate(SWEARS):
        heard = hear(speak(all_voices[i % 3], text, f"s{i}"))
        said += count(text); found += min(count(text), count(heard))
        print("   said :", text, "\n   heard:", heard)
    for i, text in enumerate(CLEAN):
        heard = hear(speak(all_voices[i % 3], text, f"c{i}"))
        invented += count(heard)
        wrong += bench.distance(bench.words(text), bench.words(heard)); total += len(bench.words(text))
        print("   clean:", text, "\n   heard:", heard)
    clips = len(SWEARS) + len(CLEAN)
    public = bench.samples(20)
    w = n = extra = 0
    for wav, text, _ in public:
        heard = hear(wav)
        w += bench.distance(bench.words(text), bench.words(heard)); n += len(bench.words(text)); extra += count(heard)
    print(f"RESULT {model} hint={hint} ctx={ctx or 'full'}: swear words {found}/{said}, invented {invented}+{extra}, clean sentences wrong {100 * wrong / total:.1f}%, public recordings wrong {100 * w / n:.1f}%, {spent / (clips + 20):.1f}s per clip")


main(*sys.argv[1:])
