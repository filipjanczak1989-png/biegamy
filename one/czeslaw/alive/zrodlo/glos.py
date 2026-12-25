# Próbki głosu z dokładnymi czasami głosek. python glos.py <model.onnx> <katalog wyjścia>
# Czasy bierze się z samego modelu: długość każdej głoski w ramkach po 256 próbek. Piper służy tylko tutaj, nie trafia do aplikacji.
import sys,json,subprocess,os,wave,numpy as np,onnx,onnxruntime as ort
from piper.phonemize_espeak import EspeakPhonemizer
M,W=sys.argv[1:3];os.makedirs(W,exist_ok=True);K=json.load(open(M+'.json'));mo=onnx.load(M);mo.graph.output.append(onnx.ValueInfoProto(name='/Ceil_output_0'));so=ort.SessionOptions();so.log_severity_level=3;S=ort.InferenceSession(mo.SerializeToString(),so);E=EspeakPhonemizer();SR=K['audio']['sample_rate'];MAP=K['phoneme_id_map']
WYS=float(os.environ.get('WYS','.93'));TEMPO=float(os.environ.get('TEMPO','1.0'))
KW=[('powitanie','No cześć, Filip. Wiesław jestem. Zobaczymy, co tam dzisiaj mamy do roboty.'),('przed','Dobra, spokojnie zaczynamy. Rekordu świata na rozgrzewce jeszcze nikt nie zrobił.'),('dobry','No i pięknie! Widzisz? Mówiłem, że masz to w nogach.'),('szybko','Filip, a gdzie ty się tak spieszysz? Autobus ci ucieka?'),('regeneracja','Odpoczynek też jest częścią treningu. I to całkiem ważną, kolego.'),('analiza','Chodź, pokażę ci coś ciekawego. Popatrz na te ostatnie trzy treningi.'),('rekord','No, chłopie! Teraz to żeś mi zaimponował!'),
('stadion','No dzień dobry, Filipku! Widzę, że dzisiaj jednak znalazłeś drogę na stadion.'),('osiemsetki','Dzisiaj sześć osiemsetek. Pierwszą spokojnie, bo ja cię już trochę znam.'),('bmw','Filip, ja ci napisałem BC jeden. Ty chyba przeczytałeś BMW M jeden.'),('masz','No i pięknie! Wiedziałem, że masz to w nogach. Teraz możesz się chwilę pocieszyć.'),('odpoczynek','Dzisiaj odpoczywamy. I proszę mi tutaj nie kombinować z regeneracyjną trzydziestką.'),('ostatni','Jeszcze jeden, młody! Potem masz mnie z głowy.'),('bol','Zatrzymajmy się na chwilę. Jeśli czujesz ból, nie ignoruj go. Omówmy to z trenerem.'),('koniec','Dobra robota. Teraz coś zjedz, napij się i daj nogom odpocząć.')]
W_={**dict.fromkeys('pbm','pbm'),**dict.fromkeys('fv','fw'),**dict.fromkeys(['t','d','n','ɲ','ŋ','n̪','t̪','d̪'],'tdn'),**dict.fromkeys(['l','ɫ'],'l'),**dict.fromkeys(['k','ɡ','g','x','h','c','ɟ','ç'],'kg'),**dict.fromkeys(['ʃ','ʒ','ʂ','ʐ','ɕ','ʑ'],'sz'),**dict.fromkeys(['s','z'],'s'),'r':'r','ɾ':'r','i':'i','j':'i','ɪ':'i','ɨ':'i','e':'e','ɛ':'e','a':'a','ɑ':'a','o':'o','ɔ':'o','u':'u','w':'u','ʊ':'u'}
CI=set('.,?!;:—… ')
for n,t in KW:
  A=[];Z=[];T0=.12;A.append(np.zeros(int(.12*SR),np.float32))
  zd=E.phonemize('pl',t)
  for iz,fz in enumerate(zd):
    ids=[1,0];kto=['^','_']
    for f in fz:
      if f not in MAP:continue
      for i in MAP[f]:ids+=[i,0];kto+=[f,'_']
    ids+=[2];kto+=['$']
    au,du=S.run(None,dict(input=np.array([ids],np.int64),input_lengths=np.array([len(ids)],np.int64),scales=np.array([.62,1.06*TEMPO,.75],np.float32)));au=au.squeeze();du=du.squeeze()*256/SR;c=T0
    for f,d in zip(kto,du):
      if f in W_:Z.append([c,W_[f],f])
      elif f in CI and f!=' ' or f in'^$':Z.append([c,'cisza',f])
      c+=float(d)
    T0+=len(au)/SR;A.append(au);pz=.34 if iz<len(zd)-1 else .25;Z.append([T0,'cisza','']);A.append(np.zeros(int(pz*SR),np.float32));T0+=pz
  x=np.concatenate(A);x=x/max(abs(x).max(),1e-6)*.89;p=f'{W}/{n}.wav'
  with wave.open(p,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
  # niższy, cieplejszy ton starszego człowieka i odrobina chrypki; długość zostaje, więc czasy głosek też
  subprocess.run(['ffmpeg','-y','-v','error','-i',p,'-af',f'asetrate={int(SR*WYS)},atempo={1/WYS:.5f},aresample=44100,equalizer=f=180:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.2:g=-1.5,acrusher=level_in=1:level_out=1:bits=12:mode=log:mix=0.12,acompressor=threshold=-18dB:ratio=2.5:attack=12:release=160,loudnorm=I=-18:TP=-2','-ar','44100','-c:a','aac','-b:a','64k',f'{W}/{n}.m4a'],check=True);os.remove(p)
  o=[];
  for c,v,_ in Z:
    if o and o[-1][1]==v:continue
    if v=='cisza' and o and c-o[-1][0]<.03:pass
    o.append([round(c,3),v])
  json.dump(dict(tekst=t.replace('BC jeden','BC1').replace('BMW M jeden','BMW M1'),czas=round(T0,3),wizemy=o),open(f'{W}/{n}.json','w'),ensure_ascii=False,separators=(',',':'))
