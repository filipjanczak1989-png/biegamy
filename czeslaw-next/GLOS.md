# Głos lokalny i odsłuch

W laboratorium wybierz sytuację i użyj przycisku „Kolejna kwestia”. Każda z 15 sytuacji ma dziesięć zdań, dostępnych również w napisach. Próby mają własną kolejkę, dzięki czemu odsłuch nie zużywa powitań recepcji. Gdy przeglądarka udostępnia lokalny głos polski, włącz czytanie i porównaj te same zdania przy tych samych ustawieniach. Sprawdź Stop w połowie zdania oraz przejście do innego widoku. Reakcja ust na zdarzenia syntezy nie odtwarza fonemów.

## Pomiar na Windows

System.Speech udostępnił jeden lokalny głos pl-PL. Od wywołania Speak do pierwszego zapisu z amplitudą powyżej 128 w strumieniu PCM mono 22050 Hz upłynęło 158,35 ms za pierwszym razem. Dla kolejnych 30 prób p50 wyniosło 5,69 ms i p95 11,97 ms. Proces zużył 0,89 s CPU, a jego zestaw roboczy wzrósł o 12,12 MiB. Różnica dwóch odczytów obejmuje środowisko uruchomieniowe. Nie jest miarą wycieku.

Próba omija konfigurację głosu, przeglądarkę, sterownik wyjścia i głośnik. Miernik w interfejsie korzysta ze zdarzenia startu syntezy, więc wyników tych prób nie należy łączyć. Naturalność i opóźnienie słyszalnego dźwięku pozostają do oceny w studiu. Bez dostępu do polskiego głosu pozostają napisy.

Piper i eSpeak NG nie są zainstalowane. [Dokumentacja licencji Piper](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md) opisuje GPL-3.0-or-later dla kodu. Przed dystrybucją trzeba oddzielnie zweryfikować warunki konkretnego głosu i danych treningowych. Nie dołączamy wag. Nie uruchomiono usług zewnętrznych.

### Powtórzenie pomiaru

W nowej sesji Windows PowerShell z lokalnym polskim głosem wykonaj poniższy blok. Bufor istnieje tylko w pamięci, bez mikrofonu i odtwarzania.

```powershell
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Diagnostics;
public class PierwszaProbka : MemoryStream {
 public Stopwatch zegar = new Stopwatch();
 public double czas = -1;
 public override void Write(byte[] b, int offset, int count) {
   if(czas<0) for(int i=offset;i+1<offset+count;i+=2)
     if(Math.Abs((int)BitConverter.ToInt16(b,i))>128) {czas=zegar.Elapsed.TotalMilliseconds;break;}
   base.Write(b,offset,count);
 }
}
'@
$syn=[System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
$lokalny=$syn.GetInstalledVoices() | Where-Object {$_.VoiceInfo.Culture.Name -eq 'pl-PL' -and $_.Enabled} | Select-Object -First 1
if(-not $lokalny){throw 'Brak lokalnego syntezatora'}
$syn.SelectVoice($lokalny.VoiceInfo.Name)
$format=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(22050,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
$proby=@()
$p=Get-Process -Id $PID
$cpu=$p.CPU
$ram=$p.WorkingSet64
foreach($i in 0..30) {
 $buf=[PierwszaProbka]::new()
 try {
  $syn.SetOutputToAudioStream($buf,$format)
  $buf.zegar.Start()
  $syn.Speak(@('Teraz twoja kolej.','Spokojnie, bez pośpiechu.','Zaczynamy serię.')[$i%3])
  $buf.zegar.Stop()
  if($buf.czas -lt 0){throw 'Brak próbek'}
  if($i -eq 0){$zimny=$buf.czas}else{$proby+=$buf.czas}
  $syn.SetOutputToNull()
 } finally {$buf.Dispose()}
}
$proby=$proby | Sort-Object
$p.Refresh()
[PSCustomObject]@{n=$proby.Count;zimny=$zimny;p50=$proby[14];p95=$proby[28];cpu_s=$p.CPU-$cpu;ram_MiB=($p.WorkingSet64-$ram)/1MB}
}finally{$syn.Dispose()}
```
