"""Lokalny kwalifikator. Nigdy nie wykonuje wdrożenia."""
import json,sys,re,math
from datetime import datetime,timezone

G=1024**3
def oknum(v):
    return type(v) in (float,int) and math.isfinite(v) and v>=0

def check(a,o):
    errors=[]
    def test(value,label):
        if not value: errors.append(label)
    test(a['schema']==3 and a['arch'] in ('aarch64','arm64') and a['cpu_logical']==2,'zgodność M3 ARM64 / 2 CPU')
    dt=datetime.fromisoformat(a['utc'])
    test(0<=(datetime.now(timezone.utc)-dt).total_seconds()<=86400,'raport UTC z ostatnich 24 h')
    ver=re.match(r'systemd (\d+)',a['systemd'])
    test(a['pid1']=='systemd' and ver and int(ver[1])>=252,'systemd >=252 jako PID 1')
    test(bool(a['services']) and a['timers'] is not None and a['listeners'] is not None and
         all(a['ports'][k] is not None for k in ('tcp','udp')),'inwentaryzacja usług, gniazd i timerów')
    test(not any(x.startswith('m3one') for x in a['services'] or []) and not a['features']['target_exists']
         and not a['features']['netns_exists'],'kolizja nazw m3one lub katalogu')
    test({'cpu','memory','io','pids'}<=set((a['cgroup']['cgroup.controllers'] or '').split())
         and all(a['namespaces'][k] for k in ('mnt','net','pid','cgroup')),'cgroup v2 i przestrzenie nazw')
    m=a['mem_KiB']
    test(oknum(m['MemAvailable']) and m['MemAvailable']>=5*1024**2,'MemAvailable >= 5 GiB')
    test(all(oknum(m[k]) for k in ('SwapTotal','SwapFree')),'odczyt swap')
    d=a['short_sample']
    test(all(d['vm_delta'].get(k)==0 for k in ('pswpin','pswpout','oom_kill')),'swap lub OOM w próbce')
    test(oknum(d['iowait_pct']) and d['iowait_pct']<5,'iowait próbki <5%')
    f=a['filesystems']['/srv']
    test(f and f['fs'] in ('ext4','xfs') and 'rw' in (f['flags'] or []) and
         'noexec' not in f['flags'] and bool(f['device']),'lokalne /srv ext4 lub XFS, rw, exec, znane urządzenie')
    test(f and f['total_B']>0 and f['available_B']-12*G>=max(5*G,f['total_B']/4),
         'po rezerwacji 12 GiB na /srv pozostaje >=25% i >=5 GiB')
    test(f and f['total_inodes']>0 and f['free_inodes']-100000>=f['total_inodes']/4,
         'po rezerwacji 100000 inodów pozostaje >=25%')
    for key in ('/','/var','/var/log'):
        v=a['filesystems'][key]
        test(v and v['total_B']>0 and v['total_inodes']>0 and
             v['available_B']>=v['total_B']/4 and v['free_inodes']>=v['total_inodes']/4,key+' >=25% miejsca i inodów')
    test(o.get('raport_utc')==a['utc'],'powiązanie decyzji z raportem UTC')
    for k,limit,op in [('dni',7,'>='),('min_MemAvailable_GiB',5,'>='),('cpu_p95_pct',40,'<='),
                       ('iowait_p95_pct',5,'<'),('siec_p95_pct',60,'<')]:
        v=o.get(k)
        test(oknum(v) and (k=='dni' or v<=100) and (v>=limit if op=='>=' else v<=limit if op=='<=' else v<limit),k+' '+op+' '+str(limit))
    for k in REQUIRED: test(o.get(k) is True,k)
    return errors

REQUIRED="""szczyt_wynikow_radio_i_backup_w_probie
brak_OOM_swapowania_awarii_i_presji_IO
sprawdzone_cron_docker_proxy_porty_i_konta
wyniki_i_radio_kopie_poza_M3_odtworzone
izolacja_netns_rootfs_quota_io_cgroup_potwierdzona
prywatny_VPN_TLS_DNS_i_zero_dodatkowych_kosztow
test_ARM64_limity_i_wycofanie_bez_regresji
One_TEST_Auth_kopia_odtworzenie_i_swiadek
zaakceptowano_ryzyko_OCI_i_wspolnego_jadra""".split()
if __name__=='__main__':
    try:
        if len(sys.argv)!=3: raise ValueError()
        with open(sys.argv[1]) as f: a=json.load(f)
        with open(sys.argv[2]) as f: o=json.load(f)
        problems=check(a,o)
        print('Raport UTC',datetime.fromisoformat(a['utc']).isoformat())
        m=a['mem_KiB']
        print('MemAvailable / swap wolny / swap razem [GiB]',*[round(m[k]/1048576,2) if oknum(m[k]) else '?' for k in ('MemAvailable','SwapFree','SwapTotal')])
        f=a['filesystems']['/srv']
        if f: print('/srv dostępne [GiB], wolne inody',round(f['available_B']/G,2),int(f['free_inodes']))
        print('Dni z historią CPU sysstat',sum(bool(x and x.get('cpu_samples')) for x in (a.get('history') or {}).values()))
        print('Liczba widocznych usług i timerów',len(a['services'] or []),len(a['timers'] or []))
    except Exception:
        sys.exit('NO GO — brak lub błąd danych. Podaj raport.json i ocena.json')
    if problems:
        print('NO GO',*problems,sep='\n- ')
        sys.exit(1)
    print('GO techniczne do decyzji Dyrektora. Brak zgody na instalację.')
