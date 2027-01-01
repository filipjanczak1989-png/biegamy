# Execute the old test harness from ../x, change its port import only.
import sys
from pathlib import Path
src=Path(sys.argv.pop(1)+'.py').read_text()
if '\nexec(compile' in src:src=src.rsplit('exec(compile',1)[0]
if src.endswith("exec(src)\n"):src=src[:-10]
exec(src.removesuffix(";exec(src)\n"))
src=src.replace('sports-brain/most2.mjs','sports-brain/most4.mjs').replace('portySportsBrain2 as','portySportsBrain4 as')
assert 'portySportsBrain4' in src
src=src.replace("a.select_option('#account','filip')","a.evaluate(\"\"\"()=>{const c=document.querySelector('#account');c.value='filip';c.dispatchEvent(new Event('change'))}\"\"\")")
exec(compile(src,'core12','exec'))
