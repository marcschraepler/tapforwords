# Six roadmap candidates examined (2026-12-22)

Findings and recommendations, not a roadmap and no approval to build. The binding roadmap is in Notion. Most studies were read as abstracts only, samples are small, and nothing here was tested with people with aphasia or on real devices.

## Result

| Candidate | Evidence for aphasia | Accessibility and interface cost | Technical effort, offline, privacy | Recommendation |
|---|---|---|---|---|
| Personal recordings on own tiles | Weak and indirect; none for the feature itself | Playing: no extra step. Recording: about four extra steps, usually with a helper | M to L; fully offline; voices are sensitive data | **Built** in the narrow version on Marc's order of 22.12.2026, part of 1.7.0; benefit still unproven |
| Supported first setup | Moderate for training in self-chosen situations; none for a wizard | A wizard would stand before the first tap | S as a sheet; nothing stored | **Test on paper** |
| Partner support | Strong for training people; none for a sheet or in-app hint | None on paper or on the card; high between tap and speech | S as a sheet; nothing stored | **Test on paper** (hypothesis H1) |
| Repeat last utterance | None | A permanent button competes with tiles and may replay something private | S; memory only | **Observe**: “Nochmal” exists in the large view |
| Interjections while writing | None | One more control on the most demanding screen | S; the draft already survives leaving the page | **Observe**: a gesture is faster, a “Warten” tile exists |
| Personal pronunciation | None | Respelling needs the sound-to-letter skill that aphasia often impairs | M; differs per voice and device | **Observe**; a recording may solve names more simply |

## What decided it

- **Supported setup:** of 34 people with severe aphasia trained in two self-chosen situations, 76 % used the aid outside the clinic in those situations; after three years 6 % still used it ([van de Sandt-Koenderman 2007](https://europepmc.org/abstract/MED/17852317), no control group). The method was a trainer, not software.
- **Partners:** almost one third of untrained partners got worse after mere exposure ([Kagan 2018](https://europepmc.org/abstract/MED/30208393)).
- **Recordings:** natural speech was somewhat easier to understand than two computer voices for 20 people with aphasia, but 30 % did equally well with all ([Hux 2017](https://europepmc.org/abstract/MED/28704689)). Authors of another study report reluctance towards aids that replace a person's speech with synthesized speech or another individual's recordings ([Linebarger 2008](https://europepmc.org/abstract/MED/19319763)). No study was found on message banking, recordings from before the stroke, or a relative's voice for stroke aphasia.
- **Transfer limits:** voice and message banking come from ALS, where people can record before speech is lost. A stroke gives no warning.
- **Existing apps:** recording and pronunciation settings are common in AAC apps. That shows feasibility, not benefit.

## Personal recordings: feasibility

Prototype: [`docs/prototypes/personal-recording`](prototypes/personal-recording/index.html), isolated from the app, own database. Measured in Chromium with a synthetic microphone, offline (`node docs/prototypes/personal-recording/measure.mjs`):

| Check | Result |
|---|---|
| Record, listen, delete, reload, all without a network | works |
| Backup and restore as text in the JSON file | played again; size and first 5,000 bytes identical |
| Conversion to WAV (mono, 16 kHz, silence trimmed, volume raised) | 11 to 18 ms for 2 and 5 s |
| Size | about 32 KB per second; one third more in the backup |
| Silence | is rejected and does not replace an existing recording |
| Today's header `microphone=()` | blocks the microphone, as intended |

**Why WAV:** browsers record in different formats (WebM/Opus or MP4). A backup has to play on another phone; WAV avoids that question for a few hundred KB.

**Needed in the app, not built:**

- `Permissions-Policy: microphone=(self)`, a purpose text on iOS, `RECORD_AUDIO` on Android, privacy text and store answers in nine languages.
- A separate audio store, so photos and sentences are not migrated. The backup stays version 1 with an optional field; older app versions then ignore the recordings.
- Playback order: recording, otherwise device voice. A damaged recording must never mean silence.
- Worst case with 32 own tiles and 15 s each: about 15 MB, 20 MB in the backup. A limit of 10 s is probably enough.

**Unknown until tested on devices:** Safari and Home Screen app (how often permission is asked, interruption by a call, silent switch), iOS and Android shells, Bluetooth, real voices, old phones.

**If approved, narrow version:** own tiles only; text stays required; one recording per tile; tap to start, tap to stop, never hold; the device voice stays default and fallback; the person listens and agrees before saving; delete is always visible; no upload, no voice cloning. A relative's voice suits names, dialect, greetings and humour, not opinions, consent or medical statements.

## Experiments before any code

1. **Recording:** three items with the phone's own recorder (a name, a greeting, a joke) in real conversations against the device voice. Ask: “Is this you?” Go on if the person chooses the recording for at least one item and uses it again after a week without being asked. Stop if nobody asks for it or the person feels spoken for.
2. **Setup:** a sheet: choose two situations, the person picks up to six tiles, practise both, look again after two weeks.
3. **Partner:** card alone against card plus sheet.
4. **Observe on the side:** closed large views reopened at once; interruptions while writing; names spoken wrongly.
