// System zajmuje port atomowo. Nie badamy i nie zatrzymujemy innych procesów.
export function startLokalny(http,staly=false){
  return http.listen(staly?8191:0,'127.0.0.1')
}
export function adres(http){
  const a=http.address()
  if(a?.address!=='127.0.0.1'||!a.port)throw Error('Brak lokalnego adresu.')
  return 'http://127.0.0.1:'+a.port
}
