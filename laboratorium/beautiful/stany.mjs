// Wyłącznie prezentacja. Status i dostępne działania podaje właściciel widoku.
export const stany=new Map([
 ['ochrona',['Treningi są wstrzymane','Plan zostaje w kalendarzu. Nie zaczynaj treningu. W razie zagrożenia dzwoń pod 112.','Pomoc i bezpieczeństwo','alert']],
 ['zapis',['Nie udało się potwierdzić zapisu','Sprawdź, czy zmiana pojawiła się w dzienniku, zanim spróbujesz ponownie.','Sprawdź dziennik','alert']],
 ['kopia',['Przywrócono starszą kopię','Może brakować ostatnich zmian. Porównaj wpisy z zegarkiem, zanim dodasz je ponownie.','Przejrzyj wpisy']],
 ['eksport',['Brak potwierdzenia z zegarka','Trening mógł już dotrzeć. Sprawdź kalendarz zegarka przed ponownym wysłaniem.','Sprawdź wysyłkę']],
 ['konflikt',['Dwie wersje treningu','Porównaj datę, dystans i czas. Wybierz, którą wersję chcesz zachować.','Porównaj wersje']],
 ['formularz',['Dane zmieniły się podczas edycji','Przed zapisem porównaj swoje zmiany z aktualną wersją.','Pokaż różnice']],
 ['zgoda',['Dostęp cofnięty','Nie możesz już przeglądać ani zmieniać tych danych.','Wróć do listy','alert']],
 ['plan',['Plan czeka na potwierdzenie','Sprawdź daty i zakres zmian przed zatwierdzeniem.','Przejrzyj plan']],
 ['pomiar',['Czy to ten sam trening?','Porównaj źródła i godziny startu. Osobny trening doda kolejny wpis.','Porównaj pomiary']]
])
// Osobny węzeł na komunikat. Nie zastępuje instrukcji alarmu ani numerów pomocy.
export function pokazStan(slot,stan,akcja){
 const dane=stany.get(stan)
 if(!dane)throw new RangeError('Nieznany stan')
 const [tytul,opis,etykieta,rola='status']=dane
 const el=(tag,text)=>{const n=slot.ownerDocument.createElement(tag);n.textContent=text;return n}
 const opisany=el('div','')
 opisany.setAttribute('role',rola)
 opisany.append(el('strong',tytul),el('p',opis))
 slot.replaceChildren(opisany)
 if(akcja){
   const przycisk=el('button',etykieta)
   przycisk.type='button'
   przycisk.addEventListener('click',akcja)
   slot.append(przycisk)
 }
}
