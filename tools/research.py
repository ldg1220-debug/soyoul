"""Check for unanswered requests in the workspace. No external messages or scheduler."""
from argparse import ArgumentParser
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
import json

KST = timezone(timedelta(hours=9))
STATUS = Path(__file__).resolve().parents[1] / 'RESEARCH_STATUS.json'


def pending(state, today):
    return [r for r in state['requests'] if r['status'] == '회신 대기'
            and date.fromisoformat(r['sent']) < today]


def due(state, today):
    last = state.get('last_notice_kst')
    if last and date.fromisoformat(last) >= today:
        return []
    return pending(state, today)


def fold(line):
    """RFC 5545 content lines are at most 75 octets, including continuation spaces."""
    chunks = ['']
    for char in line:
        if len((chunks[-1] + char).encode('utf-8')) > 75:
            chunks.append(' ')
        chunks[-1] += char
    return '\r\n'.join(chunks)


def calendar(requests, now):
    # A calendar import is independent of the local tracker. The owner can
    # end the series in the calendar when the reply arrives.
    start = datetime.combine(now.astimezone(KST).date() + timedelta(days=1), time(10), KST)
    def utc(dt):
        return dt.astimezone(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    items = ' · '.join(r['id'] + ' ' + r['title'] for r in requests)
    items = items.replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\n','\\n')
    lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Soyoul//Research//KO',
             'BEGIN:VEVENT', 'UID:soyoul-'+ '-'.join(r['id'] for r in requests)+'@soyoul.local',
             'DTSTAMP:'+utc(now), 'DTSTART:'+utc(start), 'DURATION:PT10M', 'RRULE:FREQ=DAILY',
             'TRANSP:TRANSPARENT', 'SUMMARY:소율이랑 조사 회신 확인',
             'DESCRIPTION:'+items+'\\n회신 후 달력에서 이 반복 일정을 종료해 주세요.',
             'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:소율이랑 조사 회신 확인',
             'END:VALARM','END:VEVENT','END:VCALENDAR']
    return ('\r\n'.join(map(fold, lines))+'\r\n').encode('utf-8')


def main():
    cli = ArgumentParser(description=__doc__)
    choice = cli.add_mutually_exclusive_group()
    choice.add_argument('--mark-sent', action='store_true', help='Record an actual reminder already given')
    choice.add_argument('--calendar', type=Path, help='Write a separate optional calendar file')
    args = cli.parse_args()
    state = json.loads(STATUS.read_text(encoding='utf-8'))
    now = datetime.now(KST)
    if args.calendar:
        requests = pending(state, now.date()+timedelta(days=1))
        if not requests:
            cli.error('회신 대기 중인 요청이 없습니다.')
        args.calendar.write_bytes(calendar(requests, now))
    elif due(state, now.date()):
        if args.mark_sent:
            state['last_notice_kst'] = now.date().isoformat()
            STATUS.write_text(json.dumps(state, ensure_ascii=False, indent=2)+'\n',encoding='utf-8')
        else:
            for row in due(state, now.date()):
                print(row['id'], row['title'], row['file'])


if __name__ == '__main__':
    main()
