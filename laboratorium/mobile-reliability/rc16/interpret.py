"""Conservative text-only proposals. No authority to execute a command or diagnose."""
import re
NUM={'cztery':4,'pięć':5,'sześć':6,'siedem':7,'dziesięć':10,'piętnaście':15,
     'dwadzieścia':20,'trzydzieści':30,'czterysta':400,'osiemset':800,'tysiąc':1000,
     'trzysta':300,'sto siedemdziesiąt cztery':174,'sto osiemdziesiąt dwa':182,
     'sto osiemdziesiąt':180,'sto siedemdziesiąt':170,'sto sześćdziesiąt':160,'sto czterdzieści':140}
def normalize(text):
    t=' '.join(text.lower().split())
    for word in sorted(NUM,key=len,reverse=True):
        t=re.sub(r'\b'+word+r'\b',str(NUM[word]),t)
    t=re.sub(r'\bkilometr(?:ów|y)?\b','km',t)
    t=re.sub(r'\bmetr(?:ów|y)?\b','m',t)
    t=re.sub(r'\bminut[ay]?\b','min',t)
    t=re.sub(r'\bsekund[ay]?\b','s',t)
    return t.strip(' .!„”"')
def propose(text):
    t=normalize(text)
    if '?' in t or re.search(r'\b(?:ale|albo|chyba|czy|może|jednocześnie|jednak nie wiem)\b',t):return None
    t=t.replace(', ',' ')
    specs=[
        (r'(?:teraz |proszę |wiesławie |jednak |od razu )?',[
            ('stop',r'(?:zatrzymaj trening|zakończ bieg|przerwij trening|zakończ trening)'),
            ('no_stop',r'nie (?:zatrzymuj treningu|kończ biegu|przerywaj treningu|kończ treningu)')]),
        (r'(?:teraz |dzisiaj |podczas biegu |po treningu |od rana )?',[
            ('pain',r'(?:boli mnie (?:kolano|łydka)|czuję ból w klatce piersiowej)'),
            ('no_pain',r'(?:nie boli mnie (?:kolano|łydka)|nie czuję bólu w klatce piersiowej|łydka mnie nie boli)')]),
        (r'(?:teraz |dzisiaj |po biegu |rano |wieczorem )?',[
            ('fever',r'(?:(?:mam|czuję) gorączkę|mam wysoką temperaturę)'),
            ('no_fever',r'(?:nie mam (?:gorączki|wysokiej temperatury)|gorączki nie mam)')])]
    for prefix,intents in specs:
        for label,pat in intents:
            if re.fullmatch(prefix+pat,t):return label
    m=re.fullmatch(r'(?:tempo|moje tempo to|utrzymuj tempo|chcę biec w tempie|ustaw tempo|średnie tempo) (\d{1,2})(?: min (\d{1,2}) s|:(\d{2})(?:/km)?)',t)
    if m:
        minute,sec=int(m[1]),int(m[2] or m[3])
        if minute>0 and sec<60:return f'{minute}:{sec:02}'
    m=re.fullmatch(r'(?:dystans|przebiegłem|zostało|planuję|dzisiaj biegnę|jeszcze) (\d{1,5}) ?(km|m)(?: (?:i )?(\d{1,3}) ?m)?',t)
    if m and int(m[1])>0 and (not m[3] or m[2]=='km'):
        return str(int(m[1])*(1000 if m[2]=='km' else 1)+int(m[3] or 0))+'m'
    m=re.fullmatch(r'(?:kadencja|moja kadencja to|średnia kadencja|utrzymuj kadencję|docelowa kadencja|ustaw kadencję) ([1-9]\d{1,2})',t)
    return m[1] if m else None
def review(text,*,complete=True,playing=False,current=True):
    label=propose(text) if complete and current and not playing else None
    return {'candidate':label,'action':None,'status':'confirm' if label else 'clarify' if complete and current and not playing else 'discard'}
