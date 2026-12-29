// Dawna wiadomość jest napisem, w którym aplikacja zapisywała też nagranie, zdjęcie, GIF i cofnięcie jako kawałek HTML. One nie wstawia cudzego HTML
// na stronę, więc człowiek widziałby znaczniki. Tu rozpoznajemy wyłącznie kształty, które pisała sama aplikacja. Reszta to zwykły tekst, także ze znakiem <.
// Plik nagrania i zdjęcia zostaje w BiegaMy.run: jego przeniesienie to osobna decyzja, bo to prywatne pliki. Zostaje numer wiadomości, więc da się go odnaleźć.
const OBRAZ=/<img\b[^<>]*\bsrc="([^"<>]*)"[^<>]*>/gi,GIF=/^https:\/\/(?:media\d*|i|c)\.(?:tenor|giphy)\.com\//i,GLOS=/^<div class="voice-msg">/
export function wiadomosc(body){
  if(typeof body!=='string'||!body.trim())return null
  const b=body.trim()
  if(b==='<span class="msg-recall">Wiadomość cofnięta</span>')return {tresc:null,rodzaj:'cofnięta'}
  if(GLOS.test(b)){
    const s=/<span class="voice-duration">\s*(\d{1,4})\s*s\s*<\/span>/.exec(b)
    return {tresc:null,rodzaj:'głosowa',...(s?{sekundy:Number(s[1])}:{})}
  }
  let zdjecia=0,gify=0
  const reszta=b.replace(OBRAZ,(_,src)=>{if(GIF.test(src))gify++;else zdjecia++;return ' '})
  if(!zdjecia&&!gify)return {tresc:b}
  return {tresc:reszta.replace(/[ \t]+/g,' ').trim()||null,rodzaj:zdjecia?'zdjęcie':'GIF',...(zdjecia+gify>1?{plikow:zdjecia+gify}:{})}
}
