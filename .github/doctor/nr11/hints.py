import re
def area(id,title,old):
    prefix=re.split('[-0-9]',id)[0]
    for names,name in [
        ('XIV XIX COLD TEAM EVICT TTL K RC XXXV','Warsztat trenera'),
        ('UP RESTORE FULL BUSY','Kopie i odtworzenie'),('ACCOUNT MORE CONSENT','Konto i zgody'),('B MIGRATION','Migracja'),
        ('J WIE LAB DUAL STALE LATE WRITE','Wiesław'),('XVII','Sport Science'),('METRY','Historyczne akcje')]:
        if prefix in names:return name
    for pat,name in [('message|mail|rozmow','Wiadomości'),('pain','Zgłoszenia bólu'),('VIII-Chrome-run','Dziennik'),('IX-(zero|transfer)','Warsztat trenera'),('order|duplik','Powtórki'),('klasyfik|race_|moje-wyniki','Starty'),('radio|gra.html|cegieł',''),('coach_|coach|trener.html','Warsztat trenera'),('forma-zakladka','Forma'),('js/miasto','Ulica Miasta Dobra'),('strava','Intervals.icu'),('predyk|riegel|tempo|sekund','Analiza i rekordy'),('but[óay]','Sprzęt'),('dzienni|dzis-nowy','Dziennik'),('zegar[ek]|zegarek','Plan na zegarek'),('sesja|sesji|login','Genesis i role'),('XI-UI','Widoki i nawigacja')]:
        if re.search(pat,id+' '+title,re.I):return name
    return old or {'R':'Odcinki i ręczny zapis','N':'Posiłki i przepisy','D':'Widoki i nawigacja','T':'Warsztat trenera','W':'Widoki i nawigacja','IX':'Wiesław','A':'Konto i zgody'}.get(prefix)
places=dict(zip(['OCR','FIT','Powtórki','Odcinki i ręczny zapis','Posiłki i przepisy','Wiadomości','Zdjęcia','Powiadomienia','Kalendarz','Profil','Starty','PWA','Forma','Odznaki','Konto i zgody','Genesis i role','Prywatność i eksport','Dziennik żywienia','Cele','Panel operatora','Pojedynki i wyzwania','Plan na zegarek','Intervals.icu','Historyczne akcje','Migracja','Kopie i odtworzenie','Wiesław','Studio OS','World','Arena','Native Run'],['Dziennik → zrzut','Dziennik → analiza pliku','Dziennik → pomiary','Dziennik → ręcznie','Jedzenie','Wiadomości','Wiadomości lub post','Powiadomienia','Kalendarz','Profil','Starty','Instalacja → telefon','Forma i analiza','Odznaki','Konto → zgody','Konto → role','Konto → dane','Dziennik żywieniowy','Cele','Operator → Pulpit','Pojedynki / Wyzwania','Konto → zegarek','Konto → zegarek','Archiwum starej akcji','Operator → migracja','Operator → kopie','Pomoc / asystent opcjonalny','Studio → Pulpit','World w laboratorium','Arena','Osobna aplikacja Android'],strict=True))
