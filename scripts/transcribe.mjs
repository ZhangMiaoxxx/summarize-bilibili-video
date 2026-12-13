#!/usr/bin/env node
// Transcribe a Bilibili video through a public SenseVoice Gradio space.
// No login, no dependencies, nothing written to disk.

const BILI_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Referer: 'https://www.bilibili.com/',
};
const SPACE = (process.env.SENSEVOICE_SPACE || 'https://iic-sensevoice.ms.show').replace(/\/+$/, '');
const LANGS = ['auto', 'zh', 'en', 'yue', 'ja', 'ko', 'nospeech'];
const QUEUE_TIMEOUT_MS = 20 * 60 * 1000;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { input: null, lang: 'auto', json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') opts.json = true;
    else if (arg === '--lang') opts.lang = argv[++i] || 'auto';
    else if (arg === '-h' || arg === '--help') opts.help = true;
    else if (!opts.input) opts.input = arg;
  }
  return opts;
}

function usage() {
  console.log(
    'Usage: node scripts/transcribe.mjs <bilibili-url-or-bvid> [--lang auto|zh|en|yue|ja|ko|nospeech] [--json]',
  );
}

async function biliGet(url) {
  const res = await fetch(url, { headers: BILI_HEADERS });
  const body = await res.json();
  if (body.code !== 0) throw new Error(`Bilibili API ${body.code}: ${body.message || 'unknown error'}`);
  return body.data;
}

async function resolveVideo(bvid) {
  const view = await biliGet(`https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`);
  const play = await biliGet(
    `https://api.bilibili.com/x/player/playurl?bvid=${bvid}&cid=${view.cid}&fnval=16&qn=64`,
  );
  const streams = play.dash && play.dash.audio;
  if (!streams || streams.length === 0) {
    throw new Error('no audio stream available (the video may be paid, private, or region-locked)');
  }
  return {
    bvid,
    cid: view.cid,
    title: view.title,
    owner: view.owner && view.owner.name,
    duration: view.duration,
    audioUrl: streams[streams.length - 1].baseUrl,
  };
}

async function download(url) {
  const res = await fetch(url, { headers: BILI_HEADERS });
  if (!res.ok) throw new Error(`audio download failed: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function transcribe(buffer, filename, lang) {
  const form = new FormData();
  form.append('files', new Blob([buffer], { type: 'audio/mp4' }), filename);
  const upload = await fetch(`${SPACE}/upload`, { method: 'POST', body: form });
  if (!upload.ok) throw new Error(`upload to the recognition space failed: HTTP ${upload.status}`);
  const paths = await upload.json();

  const configRes = await fetch(`${SPACE}/config`);
  if (!configRes.ok) throw new Error(`recognition space unreachable: HTTP ${configRes.status}`);
  const config = await configRes.json();
  const fnIndex = (config.dependencies || []).findIndex((d) => d.api_name === 'model_inference');
  if (fnIndex < 0) throw new Error('recognition space API changed: model_inference not found');

  const sessionHash = Math.random().toString(36).slice(2);
  const join = await fetch(`${SPACE}/queue/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      data: [
        {
          path: paths[0],
          orig_name: filename,
          size: buffer.length,
          mime_type: 'audio/mp4',
          meta: { _type: 'gradio.FileData' },
        },
        lang,
      ],
      fn_index: fnIndex,
      session_hash: sessionHash,
    }),
  });
  if (!join.ok) throw new Error(`queue join failed: HTTP ${join.status}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), QUEUE_TIMEOUT_MS);
  let body;
  try {
    const stream = await fetch(`${SPACE}/queue/data?session_hash=${sessionHash}`, {
      signal: controller.signal,
    });
    body = await stream.text();
  } catch (err) {
    throw new Error(
      err.name === 'AbortError' ? 'recognition timed out (very long audio)' : `queue stream failed: ${err.message}`,
    );
  } finally {
    clearTimeout(timer);
  }

  for (const line of body.split('\n')) {
    if (!line.startsWith('data: ')) continue;
    let event;
    try {
      event = JSON.parse(line.slice(6));
    } catch {
      continue;
    }
    if (event.msg !== 'process_completed') continue;
    if (!event.success) throw new Error('the recognition space failed to process the audio');
    const text = event.output && event.output.data && event.output.data[0];
    if (typeof text !== 'string') throw new Error('unexpected response from the recognition space');
    return text;
  }
  throw new Error('no result returned by the recognition space');
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help || !opts.input) {
  usage();
  process.exit(opts.help ? 0 : 1);
}
const bvid = String(opts.input).match(/BV[0-9A-Za-z]{10}/);
if (!bvid) fail('could not find a BV id in the input');
if (!LANGS.includes(opts.lang)) fail(`--lang must be one of ${LANGS.join(', ')}`);

try {
  const video = await resolveVideo(bvid[0]);
  const audio = await download(video.audioUrl);
  const transcript = await transcribe(audio, `${video.bvid}.m4s`, opts.lang);
  if (opts.json) {
    console.log(JSON.stringify({ ...video, transcript }, null, 2));
  } else {
    console.log(`# ${video.title}`);
    console.log(`UP: ${video.owner} | ${video.bvid} | ${Math.round(video.duration / 60)} min`);
    console.log('');
    console.log(transcript);
  }
} catch (err) {
  fail(err.message);
}
