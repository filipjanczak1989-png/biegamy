"""Raport jednokrotny z katalogu doctor9. Nie zmienia dowodów."""
from pathlib import Path
import json,sys
def render(folder):
    root=Path(folder)
    meta=json.loads((root/'doctor.json').read_text())
    sha=meta['product']
    print('# Czy można odłożyć pierwsze BiegaMy?')
    print('\nBadany kod',sha,'· kandydat rejestru w tej kopii',meta['registryAtProduct'])
    print('\nWynik bramki',meta['status'],'· kod prób',meta['tools'])
    print('\n| Próba | Wynik | s |\n|---|---|---:|')
    for key,v in meta['steps'].items():
        print(f"| [{key}]({key}.txt) | {v['status']} | {v['seconds']} |")
    if meta['status']=='INCOMPLETE' or len(meta['steps'])!=13:raise ValueError('Niepełny przebieg')
    def lines(name):
        return [json.loads(l) for l in (root/(name+'.txt')).read_text().splitlines() if l.startswith('{')]
    t=json.loads((root/'trust/summary.json').read_text())
    if t['sha']!=sha or t['tool']!=meta['tools'] or t['toolDirty']:raise ValueError('Niezgodność wersji prób')
    rows={x['name']:{r['stage']:r for r in x['rows']} for x in t['steps']}
    print('\n## Co wymaga decyzji\n')
    print('Poza importem pozostaje',sum(bool(x.get('reason')) for x in lines('coverage6')),'z 30 badanych elementów. Sprawdź listę przed odcięciem archiwum.')
    print('Dogrywki z innym źródłem niż w paczce:',sum(not x['sameSource'] for x in lines('order4') if x.get('mode')=='staged'),'/ 6.')
    print('Rozbieżne okresy po zmianie daty:',sum(bool(r['distribution']) for r in rows['date'].values()),'/',len(rows['date']))
    for x in lines('equipment7'):
        print('\n',x['action'],'• domyślnie',dict(x['automatic']),'• po wyborze',dict(x['explicit']),'m')
    print('\n### Dla Fabianka · archiwalna akcja, metry\n\n| Próba | One | Akcja | Różnica |\n|---|---:|---:|---:|')
    for group,stage,label in [('undo','zostaw2','Jeden bieg'),('undo','afterExclusion','Wyłączenie kopii'),('undo','round3-2','Zmiana na trzy'),('edit','wycofaj-alignment','Wycofanie'),('edit','przywroc-alignment','Przywrócenie'),('remove','repeatDelete','Brak w źródle')]:
        r=rows[group][stage]
        print(f"| {label} | {r['one']} | {r['action']} | {r['unsettled']:+} |")
    print('\nUlica Fabianka • osobny test usunięcia konta',t['steps'][-1]['status'],'. Kilometry nie potwierdzają wpłat.')
    print('\nDopóki salda i dostęp do historii pozostają niewyjaśnione, zachowaj pierwsze BiegaMy. Bramka nie przyznaje dopuszczenia.')
if __name__=='__main__':render(sys.argv[1])
