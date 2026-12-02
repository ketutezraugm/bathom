"""Mix VO + bed + SFX into video/assets/audio/mix.wav at -14 LUFS / -1 dBTP (YouTube).

Usage: python video/audio/mix.py
VO starts come from lines.json `at` (s04, s06, s08 land their payoff words on the composition's beats);
the bed ducks under the VO; SFX follow VIDEO-BRIEF section 10.
"""
import json
import re
import subprocess
from pathlib import Path

A = Path(__file__).resolve().parents[1] / 'assets' / 'audio'
LEN = 130

VO = {l['id']: l['at'] for l in json.loads((A.parents[1] / 'audio' / 'lines.json').read_text(encoding='utf-8'))}
SFX = [  # (file, start s, gain dB)
    ('sfx-ping', 0.0, -6), ('sfx-descend', 3.5, -8), ('sfx-ping', 4.3, -10),
    ('sfx-tick', 9.375, -14), ('sfx-tick', 20.625, -12), ('sfx-thud', 42.81, -6),
    ('sfx-rise', 63.75, -12), ('sfx-tick', 65.625, -12), ('sfx-tick', 68.125, -12),
    ('sfx-ping', 125.0, -6),
]
BED_DB = -2


def ffmpeg(args):
    return subprocess.run(['ffmpeg', '-v', 'info', '-y', *args], capture_output=True, text=True, check=True).stderr


inputs, chains, vo_tags, sfx_tags = ['-i', str(A / 'bed.wav')], [], [], []
for n, (line, at) in enumerate(VO.items(), 1):
    inputs += ['-i', str(A / 'vo' / f'{line}.mp3')]
    ms = int(at * 1000)
    chains.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[vo{n}]')
    vo_tags.append(f'[vo{n}]')
for k, (name, at, db) in enumerate(SFX, len(VO) + 1):
    inputs += ['-i', str(A / f'{name}.wav')]
    ms = int(at * 1000)
    chains.append(f'[{k}:a]aresample=48000,volume={db}dB,adelay={ms}|{ms}[fx{k}]')
    sfx_tags.append(f'[fx{k}]')
graph = ';'.join(chains + [
    f'{"".join(vo_tags)}amix=inputs={len(vo_tags)}:normalize=0,apad=whole_dur={LEN}[vo]',
    '[vo]asplit[vomain][vokey]',
    f'[0:a]volume={BED_DB}dB[bedin]',
    '[bedin][vokey]sidechaincompress=threshold=0.02:ratio=6:attack=30:release=500[bed]',
    f'{"".join(sfx_tags)}amix=inputs={len(sfx_tags)}:normalize=0,apad=whole_dur={LEN}[fx]',
    f'[vomain][bed][fx]amix=inputs=3:normalize=0,atrim=0:{LEN}[pre]',
])

pre = A / 'mix-pre.wav'
ffmpeg([*inputs, '-filter_complex', graph, '-map', '[pre]', '-ar', '48000', str(pre)])
# Two-pass loudnorm: measure, then apply linearly.
m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', ffmpeg(
    ['-i', str(pre), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'])).group(0))
ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
ffmpeg(['-i', str(pre), '-af', ln, '-ar', '48000', str(A / 'mix.wav')])
pre.unlink()
print('wrote', A / 'mix.wav')
