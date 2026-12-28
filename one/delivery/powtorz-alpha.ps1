param([Parameter(Mandatory)][ValidateSet('draft','delivery','private')] [string]$Tryb)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$qa=Join-Path $root 'qa-bdb418b8'
$py=Join-Path $root 'qa-python/Scripts/python.exe'
$sha=node (Join-Path $PSScriptRoot 'rejestr.mjs') --sha
if($LASTEXITCODE -or $sha -notmatch '^[a-f0-9]{40}$'){throw 'Rejestr'}
$one=Join-Path $root ('pa2-'+$sha.Substring(0,8))
function Test-CzystaKopia($dir,$id){
  $head=git -C $dir rev-parse HEAD
  if($LASTEXITCODE -or $head -ne $id){throw 'SHA'}
  $stan=git -C $dir status --porcelain
  if($LASTEXITCODE -or $stan){throw 'Zmiany lokalne'}
}
Test-CzystaKopia $qa 'bdb418b829df78005fb10e30f5ac0ad8ee2d4a7c'
Test-CzystaKopia $one $sha
if((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory -lt 600000){throw 'Za malo RAM'}
if(Get-CimInstance Win32_Process | Where-Object {($_.Name -eq 'chrome.exe' -and $_.CommandLine -match 'pf-a968181f-chrome|pa2?-.*-chrome') -or ($_.Name -eq 'python.exe' -and $_.CommandLine -match 'janusz')}){throw 'Trwa sesja'}
if(Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 8191){throw 'Zajety port'}
$env:BM_CHROMIUM=Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe'
if(!(Test-Path $env:BM_CHROMIUM)){throw 'Chrome'}
$env:PLAYWRIGHT_BROWSERS_PATH=Join-Path $root 'qa-python/pw'
if(!(Test-Path "$env:PLAYWRIGHT_BROWSERS_PATH/ffmpeg-*/ffmpeg-win64.exe")){throw 'Brak FFmpeg Playwright'}
$env:PYTHONUTF8='1'
$env:PYTHONDONTWRITEBYTECODE='1'
$env:BM_ALPHA_SEED=''
$env:JANUSZ_SEED=''
$seeds=Join-Path $root 'qa-python/seed-janusz'
$synthetic=Join-Path $seeds "$sha/BiegaMy/Product-First-Director-III/studio"
if($Tryb -eq 'draft' -and (Test-Path "$synthetic/stan.json")){$env:JANUSZ_SEED=$seeds}
$env:BM_ZYWE=''
$env:BM_ONE_ALPHA=''
$env:BM_POSTAC=''
$env:TZ='Europe/Warsaw'
$out=Join-Path $root ('qa-python/proba-'+$Tryb+'-'+$sha.Substring(0,8)+'-'+(Get-Date -Format yyyyMMddHHmmss))
if(Test-Path $out){throw 'Istniejacy raport'}
if($Tryb -eq 'private'){
  & $py -B -s (Join-Path $PSScriptRoot 'proba-prywatna.py')
  if($LASTEXITCODE){throw 'Brak potwierdzenia odzyskania pol'}
  Test-CzystaKopia $one $sha
  return
}
Write-Output (Split-Path $out -Leaf)
$skrypt=if($Tryb -eq 'draft'){'draft.py'}else{'mobile_release.py'}
& $py -B -s (Join-Path $qa ('janusz/'+$skrypt)) $one $out $sha
if($LASTEXITCODE){throw 'Przerwana proba'}
Test-CzystaKopia $one $sha
