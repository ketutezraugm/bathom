// ElevenLabs VO for the demo video. Key from .env (ELEVENLABS_API_KEY), never logged.
//   node --env-file=.env video/audio/vo.mjs voices                 list the account's voices
//   node --env-file=.env video/audio/vo.mjs audition <id> [<id>..] s01+s03 per voice, blind-labelled
//   node --env-file=.env video/audio/vo.mjs render <id>             every line in lines.json + word times
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const AUDIO = join(here, '..', 'assets', 'audio');
const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY?.startsWith('sk_')) throw new Error('ELEVENLABS_API_KEY missing or malformed in .env');
const MODEL = process.env.ELEVENLABS_MODEL ?? 'eleven_multilingual_v2';
const lines = JSON.parse(readFileSync(join(here, 'lines.json'), 'utf8'));

async function api(path, body) {
  const res = await fetch(`https://api.elevenlabs.io${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'xi-api-key': KEY, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
  return res.json();
}

// One line with its neighbours as context, so the intonation runs on across lines.
async function speak(voice, i, out) {
  const r = await api(`/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
    text: lines[i].text,
    model_id: MODEL,
    previous_text: lines[i - 1]?.text,
    next_text: lines[i + 1]?.text,
    voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true },
  });
  if (typeof r.audio_base64 !== 'string' || !r.alignment?.characters) throw new Error('unexpected TTS response');
  writeFileSync(`${out}.mp3`, Buffer.from(r.audio_base64, 'base64'));
  const { characters: ch, character_start_times_seconds: s, character_end_times_seconds: e } = r.alignment;
  const words = [];
  let w = null;
  ch.forEach((c, k) => {
    if (/\s/.test(c)) return void (w = null);
    if (!w) words.push((w = { text: '', start: s[k], end: e[k] }));
    w.text += c;
    w.end = e[k];
  });
  writeFileSync(`${out}.words.json`, JSON.stringify(words, null, 1));
}

const [cmd, ...ids] = process.argv.slice(2);
if (cmd === 'voices') {
  const { voices } = await api('/v1/voices');
  for (const v of voices) console.log(v.voice_id, v.name, v.category, JSON.stringify(v.labels ?? {}));
} else if (cmd === 'audition') {
  const dir = join(AUDIO, 'audition');
  mkdirSync(dir, { recursive: true });
  const key = [];
  for (const [n, id] of ids.entries()) {
    const label = `E${n + 1}`;
    for (const i of [0, 1]) await speak(id, i, join(dir, `${label}-${lines[i].id}`));
    key.push(`${label} ${id}`);
  }
  writeFileSync(join(dir, '.key'), key.join('\n')); // the blind key; read after the pick
  console.log('auditions:', key.map((k) => k.split(' ')[0]).join(', '));
} else if (cmd === 'render') {
  const dir = join(AUDIO, 'vo');
  mkdirSync(dir, { recursive: true });
  for (const i of lines.keys()) await speak(ids[0], i, join(dir, lines[i].id));
  console.log(`rendered ${lines.length} lines with ${MODEL}`);
} else throw new Error('usage: voices | audition <id..> | render <id>');
