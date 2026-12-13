[中文](README.md) | **English**

# summarize-bilibili-video

Turn a Bilibili video into a transcript and a summary, without watching it.

Give it a Bilibili link or BV id: the script pulls the audio stream, sends it to a public speech-recognition service, and an AI writes the summary. **No login, no dependencies, nothing written to disk.**

## Features

- No login — Bilibili's own subtitles and AI summary both require an account; this path avoids them
- Zero dependencies — just Node 18+, no ffmpeg, no Python packages, no models
- Nothing on disk — the audio is handled in memory and dropped
- No quota — does not rely on parser sites that cap you at 5 requests a day

## Requirements

- Node.js 18 or newer (uses built-in `fetch`, `FormData`, `Blob`)
- Network access to `api.bilibili.com` and `iic-sensevoice.ms.show`

## Install

Drop the whole directory into Qoder's skills folder:

- Project level: `<project>/.qoder/skills/summarize-bilibili-video/`
- User level: `~/.qoder-cn/skills/summarize-bilibili-video/`

Restart the session or run `/skills reload`, then invoke it with `/summarize-bilibili-video`.

## Usage

Run the script directly:

```bash
node scripts/transcribe.mjs "https://www.bilibili.com/video/BV16ZDWBbExg/"
```

Options:

| Flag | Description |
| --- | --- |
| `--lang <code>` | Force a language: `auto` (default), `zh`, `en`, `yue`, `ja`, `ko`, `nospeech` |
| `--json` | Emit JSON with title, uploader, duration and transcript |

Example output:

```
# 导师看了不皱眉的科研绘图教程｜CCF-A录用Figure讲解
UP: 电脑__简单 | BV16ZDWBbExg | 6 min

绘图原则、逻辑和细节……
```

## How it works

1. `x/web-interface/view` for the cid
2. `x/player/playurl?fnval=16` for the audio-only stream
3. Download that stream into memory
4. Upload it to the public SenseVoice space on ModelScope (`iic-sensevoice.ms.show`) through Gradio's `/upload` → `/queue/join` → `/queue/data`
5. Return the transcript, which the AI then summarizes

## Limitations

- Paid, private or region-locked videos have no reachable audio stream
- Very long videos can time out during recognition
- The transcript is unpunctuated and often garbles proper nouns and acronyms, so summaries need corrections from context
- The recognition service is a public demo and may be flaky; point `SENSEVOICE_SPACE` at another space to switch

## Privacy

The audio is uploaded to a third-party public service (the SenseVoice space on ModelScope). Do not use this pipeline for sensitive video content.
