// Symulator do prób mechanizmu: nie udaje Haiku i nie ma charakteru. Mówi tylko, ile kontekstu dotarło; treść wspomnień widać w diagnostyce.
// Liczby tokenów są szacunkiem ze znaków (3 znaki na token), a nie odczytem z API.
export const szacujTokeny=x=>Math.ceil((typeof x==='string'?x:JSON.stringify(x)).length/3)
export const symulator3={model:'sym',live:false,async ask(body){
  const ostatnia=String(body.messages.at(-1).content),wsp=(ostatnia.match(/^- \(/gm)??[]).length,wymian=(body.messages.length-1)/2
  const text=/refleksja/.test(body.system.slice(0,40))?'{"epizod":"","wpisy":[]}':'Symulacja bez Haiku. W kontekście: wspomnień '+wsp+', wcześniejszych wymian '+wymian+'.'
  return {text,cost:0,input:szacujTokeny(body),output:szacujTokeny(text),szacunek:true}
}}
