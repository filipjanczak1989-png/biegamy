from pathlib import Path
src=Path('official.py').read_text()
exec(src[:src.index('with tempfile')])
script=d/'privacy-wait.py'
script.write_text((d/'laboratorium/bring-to-life/real-vii/privacy.py').read_text().replace("a.check('#z-'+key);a.wait_for_timeout(240)", """if not a.is_checked('#z-'+key):a.click('#z-'+key)
  a.wait_for_function('k=>document.querySelector("#z-"+k)?.checked',arg=key)"""))
exec(src[src.index('with tempfile'):].replace("d/'laboratorium/bring-to-life/real-vii/privacy.py'",'script'))
