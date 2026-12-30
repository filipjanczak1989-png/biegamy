from pathlib import Path
import base64,sys,json
o=Path(sys.argv[1])
page="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BiegaMy · Wiesław 1.4.5</title>
<style>*{box-sizing:border-box}body{max-width:1460px;margin:3vw auto;padding:0 4vw;background:#0d1116;color:#faf8f3;font:17px/1.5 system-ui}h1{font-size:clamp(35px,6vw,82px);margin:8px 0;line-height:1.04;letter-spacing:-.04em}h2{font-size:clamp(23px,3vw,32px);margin:12px 0}b,summary{color:#ffa064}p{color:#c6d0dc;max-width:80ch}section{display:flex;flex-wrap:wrap;gap:14px}article{padding:16px 0;border-top:1px solid #49505b;margin-top:30px}figure{margin:0;flex:1 1 235px}summary{cursor:pointer;min-height:44px;padding:8px 0}figure:has(details[open]){flex-basis:100%}img{width:100%;border-radius:12px}figure:has(details[open]) img{width:auto;max-width:100%;display:block;margin:auto}ol{display:flex;list-style:none;padding:0;gap:12px;flex-wrap:wrap;counter-reset:stage}li{display:flex;gap:9px;min-width:0;flex:1 1 210px;background:#1a222c;border-top:3px solid #ff934e;padding:15px 14px;border-radius:4px 4px 14px 14px;counter-increment:stage}li:before{content:counter(stage);color:#ff994e;font-weight:850}small{display:block;color:#cad2dc;font-size:15px;margin-top:7px}.line{background:#152c29;color:#d0f7e9;padding:12px 18px;border-radius:12px;max-width:none}.stop{background:#50231f;color:#fff4ea}footer{margin:32px 0}strong{overflow-wrap:anywhere}</style><b>BIEGAMY / STUDIO 1.4.5</b>"""
end='<footer>🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE</footer></html>'
g=page+'<h1>Wiesław w rozmowie</h1><p>Symulacje w Chromium. Wybierz podpis, aby powiększyć zrzut. Wszystkie wypowiedzi i treningi są przykładowe.</p>'
def group(title,files):
 global g
 g+='<article><h2>'+title+'</h2><section>'
 for f,t in files:
  data=base64.b64encode((o/(f+'.png')).read_bytes()).decode()
  g+=f'<figure><details><summary>{t}</summary></details><img alt="{t}" src="data:image/png;base64,{data}"></figure>'
 g+='</section></article>'
def shots(prefix,items):return [(prefix+f,t) for f,t in items]
group('01 · Telefon 360 × 800',shots('Wieslaw-360-100-',[('home','Rozmowa w treningu'),('listen','Słuchanie'),('review','Korekta słów'),('thinking','Oczekiwanie'),('reply','Odpowiedź')]))
group('02 · Telefon i dostępność',[(f'Wieslaw-{n}.png'[:-4],t) for n,t in [('360-100-mic','Brak mikrofonu'),('360-100-offline','Brak internetu'),('390-200-home','Tekst 200%'),('Lite-390-200-home','Lite · tekst 200%')]])
group('03 · Ochrona po alarmie',shots('Wieslaw-360-100-',[('unknown','Po restarcie'),('alarm','Aktywny alarm'),('erase','Usunięcie tylko tekstu'),('confirm','Weryfikacja pomyłki'),('pending','Brak potwierdzenia'),('closed','Nadal zatrzymany')]))
group('04 · Powrót do dziennika',[('journal-before','Przed otwarciem rozmowy'),('journal-after','Po powrocie do wpisu')])
group('05 · Komputer 1366 × 584',[('Wieslaw-1366-100-home','Pełny widok'),('Wieslaw-Lite-1366-100-home','Lite')])
(o/'Galeria.html').write_text(g+end)
m=page+'<h1>Mapa stanów Wiesława</h1><p>Specyfikacja dla Klaudiusza I. Każdy rząd opisuje przejścia w jednym obszarze. Ochrona, rozmowa, łączność i trening pozostają niezależne.</p><p class="line stop"><strong>STOP z każdego kroku</strong> → anuluj turę, przerwij odczyt i nasłuch, zatrzymaj prowadzenie, zażądaj zatrzymania treningu. Stan alarmu bez zmian. Brak potwierdzenia → pozostaw STOP i umożliw ponowienie.</p>'
def lane(title,steps,note):
 global m
 m+='<article><h2>'+title+'</h2><ol>'+''.join('<li><div><strong>'+a+'</strong><small>'+b+'</small></div></li>' for a,b in steps)+'</ol><p class="line">'+note+'</p></article>'
lane('01 · Rozmowa',[('Gotowość','Jedno „Porozmawiaj” lub „Napisz”.'),('Słuchanie','Pokaż tekst. Niepewność → krok 02. Pewny koniec → przetwarzanie.'),('Zastanawiam się','Zachowaj pytanie i daj możliwość przerwania.'),('Mówię','Napisy i przerwanie wypowiedzi. Po zakończeniu wróć do gotowości.')],'Przerwij → anuluj bieżącą turę. Trening trwa, jeśli nie zatrzymał go STOP lub alarm. Nie włączaj ponownie mikrofonu.')
lane('02 · Tekst i niepewność',[('Do sprawdzenia','Nie wysyłaj. Wstępnie wypełnij edytowalne pole.'),('Decyzja','Odrzuć → gotowość. Wyślij → przetwarzanie tylko z połączeniem.'),('Bez internetu','Pozostaw szkic w oknie. Po powrocie sieci wymagaj ponownego działania.')],'Brak mikrofonu → pomoc i pisanie. Żaden tekst nie jest uprawnieniem do wyłączenia ochrony.')
lane('03 · Alarm i restart',[('Nieznany','Start, restart lub zmiana kontekstu. Zaczekaj na stan hosta.'),('Aktywny','Zatrzymaj turę i trening. Usuń sugestie sportowe. Pokaż komunikat hosta.'),('Pomyłka','Powód → osobne potwierdzenie → wyślij.'),('Oczekiwanie','Błąd lub brak odpowiedzi → ochrona pozostaje. Tylko pasujące potwierdzenie zmienia stan.'),('Zamknięty','Sesja nadal zatrzymana. Nie wznawiaj treningu.')],'Host potwierdza brak alarmu → udostępnij dozwolone działania bez automatycznego startu. Nowy alarm ma pierwszeństwo. Usuń rozmowę → zmienia się wyłącznie tekst.')
lane('04 · Powrót',[('Dziennik','Zachowaj filtr, ID aktywności, wyzwalacz i położenie w widoku.'),('Rozmowa','Wstecz → anuluj głos i sprawdź zakres dostępu.'),('Powrót','Odtwórz filtr, wpis, fokus i offset. Przy braku wpisu użyj listy.')],'Zmiana konta lub roli → odrzuć stary kontekst. Żadne dane rozmowy ani alarmu nie trafiają do historii przeglądarki.')
(o/'Mapa-stanow.html').write_text(m+end)
