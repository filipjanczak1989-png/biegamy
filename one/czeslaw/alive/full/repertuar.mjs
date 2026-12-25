// Wszystko, co Wiesław umie zagrać. Tu się go reżyseruje; silnik ruchu jest w rdzen.mjs.
const obie=(n,v)=>({[n+'_l']:v,[n+'_p']:v})
const cieplo={usmiech:.55,policzki_gora:.35,...obie('mruz',.08),...obie('brew_gora',.25)}
export const EMOCJE={
  neutralny:{twarz:cieplo},
  usmiech:{twarz:{usmiech:1.9,policzki_gora:1.3,usta_otwarte:.12,warga_gora:.4,wargi_rozchyl:.35,...obie('mruz',.30),...obie('brew_gora',.7),...obie('brew_kraniec',.4)}},
  radosc:{twarz:{usmiech:2.3,policzki_gora:1.7,...obie('mruz',.42),...obie('brew_gora',1.4),usta_otwarte:.24,warga_gora:.5,wargi_rozchyl:.4},cialo:{klatka:.05},glowa:[-.04,0,.04],tempo:.5},
  duma:{twarz:{usmiech:1.4,policzki_gora:.8,...obie('mruz',.30),...obie('brew_gora',.5),wargi_scisk:.35},cialo:{klatka:.09},glowa:[-.08,0,0]},
  skupienie:{twarz:{...obie('brew_dol',1.7),...obie('mruz',.45),wargi_scisk:.45,usmiech:.05,nos_marszcz:.15}},
  zamyslenie:{twarz:{brew_gora_l:1.7,brew_dol_p:1.2,mruz_p:.35,mruz_l:.05,wargi_przod:.45,dziobek:.25},glowa:[0,0,-.05]},
  zaskoczenie:{twarz:{...obie('brew_gora',2.4),...obie('oko_szeroko',1.1),usta_otwarte:.30,wargi_rozchyl:.3,dziobek:.2},glowa:[-.06,0,0]},
  troska:{twarz:{...obie('brew_srodek',2.2),...obie('brew_gora',.6),usmiech:.45,...obie('mruz',.05),policzki_gora:.2},glowa:[.05,0,.08]},
  zacheta:{twarz:{usmiech:1.6,policzki_gora:1.0,...obie('brew_gora',1.9),...obie('oko_szeroko',.3)},cialo:{pochyl:.05,klatka:.03},tempo:.4},
  rozbawienie:{twarz:{usmiech:2.2,policzki_gora:1.9,...obie('mruz',.75),brew_gora_l:1.5,brew_gora_p:.5,usta_otwarte:.18,warga_gora:.4,wargi_rozchyl:.35},glowa:[-.03,0,-.09]},
  niedowierzanie:{twarz:{brew_gora_l:2.4,brew_dol_p:2.0,mruz_p:.55,usmiech:.25,grymas:.45,wargi_scisk:.35},glowa:[.10,.05,.10]},
  powaga:{twarz:{...obie('brew_dol',1.1),wargi_scisk:.3,...obie('oko_szeroko',.05)}},
  satysfakcja:{twarz:{usmiech:1.6,policzki_gora:1.2,...obie('mruz',.50),...obie('brew_gora',.4),wargi_scisk:.2},glowa:[-.05,0,-.06]},
  entuzjazm:{twarz:{usmiech:2.3,policzki_gora:1.4,...obie('brew_gora',2.3),...obie('oko_szeroko',.5),usta_otwarte:.32,warga_gora:.5,wargi_rozchyl:.4},cialo:{klatka:.06},glowa:[-.05,0,0],tempo:1},
  spokoj:{twarz:{usmiech:.95,policzki_gora:.6,...obie('mruz',.28),...obie('brew_gora',.2)},glowa:[0,0,.03]}
}
// Pięć kształtów z kontraktu One: usta(0…4)
export const USTA=[
  {wargi_scisk:.18},
  {usta_otwarte:.10,wargi_rozchyl:.35},
  {usta_otwarte:.17,usta_szeroko:.45,wargi_rozchyl:.35},
  {usta_otwarte:.20,dziobek:.85,wargi_przod:.35},
  {usta_otwarte:.50,wargi_rozchyl:.35,usta_szeroko:.12}
]
// Dokładniejszy zestaw dla nagrań, które mają czasy głosek
export const WIZEMY={
  cisza:USTA[0],pbm:{wargi_scisk:.75},fw:{warga_gora:.35,wargi_scisk:.25,usta_otwarte:.05},
  tdn:{usta_otwarte:.11,wargi_rozchyl:.45,usta_szeroko:.15},l:{usta_otwarte:.17,wargi_rozchyl:.45,usta_szeroko:.1},kg:{usta_otwarte:.16,wargi_rozchyl:.3},
  sz:{usta_otwarte:.08,wargi_przod:.75,wargi_rozchyl:.4,dziobek:.35},s:{usta_otwarte:.05,usta_szeroko:.45,wargi_rozchyl:.5},r:{usta_otwarte:.18,wargi_rozchyl:.4},
  i:{usta_otwarte:.09,usta_szeroko:.85,wargi_rozchyl:.4},e:{usta_otwarte:.28,usta_szeroko:.45,wargi_rozchyl:.4},a:{usta_otwarte:.52,wargi_rozchyl:.35,usta_szeroko:.12},o:{usta_otwarte:.34,dziobek:.7,wargi_przod:.3},u:{usta_otwarte:.13,dziobek:1.0,wargi_przod:.55}
}
// zgięcie: kciuk, wskazujący, środkowy, serdeczny, mały
export const CHWYTY={
  luz:Object.assign([.25,.22,.28,.33,.36]),otwarta:Object.assign([0,.04,.03,.04,.06],{roz:1,kciuk:.35}),plasko:[.1,.03,.03,.03,.04],
  piesc:[.95,.92,.95,.96,.97],kciuk:Object.assign([-.1,.93,.95,.96,.97],{kciuk:1.15}),wskaz:[.8,.03,.85,.92,.95],szczypta:[.55,.42,.5,.62,.7],
  chwyt:[.6,.62,.66,.70,.74],dwa:Object.assign([.8,.02,.02,.92,.95],{roz:.6}),miseczka:[.2,.28,.26,.28,.32]
}
// Cele nadgarstków w metrach dla lewej ręki; prawa jest odbiciem. wzgl:'glowa' jedzie z głową.
const luz={cel:[.292,.862,.030],lokiec:[.55,-.2,-.8],palce:[.02,-1,.16],dlon:[-.86,0,-.42],chwyt:null}
export const POZY={
  luz:{obie:luz},
  powitanie:{l:luz,r:{cel:[.212,1.41,.27],lokiec:[.7,-.8,-.1],palce:[.10,1,.05],dlon:[0,-.02,1],chwyt:'otwarta',f:1.7},skret:-.05},
  tlumaczy:{l:{cel:[.225,1.09,.345],lokiec:[.8,-.5,-.4],palce:[-.28,.15,1],dlon:[-.45,.80,-.1],chwyt:'miseczka',mowa:.035},r:{cel:[.215,1.12,.355],lokiec:[.8,-.5,-.4],palce:[-.30,.20,1],dlon:[-.50,.75,-.1],chwyt:'miseczka',mowa:.045}},
  tlumaczyJedna:{l:luz,r:{cel:[.20,1.13,.36],lokiec:[.8,-.5,-.4],palce:[-.25,.22,1],dlon:[-.55,.75,-.1],chwyt:'miseczka',mowa:.045}},
  proporcje:{obie:{cel:[.185,1.16,.36],lokiec:[.8,-.5,-.3],palce:[.0,.30,1],dlon:[-1,0,.0],chwyt:'plasko',mowa:.02}},
  wskazuje:{r:luz,l:{cel:[.185,1.25,.37],lokiec:[1,-.8,-.2],palce:[.58,.42,.70],dlon:[-.65,-.25,.7],chwyt:'wskaz',f:1.6},skret:.12},
  was:{l:luz,r:{cel:[.105,1.447,.243],wzgl:'glowa',lokiec:[.55,-1,.05],palce:[-.52,.80,-.15],dlon:[-.25,-.05,-1],chwyt:'szczypta',f:1.5}},
  broda:{l:{cel:[-.02,1.125,.315],lokiec:[.8,-.6,-.2],palce:[-1,.05,.02],dlon:[0,-.1,-1],chwyt:'luz'},r:{cel:[.075,1.40,.245],wzgl:'glowa',lokiec:[.4,-1,.25],palce:[-.40,.90,-.10],dlon:[-.25,-.05,-1],chwyt:'szczypta',f:1.4}},
  kciuk:{l:luz,r:{cel:[.225,1.255,.375],lokiec:[.7,-.8,-.3],palce:[-.62,.06,.72],dlon:[-.72,0,-.62],chwyt:'kciuk',f:1.9}},
  piesc:{l:luz,r:{cel:[.265,1.33,.27],lokiec:[.7,-.9,0],palce:[-.12,1,.12],dlon:[-.45,0,-.85],chwyt:'piesc',f:2.1}},
  klaszcze:{l:{cel:[.118,1.19,.345],lokiec:[.9,-.5,-.2],palce:[-.10,.74,.66],dlon:[-1,-.1,.0],chwyt:'plasko',f:3.4},r:{cel:[.118,1.19,.345],lokiec:[.9,-.5,-.2],palce:[-.10,.74,.66],dlon:[-1,-.1,.0],chwyt:'plasko',f:3.4}},
  rozlozone:{obie:{cel:[.40,1.13,.24],lokiec:[.35,-1,-.4],palce:[.45,.12,.85],dlon:[-.25,.95,.1],chwyt:'otwarta'}},
  stoj:{l:luz,r:{cel:[.20,1.31,.385],lokiec:[.7,-.8,-.3],palce:[-.05,1,.05],dlon:[0,.05,1],chwyt:'plasko',f:1.9}},
  piatka:{l:luz,r:{cel:[.225,1.545,.36],lokiec:[.7,-.8,-.1],palce:[-.05,1,.12],dlon:[0,0,1],chwyt:'otwarta',f:2.2},pochyl:.05},
  skrzyzowane:{l:{cel:[-.105,1.175,.285],lokiec:[1,-.55,.15],palce:[-1,.18,-.20],dlon:[0,-.25,-1],chwyt:'luz'},r:{cel:[-.075,1.115,.325],lokiec:[1,-.55,.15],palce:[-1,.10,-.22],dlon:[0,-.25,-1],chwyt:'luz'},pochyl:-.03},
  biodra:{obie:{cel:[.262,1.02,.075],lokiec:[1,-.1,-.45],palce:[-.35,-.45,.75],dlon:[-.95,.1,-.2],chwyt:'miseczka'}},
  czapka:{l:luz,r:{cel:[.145,1.585,.235],wzgl:'glowa',lokiec:[.8,-.5,.3],palce:[-.45,.85,-.42],dlon:[-.45,-.05,-.9],chwyt:'szczypta',f:1.6}},
  bluza:{obie:{cel:[.165,.985,.285],lokiec:[.9,-.4,-.3],palce:[-.55,-.72,-.05],dlon:[-.25,.05,-1],chwyt:'chwyt',f:1.5}},
  stoper:{l:luz,r:{cel:[.115,1.165,.300],lokiec:[.8,-.7,-.1],palce:[-.80,.45,.12],dlon:[-.1,.35,-1],chwyt:'chwyt',f:1.5}},
  triumf:{obie:{cel:[.335,1.80,.12],lokiec:[.9,-.1,.1],palce:[-.05,1,.02],dlon:[-.3,0,1],chwyt:'piesc',f:1.9},skok:true},
  licz1:{l:luz,r:{cel:[.24,1.36,.30],lokiec:[.7,-.9,0],palce:[0,1,.05],dlon:[0,0,1],chwyt:'wskaz',f:1.9}},
  licz2:{l:luz,r:{cel:[.24,1.36,.30],lokiec:[.7,-.9,0],palce:[0,1,.05],dlon:[0,0,1],chwyt:'dwa',f:1.9}},
  licz5:{l:luz,r:{cel:[.24,1.36,.30],lokiec:[.7,-.9,0],palce:[0,1,.05],dlon:[0,0,1],chwyt:'otwarta',f:1.9}},
  przytula:{l:luz,r:{cel:[.03,1.245,.260],lokiec:[.8,-.7,.1],palce:[-.92,.30,-.18],dlon:[0,0,-1],chwyt:'plasko'}}
}
const k=(t,poza,x={})=>({t,poza,...x})
export const GESTY={
  powitanie:{czas:2.7,emocja:'usmiech',kroki:[k(0,'powitanie'),k(.45,'powitanie',{fala:{hz:1.7,obrot:.30,x:.022,reka:'r'}}),k(2.1,'luz')]},
  pozegnanie:{czas:2.6,emocja:'usmiech',kroki:[k(0,'powitanie',{tak:.6}),k(.5,'powitanie',{fala:{hz:1.35,obrot:.26,x:.018,reka:'r'}}),k(2.0,'luz')]},
  brawa:{czas:3.4,emocja:'radosc',kroki:[k(0,'klaszcze'),k(.45,'klaszcze',{fala:{hz:2.4,x:.070,obie:true}}),k(2.9,'luz')]},
  kciuk:{czas:2.6,emocja:'satysfakcja',kroki:[k(0,'kciuk'),k(.6,'kciuk',{tak:.7}),k(2.1,'luz')]},
  piatka:{czas:2.4,emocja:'entuzjazm',kroki:[k(0,'piatka'),k(1.7,'luz')]},
  triumf:{czas:2.8,emocja:'entuzjazm',kroki:[k(0,'triumf'),k(2.2,'luz')]},
  tak:{czas:1.7,kroki:[k(0,undefined,{tak:1})]},
  nie:{czas:2.1,emocja:'niedowierzanie',kroki:[k(0,undefined,{nie:1})]},
  opieprz:{czas:5.2,emocja:'niedowierzanie',kroki:[k(0,'skrzyzowane'),k(1.0,'skrzyzowane',{nie:1}),k(2.9,'skrzyzowane')]},
  wskaz:{czas:3.2,emocja:'zacheta',kroki:[k(0,'wskazuje',{wzrok:'dane'}),k(1.5,'wskazuje',{wzrok:'rozmowca'}),k(2.7,'luz')]},
  mysli:{czas:4.6,trwa:true,emocja:'zamyslenie',kroki:[k(0,'was',{wzrok:'dane'}),k(1.8,'was',{wzrok:'bok',fala:{hz:.9,x:.012,y:-.006,reka:'r'}}),k(3.8,'was',{wzrok:'rozmowca'}),k(5.4,'was',{wzrok:'dane'})]},
  proporcje:{czas:3.4,kroki:[k(0,'proporcje'),k(.9,'proporcje',{fala:{hz:.8,x:.045,obie:true}}),k(2.8,'luz')]},
  rozlozone:{czas:2.6,emocja:'rozbawienie',kroki:[k(0,'rozlozone',{glowa:'nachylona'}),k(2.0,'luz')]},
  motywuje:{czas:2.8,emocja:'zacheta',kroki:[k(0,'piesc'),k(.45,'piesc',{fala:{hz:2.1,y:.035,reka:'r'}}),k(2.2,'luz')]},
  stoj:{czas:3,emocja:'powaga',kroki:[k(0,'stoj'),k(2.4,'luz')]},
  reka_na_sercu:{czas:3.2,emocja:'troska',kroki:[k(0,'przytula',{glowa:'nachylona'}),k(2.6,'luz')]},
  licz1:{czas:2.2,kroki:[k(0,'licz1'),k(1.7,'luz')]},licz2:{czas:2.2,kroki:[k(0,'licz2'),k(1.7,'luz')]},licz5:{czas:2.2,kroki:[k(0,'licz5'),k(1.7,'luz')]},
  biodra:{czas:6,kroki:[k(0,'biodra'),k(5.2,'luz')]},skrzyzowane:{czas:6.5,kroki:[k(0,'skrzyzowane'),k(5.7,'luz')]},
  czapka:{czas:2.7,kroki:[k(0,'czapka',{glowa:'opuszczona'}),k(.8,'czapka',{glowa:'opuszczona',fala:{hz:1.6,y:.008,x:.006,reka:'r'}}),k(1.7,'luz')]},
  bluza:{czas:2.8,kroki:[k(0,'bluza',{wzrok:'dol'}),k(.9,'bluza',{fala:{hz:1.5,y:-.018,obie:true}}),k(1.8,'luz')]},
  stoper:{czas:3.6,kroki:[k(0,'stoper',{wzrok:'stoper',glowa:'opuszczona'}),k(2.7,'luz')]},
  rozejrzyj:{czas:3.8,kroki:[k(0)]},przeciagnij:{czas:2.6,emocja:'spokoj',kroki:[k(0,'luz',{glowa:'uniesiona'})]}
}
export const NICNIEROBIENIE=['czapka','bluza','stoper','rozejrzyj','biodra','skrzyzowane','przeciagnij']
// Dwanaście stanów z kontraktu One. Lista jest zamknięta.
export const STANY={
  spoczynek:{emocja:'neutralny',wzrok:'rozmowca'},
  powitanie:{emocja:'usmiech',wzrok:'rozmowca',gest:'powitanie'},
  sluchanie:{emocja:'neutralny',wzrok:'rozmowca',glowa:'nachylona',gest:'sluchaj',powtarza:true},
  namysl:{emocja:'zamyslenie',wzrok:'bok',glowa:'bok',poza:'was',gest:'mysli',powtarza:true},
  mowienie:{emocja:'usmiech',wzrok:'rozmowca',poza:'tlumaczyJedna'},
  wyjasnianie:{emocja:'zacheta',wzrok:'rozmowca',poza:'tlumaczy',gest:'wyjasnia'},
  motywowanie:{emocja:'zacheta',wzrok:'rozmowca',gest:'motywuje'},
  radosc:{emocja:'radosc',wzrok:'rozmowca'},
  gratulacje:{emocja:'radosc',wzrok:'rozmowca',gest:'gratuluje'},
  troska:{emocja:'troska',wzrok:'rozmowca',gest:'reka_na_sercu'},
  ostrzezenie:{emocja:'powaga',wzrok:'rozmowca',gest:'stoj'},
  pozegnanie:{emocja:'usmiech',wzrok:'rozmowca',gest:'pozegnanie'}
}
GESTY.sluchaj={czas:1e9,trwa:true,kroki:[k(0),k(2.6,undefined,{tak:.45}),k(3.5),k(8.2,undefined,{tak:.35}),k(9.1)]}
GESTY.wyjasnia={czas:3.4,kroki:[k(0,'wskazuje',{wzrok:'dane'}),k(1.4,'wskazuje',{wzrok:'rozmowca'}),k(2.6,'tlumaczy')]}
GESTY.gratuluje={czas:5.4,emocja:'radosc',kroki:[k(0,'klaszcze'),k(.45,'klaszcze',{fala:{hz:2.4,x:.070,obie:true}}),k(2.7,'kciuk',{emocja:'satysfakcja'}),k(3.2,'kciuk',{tak:.7,emocja:'satysfakcja'}),k(4.9,'luz')]}
export const ZASTEPSTWA={}
