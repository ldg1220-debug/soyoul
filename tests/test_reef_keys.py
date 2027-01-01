"""Finish the offline reef sample using only Tab, Enter and accessible names."""
from collections import defaultdict
from pathlib import Path
import re
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def play(page):
    def press(name):
        target=page.get_by_role('button',name=name,exact=isinstance(name,str))
        assert target.count()==1,(name,page.locator('body').aria_snapshot())
        focused=target.and_(page.locator(':focus'))
        for _ in range(40):
            if focused.count():
                page.keyboard.press('Enter')
                return
            page.keyboard.press('Tab')
        raise AssertionError(f'Cannot tab to {name}')

    press('소리 켜짐')
    for age,title in enumerate(['진주 왕관','산호 짝꿍','보물 항로']):
        press(re.compile(title))
        for level,difficulty in enumerate(['쉬움','보통','도전']):
            press(difficulty)
            status=page.get_by_role('status')
            if age==1:
                press('살짝 보기')
                pairs=defaultdict(list)
                for line in page.get_by_role('group',name=title).aria_snapshot().splitlines():
                    match=re.search(r'button "(\d+번 조개), ([^"]+)"',line)
                    if match:
                        pairs[match[2]].append(match[1])
                assert len(pairs)==level+2
                press('다시 덮기')
                for pair in pairs.values():
                    assert len(pair)==2
                    for shell in pair:
                        press(shell)
            else:
                press('다음 진주' if age==0 else '길 안내')
                for _ in range(level+3):
                    message=status.aria_snapshot()
                    hint=re.search(r'· ([가-힣 ]+, 다음 (?:진주|길))',message)
                    assert hint,message
                    press(hint[1])
            assert '다 했어요!' in status.aria_snapshot()
        press('놀이 고르기')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(reduced_motion='reduce')
        page.context.set_offline(True)
        page.set_content(Path(sys.argv[1]).read_text())
        play(page)
        print('9 boards completed with Tab, Enter and accessibility snapshots')
        browser.close()
