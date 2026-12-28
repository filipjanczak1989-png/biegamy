param([switch]$Vosk,[switch]$Seria)
$stary=$env:BM_SAPI_TEST
Push-Location $PSScriptRoot
try{
$env:BM_SAPI_TEST='1'
if(Get-CimInstance Win32_Process -Filter "name='chrome.exe'"|Where-Object CommandLine -Match 'pf-a968181f-chrome|pa2?-.*-chrome'){throw 'zajety profil'};if((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory -lt 550000){throw 'RAM'};$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$sp=New-Object System.Speech.Synthesis.SpeechSynthesizer
$fmt=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
$sp.SelectVoice(($sp.GetInstalledVoices()|Where-Object {$_.VoiceInfo.Culture.Name -eq 'pl-PL'}|Select-Object -First 1).VoiceInfo.Name)
$items=@(foreach($text in 'Wiesiek co mam dzisiaj w planie','A jutro'){
$m=New-Object IO.MemoryStream
$sp.SetOutputToAudioStream($m,$fmt)
$sp.Speak($text)
$sp.SetOutputToNull()
[Convert]::ToBase64String($m.ToArray())
$m.Dispose()
})
$sp.Dispose()
$opt=if($Vosk){'--vosk'}else{'--chrome'}
if($Seria){$opt=@($opt,'--seria')}
ConvertTo-Json -Compress -InputObject $items| node --no-warnings proba-pcm.mjs $opt
if($LASTEXITCODE){throw 'Brak potwierdzenia serii'}
}finally{$env:BM_SAPI_TEST=$stary;Pop-Location}
