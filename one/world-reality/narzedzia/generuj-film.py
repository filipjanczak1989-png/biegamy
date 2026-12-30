# Laboratoryjne nagrania tras: sześć szlaków World BiegaMy jako pętle 400 m widziane oczami biegacza. Obraz jest w całości rysowany tutaj:
# żadnych cudzych zdjęć, filmów ani modeli. Nagranie ma własne, zmienne tempo (jak prawdziwy film z biegu). W lewym dolnym rogu jest pasek
# 16 pól z dystansem w decymetrach: po nim odbiór sprawdza, czy klatka na ekranie odpowiada dystansowi biegacza.
# Uruchomienie: python3 -I generuj-film.py <katalog zasobów> <id szlaku>
import sys,json,math,subprocess
from PIL import Image,ImageDraw,ImageFont
KAT,ID=sys.argv[1],sys.argv[2]
W,H,FPS,PETLA=480,270,24,400.0
HOR=112;F=225.0;OKO=1.5;CX=W/2
# id i nazwa jak w one/world/trasy.mjs (test pilnuje zgodności). droga, grunt, niebo, zakręt, wzgórza, obiekt przy drodze, tempo nagrania.
SZLAKI={'polska':('Polska · Jezioro Świetlik',(220,179,135),(96,150,84),(140,190,235),1.0,26,'drzewo',2.9),
 'iten':('Iten · Czerwona ziemia',(186,89,51),(170,120,70),(235,200,150),.85,30,'akacja',3.4),
 'gory':('Góry · Grań Orła',(147,149,151),(110,125,115),(175,200,225),1.45,58,'glaz',2.4),
 'morze':('Wybrzeże · Biała latarnia',(227,197,152),(205,190,150),(150,205,235),.55,10,'latarnia',3.0),
 'miasto':('Miasto · Nad rzeką',(80,85,104),(120,124,130),(200,205,215),.25,6,'dom',3.2),
 'stadion':('Stadion · Bieżnia',(196,74,56),(70,140,80),(160,200,235),0,0,'trybuna',3.8)}
NAZWA,DROGA,GRUNT,NIEBO,ZAKRET,GORY,OBIEKT,V0=SZLAKI[ID]
def v(t): return V0+0.55*math.sin(2*math.pi*t/41)+0.2*math.sin(2*math.pi*t/11)
# Oś drogi skręca łagodnie; dwa okresy mieszczą się w pętli, więc koniec łączy się z początkiem.
def os_(s): return ZAKRET*(5.5*math.sin(2*math.pi*s/200)+2.2*math.sin(2*math.pi*s/80))
def rzut(x,z,y,d): return CX+F*(x+os_(d+z)-os_(d)-(os_(d+6)-os_(d))*z/6)/z,HOR+F*(OKO-y)/z
try: CZC=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20);MALA=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',10)
except Exception: CZC=MALA=ImageFont.load_default()
cien=lambda c,k: tuple(max(0,min(255,round(x*k))) for x in c)
def klatka(d):
    im=Image.new('RGB',(W,H),NIEBO);r=ImageDraw.Draw(im)
    for i in range(HOR): r.line([(0,i),(W,i)],fill=tuple(round(c+(255-c)*(1-i/HOR)*.45) for c in NIEBO))
    przes=(os_(d+6)-os_(d))*40
    for n,(amp,okres,odc) in enumerate([(GORY,170,.78),(GORY*.6,95,.66)]):
        if amp<=0: continue
        pts=[(0,HOR)]+[(x,HOR-amp*(0.55+0.45*math.sin((x+przes*(1+n)+d*(.4+.3*n))/okres*2*math.pi))-3*n) for x in range(0,W+8,8)]+[(W,HOR)]
        r.polygon(pts,fill=cien(GRUNT,odc))
    r.rectangle([0,HOR,W,H],fill=GRUNT)
    if ID=='morze': r.rectangle([0,HOR,W,HOR+10],fill=(60,130,170))
    # Droga 4 m w paskach po głębokości, żeby zakręt był widać.
    zs=[1.5*1.16**i for i in range(32)]
    for a,b in zip(zs,zs[1:]):
        r.polygon([rzut(-2,a,0,d)[:2],rzut(2,a,0,d),rzut(2,b,0,d),rzut(-2,b,0,d)],fill=DROGA)
        if ID=='stadion':
            for tor in (-1,0,1): r.line([rzut(tor*1.22,a,0,d),rzut(tor*1.22,b,0,d)],fill=(245,245,245),width=1)
    if ID!='stadion':
        z0=10-(d%10)
        for i in range(-1,12):
            z1=max(z0+i*10,1.6);z2=z0+i*10+3
            if z2>1.7: r.polygon([rzut(-.07,z1,0,d),rzut(.07,z1,0,d),rzut(.07,z2,0,d),rzut(-.07,z2,0,d)],fill=cien(DROGA,1.28))
    ob=[(i*20-d,'bok',i) for i in range(math.floor(d/20),math.floor(d/20)+8) if i*20-d>2]+[(i*100-d,'znak',i) for i in range(math.floor(d/100),math.floor(d/100)+3) if i*100-d>2.5]
    for z,co,i in sorted(ob,reverse=True):
        s=F/z
        if co=='bok':
            for bok in (-2.5,2.5):
                x1,y1=rzut(bok,z,0,d);_,y2=rzut(bok,z,1.0,d);g=max(1,s*.1)
                r.rectangle([x1-g/2,y2,x1+g/2,y1],fill=(250,250,250) if i%5 else (255,113,56))
            strona=-5.5 if i%2 else 5.5;x1,y1=rzut(strona,z,0,d);_,y2=rzut(strona,z,4.5,d);k=s*1.5
            if OBIEKT in('drzewo','akacja'):
                r.rectangle([x1-k*.07,y2+k*.9,x1+k*.07,y1],fill=(92,70,50))
                r.ellipse([x1-k*(.6 if OBIEKT=='drzewo' else 1.0),y2+(0 if OBIEKT=='drzewo' else k*.5),x1+k*(.6 if OBIEKT=='drzewo' else 1.0),y2+k*1.25],fill=cien(GRUNT,.7) if OBIEKT=='drzewo' else (96,120,60))
            elif OBIEKT=='glaz': r.polygon([(x1-k*.7,y1),(x1-k*.3,y1-k*.9),(x1+k*.4,y1-k*.7),(x1+k*.8,y1)],fill=(120,122,126))
            elif OBIEKT=='latarnia' and i%4==0:
                r.polygon([(x1-k*.22,y1),(x1-k*.14,y2),(x1+k*.14,y2),(x1+k*.22,y1)],fill=(250,250,250));r.rectangle([x1-k*.2,y2-k*.3,x1+k*.2,y2],fill=(200,60,50))
            elif OBIEKT=='dom': r.rectangle([x1-k*.7,y2+k*.2,x1+k*.7,y1],fill=(170+i%3*20,160,150));r.rectangle([x1-k*.2,y2+k*.6,x1+k*.2,y2+k*1.0],fill=(90,110,130))
            elif OBIEKT=='trybuna': r.polygon([(x1-k*1.2,y1),(x1-k*1.2,y2+k*1.2),(x1+k*1.2,y2+k*.6),(x1+k*1.2,y1)],fill=(150,155,165))
        else:
            x1,y1=rzut(3.3,z,0,d);_,y2=rzut(3.3,z,2.4,d)
            r.rectangle([x1-s*.04,y2,x1+s*.04,y1],fill=(60,60,60));r.rectangle([x1-s*.7,y2-s*.62,x1+s*.7,y2+s*.08],fill=(18,20,24),outline=(255,113,56),width=max(1,round(s*.05)))
            if s>22:
                t=str(int(i*100%PETLA))+' m';cz=CZC.font_variant(size=max(7,int(s*.32)));bb=r.textbbox((0,0),t,font=cz);r.text((x1-(bb[2]-bb[0])/2,y2-s*.48),t,font=cz,fill=(255,255,255))
    # Pasek maszynowy: pole 0 białe, pole 1 czarne, potem 14 bitów dystansu w decymetrach (od najstarszego).
    kod=round((d%PETLA)*10)%16384;r.rectangle([0,H-14,16*12+4,H],fill=(0,0,0))
    for i in range(16):
        bit=1 if i==0 else 0 if i==1 else (kod>>(15-i))&1
        r.rectangle([2+i*12,H-12,2+i*12+9,H-3],fill=(255,255,255) if bit else (0,0,0))
    r.text((16*12+8,H-13),'NAGRANIE LABORATORYJNE',font=MALA,fill=(255,255,255))
    return im
if len(sys.argv)>3: klatka(float(sys.argv[3])).save(KAT+'/'+ID+'-probna.png');sys.exit()
osie=[];t=0;d=0.0
while d<PETLA: osie.append((t,d));d+=v(t/FPS)/FPS;t+=1
plik=ID+'.webm'
p=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libvpx-vp9','-pix_fmt','yuv420p','-g','12','-crf','40','-b:v','0','-deadline','good','-cpu-used','3','-row-mt','1',KAT+'/'+plik],stdin=subprocess.PIPE)
for _,d in osie: p.stdin.write(klatka(d).tobytes())
p.stdin.close();p.wait()
czas=len(osie)/FPS
klucze=[{'t':round(t/FPS,3),'d':round(d,2)} for t,d in osie[::FPS]]+[{'t':round(czas,3),'d':PETLA}]
json.dump({'kontrakt':'biegamy-trasa-filmowa-v1','id':ID,'nazwa':NAZWA,'dlugosc':PETLA,'petla':True,'pochodzenie':'obraz wygenerowany przez narzedzia/generuj-film.py, bez cudzych materiałów',
  'film':{'plik':plik,'szerokosc':W,'wysokosc':H,'fps':FPS,'czas':round(czas,3),'kodek':'vp9','klatkaKluczowaCo':12,'pasek':{'pol':16,'krok':12,'bok':9,'x':2,'yOdDolu':12,'jednostka':'dm'}},'kamera':{'f':F,'horyzont':HOR,'oko':OKO,'os':{'zakret':ZAKRET,'skladowe':[[5.5,200],[2.2,80]],'wyprzedzenie':6}},'klucze':klucze},
  open(KAT+'/'+ID+'.json','w'),ensure_ascii=False,indent=1)
print(plik,len(osie),'klatek',round(czas,1),'s')
