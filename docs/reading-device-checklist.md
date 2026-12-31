# “Lesen” / “Read”: manual acceptance on real phones

For the preview experiment (`docs/reading.md`). None of this can be measured in a test browser. Run it once on each
device and note device, system version, browser and build (`/build.json`). Use printed test texts without personal data.

Devices: one older iPhone (4 GB memory or less, Safari), one current iPhone, one older Android phone (4 GB or less,
Chrome), one current Android phone. Where the app is installed to the home screen, repeat steps 1 to 3 there.

Start: https://vorschau.tapforwords.pages.dev/de/ , then “Lesen” in the bar.

| # | Step | Expected | Fails when |
|---|---|---|---|
| 1 | Camera: “Foto aufnehmen”, photograph a printed letter upright | The camera opens, the text appears in paragraphs in reading order | No camera, a sideways or mirrored picture, no text |
| 2 | Camera: the same letter in landscape, and once in poor light | Text appears, or the page says that it sees no text and offers a new photo | The page stays on “Text wird erkannt …” |
| 3 | “Foto auswählen” with a photo from the library, and a screenshot | Text appears | The picker does not open, or large photos end in an error |
| 4 | Recognition quality: compare numbers, dates, prices, names and “nicht/kein” with the paper | They match; where not, “Original anzeigen” and “Text ändern” fix it | Wrong numbers without the note that words may be wrong |
| 5 | First use: note the time from choosing the photo to the text, on mobile data | A progress bar, then text; note the seconds | Longer than about 30 s, or no progress shown |
| 6 | Second photo right after: note the time | Clearly faster than the first | |
| 7 | Memory: photograph five letters in a row without closing the tab | Every one is recognised | The tab reloads, goes white or the browser closes: note after which photo |
| 8 | Memory: with ten other tabs or apps open, repeat step 1 | Text appears | Reload or white page |
| 9 | Reading aloud: tap a paragraph, then “Alles vorlesen” | The voice reads, the paragraph being read is marked, the screen follows | Silence without a message |
| 10 | Stop: tap “Stoppen” while it reads; lock the screen while it reads | It stops; after unlocking nothing reads by itself | It goes on reading, or starts again alone |
| 11 | Silent switch on (iPhone) and volume at zero | Note what happens; the page must not pretend to read forever | The mark moves on without any sound and never ends |
| 12 | Text in another language: choose it under “Sprache des Textes” | It reads in that language, or says that the device has no voice and shows no read-aloud controls | A message and read-aloud controls at the same time |
| 13 | Offline: after one recognition, switch on flight mode, reload, take a new photo | Recognition works, reading aloud works with a voice of the device | An error, or endless waiting |
| 14 | Offline, first use (other browser or cleared data): take a photo in flight mode | The page says that recognition needs the internet once and offers typing | Endless waiting |
| 15 | “Einfacher erklären” online | One tap: the note that the text is copied, ChatGPT opens; pasting there shows request and text | Nothing is copied, or ChatGPT opens with the text already in the address |
| 16 | “Einfacher erklären” in flight mode | The page says that this needs the internet; nothing opens | A browser error page |
| 17 | Return from ChatGPT to the app | The text is still shown (same tab), nothing is read aloud by itself | |
| 18 | Cancel: start a photo and close the camera without a picture | The start of “Lesen” is shown unchanged | An error message or a stuck “busy” screen |
| 19 | Cancel: while “Text wird erkannt …” shows, tap back | The start is shown; the text does not appear later | The text appears after leaving |
| 20 | Leave: go to “Schreiben” and back to “Lesen” | Photo and text are gone | The old text is still there |
| 21 | Large text: system text size at the largest step, phone upright | Nothing is cut off or wider than the screen; buttons stay reachable | Sideways scrolling, covered buttons |
| 22 | Screen reader (VoiceOver, TalkBack): start, take a photo, read the result | Every control has a name; the arrival of the text is announced | Unnamed buttons, no announcement |

Record for each device: steps passed, the two times from steps 5 and 6, and the point where step 7 or 8 failed, if any.
A failure in steps 7 or 8 decides whether the recognition needs a smaller picture size on phones.
