"""Creates the recordings of the fixed sentences. Started by `npm run voices:audio`; see docs/speech-audio.md.

A sentence that already has its recording keeps it: only new or changed sentences are spoken, recordings nobody
needs any more are deleted. `--all` speaks everything again, for example after changing a voice.
"""
import hashlib
import json
import subprocess
import sys
import tempfile
import urllib.request
import wave
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "public/sprechhilfe-audio"
MANIFEST = ROOT / "src/data/audio.json"
CACHE = Path.home() / ".cache" / "sprechhilfe-stimmen"
KOKORO_RELEASE = "v1.0"
KOKORO = f"https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-{KOKORO_RELEASE}/"
KOKORO_SHA256 = {
    "kokoro-v1.0.onnx": "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}


def fetch(url, target, sha256=""):
    if not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        part = target.with_suffix(target.suffix + ".part")
        urllib.request.urlretrieve(url, part)
        if sha256 and hashlib.sha256(part.read_bytes()).hexdigest() != sha256:
            part.unlink()
            sys.exit(f"{url}: unexpected content")
        part.rename(target)
    return target


def piper(voice, revision):
    from piper import PiperVoice, SynthesisConfig

    base = f"https://huggingface.co/rhasspy/piper-voices/resolve/{revision}/"
    folder = CACHE / revision
    model = Path(voice["modell"])
    card = fetch(base + str(model.parent / "MODEL_CARD"), folder / model.parent / "MODEL_CARD").read_text()
    training = card.split("## Training", 1)[-1]
    # Older versions of the same name descend from base voices that must not be used commercially.
    if voice["basis"] not in training or "lessac" in training.split("This succeeds")[0]:
        sys.exit(f"{model}: the training base is not {voice['basis']}")
    onnx = fetch(f"{base}{model}.onnx", folder / f"{model}.onnx")
    config = fetch(f"{base}{model}.onnx.json", folder / f"{model}.onnx.json")
    loaded = PiperVoice.load(onnx)
    speaker = voice.get("sprecher")
    details = json.loads(config.read_text())
    settings = SynthesisConfig(speaker_id=details["speaker_id_map"][speaker] if speaker else None)

    def say(text, target):
        # Such a voice reads letters instead of phonemes and silently drops every character it does not know, capitals included.
        if details.get("phoneme_type") == "text":
            text = text.lower().replace("’", "'").replace("«", "").replace("»", "")
            if unknown := set(text) - set(details["phoneme_id_map"]):
                sys.exit(f"{model}: cannot speak {sorted(unknown)} in “{text}”")
        with wave.open(str(target), "wb") as file:
            loaded.synthesize_wav(text, file, syn_config=settings)

    return say


def kokoro(voice, _revision):
    import soundfile
    from kokoro_onnx import Kokoro

    model, voices = (fetch(KOKORO + name, CACHE / name, sha) for name, sha in KOKORO_SHA256.items())
    loaded = Kokoro(str(model), str(voices))

    def say(text, target):
        samples, rate = loaded.create(text, voice=voice["modell"], speed=1.0, lang=voice["sprache"])
        soundfile.write(str(target), samples, rate)

    return say


def encode(wav, target):
    trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1"
    target.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y", "-i", str(wav), "-af", f"{trim},areverse,{trim},areverse", "-ac", "1", "-c:a", "aac", "-b:a", "40k", "-movflags", "+faststart", str(target)], check=True)


def main():
    texts = json.loads(Path(sys.argv[1]).read_text())
    everything = "--all" in sys.argv
    data = json.loads((ROOT / "src/data/voices.json").read_text())
    known = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    manifest = {language: {kind: {} for kind in kinds} for language, kinds in known.items()}
    used, spoken = set(), 0
    for voice in data["stimmen"]:
        language, kind = voice["sprache"], voice["art"]
        folder = AUDIO / language / kind
        before = known.get(language, {}).get(kind, {})
        entries, say = {}, None
        for text in texts[language]:
            name = before.get(text)
            if everything or not name or not (folder / f"{name}.m4a").exists():
                revision = data["piperRevision"] if voice["engine"] == "piper" else KOKORO_RELEASE
                key = "|".join([voice["engine"], voice["modell"], revision, voice.get("sprecher", ""), text])
                name = hashlib.sha256(key.encode()).hexdigest()[:16]
                say = say or {"piper": piper, "kokoro": kokoro}[voice["engine"]](voice, data["piperRevision"])
                with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
                    say(text, Path(wav.name))
                    encode(wav.name, folder / f"{name}.m4a")
                spoken += 1
                print(f"{language}/{kind}: {text}", flush=True)
            entries[text] = name
            used.add(folder / f"{name}.m4a")
        # Known sentences keep their place, so that a diff shows only what has changed.
        ordered = {text: entries[text] for text in before if text in entries}
        manifest.setdefault(language, {})[kind] = {**ordered, **entries}

    removed = [file for file in AUDIO.rglob("*.m4a") if file not in used]
    for file in removed:
        file.unlink()
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n")
    print(f"{spoken} spoken, {len(removed)} deleted, {len(used)} in total ({sum(f.stat().st_size for f in used) / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
