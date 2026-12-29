import re
def defects(observed,expected):
 return [k for k,v in expected.items() if observed.get(k)!=v]
def night(s):
 return 'Dzień dobry' in s
def gpx(i,s):
 return all(x in s for x in [('1,11 km','6:40','6:00 /KM'),('Ten sam plik jest już otwarty',),('Ten plik jest pusty',)][i])
def stored(row):
 s=row.get('return','')
 exp=[row['kind'],str(row['minutes'])+':00']
 if row['km']:exp.insert(1,('%g'%float(row['km'])).replace('.',',')+' km')
 return '\n·\n'.join(exp) in s
