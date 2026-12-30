from start import gate
s='a'*40
w=dict(sha=s,wersja='1.4.5',sekwencja=22,stan='kandydat')
def ok(**kw):return gate(s,dict(schema=1,kandydat=s,wydania=[w|kw]))
assert ok() and not ok(sha='b'*40) and not ok(wersja='1.4.4') and not ok(sekwencja=21) and not ok(stan='wycofane') and not gate(s,dict(schema=1,kandydat='c'*40,wydania=[w]))
assert not gate(s,dict(schema=1,kandydat=s,wydania=[w,w])) and not gate(s,dict(schema=2,kandydat=s,wydania=[w]))
print('8/8')
