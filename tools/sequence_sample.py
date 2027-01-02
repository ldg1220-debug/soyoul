"""Build the three-book sequence demo. Progress is in memory only."""
from pathlib import Path
import sys

from export import ROOT
from market_sample import part
import reading_sample

EXTRA_LINES = reading_sample.BOOKS + [
    'sequence-order','sequence-help','sequence-done','level-0','level-1','level-2',
    'level-change','say-retry','say-correct','say-finish','star-new','star-again',
]


def scripts():
    # Use the real mission, confirmation, feedback and reward functions.
    # Keep the demo's awards separate from the full app and discard on reload.
    def memory_only(code):
        return '\n'.join(line for line in code.splitlines() if 'queueAward(' not in line)
    return '\n'.join([
        "const sequenceGame={id:'sequence',title:'동화 순서 놀이'};",
        "const courses=[],playIdeas={},talkIdea='',voyage={},earned=new Set();",
        "function playGame(run){playSequence(run)}",
        "function updateAlbum(){}",
        "function mergeSavedStickers(){}",
        part('games.js','function shuffled','function utterance'),
        part('games.js','function bindQuestionAdvance','function findMatch'),
        part('study.js','const rangeOf','// Keep exact IDs'),
        part('app.js','function lineRow','// A pointer'),
        part('app.js','const stickerIds','const storageKey'),
        part('app.js','function sticker(','function updateAlbum('),
        memory_only(part('app.js','function reward(','function setScreen(')),
        part('levels.js','const levelNames','const voyage'),
        part('levels.js','const stars','let temporaryStars'),
        memory_only(part('levels.js','const missions','function openCollection(')),
        part('sequence.js','let sequenceRounds'),
    ])


def build():
    source=(ROOT/'index.html').read_text()
    start=source.index('<dialog id="change-level"')
    dialog=source[start:source.index('</dialog>',start)+len('</dialog>')]
    return reading_sample.build(sequence=(scripts(),dialog,EXTRA_LINES))


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
