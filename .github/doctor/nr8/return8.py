import sys
from pathlib import Path
sys.path.insert(0,str(Path(sys.argv[1])/'nr6'))
from menu import *
from ui import click
sha=sys.argv[2]
clean(sha)
assert __debug__ and sha=='db5785954e252a2d7feb81374f271eba37c54613' and not os.getenv('NR5_OVERLAY')
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    create(Path(tmp))
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for num in range(3):
        with ui.scene(b,sha,'piotr') as (p,ask,login):
            for who in ['Konto ela','Konto ania','Wiesław','Wróć']:
                click(p,who)
                p.wait_for_timeout(600)
                print(sha,num,who,headings(p)[:2],p.locator('button[aria-pressed=true]:visible').all_inner_texts(),p.locator('body').inner_text()[:135].replace('\n',' '),flush=True)
