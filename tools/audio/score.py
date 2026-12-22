"""Renders the original cinematic theme and the ground-smash effect into world/score.js.

Run from the repository root: python3 tools/audio/score.py   (needs numpy, scipy, ffmpeg)

The theme is written into a circular buffer (notes and reverb tails that pass the
end wrap round to the start), so the 16 bars loop with no seam. The file carries a
second of the loop before and after it, which keeps the loop exact even though
MP3 encoders add a little padding.
"""
import base64
import os
import subprocess
import tempfile

import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
BPM = 96
BEAT = 60 / BPM
BAR = BEAT * 4
BARS = 16
LOOP = int(round(BAR * BARS * SR))
PAD = SR  # one second of lead-in and lead-out around the loop
rng = np.random.default_rng(7)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)


def saw(freq, n, harmonics=30, vib=0.0, vib_rate=5.3, detune=0.0):
    """band-limited saw with optional vibrato (cents)"""
    t = np.arange(n) / SR
    cents = detune + vib * np.sin(2 * np.pi * vib_rate * t + rng.uniform(0, 6.3)) * np.clip((t - .25) * 2.5, 0, 1)
    phase = 2 * np.pi * np.cumsum(freq * 2 ** (cents / 1200)) / SR + rng.uniform(0, 6.3)
    out = np.zeros(n)
    for k in range(1, harmonics + 1):
        if k * freq > 9000:
            break
        out += np.sin(k * phase) / k
    return out * .6


def adsr(n, attack, release, curve=1.0):
    e = np.ones(n)
    a, r = min(n, int(attack * SR)), min(n, int(release * SR))
    if a:
        e[:a] = np.linspace(0, 1, a) ** curve
    if r:
        e[-r:] *= np.linspace(1, 0, r)
    return e


class Bus:
    def __init__(self, length, wrap):
        self.buf = np.zeros((2, length))
        self.send = np.zeros((2, length))
        self.wrap = wrap

    def add(self, sig, at, gain=1.0, pan=0.0, verb=0.25):
        start = int(round(at * SR))
        length = self.buf.shape[1]
        idx = np.arange(start, start + len(sig))
        if self.wrap:
            idx %= length
        else:
            keep = idx < length
            idx, sig = idx[keep], sig[keep]
        for ch, side in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))):
            np.add.at(self.buf[ch], idx, sig * gain * side)
            np.add.at(self.send[ch], idx, sig * gain * side * verb)

    def mix(self, seconds, wet):
        """dry plus a synthetic hall; circular convolution when the bus wraps"""
        length = self.buf.shape[1]
        out = self.buf.copy()
        for ch in range(2):
            n = int(seconds * SR)
            ir = rng.standard_normal(n) * np.exp(-6.2 * np.arange(n) / n)
            ir[:int(.018 * SR)] = 0
            ir = filt(filt(ir, 'lowpass', 5200), 'highpass', 180)
            ir /= np.sqrt(np.sum(ir ** 2))
            size = length if self.wrap else length + n
            tail = np.fft.irfft(np.fft.rfft(self.send[ch], size) * np.fft.rfft(ir, size), size)[:length]
            out[ch] += tail * wet
        return out


# ---------- instruments ----------
def strings(m, dur, bright=2600, attack=.25, release=.35):
    n = int((dur + release) * SR)
    x = sum(saw(hz(m), n, vib=7, detune=d) for d in (-11, -4, 3, 10))
    return filt(x, 'lowpass', bright) * adsr(n, attack, release) / 3


def spicc(m, accent):
    n = int(.26 * SR)
    x = sum(saw(hz(m), n, 24, detune=d) for d in (-8, 0, 9))
    env = np.exp(-np.arange(n) / SR / (.085 if accent else .06))
    bite = filt(rng.standard_normal(n), 'bandpass', [1800, 5200]) * np.exp(-np.arange(n) / SR / .012)
    return (filt(x, 'lowpass', 3400 if accent else 2100) * env + bite * .12) * adsr(n, .006, .02)


def horn(m, dur, brass=False):
    n = int((dur + .22) * SR)
    x = sum(saw(hz(m), n, 28, vib=9, detune=d) for d in (-6, 0, 7))
    dark = filt(x, 'lowpass', 950 if not brass else 1600)
    bright = filt(x, 'lowpass', 2300 if not brass else 4200)
    swell = np.clip(np.arange(n) / SR / .16, 0, 1) * (.55 + .45 * np.exp(-np.arange(n) / SR / 1.4))
    return (dark * (1 - swell * .7) + bright * swell * .7) * adsr(n, .055, .2)


def choir(m, dur):
    n = int((dur + .6) * SR)
    x = sum(saw(hz(m), n, 30, vib=14, vib_rate=4.6, detune=d) for d in (-14, -5, 6, 13))
    voice = filt(x, 'bandpass', [550, 900]) * 1.0 + filt(x, 'bandpass', [950, 1350]) * .7 + filt(x, 'bandpass', [2400, 3100]) * .25
    return voice * adsr(n, .45, .6)


def braam(m, dur=2.2):
    n = int(dur * SR)
    x = sum(saw(hz(m + o), n, 40, detune=d) for o in (-12, 0, 7) for d in (-13, 0, 12))
    t = np.arange(n) / SR
    open_ = np.clip(t / .09, 0, 1) * np.exp(-t / .8)
    x = filt(x, 'lowpass', 420) * (1 - open_) + filt(x, 'lowpass', 2800) * open_
    return np.tanh(x * .9) * np.exp(-t / 1.1) * adsr(n, .012, .4)


def sine_drop(f0, f1, drop, decay, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / drop)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay) * adsr(n, .003, .05)


def noise_hit(kind, f, decay, dur):
    n = int(dur * SR)
    return filt(rng.standard_normal(n), kind, f) * np.exp(-np.arange(n) / SR / decay)


def timpani(m):
    x = sine_drop(hz(m) * 1.45, hz(m), .03, .55, 1.8) + .35 * sine_drop(hz(m) * 2.2, hz(m) * 1.5, .02, .3, 1.8)
    x[:int(.06 * SR)] += noise_hit('lowpass', 900, .015, .06) * .6
    return x


def taiko(low=True):
    x = sine_drop(150 if low else 210, 52 if low else 88, .035, .28, .9)
    skin = noise_hit('lowpass', 1600, .045, .9)
    return np.tanh((x + skin * .55) * 1.6)


def snare():
    return noise_hit('bandpass', [900, 6000], .09, .45) * .8 + sine_drop(260, 180, .02, .07, .45) * .5


def crash(dur=3.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = filt(rng.standard_normal(n), 'highpass', 4200) + .4 * filt(rng.standard_normal(n), 'bandpass', [2500, 7000])
    return x * np.exp(-t / .85) * adsr(n, .002, .3)


def swell(dur):
    n = int(dur * SR)
    return filt(rng.standard_normal(n), 'highpass', 3000) * np.linspace(0, 1, n) ** 3 * adsr(n, .01, .012)


# ---------- the theme ----------
CHORDS = [(50, 53, 57), (46, 50, 53), (53, 57, 60), (48, 52, 55), (50, 53, 57), (46, 50, 53), (43, 46, 50), (45, 49, 52),
          (46, 50, 53), (48, 52, 55), (50, 53, 57), (50, 53, 57), (46, 50, 53), (48, 52, 55), (45, 50, 52), (45, 49, 52)]
MELODY = [  # (bar, beat, note, beats)
    (0, 0, 62, 1.5), (0, 1.5, 69, 2.5), (1, 0, 70, 1.5), (1, 1.5, 69, .5), (1, 2, 65, 2),
    (2, 0, 69, 1.5), (2, 1.5, 72, 2.5), (3, 0, 72, 1), (3, 1, 74, 1), (3, 2, 67, 2),
    (4, 0, 62, 1.5), (4, 1.5, 69, 1.5), (4, 3, 74, 1), (5, 0, 74, 2), (5, 2, 72, 1), (5, 3, 70, 1),
    (6, 0, 70, 1.5), (6, 1.5, 69, .5), (6, 2, 67, 2), (7, 0, 69, 4),
    (8, 0, 77, 2), (8, 2, 74, 2), (9, 0, 76, 2), (9, 2, 79, 2), (10, 0, 81, 3), (10, 3, 79, .5), (10, 3.5, 77, .5),
    (11, 0, 76, 1), (11, 1, 74, 3), (12, 0, 77, 1.5), (12, 1.5, 79, .5), (12, 2, 81, 2),
    (13, 0, 84, 2), (13, 2, 79, 2), (14, 0, 81, 4), (15, 0, 76, 2), (15, 2, 73, 2),
]


def theme():
    bus = Bus(LOOP, wrap=True)
    for bar, chord in enumerate(CHORDS):
        t = bar * BAR
        high = bar >= 8
        root = chord[0] if chord[0] < 50 else chord[0] - 12
        # held strings and sub
        for i, m in enumerate((chord[0], chord[1] + 12, chord[2], chord[0] + 12)):
            bus.add(strings(m, BAR, 1800 if not high else 2800, .35, .5), t, .075, (-.6, .5, -.2, .65)[i], .45)
        bus.add(sine_drop(hz(root - 12), hz(root - 12), 1, 3.0, BAR) * adsr(int(BAR * SR), .05, .25), t, .2, 0, 0)
        # driving low strings, accents in 3 + 3 + 2
        for s in range(8):
            accent = s in (0, 3, 6)
            note = root + (12 if s in (3, 7) else 7 if s == 6 else 0)
            bus.add(spicc(note, accent), t + s * BEAT / 2, .26 if accent else .14, -.3, .18)
        # running violins in the second half (and a hint before it)
        if high or bar in (6, 7):
            shape = [0, 2, 1, 2, 0, 2, 1, 2]
            for s in range(16):
                m = chord[shape[s % 8]] + (24 if s % 8 < 4 else 36 if s % 8 == 5 else 24)
                bus.add(spicc(m, s % 4 == 0), t + s * BEAT / 4, .085 if high else .045, .45, .35)
        if high:
            for m in (chord[1] + 12, chord[2] + 12, chord[0] + 24):
                bus.add(choir(m, BAR), t, .07, rng.uniform(-.7, .7), .55)
        # percussion
        bus.add(timpani(root), t, .34, -.15, .35)
        if high:
            for b, low in ((0, True), (.75, False), (1.5, True), (2, True), (2.75, False), (3.5, True)):
                bus.add(taiko(low), t + b * BEAT, .3 if b in (0, 1.5, 2) else .2, rng.uniform(-.25, .25), .3)
            for b in (1, 3):
                bus.add(snare(), t + b * BEAT, .14, .2, .45)
        else:
            for b, g in ((0, .34), (2, .26), (3.5, .16)):
                bus.add(taiko(True), t + b * BEAT, g, .1, .35)
        if bar % 4 == 3:  # fill into the next phrase
            for k in range(8):
                bus.add(taiko(k % 2 == 0), t + (2 + k / 4) * BEAT, .1 + .03 * k, (k % 3 - 1) * .4, .3)
    for bar, beat, m, length in MELODY:
        t = bar * BAR + beat * BEAT
        lead = bar >= 8
        bus.add(horn(m, length * BEAT, brass=lead), t, .2 if lead else .25, -.12, .5)
        bus.add(horn(m - 12, length * BEAT), t, .15, .22, .5)
        if lead:
            bus.add(strings(m, length * BEAT, 4200, .08, .25), t, .08, .4, .45)
    # the two big arrivals
    for bar, root, g in ((0, 38, 1.0), (8, 34, .7)):
        t = bar * BAR
        bus.add(braam(root), t, .3 * g, 0, .4)
        bus.add(crash(), t, .16 * g, .2, .5)
        bus.add(timpani(38), t, .4 * g, 0, .5)
        bus.add(sine_drop(90, 34, .12, .7, 2.0), t, .45 * g, 0, .05)
        bus.add(swell(BAR * .8), t - BAR * .8, .09 * g, -.2, .5)
    for k in range(16):  # timpani roll back to the top
        bus.add(timpani(45), 15 * BAR + (2 + k / 8) * BEAT, .07 + .018 * k, -.15, .35)
    # quieter first half that builds into the second: the two arrivals keep full weight
    bars = [0, 1.2, 2, 6, 7.9, 16]
    level = [1.0, 1.0, .66, .7, 1.0, 1.0]
    shape = np.interp(np.arange(LOOP) / SR / BAR, bars, level)
    return bus.mix(2.8, .34) * shape


# ---------- the leap: ground breaking under his feet ----------
def smash():
    bus = Bus(int(2.4 * SR), wrap=False)
    bus.add(sine_drop(95, 27, .09, .55, 1.9), 0, 1.0, 0, 0)
    bus.add(np.tanh(noise_hit('lowpass', 7000, .05, .4) * 1.8), 0, .7, 0, .25)
    bus.add(np.tanh(noise_hit('bandpass', [220, 2400], .2, 1.0) * 2.6), .012, .5, 0, .3)
    bus.add(noise_hit('lowpass', 300, .5, 1.8), .02, .5, 0, .2)
    for _ in range(10):  # slabs cracking
        at = rng.uniform(0, .2)
        bus.add(noise_hit('bandpass', [900, 6500], .006, .05), at, rng.uniform(.4, .8), rng.uniform(-.6, .6), .2)
    for _ in range(150):  # rubble flying and landing
        at = .06 + rng.beta(1.3, 3.2) * 1.9
        f = rng.uniform(350, 3800)
        grain = noise_hit('bandpass', [f, f * 1.6], rng.uniform(.004, .02), .08)
        bus.add(grain, at, rng.uniform(.08, .42) * (1 - at / 2.4), rng.uniform(-.9, .9), .3)
    for _ in range(9):  # heavier chunks
        at = rng.uniform(.25, 1.3)
        bus.add(sine_drop(rng.uniform(170, 260), 70, .03, .06, .3), at, .25 * (1 - at / 1.8), rng.uniform(-.7, .7), .3)
    return bus.mix(1.1, .22)


def finish(x, peak=.93, drive=1.25):
    x = x / np.max(np.abs(x))
    return np.tanh(x * drive) / np.tanh(drive) * peak


def mp3(x, rate):
    with tempfile.TemporaryDirectory() as tmp:
        raw, out = os.path.join(tmp, 'a.f32'), os.path.join(tmp, 'a.mp3')
        x.T.astype('<f4').tofile(raw)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw,
                        '-b:a', rate, out], check=True)
        with open(out, 'rb') as fh:
            return fh.read()


if __name__ == '__main__':
    music = finish(theme(), .93, 1.15)
    boom = finish(smash(), .96, 1.7)
    wrapped = np.concatenate([music[:, -PAD:], music, music[:, :PAD]], axis=1)
    parts = {'theme': mp3(wrapped, '128k'), 'smash': mp3(boom, '112k')}
    with open('world/score.js', 'w') as fh:
        fh.write('/* generated by tools/audio/score.py: original music and effects */\n')
        fh.write('window.A5F_SCORE={loopStart:%.4f,loopLength:%.4f' % (PAD / SR, LOOP / SR))
        for key, data in parts.items():
            fh.write(',%s:"%s"' % (key, base64.b64encode(data).decode()))
        fh.write('};\n')
    out = os.environ.get('SCORE_PREVIEW')
    if out:  # a listening copy: the ground breaks, the theme comes in as he climbs
        take = np.zeros((2, int(.25 * SR) + LOOP))
        take[:, :boom.shape[1]] += boom * .9
        take[:, int(.25 * SR):] += music * .8
        with open(out, 'wb') as fh:
            fh.write(mp3(finish(take, .95, 1.1), '160k'))
    rms = np.sqrt(np.mean(music ** 2))
    bars = [np.sqrt(np.mean(music[:, int(i * BAR * SR):int((i + 1) * BAR * SR)] ** 2)) for i in range(BARS)]
    print('theme %.1fs rms %.3f, per bar %s' % (LOOP / SR, rms, ' '.join('%.2f' % b for b in bars)))
    print('file kB', os.path.getsize('world/score.js') // 1024)
