"""Osobna kontrola słownictwa na trasach oryginalnego audytu."""
from pathlib import Path
src=Path(__file__).resolve().parents[3]/'one/convergence/proba-polski.py'
body=src.read_text()
anchor='  global ekrany'
assert body.count(anchor)==1
extra=r'''  wyrazy=r"(?i)\b(Choose files?|No files? chosen|offline|online|playback|play|pause|failed|cancel|server error|loading|invalid|upload|download|delete|retry|reset|choose|unknown|select|light|dark|ready|error|view|stopwatch|editorial|saved|please|close|help|save|share|add|next|back|previous|remove|details|report|submit|dashboard|settings|strength|walking|treadmill|cycling|personal best|running|running power|distance|speed|workout|calories|heart rate|bike|pace|replay)\b"
  kontrola=p.evaluate("""()=>[document.body.innerText,...[...document.querySelectorAll('[title],[aria-label],[placeholder],[alt]')].filter(e=>e.getClientRects().length).flatMap(e=>['title','aria-label','placeholder','alt'].map(k=>e.getAttribute(k)||''))]""")
  for linia in kontrola:
    for m in re.finditer(wyrazy,linia):
      wady.setdefault(('weryfikacja słowa',m[0]),gdzie+' → '+linia[max(0,m.start()-38):m.end()+38])
'''
exec(compile(body.replace(anchor,anchor+'\n'+extra),str(src),'exec'),{'__file__':str(src),'__name__':'__main__'})
