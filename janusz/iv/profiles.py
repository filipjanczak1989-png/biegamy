from lab import *
profiles=[
 ('Pierwsze spacery','Igor Modrzew','Wejdź','Spacer','7 zapisów i ponowny odczyt'),
 ('Senior','Ela Kalina','Wejdź','^Dodaj','Formularz w wąskim oknie i powrót'),
 ('Kasia','Kasia','Wejdź','Tempo','7 zapisów i ponowny odczyt'),
 ('Filip','Filip','Zawodnik','Tempo','7 zapisów i ponowny odczyt'),
 ('Początkujący','Igor Modrzew','Wejdź','Tempo','7 zapisów i ponowny odczyt'),
 ('Maratończyk','Marta Wierzba','Wejdź','^Trening$','Plan na maraton i historia długich biegów'),
 ('Rowerzysta','Kasia','Wejdź','Rower','7 jazd i ponowny odczyt'),
 ('Siłownia','Filip','Zawodnik','Trening siłowy','7 wizyt i ponowny odczyt'),
 ('Zawodnik','Ania Jarzębina','Wejdź','Napisz do trenera','Kontakt z trenerem i odczyt'),
 ('Duża grupa','Filip','Trener','Zawodnicy','Lista min. 30 osób i ponowne otwarcie'),
 ('Offline','Kasia','Wejdź','offline','Pola po zmianie dnia i ponownym połączeniu'),
 ('Po miesiącu','Kasia','Wejdź','^Trening$','Powrót po 31 dniach bez aktywności'),
 ('Puste konto','Igor Modrzew','Wejdź','^Trening$','Pusty dziennik przed pierwszym zapisem'),
 ('Historia','Filip','Zawodnik','^Trening$','Odczyt wpisu sprzed dwóch lat')]
if __name__=='__main__':
 out=W/'wyniki'/sys.argv[2];out.mkdir()
 with env(sys.argv[1]) as (b,u,sha):
  for i in [1,8,9,12,5,11,13]:
   name,user,role,action,goal=profiles[i];row=dict(name=name,sha=sha,user=user,goal=goal,status='INCOMPLETE')
   try:
    p=page(b,u,user,role,width=320 if i==1 else 1280)
    if i==11:
     from datetime import datetime,timedelta,timezone
     p.clock.set_fixed_time(datetime.now(timezone.utc)+timedelta(days=31))
    wait_text(p);row['start']=body(p)[:1300];click(p,action);wait_text(p);row['opened']=body(p)[:2500]
    p.screenshot(path=out/f'{i}.png')
    p.reload();p.locator('.osoby article,.pf-view').first.wait_for(timeout=15000);wait_text(p)
    row['return']=body(p)[:1500]
    p.context.close()
   except Exception as e:row['error']=str(e)[:250]
   put(out/f'{i}.json',row)
