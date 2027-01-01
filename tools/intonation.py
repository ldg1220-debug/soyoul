"""Direct Korean phrase endings on the original synthetic take in one Praat pass.

Only the reviewed clip IDs in intonation.json opt in. The caller supplies the
same speaker, formant scale and level stage as for the rest of the app.
"""
from functools import lru_cache
import json
from pathlib import Path

import numpy as np
import parselmouth as pm
from parselmouth.praat import call
from scipy.ndimage import gaussian_filter1d


# Approximate shape in semitones relative to the speaker in this take.
# Times are fractions of the last voiced phrase. A question starts to
# turn before the last vowel. A cheer peaks sooner, then gently releases.
TIMES = (0, .25, .49, .68, .85, 1)
SHAPES = {
    'invite':  (-.6, -1.4, -1.9, -.25, 2.6, 3.5),
    'curious': (1.1, .4, -1.4, -.7, 1.2, 1.9),
    'prompt':  (1.0, .7, -.9, -1.2, -.5, .0),
    'welcome': (.4, 1.0, -.8, -.5, 1.1, 1.6),
    'greet':   (.2, -.8, -.4, 1.4, 2.1, 1.6),
    'cheer':   (.5, -.6, -.2, 1.2, 2.5, 2.2),
    'reply':   (.1, .9, .5, -.7, -.6, -.4),
}


@lru_cache
def directions():
    groups = json.loads(Path(__file__).with_suffix('.json').read_text())
    clips = {key:style for style,keys in groups.items() for key in keys}
    if set(SHAPES) != set(groups) or len(clips)!=sum(map(len,groups.values())):
        raise ValueError('Unknown or duplicate direction')
    return clips


def tune(t, hz, anchor, style):
    """Keep local inflections, working in log frequency, not absolute Hz."""
    # Do not reach across a pause or change the start of very short words.
    gap = np.flatnonzero(np.diff(t) > .24)
    start = t[gap[-1]+1] if len(gap) else t[0]
    span = min(.53, .76*(t[-1]-start))
    if span < .095:
        return hz, 0.
    u = np.clip(1 + (t-t[-1])/span, 0., 1.)
    semis = 12*np.log2(hz/anchor)
    target = np.interp(u, TIMES, SHAPES[style])
    # Taper the correction into the ending. Retain some of the actual
    # syllable variation so two different questions do not share a melody.
    weight = np.sin(np.minimum(u/.71, 1)*np.pi/2)**2
    strength = .68 if style in ('invite','curious') else .61
    residual = semis - gaussian_filter1d(semis, 2)
    delta = strength*(target-semis+.48*np.clip(residual,-2,2))
    delta = np.clip(delta, -5., 6.)
    curve = semis + weight*gaussian_filter1d(delta, 1.1)
    return anchor * np.exp2(curve/12), span


def shape(sound, pitch, formants, lift, spread, style):
    voiced = pitch.selected_array['frequency'] > 0
    t = pitch.xs()[voiced]
    f = pitch.selected_array['frequency'][voiced]
    median = np.median(f)
    anchor = min(median*lift, 294.)
    baseline = anchor*(f/median)**spread
    values, span = tune(t, baseline, anchor, style)

    # Move resonances, then map the ORIGINAL pitch marks to the new tier.
    # The speed compensation is integrated over the exact same interval.
    rate = sound.sampling_frequency
    call(sound, 'Override sampling frequency', rate*formants)
    pitch.scale_times_by(1/formants)
    pitch.formula(f'self*{formants}')
    m = call([sound, pitch], 'To Manipulation')
    tier = call('Create PitchTier', 'voice', 0, sound.duration)
    for time, value in zip(t/formants, values):
        call(tier, 'Add point', time, value)
    duration = call('Create DurationTier', 'timing', 0, sound.duration)
    if span:
        # Ease into the last vowel; the two triangular areas cancel out.
        # No cumulative drift, even where multiple utterances are queued.
        amount = .045 if style in ('prompt','reply') else .085
        for u,change in [(0,0),(.25,-amount),(.5,0),(.75,amount),(1,0)]:
            call(duration,'Add point',(t[-1]+(u-1)*span)/formants,formants*(1+change))
    else:
        call(duration, 'Add point', sound.duration/2, formants)
    call([m,tier], 'Replace pitch tier')
    call([m,duration], 'Replace duration tier')
    result = call(m, 'Get resynthesis (overlap-add)')
    return call(result, 'Resample', rate, 50)
