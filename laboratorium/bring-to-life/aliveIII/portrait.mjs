// Utrzymujemy wspólną geometrię. Osobne łuki brwi pozwalają na asymetrię.
export function refine(svg){
 return svg.replace('M139 146Q157 134 180 143M222','M139 146Q157 134 180 143"/><path d="M222')
 .replace('<g class="eyes">',`<g class="details" fill="none" stroke-linecap="round">
 <path class="rim" d="M109 122Q113 182 121 223Q130 261 181 286M123 272L105 320 60 345M110 87Q194 54 305 88" stroke="#ffe0a2" stroke-width="4"/>
 <path class="rim" d="M300 128L290 218Q287 252 245 280M290 278L314 319 366 341" stroke="#99d4ff" stroke-width="4"/>
 <path class="thread" d="M104 108Q206 78 305 110M135 141Q161 126 186 138M220 137Q248 124 274 143" stroke="#ffeac8" stroke-width="2"/>
 <path class="cheek" d="M131 195Q144 204 155 201M248 201Q263 205 275 195" stroke="#da6f53" stroke-width="6"/>
 </g><g class="eyes">`)
 .replace('<g fill="white"><circle cx="157"', '<g fill="white"><circle cx="166" cy="172" r="1.7" opacity=".68"/><circle cx="246" cy="172" r="1.7" opacity=".68"/><circle cx="157"')
 .replace('<path fill="#fff2db" d="M170','<path class="teeth" fill="#fff2db" d="M170')
 .replace('<path fill="#767277" d="M201','<path class="closed" fill="none" stroke="#873f34" stroke-linecap="round" stroke-width="4" d="M178 235Q201 237 225 235"/><path fill="#767277" d="M201')
}
