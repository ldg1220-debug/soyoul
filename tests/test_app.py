"""Run with Playwright, using an installed Chromium or Playwright's browser."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from itertools import product
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    def turn_or_finish():
        if "다 읽었어요" in page.inner_text(".forward"):
            page.wait_for_timeout(370)  # Choose Finish separately from the last turn.
        page.tap(".forward")

    errors = []
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.goto(url)
    page.set_default_timeout(6500)
    page.evaluate("document.fonts.ready")
    assert page.locator(".card").count() == 6
    assert not page.is_visible("#home")
    page.tap("#help")
    assert page.is_visible("dialog[open]")
    page.keyboard.press("Escape")
    assert not page.is_visible("dialog[open]")

    page.locator(".read").first.tap()
    page.wait_for_function("document.querySelector('.cake.speaking') && !player.paused")
    page.locator(".read").first.tap()
    assert page.evaluate("player.paused")
    page.tap("#mode-chat")
    page.tap(".card.no")
    page.tap(".option .listen")
    page.wait_for_function("!player.paused && document.querySelector('.option.speaking')")
    assert not page.is_visible(".exchange")
    page.tap("#sound")
    assert page.evaluate("player.paused")
    assert not page.is_visible(".listen")
    page.tap("#home")
    assert not page.is_visible(".read")
    page.focus("#age-1")
    page.keyboard.press("ArrowLeft")
    assert page.is_visible("#age-0[aria-selected=true]")

    def open_item(name):
        page.tap(f'.card[data-line="{name}"]')

    for age, chats in enumerate(page.evaluate("conversations")):
        page.tap(f"#age-{age}")
        for mode, count in [("fun", 6), ("learn", 19), ("tale", 9), ("chat", len(chats))]:
            page.tap("#mode-" + mode)
            assert page.locator(".card").count() == count
        for story in chats:
            for choices in product(range(2), repeat=len(story["turns"])):
                open_item(story["id"])
                assert page.inner_text(".setting") == story["setting"]
                for step, selection in enumerate(choices):
                    turn = story["turns"][step]
                    assert page.inner_text(".question") == turn["question"]
                    if step:
                        # Deliberate second choice after the accidental double-tap window.
                        page.wait_for_timeout(370)
                    page.locator(".choice").nth(selection).tap()
                    me, friend = turn["choices"][selection]
                    assert page.inner_text(".me") == me
                    assert page.inner_text(".friend") == friend
                    assert page.evaluate("player.paused")
                assert page.is_visible(".reward")
                if not any(choices):
                    page.tap(".again")
                    assert page.is_visible(".setting")
                    page.tap("#home")
                else:
                    page.tap(".more")
                assert page.is_visible("#mode-chat[aria-selected=true]")
        print("Conversations passed", age)

        page.tap("#mode-tale")
        open_item("pond")
        for i, (_, variants) in enumerate(page.evaluate("pictureBooks.pond")):
            assert page.inner_text(".narration") == variants[age]
            assert page.get_attribute(".narration", "data-line") == f"pond-{age}-book-{i}"
            if i < 11:
                page.tap(".forward")
        page.tap(".short")
        for n, text in enumerate(page.evaluate(f"book.pages[{age}]")):
            assert page.inner_text(".narration") == text
            if n == 1:
                page.tap(".back")
                assert page.is_visible(".page-0")
                page.tap(".forward")
            turn_or_finish()
        page.tap(".again")
        assert page.is_visible(".page-0")
        page.tap("#home")

        page.tap("#mode-learn")
        page.tap("#support-picture")
        assert page.locator(".card").count() == 3
        open_item("pairs")
        cards = page.locator(".tile")
        assert cards.count() == (age + 2) * 2
        if age:
            assert not page.is_visible(".tile .sticker")
            page.tap(".peek")
        pairs = {}
        for i, face in enumerate(page.locator(".tile .sticker").all()):
            pairs.setdefault(face.get_attribute("aria-label"), []).append(i)
        assert len(pairs) == age + 2
        first, second = list(pairs.values())[:2]
        cards.nth(first[0]).tap()
        cards.nth(second[0]).tap()
        assert page.is_visible(".retry") and not page.is_visible(".advance")
        for a, b in pairs.values():
            cards.nth(a).tap()
            cards.nth(b).tap()
        page.tap(".advance")
        page.tap(".more")

        rows = page.evaluate(f"lessons[{age}]")
        for game in ["scene", "phrase", "build"]:
            if game != "scene":
                page.tap("#support-words")
                assert page.locator(".card").count() == 2
            open_item(game)
            played = set()
            rounds = age + 3
            assert page.locator('progress').first.evaluate('p=>p.max') == rounds
            for _ in range(rounds):
                if game == "build":
                    if age == 2:
                        page.tap(".reveal")
                    model = page.inner_text(".model span")
                    row = next(r for r in rows if " ".join(r.get("pieces", [])) == model)
                    played.add(model)
                    page.locator('.tiles button').filter(has_text=row["pieces"][-1]).tap()
                    assert page.is_visible(".try")
                    for piece in row["pieces"]:
                        page.locator('.tiles button').filter(has_text=piece).tap()
                    assert page.locator(".filled").count() == age + 2
                else:
                    prompt = page.inner_text(".prompt")
                    played.add(prompt)
                    key = "clue" if game == "scene" else "goal"
                    row = next(r for r in rows if r[key] == prompt)
                    picks = page.locator(".pick")
                    assert picks.count() == age + 2
                    if game == "scene":
                        target = page.locator(".pick:has(." + row["scene"] + ")")
                    else:
                        audio = "-".join(map(str, row["sample"]))
                        target = page.locator(f'.option[data-line="{audio}"] .pick')
                    index = target.evaluate("e => [...document.querySelectorAll('.pick')].indexOf(e)")
                    picks.nth((index + 1) % picks.count()).tap()
                    assert page.is_visible(".try") and not page.is_visible(".advance")
                    target.tap()
                page.tap(".advance")
            assert len(played) == rounds
            assert page.is_visible(".reward")
            page.tap(".again")
            page.tap("#home")
        page.tap("#support-both")
        print("Learning games and book passed", age)
        page.tap("#mode-fun")
        games = page.evaluate(f"playground[{age}].map(item => item.id)")
        assert page.locator(".featured .card").evaluate_all("els => els.map(e => e.dataset.line)") == games
        for name in games:
            open_item(name)
            assert page.is_disabled(".done")
            if name in ("cake", "bloom", "pixels"):
                page.locator(".palette button").nth(1).tap()
                cell = page.locator(".playfield button").first
                cell.tap()
                assert cell.get_attribute("data-value")
                page.tap(".undo")
                assert not cell.get_attribute("data-value")
                cell.tap()
            elif name == "bounce":
                page.tap(".launch")
                assert page.is_disabled(".done")
                page.wait_for_function("document.querySelector('.mission progress').value === 1")
                page.tap(".launch")
                assert page.inner_text(".launch") == "계속"
                page.focus(".playfield canvas")
                page.keyboard.press("ArrowRight")
            else:
                buttons = page.locator(".playfield button")
                for btn in buttons.all():
                    btn.tap()
                assert page.locator(".playfield button:disabled").count() == (4 if name == "bubbles" else 6)
            page.tap(".done")
            page.tap(".again")
            assert page.is_disabled(".done")
            page.tap("#home")
            assert page.is_visible("#mode-fun[aria-selected=true]")
        print("Free play passed", age)
        page.tap("#mode-tale")
        picks = page.evaluate(f"classics.filter(s => s.age === {age}).map(s => s.id)")
        assert sorted(page.locator(".card").evaluate_all("els => els.map(e => e.dataset.line)")) == sorted(picks + ["pond"])
        for shelf, count in [("short", 25), ("local", 12), ("world", 12), ("full", 25)]:
            page.tap("#shelf-" + shelf)
            assert page.locator(".card").count() == count
            if shelf == "short":
                open_item("pond")
                assert page.is_visible(".short[aria-pressed=true]")
                page.tap("#home")
    editions = page.evaluate("pictureBooks")
    assert len(editions) == 25 and all(len(pages) == 12 for pages in editions.values())
    for tale in page.evaluate("classics"):
        key = tale["id"]
        for longer in ([True, False] if key in editions else [False]):
            open_item(key)
            if key in editions:
                assert page.is_visible(".long[aria-pressed=true]")
                if not longer:
                    page.tap(".short")
            pages = [e[1] for e in editions[key]] if longer else tale["pages"]
            assert len(pages) == (12 if longer else 4)
            images = set()
            for i, line in enumerate(pages):
                assert page.inner_text(".count") == f"{i+1} / {len(pages)}"
                assert page.inner_text(".narration") == line
                audio = key + ("-book" if longer else "") + "-" + str(i)
                assert page.get_attribute(".narration", "data-line") == audio
                assert (Path(__file__).resolve().parents[1]/"prototype/assets/voice"/(audio+".mp3")).is_file()
                bg = page.locator(".reader .picture").evaluate("""e => {
                    const p = getComputedStyle(e,'::before');
                    return [p.backgroundImage,p.backgroundPosition];
                }""")
                assert ".webp" in bg[0]
                images.add(tuple(bg))
                page.locator(".forward").evaluate("e => e.click()")
            assert len(images) == len(pages), key
            assert page.is_visible(".reward")
            page.tap(".order-play")
            choices = page.evaluate("""() => [...document.querySelectorAll('.sequence-choice')].map(c => {
                const image = getComputedStyle(c.querySelector('.picture'),'::before');
                return [Number(c.querySelector('.order-pick').dataset.page), c.dataset.line,
                        c.querySelector('.listen').dataset.play, image.backgroundImage, image.backgroundPosition];
            })""")
            order = [choice[0] for choice in choices]
            assert len(set(order)) == 4 and 0 in order and len(pages)-1 in order
            assert order != sorted(order)
            for n, line, clip, bg, pos in choices:
                assert line == clip == key + ("-book" if longer else "") + "-" + str(n)
                assert (bg, pos) in images
            assert not page.is_visible(".sequence-choice .listen")
            page.tap("#home")
            assert page.is_visible("#shelf-full[aria-selected=true]")
    print("25 short tales and 25 picture editions passed")
    page.tap("#album")
    page.tap('[data-view="stickers"]')
    assert page.locator(".book .sticker").count() == 12
    assert page.is_visible(".book .duck")
    page.keyboard.press("Escape")
    page.reload()
    page.tap("#album")
    page.tap('[data-view="stickers"]')
    assert page.locator(".book .sticker").count() == 12
    page.keyboard.press("Escape")

    page.tap("#mode-tale")
    page.tap(".card.pond")
    page.select_option(".pace", "0.8")
    page.wait_for_function("player.currentTime > .3 && !player.paused && player.playbackRate === .8")
    time_before = page.evaluate("player.currentTime")
    page.tap(".continuous")
    assert page.evaluate("player.currentTime") >= time_before
    page.tap(".continuous")
    assert page.evaluate("player.paused")
    page.select_option(".pace", "1.15")
    page.tap(".continuous")
    page.wait_for_selector(".page-1", timeout=12000)
    page.wait_for_function("player.currentTime > .2 && player.playbackRate === 1.15")
    page.tap(".effects")
    assert page.is_visible(".reader.still")
    page.tap("#home")
    assert page.evaluate("player.paused")
    assert not page.is_visible(".reader")
    print("Continuous playback, pause, resume and effects passed")

    page.tap("#sound")
    page.tap(".card.axe")
    assert page.input_value(".pace") == "1.15"
    page.tap(".continuous")
    page.wait_for_selector(".page-1", timeout=15000)
    page.tap("#home")
    page.tap("#sound")
    page.tap("#shelf-full")
    page.tap(".card.snow")
    page.tap(".short")
    for _ in range(4):
        turn_or_finish()
    page.tap(".order-play")
    page.wait_for_function("!player.paused && player.playbackRate === 1")
    page.tap('.sequence-choice[data-line="snow-0"] .listen')
    page.wait_for_function("player.currentTime > .2 && player.playbackRate === 1.15")
    assert page.is_visible('.sequence-choice.speaking[data-line="snow-0"]')
    page.tap('[data-level="2"]')
    layout = page.locator(".order-pick").evaluate_all("els => els.map(b => b.dataset.page)")
    page.tap('.order-pick[data-page="0"]')
    page.tap(".reread")
    assert page.is_visible(".short[aria-pressed=true]")
    page.tap(".long")
    page.tap(".resume-game")
    assert page.inner_text(".goal-count") == "1 / 4"
    assert page.locator(".order-pick").evaluate_all("els => els.map(b => b.dataset.page)") == layout
    assert page.is_disabled('.order-pick.placed[data-page="0"]')
    assert page.locator('.sequence-choice[data-line="snow-3"]').count() == 1
    page.tap(".reread")
    for _ in range(4):
        turn_or_finish()
    page.tap(".order-play")
    assert page.get_attribute(".mission progress", "value") == "1"
    for n in range(1, 4):
        page.tap(f'.order-pick[data-page="{n}"]')
    assert page.is_visible(".mission.achieved")
    page.tap("#home")
    print("Reading speed, picture replay and return to the short edition passed")
    page.emulate_media(reduced_motion="reduce")
    page.reload()
    page.tap("#mode-tale")
    page.tap(".card.axe")
    assert page.is_visible(".reader.still")
    page.tap("#home")
    print("Muted advancement and reduced motion passed")
    for width, height in [(320, 568), (390, 844), (768, 1024), (844, 390), (1024, 768), (1366, 850)]:
        page.set_viewport_size({"width": width, "height": height})
        for item in ["pond", "axe", "pairs", "phrase", "scene", "build", "sequence", "pencil",
                     "bubbles", "bloom", "cake", "rocket", "bounce", "pixels"]:
            mode = ("tale" if item in ["pond", "axe"] else "chat" if item == "pencil"
                    else "learn" if item in ["pairs", "phrase", "scene", "build", "sequence"] else "fun")
            page.tap("#mode-" + mode)
            open_item(item)
            if item == "pencil":
                page.tap(".choice")
            if item == "sequence":
                assert page.locator(".card").count() == 25
                open_item("slipper")
                page.tap('[data-level="2"]')
                page.tap(".hint")
            for screen in (item, "home"):
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, screen)
                small = page.evaluate("""() => [...document.querySelectorAll('button, select')]
                    .filter(b => b.offsetWidth && (b.offsetWidth < 44 || b.offsetHeight < 44))
                    .map(b => [b.className, b.textContent, b.offsetWidth, b.offsetHeight])""")
                assert not small, (width, screen, small)
                if screen != "home":
                    page.tap("#home")
    print("Touch controls and screen widths passed")
    assert not page.inner_text("#notice")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        run(browser, f"http://127.0.0.1:{server.server_port}/")
        browser.close()
        server.shutdown()
