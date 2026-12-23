// One jako aplikacja na ekranie telefonu (PWA). Manifest i istniejące ikony BiegaMy, tylko w środowisku z prawdziwym logowaniem.
// Celowo bez service workera: serwer odpowiada „no-store”, więc każde otwarcie pobiera bieżące wydanie i nikt nie zostaje ze starym.
import {readFileSync} from 'node:fs'

const KOLOR='#101014'
const IKONY=new Map([['/ikona-192.png','icon-192.png'],['/ikona-512.png','icon-512.png'],['/ikona-maska-192.png','icon-maskable-192.png'],['/ikona-maska-512.png','icon-maskable-512.png'],['/ikona-ios.png','apple-touch-icon.png']])
const ikona=(src,bok,purpose)=>({src,sizes:bok+'x'+bok,type:'image/png',purpose})
// dokumenty: regulamin, polityka prywatności i zgody na dane o zdrowiu, czytelne także przed zalogowaniem.
export function aplikacja(srodowisko,dokumenty=null){
  const dokument=adres=>{const tresc=dokumenty?.strona(adres);return tresc?{typ:'text/html;charset=utf-8',tresc}:null}
  if(!srodowisko)return {plik:dokument,strona:html=>html}
  // Beta i środowisko testowe mogą leżeć na jednym telefonie. Muszą się różnić nazwą.
  const nazwa=srodowisko==='Zamknięta Beta'?'BiegaMy One':'One · test'
  const manifest=JSON.stringify({id:'/',name:nazwa,short_name:nazwa,lang:'pl',start_url:'/',scope:'/',display:'standalone',background_color:KOLOR,theme_color:KOLOR,
    icons:[ikona('/ikona-192.png',192,'any'),ikona('/ikona-512.png',512,'any'),ikona('/ikona-maska-192.png',192,'maskable'),ikona('/ikona-maska-512.png',512,'maskable')]})
  const znaczniki=`<link rel="manifest" href="/aplikacja.webmanifest">\n<meta name="theme-color" content="${KOLOR}">\n<link rel="apple-touch-icon" href="/ikona-ios.png">`
  return {
    plik(adres){
      if(adres==='/aplikacja.webmanifest')return {typ:'application/manifest+json;charset=utf-8',tresc:manifest}
      return IKONY.has(adres)?{typ:'image/png',tresc:readFileSync(new URL('../../'+IKONY.get(adres),import.meta.url))}:dokument(adres)
    },
    strona(html){
      const s=html.toString()
      return s.replace('<title>',(s.includes('rel="icon"')?'':'<link rel="icon" href="/ikona-192.png">\n')+znaczniki+'\n<title>')
    }
  }
}
