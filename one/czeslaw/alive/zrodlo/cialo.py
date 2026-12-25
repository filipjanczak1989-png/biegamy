# Ciało Wiesława: siatka bazowa MakeHuman (CC0) i proporcje dobrane do opisu postaci.
# Każda liczba w PROPORCJE to pokrętło: po porównaniu z grafiką wzorcową zmienia się je tutaj, a reszta potoku buduje się sama.
import gzip,json,os
import numpy as np
MH=os.environ.get('MPFB','/home/user/makehumancommunity/mpfb2/src/mpfb/data')
PROPORCJE={
 'macrodetails/caucasian-male-old':1,
 'macrodetails/universal-male-old-averagemuscle-maxweight':.78,
 'macrodetails/universal-male-old-averagemuscle-averageweight':.22,
 'stomach/stomach-pregnant-incr':.72,'stomach/stomach-tone-decr':.5,
 'torso/torso-scale-depth-incr':.15,
 'neck/neck-double-incr':.4,'neck/neck-scale-vert-decr':.15,
 'head/head-age-incr':.35,'head/head-fat-incr':.6,'head/head-round':.6,'head/head-scale-horiz-incr':.25,'head/head-scale-vert-decr':.2,
 'nose/nose-volume-incr':.45,'nose/nose-point-width-incr':.7,'nose/nose-width3-incr':.4,'nose/nose-scale-vert-decr':.55,'nose/nose-scale-depth-decr':.35,'nose/nose-point-up':.35,'nose/nose-hump-incr':.1,
 '*cheek/cheek-volume-incr':.9,'*cheek/cheek-bones-incr':.3,'*cheek/cheek-trans-up':.25,
 '*eyes/eye-bag-incr':.2,'*eyes/eye-scale-incr':.6,'*eyes/eye-height2-incr':.3,'*eyes/eye-corner2-up':.15,
 'mouth/mouth-laugh-lines-in':.3,'mouth/mouth-angles-up':.7,'mouth/mouth-scale-horiz-incr':.35,'mouth/mouth-upperlip-volume-decr':.2,
 'chin/chin-width-incr':.45,'chin/chin-prominent-incr':.1,
 '*ears/ear-scale-incr':.35,'*ears/ear-lobe-incr':.5,'*ears/ear-wing-incr':.2,
 'arms/measure-upperarm-length-incr':.6,'arms/measure-lowerarm-length-incr':.6,
 '*hands/hand-scale-incr':.3,'*hands/hand-fingers-diameter-incr':.35,
}
# Jednostki mimiki. Nazwy po polsku są częścią kontraktu z silnikiem ruchu.
MIMIKA={
 'powieka_l':'eye-left-closure','powieka_p':'eye-right-closure','oko_szeroko_l':'eye-left-opened-up','oko_szeroko_p':'eye-right-opened-up',
 'mruz_l':'eye-left-slit','mruz_p':'eye-right-slit',
 'brew_dol_l':'eyebrows-left-down','brew_dol_p':'eyebrows-right-down','brew_gora_l':'eyebrows-left-up','brew_gora_p':'eyebrows-right-up',
 'brew_srodek_l':'eyebrows-left-inner-up','brew_srodek_p':'eyebrows-right-inner-up','brew_kraniec_l':'eyebrows-left-extern-up','brew_kraniec_p':'eyebrows-right-extern-up',
 'usta_otwarte':'mouth-open','usmiech':'mouth-corner-puller','smutek':'mouth-depression','grymas':'mouth-depression-retraction','warga_gora':'mouth-elevation',
 'usta_szeroko':'mouth-retraction','dziobek':'mouth-pursing','wargi_przod':'mouth-protusion','wargi_scisk':'mouth-compression','wargi_rozchyl':'mouth-parling','policzki_gora':'mouth-upward-retraction',
 'nos_marszcz':'nose-compression','nozdrze_l':'nose-left-dilatation','nozdrze_p':'nose-right-dilatation','szyja_napiecie':'neck-platysma',
}
def obj():
  v,vt,f,g=[],[],[],[];gr=None
  for l in open(MH+'/3dobjs/base.obj'):
    p=l.split()
    if not p:continue
    if p[0]=='v':v.append([float(x) for x in p[1:4]])
    elif p[0]=='vt':vt.append([float(x) for x in p[1:3]])
    elif p[0]=='g':gr=p[1]
    elif p[0]=='f':f.append([tuple(int(y or 0)-1 for y in (x.split('/')+['0'])[:2]) for x in p[1:]]);g.append(gr)
  return np.array(v),np.array(vt),f,g
def cel(sciezka,n):
  d=np.zeros((n,3))
  with gzip.open(f'{MH}/targets/{sciezka}.target.gz','rt') as h:
    for l in h:
      p=l.split()
      if len(p)==4 and p[0][0]!='#':d[int(p[0])]=[float(x) for x in p[1:]]
  return d
os_=lambda a:np.stack([a[:,0],-a[:,2],a[:,1]],1)*.1   # dm, Y w górę -> metry, Z w górę
def zbuduj():
  v,vt,f,g=obj();n=len(v)
  for k,w in PROPORCJE.items():
    if k[0]=='*':
      kat,naz=k[1:].split('/')
      for s in 'lr':v=v+w*cel(f'{kat}/{s}-{naz}',n)
    else:v=v+w*cel(k,n)
  mim={k:os_(cel('expression/units/caucasian/'+p,n)) for k,p in MIMIKA.items()}
  v=os_(v);stopy=v[:13380,2].min();v[:,2]-=stopy
  return v,vt,f,g,mim
