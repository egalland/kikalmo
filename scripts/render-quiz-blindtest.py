"""Render the public-domain themes as original, local MP3 performances.

Run from the repository root. Each note is a pitch followed by its duration in
beats. A chord such as D/A denotes two successive half-bars (D then A).
"""
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt

spec = importlib.util.spec_from_file_location('quiz_studio', Path(__file__).with_name('render-quiz-music.py'))
studio = importlib.util.module_from_spec(spec)
spec.loader.exec_module(studio)
RATE = studio.RATE
NOTES = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}


def pitch(label):
    name, accidental, octave = re.fullmatch(r'([A-G])([#b]?)(-?\d+)',label).groups()
    return 12 * (1 + int(octave)) + NOTES[name] + {'#':1,'b':-1,'':0}[accidental]


def shape_chord(symbol):
    name, mode = re.fullmatch(r'([A-G][#b]?)(m|7)?',symbol).groups()
    root = pitch(name + '3')
    return root, [0,3 if mode == 'm' else 4,7] + ([10] if mode=='7' else [])


class Arrangement(studio.Session):
    def __init__(self, score):
        self.key = score['key']
        self.score = score
        self.groove = score['style']
        self.bar = score['meter']
        self.notes = [(label,float(duration)) for label,duration in (note.split(':') for note in score['melody'].split())]
        # Repeat the entire short phrase, never cut it to fit the quiz clock.
        self.beats = sum(duration for _,duration in self.notes)
        if self.beats * 60 / score['bpm'] < 9.6:
            self.notes *= 2
            self.beats *= 2
        self.beat = np.clip(self.beats * 60 / score['bpm'],10.0,15.6) / self.beats
        self.audio = np.zeros((round(RATE * (self.beats * self.beat + .40)),2))
        self.rng = np.random.default_rng(int(hashlib.sha256(self.key.encode()).hexdigest()[:8],16))

    def accompaniment(self):
        chords = self.score['chords']
        bar_start = 0
        bar_number = 0
        # Keep the melodic phrase in front of a lighter electronic rhythm section.
        self.drums()
        self.audio *= .38
        while bar_start < self.beats:
            symbols = chords[bar_number % len(chords)].split('/')
            chord_length = self.bar / len(symbols)
            for section, symbol in enumerate(symbols):
                start = bar_start + section * chord_length
                if start >= self.beats:
                    continue
                root, intervals = shape_chord(symbol)
                bass = root - 12
                self.instrument(start,bass,min(.86,chord_length*.64),'bass',.30,-.04)
                if start + chord_length*.65 < self.beats:
                    self.instrument(start + chord_length*.65,bass+7,chord_length*.27,'bass',.15,.04)
                for i,n in enumerate(intervals):
                    if self.groove in ('lofi','waltz','trap'):
                        self.instrument(start,root+n,chord_length*.93,'pad',.105,[-.5,.25,.48,-.19][i])
                    else:
                        for off in [.5,chord_length-.48]:
                            self.instrument(start+off,root+n+12,.34,'keys',.12,[-.5,.26,.48,-.24][i])
            bar_start += self.bar
            bar_number += 1

    def render_clip(self):
        self.accompaniment()
        when = 0
        for label,length in self.notes:
            if label != 'R':
                note = pitch(label)
                # Synth lead plus soft electric keys: a clean attack and a held body.
                self.instrument(when,note,length*.94,self.score['voice'],.62,-.045)
                self.instrument(when,note,length*.9,'keys',.23,.095)
                if self.groove in ('garage','house','retro') and length >= 1:
                    self.instrument(when+.02,note+12,length*.63,'pluck',.10,.22)
            when += length
        mix = sosfilt(butter(2,32,btype='highpass',fs=RATE,output='sos'),self.audio,axis=0)
        mix = np.tanh(mix * 1.22)
        rms = np.sqrt(np.mean(mix[:round(self.beats*self.beat*RATE)]**2))
        mix *= min(.195 / rms, .86 / np.max(np.abs(mix)))
        mix[-round(.15*RATE):] *= np.linspace(1,0,round(.15*RATE))[:,None]
        return np.int16(np.clip(mix,-1,1) * 32767)


if __name__ == '__main__':
    for score in json.loads(Path('data/quiz-blindtest-tunes.json').read_text()):
        clip = Arrangement(score).render_clip()
        path = Path('public') / score['audio'].lstrip('/')
        path.parent.mkdir(parents=True,exist_ok=True)
        subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-f','s16le',
                        '-ar',str(RATE),'-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','112k',
                        '-write_id3v1','0','-id3v2_version','0',str(path)],
                       input=clip.astype('<i2').tobytes(),check=True)
        print(f"{score['title']}: {len(clip)/RATE:.1f} s",flush=True)
