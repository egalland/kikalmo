"""Render Kikalmo's short original reaction effects. Requires NumPy, SciPy and FFmpeg.

Run python scripts/generate-reactions.py from the repository root.
No recordings, sound fonts, network calls or game data are used.
"""
from pathlib import Path
import re
import subprocess
import wave

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 24000
TAU = np.pi * 2
OUT = Path("public/audio/slapstick-v2")


def times(length):
    return np.arange(round(length * RATE)) / RATE


def unit(x):
    return x / np.sqrt(np.mean(x ** 2))


def tone(freq):
    return np.sin(np.cumsum(freq) * TAU / RATE)


def noise(t, low, high):
    filt = butter(2, (low, high), btype="bandpass", fs=RATE, output="sos")
    return unit(sosfilt(filt, rng.standard_normal(len(t))))


def shape(t, *levels):
    return np.interp(t / t[-1], np.linspace(0, 1, len(levels)), levels)


def hit(t, decay, attack=.002):
    return (1 - np.exp(-t / attack)) * np.exp(-t / decay)


def add(track, start, sound, gain=1):
    i = round(start * RATE)
    assert i + len(sound) <= len(track), "Avoid cutting off the release"
    track[i:i + len(sound)] += gain * sound


def mallet(freq, length=.34, glass=False):
    """Felt striker, pitched body and shorter inharmonic overtones."""
    t = times(length)
    partials = (1, 2.006, 2.71, 4.07) if glass else (1, 2.01, 3.94, 6.2)
    result = np.zeros_like(t)
    for i, ratio in enumerate(partials):
        hz = freq * ratio
        if hz < 10200:
            weight = (1, .32, .14, .06)[i]
            result += weight * np.sin(TAU * hz * t) * hit(t, length / (4 + 3*i))
    click = .25 * noise(t, 600, 4200) * hit(t, .007)
    return (result + click) * np.minimum(1, (t[-1] - t) / .025)


def applause(track):
    # Independent hands. A clap combines a cupped-palm resonance and a sharp slap.
    for person in range(22):
        start = rng.uniform(.016, .227) if person else 0
        body = rng.uniform(760, 1550)
        while start < .693:
            t = times(.125)
            f = body * rng.uniform(.88, 1.16)
            clap = noise(t, f * .76, f * 1.35) * hit(t, .019, .0006)
            clap += 1.16 * noise(t, 1600, 7100) * hit(t, .013, .00045)
            clap += .42 * noise(t, 240, 680) * hit(t, .025, .0009)
            add(track, start, clap, rng.uniform(.65, 1) / (1 + person * .17))
            start += rng.uniform(.167, .292)


def voice(duration, contour, envelope, opening, closing, breath, roughness):
    """A voiced pulse train passing through a moving set of mouth resonances.

    Each entry in opening/closing is (formant frequency, bandwidth, weight).
    Interpolate the resonant frequencies as the jaw opens or closes.
    """
    t = times(duration)
    freq = shape(t, *contour)
    freq *= 1 + .014 * noise(t, 11, 58) + roughness * .035 * noise(t, 50, 180)
    phase = np.cumsum(freq) * TAU / RATE
    # Slightly unequal alternating pulses give the animals their rasp.
    flutter = 1 + roughness * (.58 * np.sin(phase / 2) + .25 * noise(t, 22, 94))
    out = np.zeros_like(t)
    for harmonic in range(1, 22):
        hz = harmonic * freq
        gain = .15 / harmonic
        for (f1, width, level), f2 in zip(opening, closing):
            center = f1 + (f2 - f1) * (t / t[-1])
            gain += level * np.exp(-.5 * ((hz - center) / width)**2)
        out += gain * np.sin(harmonic * phase) / harmonic**.42
    pitched = unit(out * flutter)
    air = .84 * noise(t, 600, 1550) + .36 * noise(t, 1700, 5300)
    return (pitched + air * shape(t, *breath)) * shape(t, *envelope)


def laugh(track):
    for delay, pitch, length, volume in [(0, 330, .154, 1), (.15, 308, .143, .91),
                                         (.297, 284, .155, .8), (.465, 255, .17, .53)]:
        ha = voice(length, [pitch*.82, pitch*1.14, pitch, pitch*.78, pitch*.72],
                   [0, .6, 1, .96, .7, .33, .1, 0],
                   [(890, 155, 1), (1560, 235, .60), (3150, 290, .28)],
                   [580, 1280, 2750], [1.65, .25, .13, .33, .9, 1.7], .12)
        add(track, delay, ha, volume)


def thinking(track):
    hmm = voice(.448, [213, 192, 182, 191, 224, 301, 330, 314],
                [0, .85, .89, .64, .75, .96, .91, 0],
                [(300, 112, 1), (975, 180, .28), (1780, 250, .1)],
                [386, 1080, 2050], [.12, .02, .015, .05], .03)
    add(track, 0, hmm, .47)
    add(track, .42, mallet(1174.66, .262, True), .46)


def duck(track):
    for delay, pitch, length in [(0, 382, .231), (.253, 411, .264)]:
        quack = voice(length, [pitch*.78, pitch*1.12, pitch, pitch*.89, pitch*.72, pitch*.68],
                      [0, .9, 1, .93, .8, .47, .24, 0],
                      [(670, 155, .36), (1350, 225, 1), (2550, 420, .78)],
                      [570, 890, 1800], [.42, .16, .08, .27, .7], .7)
        add(track, delay, quack)


def dog(track):
    for delay, pitch, length in [(0, 368, .241), (.308, 308, .28)]:
        woof = voice(length, [pitch*.59, pitch*1.12, pitch, pitch*.76, pitch*.56, pitch*.42],
                     [0, .82, 1, .98, .83, .7, .38, .23, .14, 0],
                     [(630, 225, 1), (1140, 270, .72), (2130, 360, .32)],
                     [345, 640, 1710], [.25, .16, .22, .45, .90, 1.28], 1)
        add(track, delay, woof)


def fire(track):
    # Start with a flint, then open out into a soft whoosh with random embers.
    t = times(.689)
    air = noise(t, 135, 480) + .47 * noise(t, 540, 1300)
    air += .34 * noise(t, 1500, 5800) * np.exp(-2*t)
    whoosh = noise(t, 550, 1700) * shape(t, 0, .48, .74, .40, 0, 0, 0)
    add(track, .01, (air + whoosh) * shape(t, 0, .11, .33, .71, .98, .58, .34, .2, .08, 0))
    for delay in [0, .009, .018, *rng.uniform(.12, .68, 23)]:
        t = times(.054)
        spark = noise(t, 1350, 7250) * hit(t, .007, .0004)
        spark += tone(1650 * np.exp(-110*t) + 375) * hit(t, .01)
        add(track, delay, spark, rng.uniform(.26, .93) * (.58 if delay < .08 else 1))


def party(track):
    t = times(.15)
    pop = tone(186 + 993*np.exp(-124*t)) + .53*noise(t, 430, 4100)
    add(track, 0, pop * hit(t, .026, .0007))
    for i, hz in enumerate((523.25, 659.26, 784, 1046.5, 1318.51, 1567.98)):
        add(track, .052 + i*.059, mallet(hz, .36, True), .74 - .05*i)
    for delay in rng.uniform(.04, .50, 26):
        t = times(.05)
        add(track, delay, noise(t, 1950, 6500) * hit(t, .008), .15)


def heart(track):
    for delay, strength in [(0, .93), (.119, .68), (.356, .82), (.484, .56)]:
        t = times(.212)
        beat = tone(122 + 159*np.exp(-47*t)) + .32*tone(244 + 318*np.exp(-47*t))
        add(track, delay, (beat + .11*noise(t, 90, 450)) * hit(t, .044, .008), strength)
    add(track, .026, mallet(659.26, .44, True), .37)
    add(track, .37, mallet(987.77, .39, True), .39)


def thumbs_up(track):
    add(track, 0, mallet(440, .24))
    add(track, .107, mallet(659.26, .38), .85)
    add(track, .119, mallet(880, .37, True), .42)


def thumbs_down(track):
    add(track, 0, mallet(493.88, .22))
    add(track, .132, mallet(369.99, .33), .78)
    t = times(.33)
    add(track, .134, tone(192 + 132*np.exp(-30*t)) * hit(t, .061), .51)


def loudness(samples):
    # FFmpeg's integrated meter ignores the different amounts of trailing silence.
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le",
                        "-ar", str(RATE), "-ac", "1", "-i", "-",
                        "-af", "ebur128", "-f", "null", "-"],
                       input=samples.astype("<f4").tobytes(), stderr=subprocess.PIPE, check=True)
    return float(re.findall(rb"I:\s+(-?[.\d]+) LUFS", r.stderr)[-1])


def finish(track):
    # Short, warm room reflections give all ten buttons the same acoustic space.
    t = times(.158)
    room = noise(t, 320, 5200) * hit(t, .031)
    tail = fftconvolve(track, room / np.linalg.norm(room))[:len(track)]
    add(track, .012, tail[:-round(.012 * RATE)], .18)
    dry = sosfilt(butter(2, 80, btype="highpass", fs=RATE, output="sos"), track)
    dry *= np.clip(np.minimum(np.arange(len(dry)) / 19, np.arange(len(dry))[::-1] / 780), 0, 1)
    # Match perceived level, leaving headroom for several simultaneous reactions.
    gain = .1 / np.sqrt(np.mean(dry ** 2))
    for _ in range(5):
        audio = .55 * np.tanh(dry * gain / .55)
        measured = loudness(audio)
        if abs(measured + 19.5) <= .2:
            break
        gain *= 10 ** ((-19.5 - measured) / 20)
    assert np.isfinite(audio).all() and abs(measured + 19.5) <= .6
    return np.rint(audio * 32767).astype("<i2"), measured


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    for name, effect, duration in [
        ("applaudissements", applause, .91), ("rire", laugh, .79),
        ("reflexion", thinking, .77), ("feu", fire, .826),
        ("fete", party, .83), ("coeur", heart, .87),
        ("pouce-haut", thumbs_up, .61), ("pouce-bas", thumbs_down, .58),
        ("canard", duck, .66), ("chien", dog, .735),
    ]:
        rng = np.random.default_rng(sum(name.encode("ascii")))
        signal = np.zeros_like(times(duration))
        effect(signal)
        pcm, level = finish(signal)
        with wave.open(str(OUT / (name + ".wav")), "wb") as file:
            file.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            file.writeframes(pcm.tobytes())
        print(f"{name:18s} {duration:.2f} s  {level:5.1f} LUFS  peak {np.max(abs(pcm))/32768:.3f}")
