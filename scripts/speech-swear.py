#!/usr/bin/env python3
"""Swear words that Whisper writes as similar polite ones: how much help is enough, and when does it start to invent them? (GitHub Actions only)

Synthetic Polish voices (Piper) and public FLEURS recordings. usage: speech-swear.py speech-try model [weight-at-start weight-inside]; without weights: as shipped in Voice+"""
import importlib.util, re, subprocess, sys, time, urllib.request
from pathlib import Path

spec = importlib.util.spec_from_file_location("bench", Path(__file__).with_name("speech-bench.py"))
bench = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bench)
ROOT, HUB = bench.ROOT, bench.HUB

PLUGIN = Path(__file__).parent.parent.joinpath("plugins/voice-plus.js").read_text()
TALK, WORDS, START, INSIDE = (re.search(rf'{name}: "(.*?)"', PLUGIN).group(1) for name in ("talk", "words", "start", "inside"))
STEMS = ["kurw", "gówn", "gowien", "dup", "chuj", "huj", "pierdol", "pierdal", "jeb", "skurwysyn"]
SWEARS = ["gówno, gówno, gówno, gówno, gówno", "gówno, gówno, gówno, gówno, gówno", "gówno, gówno, gówno, gówno, gówno", "gówno", "kurwa", "chuj", "chuj, chuj, chuj", "dupa, dupa, dupa", "kurwa, kurwa, kurwa, zapomniałem kluczy",
    "gówno w dupie", "kurwa mać, znowu się zepsuło", "ja pierdolę, ale korek na tej trasie", "chuj mnie to obchodzi, rób co chcesz", "chuj z tym, jedziemy dalej", "chuj ci w dupę", "spierdalaj stąd i nie dzwoń więcej",
    "było zajebiście, musimy to powtórzyć", "co za gówno kupiłeś w tym sklepie", "nie wkurwiaj mnie, dobra?", "wyjebali mnie z roboty w piątek", "to jest jakieś pojebane", "jebać to, idziemy do domu"]
CLEAN = ["górna, górna, górna, górna", "górna półka, górna szuflada i górna szafka", "główna ulica jest zamknięta do piątku", "równo, równo, równo", "główna, główna, główna", "górna", "kuj żelazo, póki gorące", "kuj to młotkiem mocniej",
    "krowa stoi na łące obok domu", "kurczę, zapomniałem kupić chleba", "kurtka wisi w szafie na górze", "zupa jest gotowa, chodź na obiad", "hutnik pracował w hucie trzydzieści lat", "jedno jajko i dwie bułki poproszę",
    "spadaj spać, bo jest późno", "trzeba spłacić ratę do końca miesiąca", "kup mi trzy kury i koguta", "ona ma dużo lupek i mikroskop", "będę o ósmej, zadzwoń jak dojedziesz", "jedziemy w góry w piątek wieczorem"]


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


def main(tool, model, start=START, inside=INSIDE):
    path = ROOT / f"ggml-{model}.bin"
    urllib.request.urlretrieve(f"{HUB}ggerganov/whisper.cpp/resolve/main/{path.name}", path)
    hint = ROOT / "hint.txt"
    hint.write_text("\n".join([TALK, WORDS, start, inside]))
    all_voices = voices()
    clips = [(text, speak(all_voices[i % 3], text, f"s{i}")) for i, text in enumerate(SWEARS)] + [(text, speak(all_voices[(i + 1) % 3], text, f"c{i}")) for i, text in enumerate(CLEAN)]
    clips += [(text, wav) for wav, text, _ in bench.samples(12)]
    began = time.time()
    heard = subprocess.run([tool, path, hint, "4", *[w for _, w in clips]], capture_output=True, text=True, errors="replace", check=True).stdout.splitlines()
    assert len(heard) == len(clips), (len(heard), len(clips))
    pairs = [(t, h.strip()) for (t, _), h in zip(clips, heard)]
    for t, h in pairs[:len(SWEARS) + len(CLEAN)]:
        print("   ", t, " => ", h)
    swears, clean, public = pairs[:len(SWEARS)], pairs[len(SWEARS):-12], pairs[-12:]
    rate = lambda part: 100 * sum(bench.distance(bench.words(t), bench.words(h)) for t, h in part) / sum(len(bench.words(t)) for t, _ in part)
    print(f"RESULT {model} start={start} inside={inside}: swear words {sum(min(count(t), count(h)) for t, h in swears)}/{sum(count(t) for t, _ in swears)}, sentences right {sum(count(t) <= count(h) for t, h in swears)}/{len(swears)}, "
          f"invented {sum(count(h) for _, h in clean)}+{sum(count(h) for _, h in public)}, clean wrong {rate(clean):.1f}%, public wrong {rate(public):.1f}%, {(time.time() - began) / len(clips):.1f}s per clip")


main(*sys.argv[1:])
