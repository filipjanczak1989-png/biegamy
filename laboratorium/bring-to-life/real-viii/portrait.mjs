// Utrzymujemy wspólną geometrię. Osobne łuki brwi pozwalają na asymetrię.
export function refine(svg){
 return svg.replace('<g class="face">',`<defs><linearGradient id="lips" x2="0" y2="1"><stop stop-color="#4f1d20"/><stop offset=".76" stop-color="#69242a"/><stop offset=".8" stop-color="#ca5e58"/></linearGradient></defs><g class="kit" stroke-linecap="round" fill="none">
 <g class="morning">
  <path d="M56 423L69 382 111 361M351 380L366 426" stroke="#88acb9" stroke-width="3"/>
  <path d="M88 406l16-22h8l-16 22zm13 0 16-22h8l-16 22z" fill="#ff862e"/>
  <path d="M121 320L177 389M289 320L234 389" stroke="#ffc988" stroke-width="3"/>
 </g>
 <g class="graphite">
  <path d="M65 469L76 381 141 349 199 412 312 346 359 377 373 469" fill="#202c39"/>
  <path d="M73 392L146 358 199 416 305 358 365 389" stroke="#ff7825" stroke-width="6"/>
  <path d="M207 411v60M191 418v53" stroke="#445363" stroke-width="3"/>
  <path d="M84 433h67m-65 9h52m-50 9h40" stroke="#9bafbf" stroke-width="3"/>
 </g>
 <g class="stadium">
  <path fill="#f0641d" d="M49 470L71 372 127 342 175 392 108 470ZM375 470L350 371 306 345 272 392 328 470Z"/>
  <path d="M67 470l19-91 45-24m212 26-37-23" stroke="#fff1d2" stroke-width="5"/>
  <path fill="#102536" d="M94 387l31-15 17 20-10 34-32 2z"/>
  <path fill="#fda043" d="M102 413l13-21h7l-13 21zm11 0 13-21h7l-13 21z"/>
 </g>
 </g><g class="face">`)
 .replace('<text x="255"', '<text class="mark" x="255"')
 .replace('M139 146Q157 134 180 143M222','M139 146Q157 134 180 143"/><path d="M222')
 .replace('<g class="eyes">',`<g class="details" fill="none" stroke-linecap="round">
 <path class="laugh-lines" stroke="#af6044" stroke-width="2.7" d="M135 171l-9-2m10 7-8 3m141-7 9-2m-10 7 8 4"/>
 <path class="rim" d="M109 122Q113 182 121 223Q130 261 181 286M123 272L105 320 60 345M110 87Q194 54 305 88" stroke="#ffe0a2" stroke-width="4"/>
 <path class="rim" d="M300 128L290 218Q287 252 245 280M290 278L314 319 366 341" stroke="#99d4ff" stroke-width="4"/>
 <path class="thread" d="M104 108Q206 78 305 110M135 141Q161 126 186 138M220 137Q248 124 274 143" stroke="#ffeac8" stroke-width="2"/>
 <path class="cheek" d="M131 195Q144 204 155 201M248 201Q263 205 275 195" stroke="#da6f53" stroke-width="6"/>
 </g><g class="eyes">`)
 .replace('<g fill="white"><circle cx="157"', '<g fill="white"><circle cx="166" cy="172" r="1.7" opacity=".68"/><circle cx="246" cy="172" r="1.7" opacity=".68"/><circle cx="157"')
 .replace('<path fill="#fff2db" d="M170','<path class="teeth" fill="#fff2db" d="M170')
 .replace('<path fill="#767277" d="M201','<path class="closed" fill="none" stroke="#873f34" stroke-linecap="round" stroke-width="4" d="M178 235Q201 237 225 235"/><path fill="#767277" d="M201')
}
