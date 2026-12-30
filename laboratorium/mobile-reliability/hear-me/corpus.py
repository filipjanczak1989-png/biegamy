from speech import say,save,np,json,root,rate
items=[
('dystans','dzisiaj biegnę pięć kilometrów','pięć'),('dystans','zostały mi trzy kilometry','trzy'),
('dystans','przebiegłem dziesięć kilometrów','dziesięć'),('dystans','jeszcze osiemset metrów','osiemset'),
('tempo','tempo pięć minut trzydzieści sekund na kilometr','pięć|trzydzieści'),
('tempo','utrzymuj tempo cztery minuty piętnaście sekund','cztery|piętnaście'),
('tempo','moje tempo to sześć minut na kilometr','sześć'),('tempo','przyspiesz do pięciu minut na kilometr','pięciu'),
('liczba','kadencja sto siedemdziesiąt cztery','sto siedemdziesiąt cztery'),
('liczba','tętno sto czterdzieści','sto czterdzieści'),('liczba','przerwa dziewięćdziesiąt sekund','dziewięćdziesiąt'),
('liczba','zostały dwa powtórzenia','dwa'),
('negacja','nie kończ treningu',''),('negacja','nie zapisuj tego biegu',''),
('negacja','nie wznawiaj pomiaru',''),('negacja','nie zwiększaj tempa',''),
('kontrola','zapisz ten bieg',''),('kontrola','wznów pomiar',''),
('kontrola','włącz pauzę',''),('kontrola','zakończ trening','')]
rng=np.random.default_rng(42)
rows=[]
for mode,speed,voice in [('normal',155,'pl'),('fast',205,'pl+f3'),('noise',155,'pl')]:
    for i,(category,text,values) in enumerate(items):
        x=say(text,speed,voice)
        if mode=='noise':x+=rng.normal(0,np.sqrt(np.mean(x*x))/10**(12/20),len(x))
        name=mode+str(i)
        save(name,x)
        rows.append(dict(name=name,mode=mode,category=category,text=text,values=values))
for i,text in enumerate(['Koniec przerwy','Został jeden kilometr','Zwolnij','Zakończ trening']):
    save('echo'+str(i),say(text,150,'pl'))
save('silence',np.zeros(32000))
save('cut',say('nie kończ treningu',155,'pl')[:5500])
(root/'truth.json').write_text(json.dumps(rows,ensure_ascii=False))
print(len(rows),rate)
