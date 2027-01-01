"""Bundle the local speech pipeline and a small, reproducible set of takes."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED
import argparse
import json

if __package__:
    from .tts_listen import build as listening_sheet
else:
    from tts_listen import build as listening_sheet

root=Path(__file__).resolve().parents[1]


def package(out,takes):
    out.mkdir(exist_ok=True,parents=True)
    files=['TTS.md']+['tools/'+f for f in (
        'tts_make.py','tts_listen.py','tts_listen.html','tts_lines.json','reef_lines.json','bank_math_lines.json','bank_language_lines.json','cloud_lines.json','tts_requirements.txt','young_voices.py','intonation.py',
        'intonation.json','voice_pairs.py','voice_samples.py','voice_samples.html','export.py','compact_media.py','tts_sources.py')]
    files+=['prototype/'+f+'.js' for f in ('app','reader','read-along','reading-cues','little','picnic','reef','piece-input','juice','garden','bakery','playground','review','post','boards','study',
                                          'sketch','handwriting','notebook','star-trace','stroke-guide','shore')]
    files+=['tests/test_'+f+'.py' for f in ('tts_make','tts_listen','young_voices','intonation','voice_samples','streaming','compact_audio')]
    mapping={f:root/f for f in files}
    lines=json.loads((root/'tools/tts_lines.json').read_text())
    source=(root/'TTS.md').read_text()
    for f in files[1:]:
        text=(root/f).read_text()
        fence='`'*5
        assert fence not in text
        source+='\n## '+f+'\n\n'+fence+Path(f).suffix[1:]+'\n'+text+'\n'+fence+'\n'
    (out/'soyoul-tts.md').write_text(source)
    for name in ('code','examples'):
        if name=='examples':
            sheet=out/'listen.html'
            sheet.write_text(listening_sheet(takes,root/'prototype/assets/voice',root/'tools/tts_lines.json'),encoding='utf-8')
            mapping['listen.html']=sheet
            for line in lines:
                filename=line['id']+'.mp3'
                mapped='prototype/assets/voice/'+filename
                mapping[mapped]=root/mapped
                mapping['examples/takes/'+filename]=takes/filename
        target=out/('soyoul-tts-'+name+'.zip')
        with ZipFile(target,'w',ZIP_DEFLATED) as z:
            for file,path in mapping.items():
                z.write(path,file,compress_type=ZIP_STORED if file.endswith('.mp3') else ZIP_DEFLATED)
        with ZipFile(target) as z:
            assert z.testzip() is None and len(z.namelist())==len(mapping)
            for file,path in mapping.items():
                assert z.read(file)==path.read_bytes()
        print(target.name,len(mapping),target.stat().st_size)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('takes',type=Path)
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    package(args.out,args.takes)
