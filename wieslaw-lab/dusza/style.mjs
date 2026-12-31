// Sposoby rozmowy do wyboru. Styl jest ustawieniem konta: zmienia ton i długość, nigdy fakty, ochronę zdrowotną, zgody ani to, kto zatwierdza plan.
// Bez wyboru obowiązuje zwykły Wiesław (sama instrukcja dna-3) i do żądania nie idzie żaden dodatkowy znak.
export const STYLE=Object.freeze({
  zwykly:{nazwa:'Zwykły Wiesław',opis:'Spokojnie, z suchym humorem, raz krócej, raz dłużej.',model:''},
  kumpel:{nazwa:'Kumpel',opis:'Luźniej i weselej, bez trenerskiego tonu.',model:'Rozmówca woli ton kumpla: luźno, z humorem z sytuacji, bez trenerskiego tonu.'},
  konkret:{nazwa:'Konkretnie',opis:'Najpierw odpowiedź, bez wstępów i dygresji.',model:'Rozmówca woli konkret: najpierw odpowiedź, bez wstępu i dygresji, najwyżej dwa zdania.'},
  sluchacz:{nazwa:'Słuchacz',opis:'Więcej słuchania, mniej rad i pytań.',model:'Rozmówca woli być słuchany: rad nie dawaj, dopóki o nie nie poprosi, pytaj rzadko.'},
  trener:{nazwa:'Wymagający',opis:'Mówi wprost, nie głaszcze, nie wyręcza.',model:'Rozmówca woli, żebyś mówił wprost i nie głaskał: nazwij wymówkę wymówką, ale nie zawstydzaj i nie namawiaj do wysiłku mimo złego samopoczucia.'}
})
const PROSBY=[
  ['zwykly',/\b(wroc do (zwyklego|normalnego|dawnego) (stylu|tonu)|mow (do mnie )?(normalnie|zwyczajnie|po staremu)|badz (znowu )?soba)\b/],
  ['kumpel',/\b((mow|rozmawiaj|gadaj)( do mnie| ze mna)? jak (kumpel|kolega|przyjaciel)|badz (dla mnie )?(jak )?kumpel|badz (bardziej )?(kumplem|luzny|wyluzowany))\b/],
  ['konkret',/\b((mow|rozmawiaj)( do mnie| ze mna)? (zawsze )?konkretnie|badz (dla mnie )?(zawsze |bardziej )?(konkretny|rzeczowy)|zawsze (mow|odpowiadaj) (krotko|konkretnie))\b/],
  ['sluchacz',/\b(badz (dla mnie )?(bardziej )?sluchaczem|wiecej sluchaj,? (a )?mniej (radz|mow|pytaj))\b/],
  ['trener',/\b(badz (dla mnie )?(bardziej )?(wymagajacy|surowy|surowszy|ostrzejszy|twardy)|(mow|rozmawiaj)( do mnie| ze mna)? jak (wymagajacy |surowy )?trener|nie glaszcz mnie( po glowie)?)\b/]
]
// Rozpoznaje prośbę o styl. Cytat, pytanie i zdanie o kimś innym nie zmieniają ustawienia.
export function prosbaOStyl(k){
  if(/\?|\b(szef|on|ona|kolega|zona|maz|mowi,? zebym|kazal)\b/.test(k)||k.length>90)return null
  const n=PROSBY.findIndex(([,r])=>r.test(k));return n<0?null:PROSBY[n][0]
}
