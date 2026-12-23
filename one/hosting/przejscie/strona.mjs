// biegamy.run w dniu przejścia. Pod jednym adresem stoi stara aplikacja albo One i przełącza je jedno polecenie. Adres się nie zmienia, więc
// zostaje ikona na telefonie, zapisane logowanie i zgoda na powiadomienia. Tą samą drogą wraca się do starej aplikacji.
export const TRYBY=Object.freeze(['stara','one'])
const strony=t=>Object.freeze(t.split(' ').map(n=>'/'+n))
// Ekrany osoby. W trybie One prowadzą na stronę główną. Zawsze 302, bo trwałego przekierowania przeglądarka nie zapomni po powrocie.
export const DO_ONE=strony('login zawodnik trener kalendarz profil compare nutrition odznaki prs races raporty wyniki wyzwania gra biegamy biegus janusz bot demo czeslaw-demo intervals-callback offline wzornik')
// Zostają w obu trybach: strona konta BiegaMy.run (index: zakładanie konta i nowe hasło, tam prowadzą też linki z e-maili) oraz strony publiczne,
// czyli akcje charytatywne, wyniki, dokumenty, radio i usuwanie danych.
export const ZOSTAJE=strony('index 404 ankieta bieg dla-fabianka gra-cegielki mapa-wyprawy miasto miasto-bieg miasto-druzyny miasto-firmy o-nas privacy privacy-en radio start-akcji terms usun-dane wieza wyniki-biegu')

const stara=({domena,stara:pliki})=>`${domena} {
	encode zstd gzip
	root * ${pliki}
	# Stara aplikacja nie zna adresów One. Kto został na takiej stronie, wraca na początek.
	redir /genesis / 302
	header ?Cache-Control "max-age=600"
	header /sw.js Cache-Control no-cache
	try_files {path} {path}.html
	file_server {
		hide .*
	}
	handle_errors {
		rewrite * /404.html
		file_server
	}
}
`
// witryna: blok One z tego samego pliku Caddyfile, który sprawdza proba.mjs, już z domeną i portami. Dokładamy tylko to, czego wymaga stary adres.
function one(witryna,{stara:pliki,przejscie}){
  const wstaw=(t,po,tresc)=>{if(t.match(po)?.length!==1)throw Error('Nieznany szablon Caddyfile: '+po);return t.replace(po,m=>m+tresc)}
  const dawne=DO_ONE.flatMap(n=>[n+'.html',n]).join(' ')
  const wstep=wstaw(witryna,/^\t\trespond @zapis_obcy 403\n/gm,`
		# Telefon z dawną aplikacją sam zajrzy pod /sw.js i dostanie następcę, który niczego nie zapamiętuje.
		handle /sw.js {
			root * ${przejscie}
			header Cache-Control no-cache
			file_server
		}
		rewrite /manifest.json /aplikacja.webmanifest
		@dawne path ${dawne}
		header @dawne Cache-Control no-store
		redir @dawne / 302
`)
  return wstaw(wstep,/^\t\t\theader_down Content-Security-Policy \S+ \S+\n/gm,`			# Na nieznany adres One odpowiada 403. Wtedy szukamy strony publicznej albo pliku starej aplikacji.
			@brak status 403 404
			handle_response @brak {
				root * ${pliki}
				try_files {path} {path}.html
				file_server {
					hide .*
				}
			}
`)
}
export function stronaGlowna(witryna,s){
  if(!TRYBY.includes(s?.tryb))throw Error('Strona główna to stara albo one')
  for(const k of ['domena','stara','przejscie'])if(!/^[\w./:-]+$/.test(s[k]??''))throw Error('Brak ustawienia strony głównej: '+k)
  // GitHub Pages odsyła www na adres bez www. Robimy to samo, jeśli taki rekord istnieje.
  return (s.tryb==='one'?one(witryna,s):stara(s))+(s.www?`\nwww.${s.domena} {\n\tredir https://${s.domena}{uri} 302\n}\n`:'')
}
