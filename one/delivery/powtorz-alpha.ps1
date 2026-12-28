param([Parameter(Mandatory)][ValidateSet('draft','delivery')] [string]$Tryb)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$qa=Join-Path $root 'qa-bdb418b8'
$py=Join-Path $root 'qa-python/Scripts/python.exe'
$sha='435b9ed0ec85294e34c8fb07e8a5224a76eb23fc'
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
if(Get-CimInstance Win32_Process | Where-Object {($_.Name -eq 'chrome.exe' -and $_.CommandLine -match 'pf-a968181f-chrome|pa2-.*-chrome') -or ($_.Name -eq 'python.exe' -and $_.CommandLine -match 'janusz')}){throw 'Trwa sesja'}
if(Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 8191){throw 'Zajety port'}
$env:BM_CHROMIUM=Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe'
if(!(Test-Path $env:BM_CHROMIUM)){throw 'Chrome'}
$env:PYTHONUTF8='1'
$env:PYTHONDONTWRITEBYTECODE='1'
$env:BM_ALPHA_SEED=''
$env:BM_ZYWE=''
$env:BM_ONE_ALPHA=''
$env:BM_POSTAC=''
$env:TZ='Europe/Warsaw'
$out=Join-Path $root ('qa-python/proba-'+$Tryb+'-'+$sha.Substring(0,8)+'-'+(Get-Date -Format yyyyMMddHHmmss))
if(Test-Path $out){throw 'Istniejacy raport'}
$skrypt=if($Tryb -eq 'draft'){'draft.py'}else{'mobile_release.py'}
Write-Output (Split-Path $out -Leaf)
& $py -B -s (Join-Path $qa ('janusz/'+$skrypt)) $one $out $sha
if($LASTEXITCODE){throw 'Przerwana proba'}
Test-CzystaKopia $one $sha
