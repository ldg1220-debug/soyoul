"""Prepare the app's own synthetic speech offline. Input is a clean voice take.
See prototype/RELEASE.md for the procedure and listening checks.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import re

if __package__:
    from .intonation import directions, shape
else:
    from intonation import directions, shape

import numpy as np
import parselmouth as pm
import pyloudnorm as pyln
from scipy.ndimage import maximum_filter1d, uniform_filter1d
import soundfile as sf


RATE = 24000
METER = pyln.Meter(RATE)
# Formant scale, typical source pitch, target pitch (Hz). The last two
# values are anchors, not flat targets. The pitch curve stays expressive.
VOICES = {
    'guide': (1.109, 200, 242),
    'story': (1.093, 192, 224),
    'lesson': (1.098, 198, 235),
    'english': (1.10, 182, 224),
    'message': (1.127, 196, 248),
    'child': (1.133, 182, 240),
    'friend': (1.097, 223, 259),
    'lower_friend': (1.27, 144, 224),
    'tori': (1.136, 198, 255),
    'bori': (1.078, 226, 250),
    'duck': (1.144, 195, 259),
    'turtle': (1.089, 192, 225),
}
BOOKS = set(('siblings song porridge palace duckling pigs sun kong axe grain tiger race '
             'swallow pear king ox thumb snow judge jack slipper band ants red').split())
# Descriptions of a gesture use the regular guide, not the child speaking.
GESTURES = {'hello-0-1', 'no-0-1', 'pass-0-1', 'wave-0-1',
            'pond-talk-0-0-1', 'pond-talk-0-0-2', 'forest-high-start-1',
            'forest-drum-start-0', 'forest-drawing-draw-0', 'forest-space-alone-1',
            'forest-bye-start-0', 'forest-bye-start-1'}


def role(key):
    if key.startswith(('juice-', 'little-')) and key.count('-')==2 and key.endswith(('-tori','-bori')):
        return key.rsplit('-',1)[1]
    if key in GESTURES:
        return 'guide'
    if key.partition('-')[0] in BOOKS or key == 'pond' or re.match(r'pond-\d-',key):
        return 'story'
    if key.startswith('forest-'):
        if key.endswith('-bear'):
            return 'bori'
        if key[-1].isdigit():
            return 'tori'
    if key.startswith('express-') and key[-1].isdigit():
        return 'message'
    if key.startswith('pond-talk-') and not key.endswith('-tip'):
        # The first speaker also gives the final reply. Role reversal
        # changes who answers, never the voice of the character.
        parts = key.split('-')
        duck_first = parts[3] == '0'
        is_answer = len(parts) == 5
        return 'duck' if duck_first != is_answer else 'turtle'
    talk = re.fullmatch(r'(hello|wave|play|pass|no|pencil|turns|wait)-\d-\d(-friend)?', key)
    if talk:
        if talk[2]:
            return 'lower_friend' if talk[1] in {'play','pass','no','turns'} else 'friend'
        return 'child'
    if key.startswith(('english-', 'alphabet-')) or re.fullmatch(r'talkEn-\d-\d+-(text|a\d)',key):
        return 'english'
    if key.startswith(('word-', 'picture-', 'letter-', 'syllable-', 'choice-', 'reading-', 'talkEn-', 'why-',
                       'quiz-', 'usage-', 'problem-', 'num-', 'op-', 'count-', 'fact-', 'bundle-')):
        return 'lesson'
    return 'guide'


def adjust(samples, speaker, style=None):
    sound = pm.Sound(samples, RATE)
    pitch = sound.to_pitch(time_step=.01, pitch_floor=85, pitch_ceiling=560)
    f = pitch.selected_array['frequency']
    voiced = f[f>0]
    if not len(voiced):
        raise ValueError('No voiced frames')
    formants, base, target = VOICES[speaker]
    median, high = np.percentile(voiced, [50, 95])
    # Keep a restrained lift on already high exclamations. Avoid turning
    # a quiet sentence into a squeal, or flattening the end of a question.
    lift = np.clip((target / base) * (base / median)**.52, 1.015, target / base + .09)
    spread = .94 if high < 380 else max(.79, .94 - (high-380)/950)
    if style:
        result = shape(sound, pitch, formants, lift, spread, style)
    else:
        result = pm.praat.call([sound,pitch], 'Change gender', formants, median*lift, spread, 1.)
    if abs(result.n_samples-len(samples)) > 1:
        raise ValueError('Timing drift')
    return np.pad(result.values[0,:len(samples)],(0,max(0,len(samples)-result.n_samples)))


def level(signal):
    # Give the encoder headroom. Reduce only peaks, with a short smooth
    # look-ahead, so tiny responses and long pages have comparable levels.
    for _ in range(2):
        loudness = METER.integrated_loudness(signal)
        if not np.isfinite(loudness):
            raise ValueError('Silent or invalid audio')
        signal = signal * 10**((-19.45 - loudness)/20)
        if np.max(np.abs(signal)) <= .74:
            break
        peak = maximum_filter1d(np.abs(signal), int(.024*RATE))
        gain = .74 / np.maximum(peak,.74)
        signal *= uniform_filter1d(gain, int(.014*RATE))
    return signal


def render(job):
    src,dest = job
    try:
        x, rate = sf.read(src)
        if rate != RATE or x.ndim != 1:
            raise ValueError('Expected a 24 kHz mono take')
        speaker = role(src.stem)
        signal = level(adjust(x,speaker,directions().get(src.stem)))
        if speaker == 'lower_friend':
            # This set has a low bed of air noise on both sides of the line.
            # Fade only quiet margins. Keep the attack and final consonant.
            for side in (signal,signal[::-1]):
                edge = np.flatnonzero(np.abs(side) > .007)[0]
                n = max(0,edge-int(.08*rate))
                if n:
                    fade = min(n,int(.06*rate))
                    side[:n-fade] = 0
                    side[n-fade:n] *= np.linspace(0,1,fade)

        sf.write(dest,signal,RATE,bitrate_mode='CONSTANT',compression_level=.53)
        y, rate = sf.read(dest)
        if rate != RATE or x.shape != y.shape or not (.03 < np.max(np.abs(y)) < .93):
            raise ValueError('Check MP3 level or length before use')
    except Exception as e:
        raise ValueError(f'{src.name} — {e}') from e
    return src.name


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('takes', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--jobs', type=int, default=3)
    args = parser.parse_args()
    files = sorted(args.takes.glob('*.mp3'))
    if not files or args.takes.resolve()==args.output.resolve():
        parser.error('Supply original takes and a separate, empty output directory.')
    args.output.mkdir(parents=True,exist_ok=True)
    if any(args.output.iterdir()):
        parser.error('Output directory must be empty.')
    with ProcessPoolExecutor(args.jobs) as pool:
        for n,name in enumerate(pool.map(render,((f,args.output/f.name) for f in files),chunksize=4),1):
            if n%200==0 or n==len(files):
                print(n,'of',len(files),name,flush=True)


if __name__=='__main__':
    main()
