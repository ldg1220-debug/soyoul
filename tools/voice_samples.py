"""Build a local, self-contained listening sheet and MP3 from two voice folders."""
from pathlib import Path
from subprocess import check_output
import sys
import json

import numpy as np
import soundfile as sf
from export import ASSETS, embed, ROOT


SAMPLES = [
    ('start-chat','메뉴 안내','친구와 이야기해요.'),
    ('hello-0-0-friend','학교 앞에서 만난 친구','안녕! 같이 교실에 갈까?'),
    ('play-0-0','공놀이를 권하는 나','같이 공놀이 할래?'),
    ('play-0-0-friend','공놀이를 하는 친구','좋아! 누가 먼저 찰까?'),
    ('express-6','내 마음 카드','같이 놀고 싶어.'),
    ('forest-roll-start-0','숲속 친구 극장 · 토리','공 줘!'),
    ('forest-roll-start-0-bear','숲속 친구 극장 · 보리','또르르, 공이 간다!'),
    ('pond-talk-0-0','연못 놀이터 · 오리','거북아, 같이 놀까?'),
    ('pond-talk-0-0-0','연못 놀이터 · 거북이','조금만 기다려 줘.'),
    ('paper-start','한글 쓰기','그림을 보고 한 글자씩 써 봐요.'),
    ('english-1','영어 낱말','banana'),
    ('pigs-book-0','동화 · 아기 돼지 삼 형제',
     '아기 돼지 삼 형제가 각자 집을 짓기로 했어요. 노란 목수건을 맨 첫째는 가벼운 짚을 묶었어요.'),
]


def picnic_samples():
    # Read the current Korean prompts and picture names from the app.
    source='\n'.join((ROOT/'prototype'/f).read_text() for f in ['review.js','courses.js','little.js'])
    lines=json.loads(check_output(['node','-'],input=source+'''
      console.log(JSON.stringify({...littleLines,...Object.fromEntries(
        pictureWords.flat().map(row=>[row.sound,row.word]))}));''',text=True))
    rows=[
        ('little-carry','과일 담기'), ('word-0-0','빨간 과일'), ('picture-theme-0-0','여름 과일'),
        ('little-basket','바구니 완성'), ('little-back','다시 꺼내기'), ('little-return','과일이 돌아왔어요'),
        ('little-door','문 열기'), ('word-1-11','깡충깡충'), ('little-found','모두 찾았어요'),
        ('little-again','다시 숨기'), ('little-where','동물 찾기'), ('little-here','찾은 동물'),
    ]
    return [(key,title,lines[key]) for key,title in rows]


def english_samples():
    source=(ROOT/'prototype/review.js').read_text()
    letters=json.loads(check_output(['node','-'],input=source+'\nconsole.log(JSON.stringify(alphabet))',text=True))
    names=[(f'alphabet-{i}', '글자 이름 '+upper, upper+'   '+upper.lower()) for i,(upper,*_) in enumerate(letters)]
    words=[(f'english-{i}', '영어 낱말 · '+letters[i][3], letters[i][2]) for i in (3,11,16,24)]
    return names+words


def menu_samples():
    source=(ROOT/'prototype/chooser.js').read_text()
    lines=json.loads(check_output(['node','-'],input=source+'\nconsole.log(JSON.stringify(chooserLines))',text=True))
    prompts=[('choose-grid','그림 찾기'),('choose-post','알파벳 우체국'),
             ('choose-pair','두 개씩 보기'),('choose-write','그림 낱말 쓰기')]
    # Compare the same guide with dialogue partners and a story narrator.
    return [(key,topic,lines[key]) for key,topic in prompts]+SAMPLES[1:4]+SAMPLES[5:9]+SAMPLES[-1:]


def writing_samples():
    # Keep the short prompts and isolated sounds together for listening.
    source='\n'.join((ROOT/'prototype'/f).read_text() for f in ['review.js','courses.js','sketch.js','handwriting.js','notebook.js'])
    lesson=json.loads(check_output(['node','-'],input=source+'''
      const {word,sound}=writingBank(1,'ko').find(r=>r.word==='공책');
      const prompt=(key,title)=>[key,title,notebookLines[key]];
      console.log(JSON.stringify([
        prompt('paper-start','낱말 쓰기'),[sound,'한글 낱말',word],
        ['syllable-'+word.charCodeAt(0),'첫 글자',word[0]],prompt('paper-next','다음 글자'),
        [sketchKey('ㅊ'),'자음 이름','ㅊ · 치읓'],
        ['english-12','영어 낱말 · 달',alphabet[12][2]],
        [sketchKey('m'),'글자 이름','M   m'],
        ['english-23','영어 낱말 · 실로폰',alphabet[23][2]],
        prompt('paper-done','낱말 완성')
      ]));''',text=True))
    return SAMPLES[2:4]+lesson+SAMPLES[-1:]


def star_samples():
    source=(ROOT/'prototype/notebook.js').read_text().split('// Fit only')[0]
    lines=json.loads(check_output(['node','-'],input=source+'\nconsole.log(JSON.stringify(notebookLines));',text=True))
    names=[('stars','별 콕콕'),('more','다음 별'),('point','하나 되돌리기'),
           ('again','하나 되살리기'),('joined','연습 마치기')]
    return SAMPLES[2:4]+SAMPLES[5:9]+[
        ('paper-'+k,title,lines['paper-'+k]) for k,title in names
    ]+SAMPLES[-1:]


TONE = [
    ('start-chat', '대화 메뉴', '친구와 이야기해요.'),
    ('start-fun', '놀이 메뉴', '신나게 놀아요.'),
    ('say-correct', '찾았을 때', '잘 찾았어요!'),
    ('say-retry', '다시 살펴보기', '다시 한번 살펴볼까요?'),
    ('play-0-0', '공놀이 제안', '같이 공놀이 할래?'),
    ('play-0-0-friend', '친구의 대답', '좋아! 누가 먼저 찰까?'),
    ('ask-plus', '더하기 질문', '더하면 모두 몇 개일까요?'),
    ('ask-minus', '빼기 질문', '빼면 몇 개가 남을까요?'),
    ('forest-train-start-bear', '기차 출발', '기차 출발할까?'),
    ('pond-talk-0-0', '연못의 오리', '거북아, 같이 놀까?'),
    ('paper-joined', '별 잇기', '별을 이었어요! 종이에서도 해 볼까요?'),
    ('star-new', '새 별을 받을 때', '해냈어요! 반짝이는 별을 받았어요!'),
]


def build(reference, prefix, picnic=False, english=False, menu=False, writing=False, stars=False, tone=False):
    page = Path(__file__).with_name('voice_samples.html').read_text()
    art = check_output(['node'],input="const rangeOf=n=>Array.from({length:n},(_,i)=>i);\n"+(ROOT/'prototype/forest-art.js').read_text()+
        "\nconsole.log(forestPicture({id:'bye',place:'field',prop:'flowers',title:'친구들'},'wave',true));",text=True)
    page = page.replace('@@FRIENDS@@',art).replace('@@LOGO@@',embed(ASSETS/'logo.svg'))
    page = page.replace('@@FONT@@',embed(ASSETS/'Jua.woff2')).replace('@@LICENSE@@',(ASSETS/'OFL.txt').read_text())
    samples,tracks = [],[]
    if picnic or menu or writing or stars:
        page=page.replace('이전 목소리','조정 전').replace('새 목소리','앱 목소리')
    if english:
        page=page.replace('목소리 비교','영어 소리 비교').replace('12개 장면','30개 소리')
    if tone:
        rows=TONE
        page=page.replace('목소리 비교','말끝과 억양 비교').replace('두 목소리로','두 억양으로')
    elif stars:
        rows=star_samples()
    elif writing:
        rows=writing_samples()
    elif menu:
        rows=menu_samples()
    elif english:
        rows=english_samples()
    else:
        rows=picnic_samples() if picnic else SAMPLES
    for key,who,line in rows:
        old = reference / (key+'.mp3')
        new = ASSETS / 'voice' / (key+'.mp3')
        assert new.read_bytes()!=old.read_bytes()
        samples.append([who,line,embed(old),embed(new)])
        x,rate = sf.read(new)
        assert rate==24000
        tracks.append(x)
    prefix.with_suffix('.html').write_text(page.replace('@@SAMPLES@@',json.dumps(samples,ensure_ascii=False)))
    reel = np.concatenate(tracks)
    sf.write(prefix.with_suffix('.mp3'),reel,24000,bitrate_mode='CONSTANT',compression_level=.3)
    print(len(samples),'pairs',round(len(reel)/24000,1),'seconds')


if __name__=='__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]), '--picnic' in sys.argv[3:], '--english' in sys.argv[3:],
          '--menu' in sys.argv[3:], '--writing' in sys.argv[3:], '--stars' in sys.argv[3:], '--tone' in sys.argv[3:])
