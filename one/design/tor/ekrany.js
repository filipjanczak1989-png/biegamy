import * as D from '../dane.js'
import {$,$$,EKRANY,ikona,logo,rysuj,petla,uruchom,zegar,sciezka,spokojnie} from '../wspolne.js'
const {km,czas,data}=D.fmt
// Wyjście z wirażu: tory wchodzą z lewej, skręcają i schodzą w dół prawą stroną. Murawa w środku niesie treść.
export function wiraz(w,h,{ile=7,lw=Math.max(19,Math.min(w,h*1.15)*.054),gora=0}={}){
  const r0=Math.min(w,h)*.34,szer=lw*ile,cx=w-szer-r0,cy=gora+szer+r0
  const tor=i=>{const r=r0+lw*(i+.5);return {r,d:`M-4 ${cy-r}H${cx}A${r} ${r} 0 0 1 ${cx+r} ${cy}V${h+4}`,dl:cx+4+Math.PI/2*r+h+4-cy}}
  const linia=i=>{const r=r0+lw*i;return `M-4 ${cy-r}H${cx}A${r} ${r} 0 0 1 ${cx+r} ${cy}V${h+4}`}
  return {lw,szer,r0,cx,cy,tor,linia,lewa:0,gora:cy-r0,prawa:w-szer}
}
const tlo=(g,ile,w,h)=>`<path d="${g.linia(ile/2)}" fill="none" stroke="var(--tartan)" stroke-width="${g.szer}"/><path d="M${g.cx} -4H${w+4}V${g.cy}H${g.cx+g.r0+g.szer}A${g.r0+g.szer} ${g.r0+g.szer} 0 0 0 ${g.cx} ${g.cy-g.r0-g.szer}Z" fill="var(--tlo)"/>`
const linie=(g,ile)=>Array.from({length:ile+1},(_,i)=>`<path d="${g.linia(i)}" fill="none" stroke="#fff" stroke-width="2"/>`).join('')
const dzisiaj={
  html:`<section class="wiraz"><svg role="group" aria-label="Tydzień na siedmiu torach"></svg><div class="murawa" aria-live="polite"></div></section>
  <section class="pas"><div class="etapy">${D.etapy.map(e=>`<div><b>${e.km} km</b><span>${e.n}<br>${czas(e.tempo)}/km</span></div>`).join('')}</div></section>
  <section class="pas tartan"><div class="dwa"><div><div class="suma">${km(D.zrobione)}<small style="color:inherit">z ${D.suma(D.tydzien)} km</small></div></div><div><h2>Trzy treningi za Tobą, trzy przed Tobą</h2><p style="margin:14px 0 22px">Najwięcej zostało na niedzielę: 18 km długiego biegu.</p><a class="gl c" href="#kalendarz">Zobacz cały miesiąc ${ikona('strzalka')}</a></div></div></section>`,
  po(root){
    const box=$('.wiraz',root),svg=$('svg',box),mur=$('.murawa',box);let wyb=D.DZIS
    const opis=()=>{const t=D.tydzien[wyb],dz=wyb===D.DZIS
      mur.innerHTML=`<h1>${dz?'Dziś, ':''}${t.typ.toLowerCase().replace(/^./,x=>dz?x:x.toUpperCase())}</h1><div class="dol"><div class="ile">${t.km?km(t.wynik??t.km):t.minuty||'0'}<small>${t.minuty&&!t.km?'min':'km'}</small></div><div><p>${t.opis}</p>${dz?`<a class="gl" href="#studio">Zaczynam ${ikona('strzalka')}</a>`:t.wynik?`<a class="gl k" href="#aktywnosc">${czas(t.czas)} · szczegóły</a>`:''}</div></div>`}
    const rys=(w,h)=>{
      const g=wiraz(w,h),max=20,lw=g.lw,wys=h-g.gora;mur.style.setProperty('--h',wys+'px');mur.style.setProperty('--w',(g.prawa-Math.max(20,(w-1360)/2+32))+'px')
      Object.assign(mur.style,{left:'max(20px,calc((100vw - 1360px)/2 + 32px))',right:(g.szer+14)+'px',bottom:'clamp(22px,4vh,48px)',top:g.gora+12+'px'})
      svg.innerHTML=tlo(g,7,w,h)+D.tydzien.map((t,j)=>{
        const i=6-j,o=g.tor(i),dl=o.dl*Math.min(1,.13+(t.wynik??t.km)/max*.87),kol=t.stan==='zrobione'?'#fff':t.stan==='dzis'?'#07070a':'var(--tartan2)'
        const pas=t.km?`<path class="pasek" d="${o.d}" fill="none" stroke="${kol}" stroke-width="${lw-2}" stroke-dasharray="${dl} 9999" style="--dl:${dl}"/>`:''
        const y=g.cy-o.r+lw*.27,tk=t.km&&t.stan!=='zrobione'?'#fff':'#07070a'
        return `<g data-tor="${j}" tabindex="0" role="button" aria-label="${D.DNI_PELNE[j]}, ${t.typ}${t.km?', '+km(t.wynik??t.km)+' km':''}">${pas}<path class="cel" d="${o.d}" fill="none" stroke="#fff" stroke-opacity="0" stroke-width="${lw}"/>${wyb===j?`<path d="${o.d}" fill="none" stroke="#07070a" stroke-width="${lw+5}"/><path d="${o.d}" fill="none" stroke="var(--tartan)" stroke-width="${lw-6}"/>${t.km?`<path d="${o.d}" fill="none" stroke="${kol}" stroke-width="${lw-5}" stroke-dasharray="${dl} 9999"/>`:''}`:''}<text x="${Math.max(12,(w-1360)/2+32)}" y="${y}" font-family="BC" font-weight="700" font-size="${lw*.76}" fill="${wyb===j&&!t.km?'#07070a':tk}">${D.DNI[j]}</text><text x="${Math.max(12,(w-1360)/2+32)+lw*1.7}" y="${y}" font-family="BC" font-weight="600" font-size="${lw*.76}" fill="${tk}">${t.km?km(t.wynik??t.km):t.typ===`Mobilność`?'mob.':'wolne'}</text></g>`
      }).join('')+linie(g,7)
      if(!rys.raz&&!spokojnie.matches)$$('.pasek',svg).forEach((p,i)=>p.animate([{strokeDasharray:'0 9999'},{strokeDasharray:p.getAttribute('stroke-dasharray')}],{duration:900,delay:i*70,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}))
      rys.raz=true
    }
    const wybierz=e=>{const t=e.target.closest('[data-tor]');if(!t)return;wyb=+t.dataset.tor;opis();rys(svg.clientWidth,svg.clientHeight);$(`[data-tor="${wyb}"]`,svg).focus({preventScroll:true})}
    svg.onclick=wybierz;svg.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();wybierz(e)}}
    opis();rysuj(box,rys)
  }
}
const kalendarz={
  html:`<section class="pas" style="padding-bottom:28px"><div class="gorna"><h1>Grudzień</h1><p class="cichy" style="max-width:32ch">Każdy tor to tydzień. Długość pasa to kilometry. Białe już przebiegłeś.</p></div></section>
  <div class="dnig" aria-hidden="true"><span></span>${D.DNI.map(d=>`<span>${d}</span>`).join('')}</div>
  <div class="prosta">${D.miesiac.map((t,i)=>`<div class="torw"><div class="nr">${km(D.suma(t),0)}<small>km</small></div>${t.map((d,j)=>`<button data-k="${i},${j}" aria-pressed="false" class="${d.km?d.stan:'puste'}" aria-label="${data(d.data)}, ${d.typ}${d.km?', '+d.km+' km':''}">${d.km?`<i style="width:${Math.max(26,d.km/18*100)}%"></i><b>${km(d.wynik??d.km,0)}</b>`:''}<u>${d.data.getDate()}</u></button>`).join('')}</div>`).join('')}</div>
  <section class="pas"><div class="wybrany" aria-live="polite"></div></section>`,
  po(root){
    const pokaz=b=>{const [i,j]=b.dataset.k.split(',').map(Number),d=D.miesiac[i][j]
      $$('[data-k]',root).forEach(x=>x.setAttribute('aria-pressed',x===b))
      $('.wybrany',root).innerHTML=`<div class="d">${d.data.getDate()}</div><div><h2>${d.typ}${d.km?' '+km(d.wynik??d.km)+' km':''}</h2><p class="cichy" style="margin-top:8px">${D.DNI_PELNE[j]}, ${data(d.data)}. ${d.opis??(d.stan==='zrobione'?'Zrobione według planu.':'Trening z planu trenera.')}</p></div>${d.stan==='dzis'?`<a class="gl" href="#studio">Zaczynam</a>`:d.czas?'<a class="gl" href="#aktywnosc">Zobacz bieg</a>':''}`}
    root.onclick=e=>{const b=e.target.closest('[data-k]');if(b)pokaz(b)}
    pokaz($('[data-k="3,4"]',root))
  }
}
const aktywnosc={
  html:`<section class="pas"><div class="gorna" style="margin-bottom:clamp(20px,3vw,44px)"><h1>6 × 800 m</h1><p class="cichy">Środa, 23 grudnia</p></div>
   <div class="owal"><svg viewBox="0 0 700 400" role="img" aria-label="Sześć powtórzeń, każde na osobnym torze"></svg>
   <div><p class="cichy" style="margin-bottom:24px;max-width:36ch">Każdy tor to jedno powtórzenie, zatrzymane po 3:09. Szóste jest już na mecie, pierwszemu brakuje 26 metrów.</p><div class="wyniki"><div><b>${km(D.biegSuma.m/1000)}</b><span>kilometra</span></div><div><b>${czas(D.biegSuma.s)}</b><span>czas</span></div><div><b>${czas(D.biegSuma.s/D.biegSuma.m*1000)}</b><span>średnie tempo na km</span></div><div><b>${D.biegSuma.hsr}</b><span>średnie tętno</span></div></div></div></div></section>
  <section class="pas tartan"><h2>Ostatnie powtórzenie najszybsze</h2><p style="margin-top:10px;max-width:56ch">Każde w tempie planu albo szybciej. Pas to sekundy zyskane względem planu, czyli 3:15 na 800 m.</p>
   <div class="powt">${D.odcinki.filter(o=>o.nr).map(o=>{const s=o.m*o.t/1000;return `<div><em>${o.nr}</em><b>${czas(s)}</b><i style="width:${Math.max(.6,(195.2-s)/6.4*82)}%"></i><span>${195.2-s<.5?'równo z planem':'−'+km(195.2-s)+' s'}</span></div>`}).join('')}</div></section>
  <section class="pas"><h2 style="margin-bottom:14px">Przebieg</h2><div class="odczyt" aria-live="off"></div><div class="wykres"><svg role="img" aria-label="Tempo jako pola i tętno jako linia w funkcji dystansu"></svg></div></section>`,
  po(root){
    const kr=D.odcinki.filter(o=>o.nr),s=$('.owal svg',root)
    const st=r=>`M350 ${200-r}H${500}A${r} ${r} 0 0 1 500 ${200+r}H200A${r} ${r} 0 0 1 200 ${200-r}Z`
    s.innerHTML=`<path d="${st(135)}" fill="none" stroke="var(--tartan)" stroke-width="108"/>`+kr.map((o,i)=>{const r=90+i*18,d=st(r);return `<path class="okr" d="${d}" fill="none" stroke="#fff" stroke-width="16" pathLength="100" stroke-dasharray="${100-(800-800*236/o.t)/4} 200"/>`}).join('')+Array.from({length:7},(_,i)=>`<path d="${st(81+i*18)}" fill="none" stroke="#fff" stroke-width="1.5"/>`).join('')+`<path d="M350 11v108" stroke="#07070a" stroke-width="5"/>`+kr.map((o,i)=>`<text x="357" y="${200-90-i*18+5}" font-family="BC" font-weight="700" font-size="16" fill="#07070a">${o.nr}</text>`).join('')+`<text x="350" y="214" text-anchor="middle" font-family="BC" font-weight="700" font-size="64" fill="var(--tekst)">3:13</text><text x="350" y="240" text-anchor="middle" font-size="17" fill="var(--cichy)">średnio na 800 m</text>`
    if(!spokojnie.matches)$$('.okr',s).forEach((p,i)=>p.animate([{strokeDasharray:'0 200'},{strokeDasharray:p.getAttribute('stroke-dasharray')}],{duration:1100,delay:i*110,easing:'cubic-bezier(.3,.7,.2,1)',fill:'backwards'}))
    const w=$('.wykres',root),sv=$('svg',w),od=$('.odczyt',root)
    let ruch
    const pisz=p=>od.innerHTML=`<span>${km(p.m/1000,2)} km</span><span>${czas(p.t)}/km</span><span style="color:var(--akcent)">${Math.round(p.h)} ud./min</span><span class="cichy">${p.o.n}${p.o.nr?' · '+p.o.nr:''}</span>`
    rysuj(w,(W,H)=>{
      const x=m=>m/D.biegSuma.m*W,y=t=>H-28-(430-t)/(430-215)*(H-50),yh=h=>H-28-(h-105)/(190-105)*(H-50)
      let m=0
      sv.innerHTML=D.odcinki.map(o=>{const a=x(m),b=x(m+=o.m);return `<rect x="${a+1}" y="${y(o.t)}" width="${b-a-2}" height="${H-28-y(o.t)}" fill="${o.nr?'var(--tartan)':'var(--pole)'}"/>${o.nr&&W>600?`<text x="${a+9}" y="${H-40}" font-family="BC" font-weight="700" font-size="24" fill="#07070a">${o.nr}</text>`:''}`}).join('')+`<path d="${sciezka(D.bieg.map(p=>[x(p.m),yh(p.h)]))}" fill="none" stroke="var(--tekst)" stroke-width="3" stroke-linejoin="round"/>`+[0,2,4,6,8,10].map(k=>`<text x="${x(k*1000)+(k?0:0)}" y="${H-6}" text-anchor="${k?'middle':'start'}" font-size="14" fill="var(--cichy)">${k}${k?'':' km'}</text>`).join('')+`<g class="k"><path d="M0 0V${H-28}" stroke="var(--tekst)" stroke-width="2"/><circle r="7" fill="var(--tekst)" stroke="var(--tlo)" stroke-width="3"/></g>`
      ruch=px=>{const p=D.bieg[Math.max(0,Math.min(D.bieg.length-1,Math.round(px/W*D.bieg.length)))],k=$('.k',sv);k.setAttribute('transform',`translate(${x(p.m)})`);$('circle',k).setAttribute('cy',yh(p.h));pisz(p)}
      ruch(W*.86)
    })
    w.onpointermove=e=>ruch(e.clientX-w.getBoundingClientRect().left)
    w.onpointerdown=w.onpointermove
  }
}
const o=D.forma.at(-1),zn=(o.s>0?'+':'')+Math.round(o.s)
const formaE={
  html:`<section class="pas" style="padding-bottom:20px"><div class="gorna"><h1>Forma rośnie</h1><p class="cichy" style="max-width:38ch">Od października z 36 do ${Math.round(o.f)}. Tydzień od 23 listopada był lżejszy i tak miało być.</p></div></section>
  <section class="tartan"><div class="tyg"><svg role="img" aria-label="Kilometry w dwunastu tygodniach i linia formy"></svg></div></section>
  <section class="pas"><div class="trzy"><div><b>${Math.round(o.f)}</b><h3>Forma</h3><p class="cichy">Średnie obciążenie z 42 dni.</p></div><div><b>${Math.round(o.z)}</b><h3>Zmęczenie</h3><p class="cichy">Średnie obciążenie z 7 dni.</p></div><div><b style="color:var(--akcent)">${zn.replace('-','−')}</b><h3>Świeżość</h3><p class="cichy">Różnica obu. Lekko na minusie, gdy budujesz.</p></div></div></section>`,
  po(root){
    const b=$('.tyg',root),s=$('svg',b)
    rysuj(b,(W,H)=>{
      const pad=Math.max(8,(W-1360)/2+32),sz=(W-2*pad)/12,Y=v=>H-46-v/62*(H-90),f=v=>H-46-(v-30)/16*(H-130)
      const maly=W<700
      s.innerHTML=D.tygodnie.map((t,i)=>{const x=pad+i*sz,trwa=t.trwa;return `${trwa?`<rect x="${x+2}" y="${Y(53)}" width="${sz-4}" height="${H-46-Y(53)}" fill="var(--tartan2)"/>`:''}<rect x="${x+2}" y="${Y(t.km)}" width="${sz-4}" height="${H-46-Y(t.km)}" fill="${trwa?'#07070a':'#fff'}"/><text x="${x+sz/2}" y="${H-46-12}" text-anchor="middle" font-family="BC" font-weight="700" font-size="${Math.min(36,sz*.52)}" fill="${trwa?'#fff':'#07070a'}">${km(t.km,0)}</text>${!maly||i%3===0?`<text x="${x+(maly?2:sz/2)}" y="${H-18}" text-anchor="${maly?'start':'middle'}" font-size="14" font-weight="600" fill="#07070a">${data(t.od,{day:'numeric',month:'short'})}</text>`:''}`}).join('')
      +`<path d="${sciezka(D.forma.map((p,i)=>[pad+(p.tydz+(p.d+.5)/7)*sz,f(p.f)]))}" fill="none" stroke="#07070a" stroke-width="${maly?4:6}" stroke-linejoin="round"/><circle cx="${pad+(11+.5)*sz}" cy="${f(o.f)}" r="${maly?7:11}" fill="#07070a"/><text x="${pad+4}" y="${f(D.forma[0].f)-16}" font-family="BC" font-weight="700" font-size="22" fill="#07070a">forma</text>`
    })
  }
}
const trener={
  html:`<section class="pas" style="padding-bottom:28px"><div class="gorna"><h1>Dwie osoby czekają na Ciebie</h1><p class="cichy" style="max-width:34ch">Osiem torów, ośmiu zawodników. Biały pas to część planu tygodnia, którą już zrobili.</p></div></section>
  <div class="start8">${D.zespol.map((z,i)=>`<button data-z="${i}" aria-pressed="false"><em>${z.nr}</em><span><b>${z.uwaga?`<span class="znak">${ikona('uwaga')}</span>`:''}${z.nazwa}</b></span><span class="bieg"><i style="width:${z.zrob/z.plan*84}%"></i><s>${km(z.zrob,0)}/${z.plan}</s></span></button>`).join('')}</div>
  <section class="pas"><div class="osoba" aria-live="polite"></div></section>`,
  po(root){
    const op={z:'zrobione',n:'bez zapisu',d:'dziś',p:'w planie',w:'wolne'}
    const pokaz=i=>{const z=D.zespol[i];$$('[data-z]',root).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
      $('.osoba',root).innerHTML=`<div><h2>${z.uwaga??'Tydzień idzie zgodnie z planem'}</h2><p class="cichy" style="margin:12px 0 22px">${z.nazwa}. ${z.start??'Bez zapisanego startu'}.</p><div class="rzad"><button class="gl">Napisz</button><a class="gl k" style="box-shadow:inset 0 0 0 2px #07070a" href="#kalendarz">Zmień plan</a></div></div><div class="dniz">${[...z.dni].map((d,j)=>`<span class="${d}" title="${D.DNI_PELNE[j]}: ${op[d]}">${D.DNI[j]}</span>`).join('')}</div>`}
    root.onclick=e=>{const b=e.target.closest('[data-z]');if(b)pokaz(+b.dataset.z)}
    pokaz(0)
  }
}
const studio={
  html:`<section class="studio"><svg class="t" aria-hidden="true"></svg><div class="s"></div><a href="#dzis" class="logo" aria-label="Wróć do Dziś"></a></section>`,
  po(root){
    const box=$('.studio',root),svg=$('svg',box),s=$('.s',box);let g,uk
    s.innerHTML=`<div class="faza"></div><div class="cz" role="timer"></div><div class="dane"></div><div class="st"><button class="gl" data-a="p"></button><button class="gl k" data-a="d">Następny odcinek</button></div>`
    const [fa,cz,da]=[$('.faza',s),$('.cz',s),$('.dane',s)],bp=$('[data-a=p]',s)
    rysuj(box,(w,h)=>{
      g=wiraz(w,h,{ile:3,lw:Math.min(w,h)*.085});uk=Math.min(g.prawa*.98,(h-g.gora)*1.06)
      svg.innerHTML=`<path d="M0 ${g.gora}H${g.cx}A${g.r0} ${g.r0} 0 0 1 ${g.cx+g.r0} ${g.cy}V${h}H0Z" fill="#07070a"/>`+[0,1,2].map(i=>`<path class="p" d="${g.tor(i).d}" fill="none" stroke="${i===1?'#fff':'#07070a'}" stroke-width="${g.lw-2}" pathLength="1000"/>`).join('')+linie(g,3)
      const m=Math.max(20,w*.045)
      Object.assign(s.style,{left:m+'px',top:g.gora+m+'px',bottom:m+'px',right:g.szer+m*.6+'px',gap:h*.022+'px'})
      fa.style.fontSize=uk*.15+'px';cz.style.fontSize=uk*.52+'px';da.style.fontSize=Math.max(17,uk*.045)+'px'
      const l=$('.logo',box),lw=Math.max(110,Math.min(w,h)*.2),pion=w<h*1.2;Object.assign(l.style,{width:lw+'px',height:Math.max(48,lw*.31)+'px',...(pion?{left:m+'px',top:g.gora+m+'px'}:{right:g.szer+m+'px',bottom:m+'px'})})
    })
    let st='';const z=zegar(t=>{
      const p=$$('.p',svg);if(p[1]){p[1].setAttribute('stroke-dasharray',`${t.proc*1000} 3000`);p[0].setAttribute('stroke-dasharray',`${t.min/t.calosc*1000} 3000`);p[2].setAttribute('stroke-dasharray','0 3000')}
      cz.textContent=t.tekst
      const n=t.idx+'|'+t.gra;if(n===st)return;st=n
      fa.textContent=t.nr?`${t.nr}. z 6, szybko`:t.n
      da.innerHTML=`<div><b>${t.cel}</b>tempo na km</div><div><b>${t.nr?'172':'141'}</b>tętno</div><div><b>${t.nast?t.nast.n:'Koniec'}</b>potem</div>`
      bp.innerHTML=t.gra?'Pauza':'Dalej'
    })
    root.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a==='p')z.przelacz();if(a==='d')z.dalej()}
  }
}
const P=D.publiczne,osobaP=o=>`<div><h2>${o.n}</h2><dl>${o.l.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p style="max-width:40ch;font-size:20px">„${o.c}”</p></div>`
const start={
  html:`<section class="wejscie"><svg aria-hidden="true"></svg><div class="t"><h1>${P.haslo}</h1><div><p style="margin-bottom:24px">${P.obietnica}</p><div class="rzad"><a class="gl c" href="#dzis">Zacznij z nami</a><a class="gl k" href="#dzis">Mam już konto</a></div></div></div><figure><img src="../obrazy/filip-kasia.jpg" alt="Filip i Kasia na bieżni, Kasia trzyma puchar za pierwsze miejsce"><figcaption>Filip i Kasia, Twoi trenerzy</figcaption></figure></section>
  <section class="duo">${osobaP(P.filip)}${osobaP(P.kasia)}</section>
  <section class="pas"><h2 style="margin-bottom:28px;max-width:22ch;font-size:clamp(38px,5.4vw,84px)">${P.opis.split('. ')[0]}</h2><div class="filary">${P.filary.map(f=>`<div><h3>${f[0]}</h3><p class="cichy">${f[1]}</p></div>`).join('')}</div></section>
  <section class="pas tartan"><div class="gorna"><h2 style="font-size:clamp(48px,7vw,110px)">Ustaw się na starcie</h2><a class="gl c" href="#dzis">Zacznij z nami</a></div></section>`,
  po(root){rysuj($('.wejscie',root),(w,h)=>{const n=8;$('.wejscie svg',root).innerHTML=Array.from({length:n},(_,i)=>`<path d="M${w*(.02+i*.125)} ${h+4}L${w*(.32+i*.085)} -4" stroke="#fff" stroke-opacity=".34" stroke-width="2"/>`).join('')})}
}
const f=o=>()=>o
uruchom({ekrany:{start:f(start),dzis:f(dzisiaj),kalendarz:f(kalendarz),aktywnosc:f(aktywnosc),forma:f(formaE),trener:f(trener),studio:f(studio)},
  powloka:()=>`<header id="gora"><a href="#start" aria-label="Strona publiczna">${logo()}</a><nav aria-label="Główna">${EKRANY.slice(1).map(([k,n])=>`<a data-idz="${k}" href="#${k}">${n}</a>`).join('')}</nav><button class="ikb" data-motyw aria-label="Zmień motyw jasny lub ciemny">${ikona('jasny')}</button></header><main id="ekran"></main><p class="proba">Prototyp kierunku Tor. Dane zawodników są wymyślone.</p><nav id="dol" aria-label="Główna na telefonie">${['dzis','kalendarz','aktywnosc','forma'].map(k=>`<a data-idz="${k}" href="#${k}">${ikona(k)}${EKRANY.find(e=>e[0]===k)[1]}</a>`).join('')}<details id="wiecej"><summary>${ikona('wiecej')}Więcej</summary><div>${['trener','studio','start'].map(k=>`<a data-idz="${k}" href="#${k}">${ikona(k)}${EKRANY.find(e=>e[0]===k)[1]}</a>`).join('')}</div></details></nav>`})
