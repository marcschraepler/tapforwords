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

1. Adding the app: the steps shown under „Einstellungen“ match what the device really offers.
2. Open once online, then switch to airplane mode: the app starts, tiles speak, photos show.
3. In airplane mode, „Wort finden“ gives an understandable message.
4. Restart the device: sentences, photos and „Meine Aphasiekarte“ are still there.

## 3. Speech and sound

1. A tile speaks on the first tap after a fresh start.
2. iPhone silent switch on: note whether you hear sound.
3. Change the voice in „Einstellungen“ and test it.
4. Lock and unlock the screen, or take a call: sound still works afterwards.

## 4. Layout and input

1. Nothing hidden behind Dynamic Island, home indicator or Android navigation bar.
2. With the keyboard open in „Nachricht schreiben“, text field and buttons stay reachable.
3. Sheets and the large display close reliably, with no accidental second tap.
4. Portrait and landscape: no horizontal scrolling.

## 5. Backup

1. „Meine Daten“ → „Daten sichern“: you can find the file afterwards.
2. „Zurücksetzen“, then „Daten wiederherstellen“: sentences, photos and card come back.
3. Restore the file in the other setup on the same device (browser ↔ installed app).

## 6. Accessibility

1. VoiceOver (A, B) and TalkBack (C): swipe through the board (including „Bearbeiten“ in the large view and the sheets), „Text schreiben“ and „Einstellungen“. Every control has a meaningful name, the order is logical, open sheets keep the focus.
2. Largest text size: no cut-off or overlapping labels.
3. „Kontrast erhöhen“ and „Transparenz reduzieren“: the action bar and tiles remain readable.
4. „Bewegung reduzieren“: nothing moves noticeably.

## Findings

