"""Scenariusze. USD za 30 dni. Bez kredytu, VAT i wymiany walut."""
import csv,sys,itertools

# znaki / turę, znaki na token, odpowiedź, dopisek pamięci w tokenach,
# częstość przerwań, część przerwanych już wysłana, wejście i wyjście czytnika
profiles={
 'oszczędny':(154322/30,3,40,200,.05,.10,800,32),
 'typowy':(170623/30,2.2,60,600,.15,.50,1300,64),
 'pesymistyczny':(172300/31,1.6,240,2000,.30,1,1800,64)
}

def quote(users,minutes,memory,profile,cache,local,reader,interrupt):
    chars,ratio,out,extra,rate,sent,ri,ro=profiles[profile]
    turns=minutes*1.5
    # Przerwania jako dodatkowe próby na ukończoną turę.
    scale=users*30
    chat=turns*(30/36)*(1-local/100)
    read=turns*reader
    retries=rate*sent*interrupt
    inp=chars/ratio
    prompt=inp+memory*extra
    prefix=.69*inp if cache>=0 else 0
    calls=chat*(1+retries)
    hits=max(0,min(calls*cache/100,calls-1))
    writes=calls-hits
    chat_usd=((prompt-prefix)*calls*.10+prefix*(writes*.125+hits*.01)+calls*out*.50)*scale/1e6
    read_usd=read*(1+retries)*(ri*.10+ro*.50)*scale/1e6
    total=chat_usd+read_usd
    return [round(x,8) for x in (prompt,out,calls*scale,hits*scale,read*(1+retries)*scale,chat_usd,read_usd,total,total*retries/(1+retries))]

if __name__=='__main__':
    w=csv.writer(sys.stdout)
    w.writerow('users minutes years profile cache_pct local_pct reader interrupted input output chat_n hit_n reader_n chat_USD reader_USD total_USD interrupted_USD_included'.split())
    for args in itertools.product((1,2,10,50,100,500,1000),(5,15,30,60),(0,1),profiles,(-1,0,50,90),(0,50,75,90,95),(0,1),(0,1)):
        w.writerow([*args,*quote(*args)])
