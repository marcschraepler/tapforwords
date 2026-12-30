# Recordings of the fixed sentences

Tap for Words ships a recording for every fixed sentence, so that it speaks without a device voice and without internet. `src/lib/audio-texts.ts` lists the sentences, `src/data/voices.json` the voices, `src/data/audio.json` maps each sentence to its file in `public/sprechhilfe-audio/`.

## After changing a sentence

```bash
npm run voices:audio
```

Only new or changed sentences are spoken; recordings nobody needs any more are deleted. `npm run voices:audio -- --all` speaks everything again, for example after replacing a voice. The unit test `audio.test.ts` fails while a sentence has no recording or a file is orphaned, and `npm run verify` therefore stops.

Listen to every new recording before a release. The tools cannot tell whether a word is pronounced correctly.

## The aphasia card

The card is put together from what a person ticked, so there is no recording of the whole text. Each fixed piece has one (`cardSpeech` in `src/lib/card.ts`), and `speak.ts` plays them one after the other with a short pause. Own words have no recording: a downloaded voice then reads the whole card, otherwise the device voice says just that sentence. The card page also lists the card recordings of the other languages (`cardAudioDirectory`), so a card shown in another language keeps the chosen female or male voice; choosing the language stores them for use without internet.

## One voice for everything

Tiles and card use the same choice and the same function (`speak()`); `one-voice.test.ts` checks this in all languages with the voices of a new iPhone.

- Without a choice a voice of the device says everything, own words included. A chosen gender is taken from the device if it has such a voice, otherwise from the recordings.
- Most new iPhones have only a female voice per language. With “Male” the recordings speak and own words stay with the device. The voice settings then say so and lead to “Add voices”; an installed male voice takes over everything.
- “More voices” lists only the voices of the device. The recordings are not there, because “Female” would mean two different voices.
- “Male” and “Female” are shown only where the device can speak with both (not on a new iPhone in Turkish and Chinese).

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

Turkish has no recordings at all (checked 24.12.2026): the Piper voice `dfki` is non-commercial and descends from lessac, and the origin of the MIT voice “Cem” is not documented. Until a native speaker has recorded the sentences with written consent, only the device voice speaks; without one the app says so. Unit tests name this exception, remove it there once `audio.json` has a `tr` entry.

The Ukrainian male voice (`ukrainian_tts`) reads letters, not phonemes. It silently drops characters it does not know, capitals included, so the script writes its sentences in lower case and stops at any other unknown character.

Russian has only a male voice (checked 24.12.2026): `dmitri` is CC0 and descends from `hifi_tts_92`. The female voice `irina` has no stated licence, `ruslan` is non-commercial. Whoever chooses a female voice hears the device voice, as in Portuguese.

Simplified Chinese has no recordings (checked 24.12.2026): `huayan` has no stated licence and descends from lessac, `xiao_ya` is non-commercial. `chaowen` is CC0 on `hifi_tts_92` and would be allowed, but has not been tried. Until then only a Mainland Mandarin voice of the device speaks (`zh-CN`); Cantonese and Taiwanese voices are not used. Without one the app shows the sentence and says so.

## Check of 25.12.2026

Read through and covered by automated tests: choice of voice per language, bundled recordings, own recordings, speed, stopping and restarting, repeated taps, missing or silent voices, offline use, damaged files. No fault was found in the playback code. Corrected: one Italian sentence used twice, spelling in two Spanish phrases, the Spanish card and one Polish phrase.

Not checkable here and still open: Bluetooth, silent switch, calls during a sentence, other sound in the background, and listening to the recordings. The cases are in [device-test-checklist.md](device-test-checklist.md), section 3.
