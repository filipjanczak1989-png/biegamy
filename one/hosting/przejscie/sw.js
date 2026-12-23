// Następca service workera BiegaMy.run w dniu przejścia do One. Nie przechwytuje żadnego żądania, więc nikt nie zobaczy starej strony z pamięci.
// Nie wyrejestrowuje się celowo: razem z nim znikłaby zgoda na powiadomienia, której potrzebuje stara aplikacja po powrocie.
// Otwartych ekranów nie przeładowuje, bo ktoś może właśnie pisać. Stara aplikacja sama pokazuje wtedy pasek „Nowa wersja”, a każde przejście
// do innego ekranu prowadzi już do One. Co ktoś dopisze w starym ekranie po przełączeniu, wchodzi do One dogrywką.
const ZOSTAJE=['biegamy-radio-v1'];
// Chrome wpuszcza następcę, gdy dawny worker nic nie robi. Jeżeli właśnie coś robił, następca zostaje w kolejce, a najbliższe przejście do innego
// ekranu potrafi utknąć aż do ponownego stuknięcia. Dlatego po chwili prosimy drugi raz. Pomiar: one/hosting/przejscie/proba-wymiany.py.
self.addEventListener('install',()=>{self.skipWaiting();setTimeout(()=>self.skipWaiting(),3000);});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const dawne=(await caches.keys()).filter(n=>n.startsWith('biegamy-')&&!ZOSTAJE.includes(n));
  await Promise.all(dawne.map(n=>caches.delete(n)));
  await self.clients.claim();
})()));
self.addEventListener('push',e=>{
  let d={};
  try{d=e.data?.json()??{};}catch{d={body:e.data.text()};}
  e.waitUntil(self.registration.showNotification(d.title||'BiegaMy',{body:d.body||'Masz nową aktywność',icon:'/icon-192.png'}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil((async()=>{
    const [otwarta]=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    return otwarta?otwarta.focus():self.clients.openWindow('/');
  })());
});
// Ekran starej aplikacji otwarty przed przejściem pyta o wersję. Inna niż jego własna oznacza, że ma się przeładować.
self.addEventListener('message',e=>{if(e.data?.type==='BM_WERSJA')e.ports[0]?.postMessage('przejscie-do-one');});
