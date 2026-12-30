# Pilotaz drugiego czytelnika na Windows (PowerShell 5.1 lub nowszy, Node.js 22 lub nowszy). Plik celowo bez polskich znakow.
# Klucz API jest pobierany ze zmiennej srodowiska albo wpisywany bez echa. Zyje tylko w tym procesie i znika po zakonczeniu.
#   .\uruchom-windows.ps1 -Tryb kontrola     jedno minimalne zapytanie
#   .\uruchom-windows.ps1 -Tryb platny       caly egzamin (wznawia przerwany)
#   .\uruchom-windows.ps1 -Tryb na-sucho     bez sieci i bez klucza
param([ValidateSet('kontrola','platny','na-sucho')][string]$Tryb='kontrola',[double]$Limit=2)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if(-not (Get-Command node -ErrorAction SilentlyContinue)){throw 'Brak Node.js. Zainstaluj wersje 22 lub nowsza.'}
if($Limit -gt 2){throw 'Limit nie moze przekraczac 2 USD.'}
$wynik=Join-Path $PSScriptRoot ("..\..\wyniki\drugi-czytelnik\2-PRZEBIEG-"+$Tryb+".json")
if($Tryb -eq 'na-sucho'){node uruchom.mjs --tryb na-sucho --wynik $wynik; exit $LASTEXITCODE}
if(-not (Test-Path (Join-Path $PSScriptRoot 'node_modules'))){npm ci --no-audit --no-fund; if($LASTEXITCODE -ne 0){throw "npm ci nie powiodlo sie"}}
$wpisany=$false
if(-not $env:ANTHROPIC_API_KEY){
  $s=Read-Host 'Klucz API Anthropic (nie bedzie widoczny)' -AsSecureString
  $env:ANTHROPIC_API_KEY=[System.Net.NetworkCredential]::new('',$s).Password
  $wpisany=$true
}
$env:WIESLAW_LAB_PLATNE='tak-place'
try{
  node uruchom.mjs --tryb $Tryb --limit $Limit --wynik $wynik
  $kod=$LASTEXITCODE
}finally{
  Remove-Item Env:WIESLAW_LAB_PLATNE -ErrorAction SilentlyContinue
  if($wpisany){Remove-Item Env:ANTHROPIC_API_KEY -ErrorAction SilentlyContinue}
}
exit $kod
