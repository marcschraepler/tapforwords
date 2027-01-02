# Device test checklist

Test on https://tapforwords.app with the German version. UI labels are quoted as they appear in the app. Use invented test sentences and photos only.

Run each section on every setup:

| Setup | Device, OS version | Date |
|---|---|---|
| A: iPhone, Safari | | |
| B: iPhone, installed app | | |
| C: Android, Chrome | | |
| D: Android, installed app | | |

Note a failure as `setup, number, what happened` under Findings.

## Order for the real devices (as of 23.12.2026)

Everything here is open until someone has done it on a real device; automated tests do not count as done.

| Priority | What | Where |
|---|---|---|
| 1 | Back up, reset, restore: own tiles, photos and recordings come back | section 5 (1, 2), section 10 (7) |
| 2 | iPhone, Safari and Home Screen app: tiles speak, recording works with the new steps, microphone refused and allowed again | section 3 (1, 2), section 10 (1 to 3) |
| 3 | Android: the new recording steps (the acceptance of 23.12.2026 covers only the core) | section 10 (1, 3) |
| 4 | After an update, in airplane mode: every page opens, own recordings play | section 2 (5), section 10 (4) |
| 5 | Print the board from the iPhone and from Android | section 8 (7) |
| 6 | VoiceOver and TalkBack: board, settings, recording | section 6 (1), section 10 (9) |
| 7 | After four weeks without use: is everything still there? | section 2 (4) |

Priorities 1 to 3 are worth doing before a release; the others can follow during use.

## 1. Saved data and return from ChatGPT (most important)

Before you start: in every setup, save one test sentence and add one photo tile. On iPhone, Safari and the installed app are expected to have separate storage.

1. „Text schreiben“ → „Wort finden“: describe a word and hand over with the ChatGPT app installed. ChatGPT opens with the description filled in.
2. Tap the return link in ChatGPT. Note **where it opens**: installed app, Safari/Chrome, or a browser inside ChatGPT.
3. In that window, the test sentence and photo are still there.
4. The returned word is shown large, can be read aloud and saved with „Wort speichern“.
5. Close everything, reopen the app from where you started: is the saved word there?
6. Repeat steps 1 to 4 without the ChatGPT app.
7. Return without using the link (app switcher): the app and the typed description are still usable.

## 2. Install, offline, persistence

1. Adding the app: the steps shown under „Über Tap for Words“ match what the device really offers.
2. Open once online, then switch to airplane mode: the app starts, tiles speak, photos show.
3. In airplane mode, „Wort finden“ gives an understandable message.
4. Restart the device: sentences, photos and „Meine Aphasiekarte“ are still there.
5. Update the installed app under „Über die App“ with „Jetzt aktualisieren“: it restarts once, says „Update abgeschlossen.“, and tiles, photos and card are still there. Then airplane mode: every page opens with its design.

## 3. Speech and sound

1. A tile speaks on the first tap after a fresh start.
2. iPhone silent switch on: note whether you hear sound.
3. Change the voice in „Einstellungen“ and test it.
4. Lock and unlock the screen, or take a call: sound still works afterwards.
5. Fresh start, immediately tap an own sentence: it is spoken, or a message appears.

## 4. Layout and input

1. Nothing hidden behind Dynamic Island, home indicator or Android navigation bar.
2. With the keyboard open in „Nachricht schreiben“, text field and buttons stay reachable.
3. Sheets and the large display close reliably, with no accidental second tap.
4. Portrait and landscape: no horizontal scrolling.
5. Landscape with large zoom: the large text has room, „Schließen“ does not cover it.
6. Pinch zoom on the board works, and swiping between pages still works.

### Sound on real devices (open, 25.12.2026)

None of this can be judged in the browser tests. Note device, system and voice.

1. Bluetooth headphones or a hearing aid: does the sentence come out there, and from the phone after switching them off?
2. A call or an alarm during a sentence: does “Stoppen” disappear, and does the next tap speak?
3. Music playing in the background: is the sentence still audible?
4. Tap the same tile five times quickly: one clear sentence, no overlap.
5. Airplane mode, one language with recordings and Turkish or Chinese without them: speech or the notice.
6. Listen to all recordings added since the last release, in every language.

## 5. Backup

1. „Meine Daten“ → „Sicherung erstellen“: you can find the file afterwards.
2. „Eigene Daten löschen“, then „Sicherung wiederherstellen“ and confirm the question: sentences, photos and card come back.
3. Restore the file in the other setup on the same device (browser ↔ installed app).

### Leaving “Meine Startseite” (open, 25.12.2026)

The browser tests cover Chromium only.

1. Swap two tiles, then the back gesture (iPhone Safari, installed app), the Android back button and gesture, and „Zurück“: each asks „Änderungen verwerfen?“, „Weiter bearbeiten“ keeps the order, and the second attempt asks again.
2. Without a change, each of them leads to the settings at once.
3. „Fertig“ → settings → „Zurück“: the board shows the page from before and the new size.
4. Swap two tiles, then the back gesture twice in quick succession: is the draft kept? Safari and Chrome may skip history entries without a tap in between.
5. VoiceOver and TalkBack read the question and its two buttons; afterwards the focus is back in tile management.

### Passing on tiles between two devices (open, 25.12.2026)

1. iPhone → Android and back, by mail or messenger and by AirDrop: can the file be found and chosen?
2. Two tiles, one with photo, one with recording: the preview shows and plays them; after adding they are the last ones on the board.
3. Order, settings and aphasia card of the receiving device are unchanged.
4. Add the same file again: marked as already there.
5. VoiceOver and TalkBack read the tile, its tick and the reason why one cannot be ticked.

### Arranging with the six dots (open, 30.12.2026)

1. “My Home”, “My topics” and the tiles of a topic, iPhone and Android: tap the dots of two entries, then hold the dots and drag. Each time exactly two change places. “Undo” restores them.
2. Scroll all three with the left thumb, starting on the dots: the list scrolls, nothing is chosen or moved.
3. Tap name, picture and switch: nothing is moved.
4. Largest text size: dots, name and switch can be hit without touching a neighbour.
5. VoiceOver and TalkBack read “{name}: Change position” and the swap, and stay with the element.
6. Without help, ask a person with aphasia or a relative: “Bring ‘At the doctor’ to the first place.”

## 6. Accessibility

1. VoiceOver (A, B) and TalkBack (C): swipe through the board (including „Bearbeiten“ in the large view and the sheets), „Text schreiben“ and „Einstellungen“. Every control has a meaningful name, the order is logical, open sheets keep the focus.
2. Largest text size: no cut-off or overlapping labels.
3. „Kontrast erhöhen“ and „Transparenz reduzieren“: the action bar and tiles remain readable.
4. „Bewegung reduzieren“: nothing moves noticeably.
5. VoiceOver/TalkBack: hide a tile, clear the text, tap a sentence without a voice. Each message is read once.

## 7. Aphasia card

Use an invented card. „Long card“ means all requests, all difficulties, own request, name and contact person.

1. Open the card, choose „Français“: only the card changes, also under „Speichern & teilen“, lock screen and print; after „Zurück“ to the board and reopening it is German again.
2. „Vorlesen“ speaks French with a French voice. Note devices without one: the hint about the missing voice appears.
3. With an own request: it stays unchanged and „Eigene Texte werden nicht übersetzt.“ appears.
4. Long card: there is only one scrollbar; it scrolls to the contact person, portrait, landscape and largest text size; the language choice stays in the header, „Vorlesen“ at the bottom; the phone number dials. Opened from the board or in the installed app there is no „Anpassen“ and no „Speichern & teilen“; opened by its address in the browser both are there. With one request and with none the card still fills the screen, light and dark.
   Settings → „Mein Aphasie-Ausweis“: exactly two rows; edit and „Fertig“, save and „Zurück“, also with the back gesture and the Android back button, lead back there, then to the settings.
5. VoiceOver/TalkBack: the language choice is announced with its name; French card text is pronounced in French.
6. Lock screen page: the preview appears first and is never empty without a message. „Bild anpassen“ (only for full cards): tick and untick, the preview changes, an item that no longer fits is rejected. Set the picture as lock screen with clock, widgets and a notification: nothing important is covered or cropped, text is readable at arm's length.
7. Sheets (adjust, setup, emergency): open, close with „Schließen“, swipe down; the top of the sheet is not hidden behind notch or status bar. „Für Notfallinformationen kopieren“, also in airplane mode, then paste into Medical ID (iPhone) or the Android equivalent; check the menu names.
8. PDF: „Als PDF speichern“ on iPhone and Android, web and app, with and without name and contact, and in two languages: the share menu opens, the file opens in Files, Acrobat and Preview, printed at 100 % the card measures 86 × 54 mm, VoiceOver reads heading and list.
9. Print: „Ausweis drucken“ with standard, medium and long card (printer and „Als PDF sichern“, colour and black and white): measure 86 × 54 mm, cut out and fold; for the long card only the large format can be selected.
10. Update from the previous version with a saved card: the card and backups are unchanged.
11. „Als Bild speichern“ on iPhone (Safari, home screen, app) and Android (Chrome, app): the picture is found again in Photos or Files, sharp, in the chosen language; name and phone number only if ticked.
12. „Ausweis teilen“ to WhatsApp and e-mail: one picture arrives, no address with it. Close the share menu: no error message. Android app: the same with the share menu; „Als Bild speichern“ opens the dialog for saving. On a slow phone tap at once after opening the page: „Das Bild wird vorbereitet …“ appears, then the menu or the request to tap again.
13. Voice: choose „Männlich“ in „Einstellungen“ → „Stimme“. A tile and „Vorlesen“ on the card sound the same. On an iPhone without a male voice a sentence below the choice says that own words are spoken by the device; install a male voice by way of „Stimmen hinzufügen“, open the app again: own words are male too and the sentence is gone. Editor: scroll to the end: „Weitere Angaben zum Ausweis“ is completely visible above „Fertig“ and the home indicator, also on the smallest phone, with large text and after the keyboard was open.
14. Order: under „Ausweis bearbeiten“ tap the dots of two requests, then hold a grip and drag it onto another row; do the same under „Weitere Bitten“ and „Meine Kommunikation“. Scroll with the left thumb over the grips: nothing moves. The switches stay as they are; a tap on picture or words switches, too. Card, „Vorlesen“, picture, PDF, print, lock screen and emergency text show the new order, also after a restart and after restoring a backup. VoiceOver/TalkBack: the grip is read as „… : Position ändern“, the swap is announced once, and the switch is read as a switch with the words of its row.

## 7a. Board in three zones (1.8.1)

1. The whole board fits without scrolling in the browser, as a Home Screen app and in the native app; nothing lies under the status bar, the home indicator or the Android navigation bar.
2. One-handed with each hand: card, Topics, page buttons, answers, Write, Settings and Draw are hit without touching a neighbour.
3. Large view: Back, sentence and “Read again” are free in portrait and landscape, also with the largest system text and a missing device voice.
4. VoiceOver and TalkBack read card, Settings, tiles, Previous, “Page 1 of 3”, Next, Yes, No, Don't know, Write, Draw in this order.
5. First visit (new installation, private window or “Reset the whole app”): the introduction appears once, as a card over the visible board. On a computer beside the website it never appears by itself: “Try it” puts a ring around the app, the link “Quick introduction” opens the card. Check this in Safari too. “Try it now” leads to the board; the first tap on a tile speaks at once. After closing and opening the app it does not come back. Repeat in airplane mode.
6. Introduction with VoiceOver and TalkBack: “Quick introduction, Welcome!” is announced, then the text is read once and in order; “Read aloud” does not start by itself; the two-finger scrub (iOS) and the Back gesture (Android) close it. One-handed with each hand: “Try it now” is hit without stretching. Largest system text, portrait and landscape: everything can be reached by scrolling, the button stays visible, and nothing lies under the notch, Dynamic Island or home indicator.
7. Update from the released version over an installation in use: no introduction, tiles and settings as before.

## 7b. Everyday reliability (after 1.11.1)

1. Screen timeout of the phone set to 30 seconds: board after one tap, Write, Draw and the aphasia card stay lit for longer than a minute; Settings go dark as usual. After five minutes without a touch the screen goes dark. Lock and unlock: the app is where it was. Repeat in battery saver, where the phone may refuse.
2. Android, installed app: hold the icon. Aphasia card, Write and Draw appear (Topics only where the launcher shows more than three), also in airplane mode; nothing speaks by itself. An app installed earlier may show them only after some days.
3. Tablet with a pen: rest the hand on the screen before and during a stroke; only the pen draws. A finger alone still draws.
4. Two fingers or the edge of the hand on the board: the page does not turn. One swipe turns it.
5. iPhone Switch Control and Voice Control, Android Switch Access and Voice Access: open a tile, close it, Yes and right after it No, turn the page, write, draw “Undo”.
6. Computer: copy a picture, paste it in Draw and in “New tile”; “Undo” in Draw brings the earlier drawing back.
7. Print one board, scan the code with an iPhone and an Android phone that have never opened the app: the same board in the same language opens.

## 8. Arranging, size, sharing, printing (1.2.0)

1. Swap two tiles on different pages (“Edit phrase” → “Change position”). After a restart the order is kept, nothing else moved.
2. “My Home” in Settings (gear at the bottom, in the middle): swap two tiles on different pages by tapping, then hold a tile and drag it from page 3 to page 1 (the view scrolls at the edge). Quick swiping only scrolls. “Undo” twice restores both. Swap again: “Cancel” and system back restore the old order, “Done” keeps the new one, also after restarting the app; all three return to the page shown before. Repeat with VoiceOver and TalkBack by tapping.
   Without help, ask a person with aphasia or a relative: “Bring ‘Hunger’ to the first place.”
3. Tile size 4 and 2 under “Adjust”: the groups change at once and the order stays; change the size, swap two tiles, “Undo” takes both back in reverse order; “Cancel” and system back keep the old size. VoiceOver and TalkBack read “Tiles per page”, number, name and the selected state. After “Done”: all words visible, nothing cut off, “Start” returns to page 1. Landscape and largest text size too.
4. “New tile”: type text, add a picture, tap “Listen”, tap “Stop”, save. “Listen” and “Save” stay reachable with the keyboard open.
5. “Write text”: with the keyboard open the keys do not move between empty, one character, long text and deleted. Clear a text with a double tap: “Undo” stays, is read by VoiceOver and TalkBack, and restores all lines; after writing something new it is gone.
6. “Share message”: send to another app, cancel, and (browser without sharing) copy.
7. „Einstellungen“ → „Tafeln drucken“ → „Startseite drucken“ with 18, 30 and 50 tiles, photos included: tiles are not split across pages, black and white stays readable, and the tiles stand where the preview shows them. Android print dialog, iPhone (Safari and installed app) and a computer.
8. Reading aloud without a voice: the message names the problem and no phone on a computer. “Stop” appears only while sound plays.
9. Backup and restore keep order and tile size; an older backup leaves both untouched.

## 9. Changes in 1.6.0

1. Double tap on a tile, then on „Zurück“ in the large view, slowly and quickly, also with a long press: nothing else opens. Open „Zeichnen“ with a double tap: an existing drawing stays. Then page and write quickly on purpose: no tap is lost.
2. Small phone (iPhone SE or similar), browser bars visible and hidden: every tile label is complete.
3. „Neue Kachel“ → symbol „Müde“ → „Speichern“ without typing. Remove or silence the device voice, switch to airplane mode: „Ich bin müde.“ is heard.
4. Device voice silent, airplane mode, app opened once online before: a standard tile plays its recording.
5. Safari on iPhone: the note under „Meine Daten“ is understood. Do sentences saved in Safari appear in the Home Screen app? Expected: no.
6. Backup, reset, restore: speed, voice choice and vibration come back.
7. Text size 200 % (iPhone: accessibility sizes): the sentence in the large view is not covered, both buttons can be reached.
8. „Aphasiekarte“ open in two windows: change it in one, the other shows the change.
9. Page 2 → „Schreiben“ or „Zeichnen“ → back button or back gesture of the phone (Android app and browser, iPhone swipe): page 2 is shown again.
10. „Zeichnen“: draw immediately after opening; the stroke is there. Draw a dot, turn the phone: the dot stays visible.
11. „Zeichnen“ → „Foto wählen“, once from the gallery and once with the camera if offered, also a HEIC photo and one taken sideways: it appears whole and upright. Circle something, turn the phone: the circle stays on it. Close the app and open it again: photo and circle are there. „Neu beginnen“, then „Rückgängig“: both come back. Cancel the picker: nothing changes.

**Before a release, ten minutes on one phone:** 1, 3, 7, 9 and 10.

## 10. Own recordings (1.7.0)

Once each: Safari and Home Screen app on iPhone, Chrome and installed app on Android, later both store apps.

1. „Neue Kachel“ → text → „Eigene Stimme aufnehmen“: no question about the microphone yet. „Aufnehmen“: one question, allow. Speak (the level bar moves, the time runs), „Stoppen“, „Anhören“, „Aufnahme verwenden“, the row shows a check mark, „Speichern“. Tap the tile: own voice, loud enough, from the loudspeaker.
2. Right after recording tap a standard tile, also with the iPhone's silent switch on: volume and loudspeaker as before.
3. Refuse the microphone: the message is understood, the tile can be saved. Allow it again in the settings of the device: recording works.
4. Airplane mode, app closed and reopened: the recording plays.
5. During a recording: lock the phone, take a call, switch the app. No recording continues in the background; what was spoken up to then or a clear message is there.
6. Speak softly, with a pause, and for longer than 15 seconds: nothing important is cut off before that limit.
7. Back up, load the file on a second device (iPhone to Android and back): the recording plays there.
8. Change the text of the tile: the question whether the recording still fits appears. Delete the tile, „Rückgängig“: the recording is back.
9. VoiceOver and TalkBack: start, end and result of the recording are announced; the screen reader does not talk into the recording.

**Accepted by Marc on his Android phone, 23.12.2026:** recording your own voice works, the recording is saved, and it plays from the personal tile. This covers the core of step 1 only (browser or installed app not recorded). Still open: iPhone and Safari, playback offline, backup and restore, microphone permission in every setup, keeping recordings over a long time, screen readers.

## 11. Dictation on the device (unreleased)

Once each on an iPhone and an Android phone, only in the store apps. A simulator proves nothing about recognition.

1. “Schreiben”: „Diktieren“ stands below the text. First tap: questions about microphone and speech recognition, allow. Speak, „Stopp“: the words stand in the field, nothing is spoken, sent or shown large.
2. Airplane mode: works the same.
3. Pause for five seconds while speaking: it goes on listening. Note where the system ends it by itself.
4. Refuse the microphone: the message is understood, typing works. Allow it in the settings of the device: dictation works.
5. A language without a pack on the device: no button, or one clear explanation after the tap.
6. While dictating: lock the phone, take a call, switch the app, record your own voice for a tile. Nothing goes on listening.
7. Afterwards tap a tile: volume and loudspeaker as before.
8. VoiceOver and TalkBack: start, end and result are announced, unfinished words are not.
9. Compare with the microphone of the keyboard: number of taps, speed, mistakes. This decides whether the button is worth its place.
10. Chrome on a computer: the first tap fetches the language, the second listens. Choose a virtual microphone (for example of Microsoft Teams) under `chrome://settings/content/microphone`: the message says that no sound arrives. Dictate twenty times in a row: it goes on working. If not, restart Chrome and note whether that helps.

## Native apps

Setups E to H add to those above. S = simulator or emulator is enough for a first result, D = real device, X = signed app.

### C1. Setups

| Setup | Why |
|---|---|
| E: iPhone, iOS 16.4 to 18 | Oldest supported range. No such simulator is installed here |
| F: iPad, current iOS | Print, share, split view |
| G: Android phone, version 10 to 13, Google speech | Typical older device, old backup rules |
| H: Android tablet or foldable, current | Large-screen rules from April 2027 |

Also once: a Samsung phone with Samsung speech, and a small iPhone.

### C2. Smoke test (every build, one phone per platform)

1. Fresh install, start in flight mode: board in the device language.
2. Tap three tiles: spoken each time, close works.
3. Write a sentence, have it spoken, save it, close the app completely, reopen: still there.
4. Photo tile with the camera and from the gallery.
5. Open the card, print preview, cancel.
6. Save a backup, find the file, reset, restore.
7. Back gesture or button from the large view, write, settings, start page.
8. Install the new build over the old one: data still there.

### C3. Release verification

S = simulator or emulator is enough for a first result, D = real device, X = signed app.

| ID | Check | Pass | Where |
|---|---|---|---|
| S1 | Tile, own sentence, card, in 13 languages (Turkish and Chinese: device voice only) | Audible, or the message appears | D |
| S2 | Remove the speech data for one language | Recording for tiles, message for own sentences | S, D |
| S3 | Disable the speech service | Same; "Stoppen" disappears within 10 s | S, D |
| S4 | Silent switch on (iPhone), media volume 0 (Android) | iPhone audible. Android silent, as the system intends; note it | D |
| S5 | Incoming call while speaking | Stops, works again afterwards | D |
| S6 | Music playing | Music gets quieter or pauses, then returns | D |
| S7 | Bluetooth headset, hearing aid | Audible there | D |
| S8 | Switch engine, install a voice, return to the app | New list without restart | D |
| P1 | Clear only the web storage (emulator: delete `app_webview`) | Everything is back after start | S |
| P2 | Kill the app right after saving | Sentence is there | S, D |
| P3 | Storage almost full | Message, nothing lost | D |
| P4 | New phone: iCloud backup, also within the first 24 hours | Data present | D |
| P5 | New phone: Google backup with and without screen lock; direct transfer | With lock and transfer present; without lock not in the cloud | D |
| P6 | Delete own data, then look at the copy folder | No personal text or photo left | S |
| P7 | Move between web app and app with the backup file | Phrases, photos, order and card taken over; no duplicates | S, D |
| L1 | Return link, app closed | App opens with the word | X |
| L2 | App open in the background, text half written | Word shown, text kept | X |
| L3 | With and without the ChatGPT app | Note where it opens | X |
| L4 | App not installed | Website shows the word | D |
| L5 | Reopen from the app list | Word does not appear again | S |
| L6 | Tapping the link twice | One word, no error | X |
| A1 | Pinch on board, large view, card | Works, also back | S, D |
| A2 | Largest text size, all main pages | Readable, nothing covered | S, D |
| A3 | VoiceOver, TalkBack: smoke test without sight | Complete | D |
| A4 | Switch Control, Voice Control, Android Switch Access | Every tile reachable | D |
| A5 | Guided Access, screen pinning | App usable, print and share fail with a message at most | D |
| A6 | Settings → Appearance: Dark, System (switch the device while the app is open), restart, keyboard, photo chooser, print dialog; Light on a dark device | Page, status bar, keyboard and dialogs match; pictures and photos unchanged; print is light | S, D |
| A7 | Settings → Appearance: Larger text and High contrast, each alone and together, in Light and Dark, with the system text size at standard and at the largest; restart; VoiceOver and TalkBack on both switches | Applies at once; board keeps its places; nothing cut; state is read out | S, D |
| T1 | iPad split view, Android split screen, folding, rotating with open sheet and half-written text | No restart, text kept, no black bars | S, D |
| T2 | External keyboard | Tab, Enter, Escape work, focus visible | S, D |
| D1 | AirPrint or Android print: card 86 × 54 mm | Measured size correct | D |
| D2 | Lock screen picture: save, set | Correct picture | D |
| U1 | Update over an older version with data | Everything present | S, D |
| N1 | Record network traffic for five minutes of use | No connection except links the person taps | S |

### C4. Trying it with people with aphasia

Purpose: find obstacles in the app. No statement about therapy or benefit. Three to five adults with different severity; each uses a device they know. Participation is voluntary and can stop at any time; no recording without written consent; invented content; about 20 minutes with breaks.

**Before:** a relative or speech and language therapist says how the person best shows yes and no. Agree on a stop sign.

**Tasks.** Say one short sentence, show the picture card, wait at least 10 seconds.

| Task | Success, observed |
|---|---|
| "You are thirsty. Say it with the app." | Right tile within two attempts, sentence heard |
| "Say it again." | Uses the button in the large view |
| "Go back." | Returns to the board without help |
| "Make it louder / repeat with no sound" (volume at 0) | Shows the screen to the other person or notices the volume |
| "Make a picture of this cup." | Tile with photo exists |
| "Show your card." | Card open |
| "Close the app. Open it again." | Finds the app and the tile |

**Record:** without help, with a hint, with a helping hand, not possible; where the finger hesitated; wrong taps; signs of stress. Ask at most one question with pictures: good, so-so, bad.

**Role of helpers:** may repeat the task, calm, stop. May not point, lead the hand, or comment. If the person asks for help, note it, then help.

**Evaluation:** a step that two people cannot do without help is a finding. Problems with speech, data loss or no way back are fixed before production.

The short guide for groups and professionals, in English, German and French, is part of `docs/partners/`.

## Findings

Emulator (Android 17) and iOS Simulator (iOS 27), 17.12.2026, debug builds of `4a27697`:

- Both, A2 area: cancelling the photo chooser in „Neue Kachel“ with a sentence typed asks „Satz verwerfen?“. The `cancel` event of the file input bubbles to the dialog's `cancel` handler in `home.ts`. Likely also affects the web app (not tested there).
- Android, A2: at 200 % system font size words break mid-word on the start board, in the bottom bar and in page titles; pictograms shrink or disappear and „Verstehe nicht“ is cut off. At 150 % only „Einstellungen“ breaks. The iOS rule `app-large-font` does not apply on Android.
- Both findings above are fixed in `137565e` and rechecked: photo cancel on emulator and simulator, 200 % text on the emulator (one column, no mid-word breaks).
- Passed on the emulator: card, settings and start page in landscape, photo from Files, backup and restore with the buttons, no personal text in the recovery copy after deleting, start and speech of a tile without internet, message for an own sentence without an offline voice, no outside request from the pages visited.
- Passed on the simulator: card, settings and start page in landscape.

Pixel 9 Pro XL (Android 17), 17.12.2026, debug build of `44cd377`:

- Own sentences are spoken by a female voice although „männlich“ is selected. Android names no gender, so the app fell back to the default voice.
- A photo taken for a new tile is not visibly selected until text is typed.
- „Neue Kachel“ has no cancel button (it was labelled „Schließen“).
- At 200 % the title, the card button and the answer row fill most of the start screen. Scrolling to the tiles did not work on the phone; not reproduced on the emulator.
- Fixed and rechecked on the phone: male voice, scrolling at maximum text size, the photo appearing at once. Changes: voice gender from the measured Google voices (German, English, French; no offline voices installed for the other six languages), larger photo preview with the picker closing, „Abbrechen“ on the new tile sheet, compact start page header at large text (header checked on the emulator only).
- Photo preview took 10 to 15 seconds: `canvas.toBlob` encodes during idle periods and needed 4.1 s for a small test image in the app; `toDataURL` needed 0.15 s. Changed for the tile photo and the lock screen picture.
