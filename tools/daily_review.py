"""One synthetic UX report per role. Never read user feedback or real profiles."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from subprocess import run, TimeoutExpired
import argparse
import sys

ROOT=Path(__file__).resolve().parents[1]
CASES={
    'child':('어린이',[
        ('test_reef_taps.py','잠수함 연속 탭과 쉬기 복귀','연속 입력이 한 번만 이동하고 길 안내가 꺼져 있는지 확인하세요.'),
        ('test_math_readings.py','수학 화면과 풀이 음성','10을 열로 읽는 두 풀이의 숫자, 단위와 음성 재생을 확인하세요.'),
        ('test_clouds.py','무음으로 구름에서 꽃 피우기와 마무리','첫 동작 안내, 쉬기, 손가락과 펜 입력을 확인하세요.'),
        ('test_reef_pairs.py','세 반의 두 단계 연습과 본 놀이 복귀','화면 잘림, 조각을 놓는 위치, 연습 후 기록을 확인하세요.'),
        ('test_reef.py','바다 놀이 3종과 난이도 9개','완료 표시, 힌트와 다시 시작을 확인하세요.')]),
    'guardian':('보호자',[
        ('test_award_retry.py','저장 실패 안내와 보상 복구','저장 경고와 재시도, 새로고침 뒤 남은 보상을 확인하세요.'),
        ('test_guides.py','반 이름 설정, 도움말, 연습 중 기록 보존','중복 반 이름, 저장 차단, 연습과 실제 진행의 분리를 확인하세요.'),
        ('test_rest.py','잠시 쉬기와 음성 설정','읽기 재개 위치와 중단 뒤 남은 소리·동작을 확인하세요.')])
}

def review(role):
    label,checks=CASES[role]
    day=datetime.now(timezone(timedelta(hours=9))).date()
    commit=run(['git','rev-parse','--short','HEAD'],cwd=ROOT,capture_output=True,text=True,check=True).stdout.strip()
    print(f'## {day} · {label} 관점 · {commit}\n')
    print('가상 입력을 사용한 Chromium 검사입니다. 실제 이용자 의견과 구분합니다.\n')
    failed=False
    for script,task,advice in checks:
        try:
            result=run([sys.executable,'tests/'+script],cwd=ROOT,capture_output=True,
                       text=True,timeout=450)
            if result.returncode==0:
                print(f'- 통과 · {task} (`{script}`)',flush=True)
                continue
            print(result.stderr[-1800:],file=sys.stderr)
            state='재검토'
        except TimeoutExpired:
            state='시간 초과'
        failed=True
        print(f'- {state} · {task} (`{script}`) {advice}',flush=True)
    print('\n'+('실패한 과업을 같은 조건에서 먼저 재현하세요.' if failed else
                '검사한 경로에서 진행을 막는 오류가 발견되지 않았습니다.'))
    return int(failed)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('role',choices=CASES)
    sys.exit(review(parser.parse_args().role))
