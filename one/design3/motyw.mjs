// Pola daty i godziny po polsku na każdej stronie One, która wczytuje wspólny wygląd.
if(globalThis.HTMLInputElement)void import('../polskie-pola.mjs')
// Jedyna preferencja prezentacyjna w obrębie karty. Nie przechowuje treści ani identyfikatorów.
const pole=document.querySelector('#ds-jasny')
if(pole){
  const klucz='one.design.motyw'
  try{pole.checked=sessionStorage.getItem(klucz)==='jasny'}catch{}
  pole.addEventListener('change',()=>{
    try{sessionStorage.setItem(klucz,pole.checked?'jasny':'ciemny')}catch{}
  })
}
