"""Browser-Regressionstests für die einzelne Datei index.html.

Aufruf und Laufzeitabhängigkeiten stehen in TESTS.md. Die App selbst bleibt
unverändert. Playwright liefert die lokale HTML-Datei aus und vermittelt
PeerJS-Nachrichten. Die WebRTC-Datenkanäle laufen direkt zwischen den
Browserseiten, ohne STUN- oder TURN-Server. Mit --mixed laufen die Szenarien
einmal mit Firefox als Leitung und Chromium als Publikum und einmal umgekehrt.
"""

import argparse
from contextlib import contextmanager, ExitStack
import csv
import os
import io
import json
from pathlib import Path
import traceback
from urllib.parse import parse_qs, urlparse

from PIL import Image
from playwright.sync_api import sync_playwright
import zxingcpp


APP = Path(__file__).resolve().parents[1] / "index.html"
URL = "https://echo.test/"


def connect_signalling(context, sockets):
    """Minimaler PeerJS-Vermittler für die Tests. Keine Stimmenverarbeitung."""

    def register(socket):
        peer = parse_qs(urlparse(socket.url).query)["id"][0]
        sockets[peer] = socket

        def forward(raw):
            frame = json.loads(raw)
            target = sockets.get(frame.get("dst"))
            if target:
                frame["src"] = peer
                target.send(json.dumps(frame))

        socket.on_message(forward)
        socket.send('{"type":"OPEN"}')

    context.route_web_socket("**/*", register)


def configure(context, sockets, errors):
    context.set_default_timeout(15000)
    connect_signalling(context, sockets)
    context.add_init_script("""
        const PeerConnection = window.RTCPeerConnection;
        window.RTCPeerConnection = class extends PeerConnection {
          constructor(config, ...args) { super({...config, iceServers: []}, ...args); }
        };
    """)
    context.route(URL + "**", lambda route: route.fulfill(
        body=APP.read_bytes(), content_type="text/html; charset=utf-8"
    ))
    context.on("page", lambda page: page.on("pageerror", lambda exc: errors.append(str(exc))))


@contextmanager
def room(browser, guest_browser):
    sockets, errors = {}, []
    with ExitStack() as stack:
        context = stack.enter_context(browser.new_context(viewport={"width": 1366, "height": 865}))
        configure(context, sockets, errors)
        guests = context
        if guest_browser is not browser:
            guests = stack.enter_context(guest_browser.new_context())
            configure(guests, sockets, errors)
        host = context.new_page()
        host.on("dialog", lambda dialog: dialog.accept())
        assert host.goto(URL).body() == APP.read_bytes()
        yield host, guests
        assert not errors, errors


def invitation(page):
    image = Image.open(io.BytesIO(page.locator("#qr svg").screenshot()))
    code = zxingcpp.read_barcode(image)
    assert code
    return code.text


def start(host, guests):
    host.click("#go")
    host.wait_for_function("peer?.open")
    link = invitation(host)
    assert link == URL + "#join=" + host.evaluate("room")
    clients = []
    for _ in range(2):
        client = guests.new_page()
        client.set_viewport_size({"width": 390, "height": 844})
        client.goto(link)
        client.wait_for_function("online && channel.open", timeout=25000)
        assert client.evaluate("channel.peerConnection.connectionState") == "connected"
        clients.append(client)
    return clients


def answer(client, value):
    if isinstance(value, str):
        client.fill("#typedAnswer", value)
    elif isinstance(value, int):
        client.click(f'#choices [data-value="{value}"]')
    elif client.evaluate("guestQ.type === 'multi'"):
        for i in value:
            client.click(f'#choices [data-value="{i}"]')
    client.click("#send")
    client.wait_for_function("v => same(confirmed, v) && pending === null", arg=value)


def exported(page, button):
    with page.expect_download() as download:
        page.click(button)
    return download.value.path().read_text(encoding="utf-8-sig")


def all_formats(host, guests):
    host.click("#templates")
    host.click(".useTemplate:last-child")
    host.check("#preSave")
    host.click(".more summary")
    host.check("#phoneResults")
    host.check("#withText")
    a, b = start(host, guests)
    with host.context.expect_page() as popup:
        host.click("#project")
    screen = popup.value
    screen.wait_for_function("typeof lastScreen !== 'undefined' && !!lastScreen")
    assert invitation(screen) == a.url == b.url

    def advance(n):
        host.click("#start")
        for page in [host, a, b]:
            page.wait_for_function("n => round === n", arg=n)
        screen.wait_for_function("n => lastScreen.round === n", arg=n)
        assert invitation(host) == a.url

    answer(a, 3)
    answer(b, 5)
    host.wait_for_function("$('avg').innerText === '4,0'")
    host.evaluate("id => receive(packetFor(1, id, 4))", a.evaluate("identity"))
    a.wait_for_function("confirmed === 4")
    screen.wait_for_function("lastScreen.info.total === 2 && lastScreen.info.avg === 4.5")
    b.reload()
    b.wait_for_function("online && confirmed === 5", timeout=25000)

    advance(2)
    answer(a, 2)
    answer(b, 3)
    assert a.is_hidden("#phoneSummary")
    assert screen.evaluate("lastScreen.info.rows.every(row => !('pct' in row))")
    host.click("#show")
    a.wait_for_function("!$('phoneSummary').hidden")
    screen.wait_for_function("lastScreen.info.rows[1].pct === 50")

    advance(3)
    answer(a, [1, 2])
    answer(b, [1, 2, 4])
    a.evaluate("channel.send({type:'vote',round,value:[1,1]})")
    a.wait_for_function("guestInfo.refused && same(confirmed,[1,2])")
    assert host.evaluate("counts(active()).rows[3].pct") == 50

    advance(4)
    a.click(".rankLine:first-child .moveDown")
    answer(a, [2, 1, 3])
    answer(b, [1, 2, 3])
    assert host.evaluate("counts(active()).rows.map(row => row.score)") == [2.5, 2.5, 1]

    advance(5)
    answer(a, "Köln")
    answer(b, "köln")
    host.wait_for_function("$('review').textContent.includes('(2)')")
    assert "Köln" not in host.evaluate("JSON.stringify(report())")
    assert "Köln" not in screen.evaluate("JSON.stringify(lastScreen)")
    host.click("#review")
    for _ in range(2):
        host.locator("#toReview button.primary").first.click()
    host.click("#modClose")
    screen.wait_for_function("lastScreen.info.rows[0]?.num === 2")
    answer(a, "Neue Eingabe")
    screen.wait_for_function("lastScreen.info.rows[0]?.num === 1")

    advance(6)
    answer(a, '@Beispiel mit "Zitat"')
    answer(b, "Privater Inhalt")
    host.click("#review")
    host.locator("#toReview article").filter(has_text="@Beispiel").locator(".primary").click()
    host.locator("#toReview article").filter(has_text="Privater").get_by_text("Ablehnen").click()
    host.click("#modClose")
    screen.wait_for_function("lastScreen.info.rows.length === 1")
    assert "Privater Inhalt" not in screen.evaluate("JSON.stringify(lastScreen)")

    advance(7)
    assert a.evaluate("guestInfo.waiting && !guestInfo.options && !guestInfo.solution")
    host.click("#lock")
    a.wait_for_function("!guestInfo.waiting && !guestInfo.locked")
    answer(a, 2)
    answer(b, 1)
    a.evaluate("channel.send({type:'vote',round,value:1})")
    a.wait_for_function("guestInfo.refused && confirmed === 2")
    assert "correct" not in screen.evaluate("JSON.stringify(lastScreen)")
    host.click("#lock")
    host.click("#show")
    host.click("#leaders")
    screen.wait_for_function("lastScreen.leaders?.length === 2")
    a.wait_for_function("guestInfo.points === 1")
    b.wait_for_function("guestInfo.points === 0")
    host.click("#finish")
    for page in [a, b]:
        page.wait_for_function("sessionEnded")
    host.wait_for_function("$('saved').textContent.includes('gespeichert')")
    report = json.loads(exported(host, "#json"))
    rows = exported(host, "#csv")
    assert report["quiz"]["trefferquote"] == 50 and len(report["runden"]) == 7
    assert "'@Beispiel" in rows
    assert len({len(row) for row in csv.reader(io.StringIO(rows), delimiter=";")}) == 1
    for private in ["Privater Inhalt", "Neue Eingabe", a.evaluate("identity"), "Gast 01"]:
        assert private not in rows and private not in json.dumps(report, ensure_ascii=False)
    host.reload()
    host.click("#reports")
    host.click("#archive")
    assert json.loads(exported(host, "#historyList button:nth-child(2)")) == report
    host.click("#historyList button:last-child")
    host.wait_for_function("$('historyList').innerText.includes('Noch keine')")


def questions_only(host, guests):
    host.click("#only")
    a, b = start(host, guests)
    assert a.is_hidden("#guestPoll") and a.is_visible("#guestQA")
    a.fill("#postText", "Eine Idee <img src=x>")
    a.click("#post")
    host.wait_for_function("posts.size === 1")
    assert b.evaluate("guestFeed.size") == 0
    host.click("#qaTab")
    host.click("#inbox .primary")
    b.wait_for_function("guestFeed.size === 1")
    assert b.locator("#questionsFeed img").count() == 0
    b.click("#questionsFeed button")
    host.wait_for_function("released()[0].likes === 1")
    host.get_by_role("button", name="Antworten", exact=True).click()
    host.fill("#topic", "Produkt")
    host.fill("#replyContent", "Wir nehmen das auf.")
    host.click("#respond button")
    b.wait_for_function("$('questionsFeed').innerText.includes('Wir nehmen')")
    b.select_option("#guestFilter", "Produkt")
    host.click("#qaPause")
    a.wait_for_function("$('post').disabled")
    host.click("#present")
    host.click("#finish")
    data = exported(host, "#json")
    assert "Eine Idee" not in data and "Wir nehmen" not in data
    assert json.loads(data)["qa"]["unterstuetzung"] == 1
    assert json.loads(data)["runden"] == []


def survey(host, guests):
    host.click("#templates")
    host.click(".useTemplate:nth-child(2)")
    host.uncheck("#qaOn")
    a, b = start(host, guests)
    assert a.is_hidden("#guestNav") and a.is_hidden("#tonePanel")
    answer(a, 10)
    a.click("#nextStep")
    a.wait_for_function("round === 2")
    answer(a, 2)
    answer(b, 8)
    assert b.evaluate("round") == 1
    a.click("#prevStep")
    a.wait_for_function("round === 1 && confirmed === 10")
    answer(a, 6)
    host.wait_for_function("$('avg').innerText === '7,0'")
    assert host.evaluate("completeCount()") == 0


def quiz_timer(host, guests):
    host.click("#templates")
    host.click(".useTemplate:nth-child(3)")
    host.click("#self")
    assert host.is_disabled("#go")
    host.click("#sync")
    host.locator(".editQ").first.click()
    host.select_option("#seconds", "10")
    host.click("#submit")
    a, b = start(host, guests)
    host.click("#lock")
    a.wait_for_function("guestInfo.remaining > 0")
    answer(a, 2)
    host.wait_for_function("active().locked && !active().waiting")
    b.evaluate("channel.send({type:'vote',round,value:2})")
    b.wait_for_function("guestInfo.refused")
    assert host.evaluate("active().votes.size === 1 && !active().visible")
    host.click("#show")
    b.wait_for_function("guestInfo.points === 0")


def host_controls(host, _guests):
    """Leitungsoberfläche auch ohne WebRTC-Datenkanal prüfen."""
    for trigger, panel in [
        ("qaSetup", "qaConfig"), ("themeSetup", "themeDialog"),
        ("roomsSetup", "workspace"), ("extras", "tools3"),
        ("preflight5", "context5"), ("add", "builder"),
        ("allFormats", "library"), ("templates", "templateDialog"), ("help", "info"),
    ]:
        host.click("#" + trigger)
        host.wait_for_selector("#" + panel)
        for width in [320, 375, 768, 1280]:
            host.set_viewport_size({"width": width, "height": 800})
            gap = host.locator("#" + panel).evaluate("d => d.scrollWidth - d.clientWidth")
            assert gap <= 2, (trigger, width, gap)
        host.keyboard.press("Escape")
        host.wait_for_selector("#" + panel, state="hidden")
    host.click("#go")
    host.wait_for_function("peer?.open")
    assert invitation(host) == URL + "#join=" + host.evaluate("room")
    host.click("#qaTab")
    host.click("#inviteTeam")
    assert host.input_value("#teamLink")
    host.keyboard.press("Escape")
    host.click("#reports")
    host.click("#insights5")
    host.wait_for_selector("#context5")
    host.keyboard.press("Escape")
    host.click("#present")
    host.click("#finish")
    host.wait_for_function("sessionEnded")


def launch(playwright, engine):
    if engine == "firefox":
        return playwright.firefox.launch()
    if engine == "chromium":
        return playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH"),
            args=["--disable-webgl", "--mute-audio", "--disable-background-networking"],
        )
    raise ValueError(f"Unbekannter Browser {engine!r}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--ui-only", action="store_true", help=host_controls.__doc__)
    mode.add_argument("--mixed", action="store_true", help="Firefox und Chromium mit Rollenwechsel.")
    args = parser.parse_args()
    engine = os.environ.get("ECHO_BROWSER", "firefox")
    if engine not in ("chromium", "firefox"):
        parser.error(f"ECHO_BROWSER={engine!r} wird nicht unterstützt. Erlaubt sind chromium und firefox.")
    scenarios = [host_controls] if args.ui_only else [all_formats, questions_only, survey, quiz_timer]
    pairs = [("firefox", "chromium"), ("chromium", "firefox")] if args.mixed else [(engine, engine)]
    failed = []
    with sync_playwright() as playwright, ExitStack() as stack:
        browsers = {}
        for host, guest in pairs:
            for name in (host, guest):
                if name not in browsers:
                    browsers[name] = stack.enter_context(launch(playwright, name))
                    print(name, browsers[name].version, flush=True)
            print(f"Leitung {host}, Publikum {guest}", flush=True)
            for scenario in scenarios:
                try:
                    with room(browsers[host], browsers[guest]) as pages:
                        scenario(*pages)
                except Exception:
                    traceback.print_exc()
                    failed.append(f"{host}/{guest} {scenario.__name__}")
                    continue
                print("OK", scenario.__name__, flush=True)
    if failed:
        raise SystemExit("Fehlgeschlagen: " + ", ".join(failed))
