"""Offline renderer for Kikalmo's own listening exercises. Run from the repository root."""
from pathlib import Path
import hashlib
import json
import re
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt

RATE = 32000
TAU = 2 * np.pi
TUNES = json.loads(Path('lib/quiz-tunes.json').read_text())
PRESETS = {
    'disco': (117, 'house'), 'trap': (140, 'trap'), 'breaks': (174, 'break'),
    'dembow': (98, 'latin'), 'retro': (108, 'retro'), 'garage': (132, 'garage'),
    'echo': (113, 'ambient'), 'halftime': (132, 'trap'), 'arp': (114, 'garage'),
    'filter': (118, 'ambient'), 'tom': (118, 'break'), 'stop': (110, 'house'),
    'slide': (139, 'trap'), 'bell': (136, 'trap'), 'reverse': (126, 'house'),
    'three': (119, 'waltz'), 'octave': (118, 'house'), 'pad': (104, 'lofi'),
    'intro': (120, 'house'), 'trem': (119, 'ambient'), 'transpose': (116, 'retro'),
    'fade': (115, 'garage'), 'double': (122, 'house'), 'reply': (97, 'lofi'),
    'jacques': (125, 'house'), 'clair': (113, 'lofi'), 'maman': (135, 'garage'),
    'joy': (120, 'retro'), 'jingle': (158, 'break'), 'birthday': (115, 'waltz'),
}


def times(seconds):
    return np.arange(max(1, round(seconds * RATE))) / RATE


def shape(t, attack=.01, release=.06):
    return np.minimum(1, t / attack) * np.minimum(1, np.maximum(0, (t[-1] - t) / release))


def band(signal, cutoff, kind):
    return sosfilt(butter(2, cutoff, btype=kind, fs=RATE, output='sos'), signal)


def tone(pitch, duration, color, bend=0):
    t = times(duration)
    f = 440 * 2 ** ((pitch - 69) / 12)
    phase = TAU*f*t if not bend else TAU*np.cumsum(f * 2 ** (bend * np.clip(t / (duration * .74), 0, 1)/12))/RATE
    if color == 'bass':
        return np.tanh(1.28*np.sin(phase) + .37*np.sin(2*phase)+.23*np.exp(-t*8)*np.sin(3*phase))*shape(t,.015,.04)
    if color == 'keys':
        return (np.sin(phase + 1.1*np.exp(-6*t)*np.sin(2*phase)) + .19*np.sin(2*phase))*np.exp(-2.5*t)*shape(t,.004,.06)
    if color == 'bell':
        return (np.sin(phase) + .75*np.sin(1.47*phase)+.2*np.sin(2.41*phase))*np.exp(-10*t)*shape(t,.002,.03)
    detune = 1.004 if color in ('pad','retro') else 1.001
    harmonics = min(12, int((RATE/2-100)/f))
    wave = sum((np.sin(n*phase) + .62*np.sin(n*phase*detune)) / n for n in range(1,harmonics+1))
    if color == 'pad':
        return wave * shape(t,.095,.13) * .54
    if color == 'retro':
        return wave * shape(t,.014,.06) * np.exp(-1.1*t)*.55
    return wave * shape(t,.004,.065)*np.exp(-5*t)*.62


def drum(name, rng, pitch=140):
    length = {'kick':.34,'snare':.20,'hat':.11,'open':.26,'tom':.31,'rim':.09,'shaker':.09}[name]
    t = times(length)
    noise = rng.normal(0,.7,len(t))
    if name=='kick':
        phase = TAU*(49*t+2.8*(1-np.exp(-53*t)))
        signal = np.sin(phase)*np.exp(-13*t) + .11*noise*np.exp(-160*t)
    elif name=='snare':
        snap = band(noise, [1100,7200],'bandpass')
        signal = .9*snap*(np.exp(-21*t)+ .52*np.exp(-48*np.abs(t-.021))) + .3*np.sin(TAU*186*t)*np.exp(-30*t)
    elif name in ('hat','open','shaker'):
        signal = band(noise, [4200,11200],'bandpass')*np.exp(-t*(18 if name=='open' else 52))
    elif name=='tom':
        phase = TAU*pitch*(t+.014*(1-np.exp(-22*t)))
        signal = (np.sin(phase)+.2*np.sin(phase*1.58))*np.exp(-t*13)+.15*noise*np.exp(-60*t)
    else:
        signal = (.55*np.sin(TAU*1360*t)+.45*np.sin(TAU*1720*t))*np.exp(-59*t)
    return signal * shape(t,.001,.012)


class Session:
    def __init__(self, key):
        self.key = key
        bpm,self.groove = PRESETS[key]
        self.beat = 60/bpm
        self.bar = 3 if self.groove=='waltz' else 4
        notes = TUNES.get(key,{}).get('notes',[])
        self.beats = sum(n[1] for n in notes) if notes else self.bar*2
        self.audio = np.zeros((round(RATE*(self.beats*self.beat+.30)),2))
        self.rng = np.random.default_rng(int(hashlib.sha256(key.encode()).hexdigest()[:8],16))
        self.root = 48 if notes else int(self.rng.choice([45,46,48,50,52,53]))

    def put(self, beat, sig, volume, pan=0):
        index=round(beat*self.beat*RATE)
        if index >= len(self.audio): return
        sample = sig[:len(self.audio)-index] * volume
        self.audio[index:index+len(sample)] += sample[:,None] * np.array([np.sqrt((1-pan)/2), np.sqrt((1+pan)/2)])

    def instrument(self, beat, pitch, beats, color, volume, pan=0, bend=0):
        signal = tone(pitch, beats*self.beat,color,bend)
        self.put(beat, signal, volume, pan)
        # Short stereo early reflections, kept below the dry part.
        if color != 'bass':
            self.put(beat+.075,signal,volume*.065,-.5)
            self.put(beat+.117,signal,volume*.045,.6)

    def hit(self, beat, name, volume, pan=0, pitch=140):
        self.put(beat,drum(name,self.rng,pitch),volume,pan)

    def drums(self):
        kicks = {'house':[0,1,2,3],'retro':[0,1,2,3],'lofi':[0,1.75,2.5],
                 'break':[0,1.75,2.5],'trap':[0,1.5,2.75],'garage':[0,1.75,2.5],
                 'latin':[0,2],'waltz':[0],'ambient':[]}[self.groove]
        snares = {'trap':[2],'latin':[.75,2.5],'waltz':[],'ambient':[]}.get(self.groove,[1,3])
        for b in range(0,int(np.ceil(self.beats)),self.bar):
            for k in kicks:
                if b+k<self.beats and not (self.key=='stop' and b+k==3):
                    self.hit(b+k,'kick',.73)
            if self.key=='intro' and b==0: continue
            for s in snares:
                if b+s<self.beats: self.hit(b+s,'snare',.47,.04)
            if self.groove == 'ambient': continue
            for step in range(self.bar*2):
                offset = step/2 + (.15 if self.groove=='garage' and step%2 else 0)
                if b+offset<self.beats:
                    self.hit(b+offset,'open' if self.groove in ('house','retro') and step%2 else 'hat',
                             .22 if step%2 else .14, .24 if step%2 else -.16)
            if self.key=='trap':
                for offset in [2.125,2.25,2.375,3.125,3.25,3.375,3.625,3.75,3.875]:
                    self.hit(b+offset,'hat',.22,.22)
            if self.groove in ('break','garage') and b+3.75 < self.beats:
                self.hit(b+3.75,'snare',.17,-.08)
            if self.groove=='latin':
                for step in [1.5,3.25,3.75]: self.hit(b+step,'rim',.18,.24)

    def backing(self):
        key=self.key
        if key in ('filter','trem','echo','slide','three','intro'): return
        for b in range(0,int(np.ceil(self.beats)),self.bar):
            # Familiar tunes stay over their tonic/dominant. Originals change chord on bar two.
            root=self.root+(0 if b==0 or key in TUNES else 5)
            third=4 if key in TUNES or key in ('disco','octave','pad') else 3
            if key not in ('reply','octave'):
                offsets = [0,1.5,2.75] if self.bar==4 else [0,2]
                for i,off in enumerate(offsets):
                    self.instrument(b+off,root-12+([0,0,7][i]),.93 if i==0 else .51,'bass',.30)
            if key in ('arp','double','transpose','reply'): continue
            for i,n in enumerate([0,third,7,10] if key not in TUNES else [0,4,7]):
                if key=='pad':
                    self.instrument(b,root+n+12,3.96,'pad',.18,[-.43,.28,-.12,.41][i])
                elif self.bar==3:
                    for offset in [1,2]: self.instrument(b+offset,root+n+12,.42,'keys',.13,-.25+i*.2)
                elif key not in ('tom','halftime'):
                    for offset in [.5,2.5]:
                        self.instrument(b+offset,root+n+12,.43,'keys',.12,-.4+i*.24)

    def top(self):
        key=self.key
        if key in TUNES:
            beat=0
            for label,length in TUNES[key]['notes']:
                letter,octave=re.fullmatch(r'([A-G])([0-9])',label).groups()
                pitch=12*(int(octave)+1)+{'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[letter]
                voice = 'keys' if key in ('clair','birthday') else ('retro' if key=='joy' else 'pluck')
                self.instrument(beat,pitch+12,length*.90,voice,.57)
                beat+=length
            return
        if key=='echo':
            for b,n in [(0,12),(2,15),(4,19),(6,17)]:
                for tap,gain in enumerate([.64,.38,.23,.14,.08]):
                    self.instrument(b+tap*.375,self.root+n,.22,'pluck',gain,[-.15,.45,-.45,.32,-.25][tap])
        elif key=='slide':
            for b in [0,2.5,4,6.5]:
                self.instrument(b,self.root-12,1.45,'bass',.77,bend=12)
        elif key=='filter':
            t=times(self.beats*self.beat)
            for side,pitch in enumerate([0,3,7]):
                f=440*2**((self.root+pitch+12-69)/12)
                # Each upper harmonic opens later. The fundamental stays in tune throughout.
                sig=sum(np.sin(TAU*t*f*h)/h * np.minimum(1,(.01+3*t/t[-1])**(h/3)) for h in range(1,17))
                self.put(0,sig*shape(t,.08,.14),.23,(side-1)*.3)
        elif key=='trem':
            t=times(self.beats*self.beat)
            sig=tone(self.root+12,t[-1]+1/RATE,'pad')
            self.put(0,sig*(.54+.45*np.sin(TAU*t*2/self.beat)),.71)
        elif key=='three':
            for b in [0,3]:
                self.instrument(b,self.root-12,1,'bass',.58)
                for beat in [1,2]:
                    for n in [0,3,7]: self.instrument(b+beat,self.root+12+n,.48,'keys',.29)
        elif key=='intro':
            self.instrument(4,self.root-12,2,'bass',.79)
            self.instrument(6,self.root-5,1.8,'bass',.75)
        elif key=='tom':
            for i,pitch in enumerate([265,202,145,93]):
                self.hit(6+i*.5,'tom',.72,pan=-.3+i*.2,pitch=pitch)
        elif key=='reverse':
            t=times(1.6*self.beat)
            sig=band(self.rng.normal(0,.55,len(t)),[3200,12000],'bandpass')*(t/t[-1])**1.6
            self.put(2.4,sig,.9,-.09)
            self.hit(4,'open',.42,.13)
        elif key=='octave':
            for i in range(16):
                self.instrument(i/2,self.root-12+12*(i%2),.42,'bass',.53)
        elif key in ('arp','double'):
            for b in [0,4]:
                step=.25 if b==4 and key=='double' else .5
                for i in range(round(4/step)):
                    self.instrument(b+i*step,self.root+12+[0,3,7,12,7,3][i%6],step*.87,'pluck',.51)
        elif key in ('transpose','reply'):
            for b in [0,4]:
                for i,n in enumerate([0,3,7,5,3]):
                    relative = 12+(5 if key=='transpose' and b else 0)
                    color='retro' if key=='transpose' else ('bass' if b else 'keys')
                    self.instrument(b+[0,.75,1.5,2.25,3][i],self.root+n+(-12 if color=='bass' else relative),.49,color,.55)
        elif key in ('retro','bell','disco','dembow','fade','breaks','garage','stop'):
            color='retro' if key=='retro' else ('bell' if key=='bell' else 'pluck')
            motif = self.rng.permutation([0,3,5,7,10,12])
            for b in [0,4]:
                for i,off in enumerate([0,.75,1.5,2.5,3,3.5]):
                    self.instrument(b+off,self.root+12+int(motif[i]),.49,color,.41 if key!='garage' else .25)
        if key=='stop':
            start=round(3*self.beat*RATE)
            end=round(4*self.beat*RATE)
            self.audio[start-300:start]*=np.linspace(1,0,300)[:,None]
            self.audio[start:end]=0
        if key=='fade':
            self.audio*=np.linspace(1.15,.015,len(self.audio))[:,None]**1.38

    def render(self):
        self.drums()
        self.backing()
        self.top()
        # Remove DC content, soften transient peaks and leave headroom for MP3 reconstruction.
        mix=sosfilt(butter(2,30,btype='highpass',fs=RATE,output='sos'),self.audio,axis=0)
        mix=np.tanh(1.32*mix)
        active = mix[:round(self.beats*self.beat*RATE)]
        rms=np.sqrt(np.mean(active**2))
        mix*=min(.19/max(rms,.0001),.88/np.max(np.abs(mix)))
        mix[-round(.06*RATE):]*=np.linspace(1,0,round(.06*RATE))[:,None]
        return np.int16(np.clip(mix,-1,1)*32767)


if __name__=='__main__':
    out=Path('public/quiz/music')
    out.mkdir(parents=True,exist_ok=True)
    for key in PRESETS:
        tag=hashlib.sha256(('kikalmo-mix-01:'+key).encode()).hexdigest()[:12]
        data=Session(key).render()
        subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-f','s16le',
                        '-ar',str(RATE),'-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','112k',
                        '-write_id3v1','0','-id3v2_version','0',str(out/(tag+'.mp3'))],
                       input=data.astype('<i2').tobytes(),check=True)
    print(f'{len(PRESETS)} stereo MP3 clips rendered.')
