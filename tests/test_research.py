"""Exercise due checks with synthetic dates, without changing the actual log."""
from datetime import date, datetime
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import redirect_stdout
from io import StringIO
from unittest.mock import patch
import json
import sys

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from tools import research


def run():
    state = {'last_notice_kst':'2026-12-30','requests':[
        {'id':'A','sent':'2026-12-29','status':'회신 받음','title':'이전 조사','file':'first.md'},
        {'id':'B','sent':'2026-12-30','status':'회신 대기','title':'반과 연습','file':'new.md'},
        {'id':'C','sent':'2026-12-30','status':'보류','title':'보류한 조사','file':'later.md'},
    ]}
    assert research.due(state,date(2026,12,30))==[]
    tomorrow = date(2026,12,31)
    due = research.due(state,tomorrow)
    assert [row['id'] for row in due]==['B']
    raw = research.calendar(due,datetime(2026,12,30,19,20,tzinfo=research.KST))
    assert all(len(line)<=75 for line in raw.split(b'\r\n'))
    for text in [b'DTSTART:20261231T010000Z',b'RRULE:FREQ=DAILY',b'BEGIN:VALARM',b'END:VCALENDAR\r\n']:
        assert text in raw
    with TemporaryDirectory() as tmp:
        path=Path(tmp)/'status.json'
        path.write_text(json.dumps(state))
        with patch.object(research,'STATUS',path),patch.object(research,'datetime') as clock:
            clock.now.return_value=datetime(2026,12,31,15,tzinfo=research.KST)
            def invoke(*flags):
                buf=StringIO()
                with patch.object(sys,'argv',['research.py',*flags]), redirect_stdout(buf):
                    research.main()
                return buf.getvalue()
            assert invoke()=='B 반과 연습 new.md\n'
            invoke('--mark-sent')
            assert invoke()==''
            clock.now.return_value=datetime(2027,1,1,10,tzinfo=research.KST)
            assert invoke().startswith('B ')
            answered=json.loads(path.read_text())
            answered['requests'][1]['status']='회신 받음'
            path.write_text(json.dumps(answered))
            assert invoke()==''
    print('KST daily limit, next day, reply, hold and calendar checks passed')


if __name__=='__main__':
    run()
