// Wyłącznie kompaktowa rozmowa w prywatnym oknie Personal Alpha na tym PC.
// Przenosimy istniejące kontrolki. Jedynym właścicielem audio pozostaje mowa.mjs.
function ustaw(origin){
  if(window!==window.top||location.origin!==origin)return
  if(window.__bmOdczytAlpha)return
  window.__bmOdczytAlpha=true
  let wyciszono=false
  const panele=new WeakSet()
  function sprawdz(){
    const lista=document.querySelectorAll('.wi-audio')
    if(lista.length!==1)return
    const panel=lista[0]
    if(panele.has(panel))return
    const mic=document.querySelector('.cz-pisz button[data-stop]')
    const pisz=mic?.closest('.cz-pisz')
    const auto=[...panel.querySelectorAll('label')].find(l=>l.textContent.trim()==='Czytaj nowe odpowiedzi')?.querySelector('input[type=checkbox]')
    const test=[...panel.querySelectorAll('button')].find(b=>b.textContent.trim()==='Sprawdź odczyt')
    if(!auto||!test||!pisz)return
    panele.add(panel)
    const pasek=document.createElement('div')
    pasek.className='wiersz'
    pasek.dataset.odczyt='lokalny'
    pasek.append(auto.closest('label'),test)
    pisz.before(pasek)
    const opis=document.createElement('small')
    opis.textContent='Dyktowanie włącza odczyt odpowiedzi na tym komputerze. Możesz go wyciszyć.'
    pasek.append(opis)
    auto.addEventListener('change',()=>{
      wyciszono=!auto.checked
      opis.textContent=wyciszono?'Wyciszono także odpowiedzi po dyktowaniu.':'Odpowiedzi będą odczytywane na tym komputerze.'
    })
    mic.addEventListener('click',e=>{
      if(!e.isTrusted||document.hidden||mic.disabled||mic.dataset.stop!=='false'||!panel.isConnected||wyciszono)return
      if(!auto.checked){
        auto.checked=true
        auto.dispatchEvent(new Event('change'))
      }
    },true)
    const sprzataj=new MutationObserver(()=>{
      if(!panel.isConnected||!pisz.isConnected){pasek.remove();sprzataj.disconnect()}
    })
    sprzataj.observe(document.body,{childList:true,subtree:true})
  }
  new MutationObserver(sprawdz).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['data-stop']})
  sprawdz()
}
export const glosAlpha=origin=>'('+ustaw.toString()+')('+JSON.stringify(origin)+')'
