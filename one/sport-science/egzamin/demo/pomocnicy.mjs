// Zastępcy pięciu drobnych funkcji z widok-planu.mjs i widok-okresu.mjs. Tylko do demonstratora, żeby nie wkładać do niego całego kalendarza One.
const D=(d,o)=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{timeZone:'UTC',...o})
export const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
export const dzienPl=d=>D(d,{weekday:'short',day:'numeric',month:'long'})
export const dzienZRokiem=d=>D(d,{weekday:'short',day:'numeric',month:'long',year:'numeric'})
export const dodaj=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10)
export const pole=(r,el)=>(nazwa,type,o={})=>Object.assign(el(el(r,'label',nazwa),'input'),{type,...o})
