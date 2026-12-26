#!/usr/bin/env python3
"""What makes "Tekst" faster on an ARM processor like the one in a phone, and what does it cost in accuracy? (GitHub Actions only)

usage: speech-speed.py speech-try quantize-tool model"""
import importlib.util, os, subprocess, sys, time, urllib.request
from pathlib import Path

spec = importlib.util.spec_from_file_location("bench", Path(__file__).with_name("speech-bench.py"))
bench = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bench)
ROOT, FROM = bench.ROOT, bench.HUB + "ggerganov/whisper.cpp/resolve/main/"
tool, quantize, model = sys.argv[1:]

path = ROOT / f"ggml-{model}.bin"
if model.endswith(("-here", "-here4")):  # rewritten the way the phone does it
    source = ROOT / f"ggml-{model[:model.rindex('-')]}.bin"
    urllib.request.urlretrieve(FROM + source.name, source)
    began = time.time()
    subprocess.run([tool, "--convert", source, path], check=True, env=dict(os.environ, **({"WAK_SMALL": "1"} if model.endswith("4") else {})))
    print(f"rewritten in {time.time() - began:.0f}s")
elif model.endswith("q4_0"):
    full = ROOT / "full.bin"
    urllib.request.urlretrieve(FROM + f"ggml-{model[:-5]}.bin", full)
    subprocess.run([quantize, full, path, "q4_0"], check=True, capture_output=True)
    full.unlink()
else:
    urllib.request.urlretrieve(FROM + path.name, path)
print(path.name, path.stat().st_size, "bytes")
hint = ROOT / "hint.txt"
hint.write_text("")
clips = bench.samples(40)
seconds = sum(d for *_, d in clips)
for beam, window in ((5, 0), (1, 0)):
    env = dict(os.environ, WAK_BEAM=str(beam), WAK_WINDOW=str(window))
    began = time.time()
    heard = subprocess.run([tool, path, hint, "4", *[w for w, *_ in clips]], capture_output=True, text=True, errors="replace", check=True, env=env).stdout.splitlines()
    spent = time.time() - began
    wrong = sum(bench.distance(bench.words(t), bench.words(h)) for (_, t, _), h in zip(clips, heard)); count = sum(len(bench.words(t)) for _, t, _ in clips)
    print(f"RESULT {model:22} beam {beam} window {window or 'full':>4}: wrong words {100 * wrong / count:5.1f}%, {spent / len(clips):5.1f}s per message of {seconds / len(clips):.0f}s", flush=True)
