# Recordings of the fixed sentences

Tap for Words ships a recording for every fixed sentence, so that it speaks without a device voice and without internet. `src/lib/audio-texts.ts` lists the sentences, `src/data/voices.json` the voices, `src/data/audio.json` maps each sentence to its file in `public/sprechhilfe-audio/`.

## After changing a sentence

```bash
npm run voices:audio
```

Only new or changed sentences are spoken; recordings nobody needs any more are deleted. `npm run voices:audio -- --all` speaks everything again, for example after replacing a voice. The unit test `audio.test.ts` fails while a sentence has no recording or a file is orphaned, and `npm run verify` therefore stops.

Listen to every new recording before a release. The tools cannot tell whether a word is pronounced correctly.

## When a sentence changes its wording

Add the former wording to `EARLIER_TEXTS` in `src/lib/audio-texts.ts` before running the command. People may have saved that sentence as their own tile; without a device voice, only the kept recording makes it audible.

## What it needs

| Part | Pinned in | Version | Licence |
|---|---|---|---|
| `uv` with Python 3.12 | – | any current | MIT / PSF |
| `piper-tts` | `scripts/audio.mjs` | 1.9.2 | GPL-3.0-or-later (used as a tool, not shipped with the recordings) |
| `kokoro-onnx` | `scripts/audio.mjs` | 0.6.1 | MIT (repository) |
| `soundfile` | `scripts/audio.mjs` | 0.14.0 | BSD-3-Clause |
| `imageio-ffmpeg` (contains ffmpeg) | `scripts/audio.mjs` | 0.8.2 | BSD-2-Clause; ffmpeg itself GPL/LGPL |
| Piper voices | `piperRevision` in `voices.json` | commit hash | per voice, field `datensatz` in `voices.json` |
| Kokoro model v1.0 (Italian, male) | SHA-256 in `scripts/speech-audio.py` | v1.0 | Apache-2.0 |

Everything runs on the computer and costs nothing. The first run downloads the packages and about 60 MB per Piper voice, plus 350 MB for Kokoro, into `~/.cache`.

The model cards were read on 22.12.2026 for the pinned revision. The script checks the training base of each Piper voice (`basis`) against its card, because older versions of the same name descend from voices that must not be used commercially. The French male voice (UPMC Pierre) is under CC BY-SA 4.0; attribution for the CC BY voices is on the voices page.

## Origin

The first version of the script was in the repository of the Schlaganfall-Navigator and was lost when Tap for Words moved out (audit TW-09). This version reads the paths of this repository and keeps existing recordings: ten of the seventeen voices were replaced after the first run, so their file names no longer follow from the current data.

Portuguese has no female recordings, because no freely licensed female voice was found.
