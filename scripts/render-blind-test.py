"""Rebuild the local, instrumental Kikalmo blind tests, with no third-party recordings.

Run from repository root with Python 3, NumPy, SciPy, libfluidsynth 2, the
TimGM6mb General MIDI bank and FFmpeg. Use an optional list of score keys
to re-render only those tracks. No MIDI files, lyrics or track metadata shipped.
"""
import ctypes as c
import ctypes.util
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import numpy as np
from scipy.signal import butter, sosfilt

os.environ.setdefault("OMP_NUM_THREADS", "1")
RATE = 32000
SOUNDFONT = os.environ.get("KIKALMO_SF2", "/usr/share/sounds/sf2/TimGM6mb.sf2")
LIB = c.CDLL(ctypes.util.find_library("fluidsynth") or "libfluidsynth.so.3")
P, I, S = c.c_void_p, c.c_int, c.c_char_p


def api(name, result, *arguments):
    fn = getattr(LIB, name)
    fn.argtypes = arguments
    fn.restype = result
    return fn


settings = api("new_fluid_settings", P)()
api("fluid_settings_setnum", I, P, S, c.c_double)(settings, b"synth.sample-rate", RATE)
setint = api("fluid_settings_setint", I, P, S, I)
setint(settings, b"synth.chorus.active", 0)
setint(settings, b"synth.cpu-cores", 1)
new_synth = api("new_fluid_synth", P, P)
free_synth = api("delete_fluid_synth", None, P)
load_sf = api("fluid_synth_sfload", I, P, S, I)
select = api("fluid_synth_program_change", I, P, I, I)
control = api("fluid_synth_cc", I, P, I, I, I)
on = api("fluid_synth_noteon", I, P, I, I, I)
off = api("fluid_synth_noteoff", I, P, I, I)
write = api("fluid_synth_write_float", I, P, I, P, I, I, P, I, I)

# Lead, doubling voice, harmony, bass and rhythmic colour (GM programs, zero based).
GROUPS = {
    "swan": (68, 48, 46, 42, 45),
    "celesta": (8, 45, 45, 43, 46),
    "chamber": (40, 73, 48, 42, 45),
    "waltz": (48, 68, 45, 43, 46),
    "grand": (48, 60, 49, 42, 47),
    "fanfare": (56, 61, 60, 58, 47),
    "dance": (71, 40, 45, 43, 24),
    "piano": (0, 0, 0, 0, 0),
    "harp": (46, 73, 45, 42, 10),
    "tango": (23, 40, 24, 32, 45),
    "folk": (21, 40, 25, 32, 105),
    "sea": (22, 75, 24, 32, 45),
    "country": (105, 40, 25, 32, 24),
    "ballad": (24, 73, 0, 42, 46),
    "soul": (65, 27, 4, 33, 27),
    "swing": (0, 71, 0, 32, 26),
    "festive": (10, 48, 45, 42, 9),
    "band": (56, 71, 24, 58, 57),
}

def pitch(name):
    letter, accidental, octave = re.fullmatch(r"([A-G])([b#]?)(-?\d+)", name).groups()
    return (int(octave) + 1) * 12 + [9, 11, 0, 2, 4, 5, 7][ord(letter)-65] + {"b":-1, "":0, "#":1}[accidental]


def harmony(label):
    root, quality = re.fullmatch(r"([A-G][b#]?)(m7|m|maj7|7)?", label).groups()
    base = pitch(root+"2")
    third = 3 if quality in ("m","m7") else 4
    intervals = [0, third, 7] + ({"maj7":[11], "m7":[10], "7":[10]}.get(quality, []))
    # Keep inversions near each other instead of moving a block up and down the keyboard.
    return base, sorted(48+(base+n-48+3)%12-3+12 for n in intervals)


def events_for(score):
    groove, bar = score["group"], score["meter"]
    unit = 60 / score["bpm"]
    rng = np.random.default_rng(int.from_bytes(score["key"].encode(), "little"))
    events = []

    def note(track, start, duration, key, velocity, length=.94):
        t = .028 + start*unit + rng.uniform(-.006, .006)
        end = t + max(.046, unit*duration*length - .012)
        vel = int(np.clip(velocity+rng.integers(-3,4), 1, 123))
        events.extend([(round(RATE*t),track,key,vel), (round(RATE*end),track,key,0)])

    pickup = score.get("pickup", 0)
    beat = 0
    for part in score["melody"].split():
        key, value = part.split(":")
        duration = float(value)
        if key != "R":
            accent = 8 if (beat-pickup)%bar==0 else 0
            midi = pitch(key)
            note(0,beat,duration,midi,93+accent,score.get("gate",.95))
            if groove not in ("piano", "harp") and (groove in ("grand","fanfare","chamber","waltz","festive") or beat>=8 or duration>=1.5):
                note(1,beat+.012,duration,midi+score.get("double", -12 if midi>=69 else 0),72+accent,.94)
        beat += duration

    def chord(notes, start, duration, vel, roll=.009):
        for k, key in enumerate(notes):
            note(2, start+k*roll, duration, key, vel, .86)

    start = pickup
    for cell in score["chords"].split():
        symbols = cell.split("/")
        span = bar/len(symbols)
        for label in symbols:
            if start >= beat-.001:
                break
            root, keys = harmony(label)
            size = min(span, beat-start)
            if score.get("pattern")=="pulse":
                for j in range(round(size*2)):
                    chord([key-12 for key in keys],start+j*.5,.53,62,.003)
            elif groove in ("ballad","harp","piano","swan"):
                note(3,start,size*.84,root,75)
                sequence = [root+7,root+12,root+7,root+12] if groove=="piano" else [keys[0],keys[1],keys[2],keys[1],keys[0],keys[1]]
                for i in range(1,round(size*2)):
                    note(2,start+i*.5,.92,sequence[(i-1)%len(sequence)],60 if i%2 else 54)
            elif groove in ("grand","chamber","fanfare"):
                note(3,start,size,root,89)
                chord(keys,start,size,66)
                if groove=="chamber":
                    for i in range(round(size*2)):
                        note(4,start+.5*i,.38,keys[i%3],62)
                elif start%bar==0:
                    note(4,start,min(size,1),root+12,70)
            elif groove=="tango":
                for pos, hold, vel in [(0,.72,90),(.75,.22,65),(1,.42,76),(1.5,.4,74)]:
                    for j in range(0,round(size),2):
                        if j+pos<size:
                            note(3,start+j+pos,hold,root if pos<1 else root+7,vel)
                            if pos>=1: chord(keys,start+j+pos,.42,70)
            else:
                stride = 3 if bar==3 else 2
                for j in range(0,round(size),stride):
                    note(3,start+j,.88,root+(7 if j==2 else 0),84)
                for j in range(round(size)):
                    if bar==3 and j==0:
                        continue
                    if groove=="soul":
                        if j%2==0: chord(keys,start+j,1.8,64)
                    else:
                        offset = 0 if bar==3 else .5
                        chord(keys,start+j+offset,.63 if bar==3 else .39,65 if j%2 else 58)
                    if groove in ("folk","country","dance","sea","band") and bar!=3:
                        note(4,start+j,.37,keys[j%3],59)
                    if groove=="festive":
                        note(4,start+j,.26,keys[j%3]+12,55)
            start += span
    if start < beat-.02:
        raise ValueError(f"{score['key']} needs more harmony ({start} vs {beat})")

    if groove in ("sea","folk","country","soul","swing","band","festive"):
        for i in range(int(beat-pickup)):
            pos = pickup+i
            if groove=="festive":
                note(9,pos,.19,83,60)
                note(9,pos+.5,.18,83,47)
            elif groove in ("soul","swing"):
                note(9,pos,.2,36 if i%2==0 else 37,75)
                note(9,pos,.18,42,58)
                note(9,pos+(.66 if groove=="swing" else .5),.18,42,48)
            elif bar!=3:
                note(9,pos,.2,36 if i%2==0 else 39,68 if groove=="sea" else 57)
                note(9,pos+.5,.16,54,49)
    return sorted(events),beat*unit


def render(score):
    events, duration = events_for(score)
    synth = new_synth(settings)
    try:
        if load_sf(synth, SOUNDFONT.encode(), 1)<0:
            raise RuntimeError("TimGM6mb.sf2 not found")
        for ch,program in enumerate(GROUPS[score["group"]]):
            select(synth,ch,program)
            control(synth,ch,10,[62,74,45,65,84][ch])
            control(synth,ch,7,[116,72,78,87,68][ch])
            control(synth,ch,91,36)
        audio = np.zeros((round(RATE*(duration+.78)),2), dtype=np.float32)
        address = audio.ctypes.data
        cursor = 0
        for frame,ch,key,vel in events+[(len(audio),0,0,0)]:
            if frame>cursor:
                write(synth,frame-cursor,address,2*cursor,2,address,2*cursor+1,2)
                cursor = frame
            if vel: on(synth,ch,key,vel)
            else: off(synth,ch,key)
    finally:
        free_synth(synth)
    audio = sosfilt(butter(2,38,fs=RATE,btype="highpass",output="sos"),audio,axis=0)
    audio *= np.linspace(0,1,len(audio))[:,None].clip(0,.002)/.002
    audio[-int(.56*RATE):] *= np.linspace(1,0,int(.56*RATE))[:,None]**1.5
    audio = np.tanh(.105*audio/np.sqrt(np.mean(audio**2)))
    # Match integrated loudness before encoding, retaining headroom for phone speakers.
    raw = ["ffmpeg","-v","info","-nostats","-hide_banner","-f","f32le","-ar",str(RATE),"-ac","2","-i","-"]
    def loudness():
        run = subprocess.run(raw+["-af","ebur128","-f","null","-"],input=audio.astype("<f4").tobytes(),stderr=subprocess.PIPE,check=True)
        return float(re.findall(rb"I:\s+(-?[.\d]+) LUFS",run.stderr)[-1])
    audio *= 10**((-18-loudness())/20)
    audio = .84*np.tanh(audio/.84)
    audio *= min(10**((-18-loudness())/20),.86/np.max(abs(audio)))
    assert np.isfinite(audio).all() and -19.2<loudness()<-16.8
    encoded = subprocess.run(raw+["-loglevel","error","-map_metadata","-1","-c:a","libmp3lame","-b:a","96k","-id3v2_version","0","-write_id3v1","0","-f","mp3","-"],input=audio.astype("<f4").tobytes(),capture_output=True,check=True).stdout
    name = hashlib.sha256(encoded).hexdigest()[:16]
    print(score["key"],round(duration+.78,2),name,flush=True)
    (Path("public/quiz/music")/(name+".mp3")).write_bytes(encoded)
    return "/quiz/music/"+name+".mp3"


if __name__=="__main__":
    scores=json.loads(Path("data/quiz-scores.json").read_text())
    path=Path("lib/blind-test.json")
    tracks=json.loads(path.read_text())
    by_key={s["key"]:s for s in scores}
    assert set(by_key)=={t["key"] for t in tracks} and len(tracks)==len(by_key)==len(scores)
    for track in tracks:
        if not sys.argv[1:] or track["key"] in sys.argv[1:]:
            track["audio"]=render(by_key[track["key"]])
    path.write_text(json.dumps(tracks,ensure_ascii=False,indent=2)+"\n")
