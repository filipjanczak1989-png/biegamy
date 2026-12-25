"""Lokalny test regresji. Wymaga Playwright dla Pythona i systemowego Chromium."""
from shutil import which
from playwright.sync_api import sync_playwright

plans = ['45 min', '4 × 1 km', '6 × 800 m', 'Wolne', '35 min', 'Wolne', '14 km']


def check(page):
    page.goto('http://127.0.0.1:3000/v2/dzien.html')
    for day in [2, 6, 0, 1, 3, 4, 5, 6, 2]:
        page.locator('#week button').nth(day).tap()
        page.tap('#open')
        assert plans[day] in page.text_content('#plan')
        assert page.text_content('#title') == page.text_content('#plan')
        if day == 6:
            assert '10 km' in page.text_content('#steps')
            assert '800 m' not in page.text_content('#steps')
        page.keyboard.press('Escape')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for width in [360, 1440]:
            page = browser.new_page(viewport={'width': width, 'height': 844},
                                    has_touch=True, reduced_motion='reduce')
            check(page)
            page.close()
        browser.close()
