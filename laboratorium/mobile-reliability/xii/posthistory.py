from pathlib import Path
srcP=Path('paused.py').read_text()
exec(srcP.rsplit(';exec(src)',1)[0])
src=src.replace('def trial(k):',"""src=src.replace("print({memory,hist,","print({historyAfterProbe:JSON.stringify(room.memory.historia()).includes(marker),memory,hist,")
assert 'historyAfterProbe' in src
def trial(k):""")
exec(src)
