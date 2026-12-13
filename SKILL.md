---
name: summarize-bilibili-video
description: Transcribe a Bilibili (B站) video and summarize it without watching it. Pulls the audio stream from Bilibili's public API, sends it to a public SenseVoice speech-recognition space, and returns a transcript to summarize. Use when the user pastes a bilibili.com/video/BV... link or a BV id and asks for a summary, 总结, 文字稿, 字幕, or transcript of that video. Needs no login, no install, and writes nothing to disk.
---

# Summarize Bilibili Video

## Overview

`scripts/transcribe.mjs` turns a Bilibili link into a transcript. Summarize the transcript yourself.

## Steps

1. Run the script with the link or BV id from the user's message:

   ```bash
   node scripts/transcribe.mjs "<url-or-bvid>"
   ```

   Add `--lang zh|en|yue|ja|ko|nospeech` to force a language (default `auto`), or `--json` to get title, owner, duration and transcript as JSON.

2. Write the summary from the transcript. The transcript is unpunctuated and garbles technical terms, so fix names, acronyms and product names from context, and flag any term that stays ambiguous.

3. Draw a mind map with markmap only when the user explicitly asks for one.

## Notes

- Nothing is written to disk: the audio is fetched into memory and uploaded to the recognition space.
- The recognition space is a public third-party demo, so the audio leaves the machine. Say so if the user asks about privacy.
- Works on any public video that has an audio stream. Paid, private or region-locked videos fail with `no audio stream available`.
- Bilibili's own subtitles and AI summary require a login, so they are not used. Do not offer them as an alternative.
- Very long videos can time out. If the script reports a timeout, tell the user instead of retrying.
- If the space is down, point `SENSEVOICE_SPACE` at another Gradio space exposing `model_inference`.

## Resources

- `scripts/transcribe.mjs` — link or BV id in, transcript out. Node 18+, no dependencies.
