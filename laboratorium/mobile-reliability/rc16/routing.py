"""Non-executing routing for the owner of the chat. Signals are UI hints only."""
import re
from interpret import review,normalize

def route(text,*,final,turn,active,playing):
    if not isinstance(text,str) or not text.strip() or len(text)>500 or not isinstance(turn,str) or not turn or turn!=active or playing is not False or final is not True:
        return {'status':'discard','action':None,'candidate':None,'hints':[]}
    result=review(text)
    normalized=normalize(text)
    hint=[]
    if re.search(r'\b(zatrzy\w*|przer(?:w[ia]|yw)\w*|kończ\w*|zakończ\w*|stop)\b',normalized):
        hint.append('manual_stop_control')
    if re.search(r'\b(ból\w*|boli\w*|gorącz\w*|temperatur\w*|klatce|duszno\w*)\b',normalized):
        hint.append('check_symptoms_manually')
    label=result['candidate']
    if label and label[0].isdigit():
        hint.append('verify_value_and_unit')
    return dict(result,hints=hint)

def paired(first,second,**event):
    """Optional offline review of two decodes of the same captured fragment."""
    a,b=(route(t,**event) for t in (first,second))
    if 'discard' in (a['status'],b['status']):
        return {'status':'discard','action':None,'candidate':None,'hints':[]}
    if a['candidate'] and a['candidate']==b['candidate']:
        return a
    return {'status':'clarify','action':None,'candidate':None,
            'hints':sorted(set(a['hints']+b['hints']+['review_different_or_unclear_readings']))}
