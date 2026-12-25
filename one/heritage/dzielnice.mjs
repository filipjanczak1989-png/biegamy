// Oryginalny rysunek wektorowy bez zasobów z sieci. Poziomy są projekcją postępu.
export function panorama(poziom){
  const drzewo=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse rx="23" ry="9" fill="#174c47" opacity=".34"/><path stroke="#63391f" stroke-width="7" d="M0 0V-28"/>
    <path d="M-19-19Q-20-42 0-63Q20-42 19-19Q0-8-19-19" fill="#15574a"/>
    <path d="M-19-19Q-20-42 0-63V-14Q-9-13-19-19" fill="#74c959"/></g>`
  return `<svg class="dzielnice" viewBox="0 0 640 215" role="img" aria-label="Miasto Dobra. Wybudowano ${poziom} z 4 części ulicy">
  <path fill="#8ec671" d="M0 120L150 39L270 81L480 22L640 83V215H0Z"/>
  <path fill="#399984" d="M0 160L160 65L320 135L485 42L640 120V215H0Z"/>
  <path d="M-20 174Q104 28 270 143T690 75" stroke="#52c6d6" stroke-width="37" fill="none"/>
  <path d="M-20 174Q104 28 270 143T690 75" stroke="#aae4ec" stroke-width="3" fill="none"/>
  ${poziom>=1?`<ellipse cx="153" cy="142" rx="131" ry="43" fill="#235645"/><ellipse cx="153" cy="133" rx="131" ry="43" fill="#9ad66d"/>
    <path d="M80 159Q208 155 140 125T171 98" fill="none" stroke="#ffe0a6" stroke-width="11"/>
    ${[[61,129,.8],[100,117,1.3],[145,99,.9],[176,116,1.2],[207,141,1],[238,128,.72],[124,139,.65]].map(x=>drzewo(...x)).join('')}` :''}
  ${poziom>=2?`<g transform="translate(462 125) rotate(-8)">
    <rect x="-125" y="-49" width="250" height="118" rx="59" fill="#2b384a"/>
    <rect x="-125" y="-61" width="250" height="118" rx="59" fill="#eef0d3"/>
    <rect x="-111" y="-52" width="222" height="100" rx="50" fill="#b55031"/>
    <rect x="-102" y="-46" width="204" height="88" rx="44" stroke="#fff4d6" stroke-width="2" fill="none"/>
    <rect x="-93" y="-40" width="186" height="76" rx="38" stroke="#fff4d6" stroke-width="2" fill="none"/>
    <rect x="-78" y="-34" width="156" height="64" rx="32" fill="#308862"/>
    <path d="M-48-25H48V21H-48ZM0-25V21" fill="none" stroke="white"/><ellipse cy="-2" rx="12" ry="8" fill="none" stroke="white"/>
    <path stroke="#222e40" stroke-width="5" d="M-90-33V-91M89-32V-90"/><path stroke="#fff8b6" stroke-width="10" d="M-104-91H-76M75-90H103"/></g>`:''}
  <path d="M0 201H640" stroke="#293b52" stroke-width="24"/><path d="M0 201H640" stroke="#e9dd9a" stroke-dasharray="17 13" stroke-width="3"/></svg>`
}
