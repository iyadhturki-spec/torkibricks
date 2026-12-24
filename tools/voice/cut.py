"""Cuts long voice takes into one recording per line and writes src/game/voiceFiles.ts.

python3 tools/voice/cut.py <folder>

The folder holds lines.json ({"en": [...], "ar": [...]}, in the order voiceLines gives them), batches.json
({"en": [[[index, text], ...], ...], "ar": ...}) and one take per batch: en0.mp3, en1.mp3, ar0.mp3 ...
A take reads its lines in order with a long pause between them. The cuts are the pauses that make each piece
as long as its words need; every piece that looks too short or too long is printed, so it can be recorded again.
"""
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
RATE = 44100


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def pauses(sound):
    """Every quiet stretch of 0.15 s or more, as (start, end) in seconds."""
    hop = RATE // 100
    n = len(sound) // hop
    loud = 20 * np.log10(np.sqrt((sound[: n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-6)
    quiet = np.concatenate([[False], loud < -42, [False]]).astype(int)
    starts, ends = np.where(np.diff(quiet) == 1)[0], np.where(np.diff(quiet) == -1)[0]
    return [(a / 100, b / 100) for a, b in zip(starts, ends) if b - a >= 15], n / 100


def cut(sound, lines):
    """The (start, end) of every line, and how its length compares with what its words need."""
    gaps, length = pauses(sound)
    first = gaps[0][1] if gaps and gaps[0][0] < 0.05 else 0
    last = gaps[-1][0] if gaps and gaps[-1][1] > length - 0.1 else length
    gaps = [g for g in gaps if g[0] > first and g[0] < last]
    starts, ends = [first] + [g[1] for g in gaps], [g[0] for g in gaps] + [last]
    size = [g[1] - g[0] for g in gaps] + [1.0]
    need = [len(re.sub('[\u064b-\u0652]', '', text)) + 6 for text in lines]
    rate = max(last - first - (len(lines) - 1), 60) / sum(need)
    for _ in range(3):
        def cost(i, a, b):
            inside = sum(max(0, size[g] - 0.7) * 4 for g in range(a, b))
            return np.log(max(ends[b] - starts[a], 0.05) / (rate * need[i])) ** 2 * 6 + inside + max(0, 1 - size[b]) * 4

        best = [{b: (cost(0, 0, b), -1) for b in range(min(14, len(ends)))}]
        for i in range(1, len(lines)):
            row = {}
            for b in range(i, len(ends)):
                options = [(best[-1][a][0] + cost(i, a + 1, b), a) for a in range(max(i - 1, b - 14), b) if a in best[-1]]
                if options:
                    row[b] = min(options)
            best.append(row)
        pieces, b = [], len(ends) - 1
        for row in reversed(best):
            before = row[b][1]
            pieces.append((starts[before + 1], ends[b]))
            b = before
        pieces.reverse()
        rate = float(np.median([(b - a) / n for (a, b), n in zip(pieces, need)]))
    return [(a, b, (b - a) / (rate * n)) for (a, b), n in zip(pieces, need)]


def save(job):
    """One line: the same loudness for all, soft ends, no names or dates inside the file."""
    path, sound = job
    frame = RATE // 50
    level = np.sqrt((sound[: len(sound) // frame * frame].reshape(-1, frame) ** 2).mean(1))
    loud = np.sqrt((level[level > level.max() * 0.1] ** 2).mean())
    sound = sound * min(10 ** (-19 / 20) / loud, 0.94 / np.abs(sound).max())
    fade = int(0.03 * RATE)
    sound[:fade] *= np.linspace(0, 1, fade)
    sound[-fade:] *= np.linspace(1, 0, fade)
    raw = (sound * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '48k', '-map_metadata', '-1', path], input=raw, check=True)


def main(folder):
    lines = json.load(open(os.path.join(folder, 'lines.json'), encoding='utf8'))
    batches = json.load(open(os.path.join(folder, 'batches.json'), encoding='utf8'))
    jobs = []
    for lang in ('en', 'ar'):
        os.makedirs(os.path.join(ROOT, 'assets/sounds/voice', lang), exist_ok=True)
        for number, batch in enumerate(batches[lang]):
            sound = load(os.path.join(folder, f'{lang}{number}.mp3'))
            for (index, text), (a, b, fit) in zip(batch, cut(sound, [text for _, text in batch])):
                if fit < 0.62 or fit > 1.6:
                    print(f'listen to {lang}/{index}.mp3 ({fit:.2f} of the length expected): {text}')
                jobs.append((os.path.join(ROOT, 'assets/sounds/voice', lang, f'{index}.mp3'), sound[int(max(0, a - 0.06) * RATE) : int((b + 0.12) * RATE)].copy()))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(save, jobs))
    out = "// Written by tools/voice/cut.py: which recording says which words. Do not edit by hand.\nexport const VOICE_FILES: Record<'en' | 'ar', Record<string, number>> = {\n"
    for lang in ('en', 'ar'):
        out += f'  {lang}: {{\n'
        for index, text in enumerate(lines[lang]):
            out += f"    {json.dumps(text, ensure_ascii=False)}: require('../../assets/sounds/voice/{lang}/{index}.mp3'),\n"
        out += '  },\n'
    with open(os.path.join(ROOT, 'src/game/voiceFiles.ts'), 'w', encoding='utf8') as f:
        f.write(out + '};\n')
    print(len(jobs), 'recordings')


main(sys.argv[1])
