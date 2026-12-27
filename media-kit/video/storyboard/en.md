# Tap for Words | demonstration video

Status: production storyboard. No video has been rendered.

## Master concept

35 seconds, vertical 9:16, real screen capture with readable text overlays. The interface should do the explaining. Avoid a stock patient, dramatization, artificial testimony and invented app screens. No background music is necessary. Use actual non-personal app speech if recorded; ensure the video also works muted.

| Time | Picture / interaction | Text overlay |
| --- | --- | --- |
| 0–4 s | Real main screen, at rest | When words are hard to find. |
| 4–12 s | Tap a default picture tile and show the large phrase; let it speak | Tap a picture. |
| 12–20 s | Open Write, enter a short fictional message; show it large | Write what you want to say. |
| 20–28 s | Open the aphasia card, showing a generic sample with no personal details | Help others understand. |
| 28–35 s | Calm end screen with icon and URL | Tap for Words. Free. No ads. No sign-up. |

## Production notes

- Record an actual supported browser build, in a clean context with the appropriate language and working speech. No personal data.
- Keep touch markers unobtrusive; respect normal UI timing and leave enough reading time. No rapid cuts or flashing.
- Overlay copy must match the demonstrated function. If speech is unavailable, do not fake it.
- Provide accessible captions for all audible content and a plain-text transcript. Make the final URL readable even without a QR reader.
- Produce a clean 1080 × 1920 MP4 and a caption file. Do not crop to a landscape layout if the app becomes unreadable; compose a separate landscape version if needed.
- Use English first; capture localized interface and localized overlays for each adaptation rather than overlaying translated copy on unrelated UI.
- Suggested pipeline: Playwright-driven browser interaction, capture, and FFmpeg encoding. Validate rendered output on a phone before approval. Reuse existing capture scripts when practical.

Publish only after Marc approves the finished video. Store reproducible source specifications here; choose hosting for the rendered master separately.
